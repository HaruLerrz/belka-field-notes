# -*- coding: utf-8 -*-
"""Codex local display-name repair, v0.1.1. Python 3.8+; standard library only."""
import argparse
from contextlib import closing, contextmanager
from dataclasses import dataclass
from decimal import Decimal
import json
import os
from pathlib import Path
import sqlite3
import tempfile
import time
import sys
from typing import Optional

VERSION = '0.1.1'
BACKEND = 'state_5.sqlite'
RENDERER = '.codex-global-state.sqlite'


class RepairError(RuntimeError):
    pass


def unique_object(pairs):
    obj = {}
    for key, value in pairs:
        if key in obj:
            raise RepairError('JSON contains duplicate keys; stopped.')
        obj[key] = value
    return obj


def parse_json(raw):
    def invalid(_):
        raise RepairError('JSON contains a non-standard numeric constant.')
    return json.loads(raw, object_pairs_hook=unique_object, parse_constant=invalid, parse_float=Decimal)



def replace_name(raw, local_id, new_name):
    # Validate the whole document, then locate the target value by parsing JSON
    # tokens. Preserve all other bytes, including unknown numbers and formatting.
    original = parse_json(raw)
    decoder = json.JSONDecoder(parse_float=Decimal)
    def skip(i):
        while i < len(raw) and raw[i] in ' \t\r\n':
            i += 1
        return i
    def properties(i):
        i = skip(i)
        if raw[i] != '{':
            raise RepairError('Expected object.')
        i = skip(i + 1)
        while raw[i] != '}':
            key, end = decoder.raw_decode(raw, i)
            i = skip(end)
            if raw[i] != ':':
                raise RepairError('Expected colon.')
            start = skip(i + 1)
            _, end = decoder.raw_decode(raw, start)
            yield key, start, end
            i = skip(end)
            if raw[i] == '}':
                break
            if raw[i] != ',':
                raise RepairError('Expected comma.')
            i = skip(i + 1)
    for key, start, _ in properties(0):
        if key == local_id:
            for field, left, right in properties(start):
                if field == 'name':
                    result = raw[:left] + json.dumps(new_name, ensure_ascii=False) + raw[right:]
                    original[local_id]['name'] = new_name
                    if parse_json(result) != original:
                        raise RepairError('JSON name substitution changed unexpected data.')
                    return result, original
    raise RepairError('Cannot locate selected name value.')

def db_uri(path, mode='ro'):
    if not path.is_file():
        raise RepairError(f'Missing database: {path}')
    return path.resolve().as_uri() + '?mode=' + mode


@contextmanager
def attached(home, writable=False):
    backend, renderer = home / BACKEND, home / RENDERER
    mode = 'rw' if writable else 'ro'
    if backend.resolve() == renderer.resolve() or (backend.exists() and renderer.exists() and os.path.samefile(backend, renderer)):
        raise RepairError('The two database paths refer to the same file.')
    with closing(sqlite3.connect(db_uri(backend, mode), uri=True, timeout=3, isolation_level=None)) as db:
        db.execute('PRAGMA foreign_keys=ON')
        db.execute('ATTACH DATABASE ? AS renderer', (db_uri(renderer, mode),))
        if not writable:
            db.execute('PRAGMA query_only=ON')
        yield db


def check_schema(db, writable=False):
    for schema, table, required in [('main', 'projects', {'id', 'name'}),
                                    ('renderer', 'settings', {'scope', 'key', 'value'})]:
        rows = db.execute(f"SELECT type, sql FROM {schema}.sqlite_master WHERE name=?", (table,)).fetchall()
        if len(rows) != 1 or rows[0][0] != 'table' or not rows[0][1] or rows[0][1].upper().startswith('CREATE VIRTUAL TABLE'):
            raise RepairError(f'Unsupported schema: {schema}.{table}')
        columns = {r[1] for r in db.execute(f'PRAGMA {schema}.table_info({table})')}
        if not required <= columns:
            raise RepairError(f'Missing expected columns: {schema}.{table}')
        if writable and db.execute(f"SELECT 1 FROM {schema}.sqlite_master WHERE type='trigger' AND tbl_name=?", (table,)).fetchone():
            raise RepairError(f'Trigger on {schema}.{table}; write refused.')
        if writable and db.execute(f'PRAGMA {schema}.quick_check').fetchall() != [('ok',)]:
            raise RepairError(f'Database integrity check failed: {schema}')


@dataclass
class Snapshot:
    backend: dict
    raw: str
    local: dict
    undo_source: Optional[Path] = None


def snapshot(db, writable=False):
    check_schema(db, writable)
    rows = db.execute('SELECT id, name FROM main.projects ORDER BY id').fetchall()
    if any(not isinstance(i, str) or not i or not isinstance(n, str) for i, n in rows) or len(dict(rows)) != len(rows):
        raise RepairError('Invalid or duplicate backend project IDs/names.')
    values = db.execute('SELECT value FROM renderer.settings WHERE scope=? AND key=?', ('global', 'local-projects')).fetchall()
    if len(values) != 1 or not isinstance(values[0][0], str):
        raise RepairError('Expected exactly one text local-projects setting.')
    raw = values[0][0]
    local = parse_json(raw)
    if not isinstance(local, dict):
        raise RepairError('Unsupported local-projects format.')
    for key, item in local.items():
        if not isinstance(item, dict) or item.get('id') != key or not isinstance(item.get('name'), str):
            raise RepairError('Unsupported local project identity or name.')
        roots = item.get('rootPaths')
        if not isinstance(roots, list) or not all(isinstance(p, str) for p in roots):
            raise RepairError('Unsupported local project rootPaths.')
    return Snapshot(dict(rows), raw, local)


def inspect(home):
    with attached(home) as db:
        db.execute('BEGIN')
        return snapshot(db)


def pair(snap, backend_id, local_id):
    if backend_id not in snap.backend or local_id not in snap.local:
        raise RepairError('Selected ID no longer exists.')
    return snap.backend[backend_id], snap.local[local_id]['name']


def validate_name(name):
    if not isinstance(name, str) or not name.strip() or len(name) > 120 or any(ord(c) < 32 or ord(c) == 127 for c in name):
        raise RepairError('Name must contain 1–120 characters with no control characters.')
    return name


def backup_database(source, dest):
    start = time.monotonic()
    def progress(status, remaining, total):
        if time.monotonic() - start > 60:
            raise RepairError('Backup exceeded 60 seconds; stopped before changing names.')
    with closing(sqlite3.connect(db_uri(source), uri=True, timeout=3)) as src, closing(sqlite3.connect(str(dest), timeout=3)) as dst:
        src.backup(dst, pages=128, progress=progress, sleep=0.05)
        if dst.execute('PRAGMA quick_check').fetchall() != [('ok',)]:
            raise RepairError('Backup integrity check failed.')
    # The backup can inherit WAL mode. Verify it can be read independently.
    with closing(sqlite3.connect(db_uri(dest), uri=True)) as db:
        if db.execute('PRAGMA quick_check').fetchall() != [('ok',)]:
            raise RepairError('Backup read-back failed.')


def apply_names(home, expected, backend_id, local_id, new_backend, new_local):
    if expected.undo_source is None:
        validate_name(new_backend)
        validate_name(new_local)
    else:
        # Only the exact pair from the verified backup may bypass new-name rules.
        _, bi, li, before = undo_plan(home, expected.undo_source)
        if (backend_id, local_id, new_backend, new_local) != (bi, li, *before):
            raise RepairError('Undo targets or names differ from the backup.')
    old = pair(expected, backend_id, local_id)
    if old == (new_backend, new_local):
        return None
    # Both databases are locked before creating backups or checking the final snapshot.
    with attached(home, writable=True) as db:
        db.execute('BEGIN IMMEDIATE')
        try:
            current = snapshot(db, writable=True)
            if current.backend != expected.backend or current.raw != expected.raw:
                raise RepairError('Data changed after preview; restart inspection.')
            backup_dir = Path(tempfile.mkdtemp(prefix='project-name-repair-', dir=str(home)))
            print(f'私人備份目錄：{backup_dir}')
            backup_database(home / BACKEND, backup_dir / BACKEND)
            backup_database(home / RENDERER, backup_dir / RENDERER)
            saved = inspect(backup_dir)
            if saved.backend != current.backend or saved.raw != current.raw:
                raise RepairError('Backup does not match the locked snapshot.')
            manifest = {'version': VERSION, 'backend_id': backend_id, 'local_id': local_id,
                        'before': list(old), 'after': [new_backend, new_local]}
            (backup_dir / 'repair.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding='utf-8')
            # Compare-and-swap the full old JSON, not just the selected name.
            payload, updated = replace_name(current.raw, local_id, new_local)
            expected_backend = dict(current.backend)
            expected_backend[backend_id] = new_backend
            changes = db.total_changes
            a = db.execute('UPDATE main.projects SET name=? WHERE id=? AND name=?', (new_backend, backend_id, old[0])).rowcount
            b = db.execute('UPDATE renderer.settings SET value=? WHERE scope=? AND key=? AND value=?', (payload, 'global', 'local-projects', current.raw)).rowcount
            if (a, b) != (1, 1) or db.total_changes - changes != 2:
                raise RepairError('Unexpected write count; rollback.')
            result = snapshot(db, writable=True)
            if result.backend != expected_backend or result.raw != payload or result.local != updated:
                raise RepairError('Verification before commit failed; rollback.')
            db.execute('COMMIT')
        except BaseException:
            if db.in_transaction:
                db.execute('ROLLBACK')
            raise
    after = inspect(home)
    if after.backend != expected_backend or after.raw != payload or after.local != updated:
        raise RepairError(f'Post-commit verification failed. Stop and retain backups: {backup_dir}')
    return backup_dir


def undo_plan(home, directory):
    if directory.resolve().parent != home.resolve():
        raise RepairError('Select a repair backup inside the same Codex data directory.')
    manifest = parse_json((directory / 'repair.json').read_text(encoding='utf-8'))
    if not isinstance(manifest, dict) or manifest.get('version') not in ('0.1.0', VERSION):
        raise RepairError('Unsupported repair manifest.')
    bi, li = manifest['backend_id'], manifest['local_id']
    saved, current = inspect(directory), inspect(home)
    before = pair(saved, bi, li)
    if list(before) != manifest['before'] or list(pair(current, bi, li)) != manifest['after']:
        raise RepairError('Names do not match the original repair; automatic undo refused.')
    # Compare identity metadata, including cloud association, without displaying it.
    old_identity = dict(saved.local[li]); old_identity.pop('name')
    new_identity = dict(current.local[li]); new_identity.pop('name')
    if old_identity != new_identity:
        raise RepairError('Selected local project metadata changed; undo refused.')
    current.undo_source = directory
    return current, bi, li, before


def show(snap):
    print('\n後端專案（ID／名稱）：')
    backend_ids = list(snap.backend)
    for n, i in enumerate(backend_ids, 1):
        print(f'  {n}. {i!r}  {snap.backend[i]!r}')
    print('\n桌面專案（ID／名稱／工作目錄）：')
    local_ids = sorted(snap.local)
    for n, i in enumerate(local_ids, 1):
        item = snap.local[i]
        print(f'  {n}. {i!r}  {item["name"]!r}  {item["rootPaths"]!r}')
        print('     雲端專案關聯：' + ('有' if item.get('chatGptBacking') else '無或未記錄'))
    return backend_ids, local_ids


def select(ids, prompt):
    answer = input(prompt).strip()
    if not answer:
        return None
    if not answer.isascii() or not answer.isdecimal() or not 1 <= int(answer) <= len(ids):
        raise RepairError('Invalid selection.')
    return ids[int(answer) - 1]


def main():
    parser = argparse.ArgumentParser(description='Codex project display-name repair (local metadata only).')
    parser.add_argument('--codex-home', type=Path, default=Path(os.environ.get('CODEX_HOME') or Path.home() / '.codex'))
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--list', action='store_true', help='Read-only project inventory.')
    mode.add_argument('--undo', type=Path, metavar='BACKUP_DIRECTORY', help='Restore only the two previous names after checking a repair backup.')
    args = parser.parse_args()
    home = args.codex_home.expanduser().resolve()
    print(f'Codex 專案名稱修復工具 v{VERSION}\n資料目錄：{home}')
    print('寫入前請完全關閉 Codex／ChatGPT 桌面程式、相關 CLI，並暫停資料夾同步。')
    if args.undo:
        snap, bi, li, names = undo_plan(home, args.undo.expanduser().resolve())
    else:
        snap = inspect(home)
        backend_ids, local_ids = show(snap)
        if args.list or not backend_ids or not local_ids:
            return 0
        li = select(local_ids, '\n選擇桌面專案編號（Enter 結束）： ')
        if li is None:
            return 0
        bi = select(backend_ids, '選擇已核對的對應後端專案編號（Enter 結束）： ')
        if bi is None:
            return 0
        name = input('新顯示名稱（Enter 結束）： ').strip()
        if not name:
            return 0
        validate_name(name)
        names = (name, name)
    old = pair(snap, bi, li)
    print(f'後端：{bi!r}  {old[0]!r} -> {names[0]!r}')
    print(f'桌面：{li!r}  {old[1]!r} -> {names[1]!r}')
    print(f'工作目錄：{snap.local[li]["rootPaths"]!r}')
    if old == names:
        print('名稱已正確，無須修改。'); return 0
    print('請核對兩筆紀錄屬於同一個本機專案；ID 不同或名稱相同都不足以單獨證明配對。')
    print('若無法確定配對，請結束。寫入範圍僅限名稱，保留帳號關聯、路徑及對話。')
    if input('確認已關閉程式、暫停同步、核對配對並授權備份與修改？輸入 APPLY： ').strip() != 'APPLY':
        print('已取消，未修改名稱。'); return 0
    backup_dir = apply_names(home, snap, bi, li, *names)
    print(f'兩份資料庫名稱均已讀回確認。私人備份：{backup_dir}')
    print('重新啟動 Codex，核對顯示名稱與原有對話；請保留備份。')
    return 0


if __name__ == '__main__':
    try:
        sys.exit(main())
    except (RepairError, sqlite3.Error, OSError, ValueError, KeyError, TypeError, EOFError, KeyboardInterrupt) as exc:
        print(f'\n已停止：{exc}', file=sys.stderr)
        if sys.stdin.isatty():
            try:
                input('按 Enter 結束...')
            except (EOFError, KeyboardInterrupt):
                pass
        sys.exit(1)
