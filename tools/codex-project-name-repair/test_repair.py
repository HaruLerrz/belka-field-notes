import contextlib
import io
from pathlib import Path
import sqlite3
import tempfile
import unittest
from unittest.mock import patch
import codex_project_name_repair as r


class RepairTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.home = Path(self.temp.name)
        self.raw = '{ "local-a": {"id":"local-a", "name": "Old desktop", "rootPaths":["C:/demo/a"], "chatGptBacking":{"projectId":"example"}, "precision":1234567890.1234567890123456789}, "local-b": {"id":"local-b","name":"Other","rootPaths":["C:/demo/b"]}}'
        with contextlib.closing(sqlite3.connect(str(self.home / r.BACKEND))) as db:
            db.executescript("CREATE TABLE projects(id TEXT PRIMARY KEY,name TEXT, extra TEXT); INSERT INTO projects VALUES('backend-a','Old backend','keep'),('backend-b','Other','keep2'); CREATE TABLE chats(body TEXT); INSERT INTO chats VALUES('untouched');")
            db.commit()
        with contextlib.closing(sqlite3.connect(str(self.home / r.RENDERER))) as db:
            db.execute('CREATE TABLE settings(scope TEXT,key TEXT,value TEXT)')
            db.executemany('INSERT INTO settings VALUES(?,?,?)',[('global','local-projects',self.raw),('global','other','untouched')]);db.commit()
    def apply(self, name='新名稱「測試」'):
        return r.apply_names(self.home,r.inspect(self.home),'backend-a','local-a',name,name)
    def sql(self, file, query, params=()):
        with contextlib.closing(sqlite3.connect(str(self.home/file))) as db:
            rows=db.execute(query,params).fetchall();db.commit();return rows
    def test_inspect_readonly(self):
        before=[(self.home/f).read_bytes() for f in (r.BACKEND,r.RENDERER)]
        self.assertEqual(r.pair(r.inspect(self.home),'backend-a','local-a'),('Old backend','Old desktop'))
        self.assertEqual(before,[(self.home/f).read_bytes() for f in (r.BACKEND,r.RENDERER)])
    def test_apply_and_backup(self):
        backup=self.apply();self.assertEqual(r.inspect(backup).raw,self.raw)
        after=r.inspect(self.home);self.assertEqual(after.raw,self.raw.replace('"Old desktop"','"新名稱「測試」"'))
        self.assertEqual(after.backend,{'backend-a':'新名稱「測試」','backend-b':'Other'})
        self.assertEqual(self.sql(r.BACKEND,'SELECT extra FROM projects ORDER BY id'),[('keep',),('keep2',)])
        self.assertEqual(self.sql(r.BACKEND,'SELECT body FROM chats'),[('untouched',)])
        self.assertEqual(self.sql(r.RENDERER,"SELECT value FROM settings WHERE key='other'"),[('untouched',)])
    def test_undo_keeps_unrelated_changes(self):
        backup=self.apply();self.sql(r.BACKEND,"UPDATE projects SET name='Later' WHERE id='backend-b'")
        snap,bi,li,names=r.undo_plan(self.home,backup);r.apply_names(self.home,snap,bi,li,*names)
        self.assertEqual(r.inspect(self.home).raw,self.raw);self.assertEqual(r.inspect(self.home).backend['backend-b'],'Later')
    def test_cli_undo_long_names_from_v010(self):
        self.sql(r.BACKEND, "UPDATE projects SET name=? WHERE id='backend-a'", ('舊'*121,))
        raw = self.raw.replace('Old desktop', '桌面'*110)
        self.sql(r.RENDERER, "UPDATE settings SET value=? WHERE key='local-projects'", (raw,))
        original = r.inspect(self.home)
        with patch.object(r, 'VERSION', '0.1.0'):
            backup = self.apply('新'*120)
        with patch('sys.argv', ['repair', '--codex-home', str(self.home), '--undo', str(backup)]), \
                patch('builtins.input', return_value='APPLY'), contextlib.redirect_stdout(io.StringIO()):
            self.assertEqual(r.main(), 0)
        self.assertEqual(r.inspect(self.home), original)
        self.assertEqual(len(list(self.home.glob('project-name-repair-*'))), 2)
    def test_undo_blank_and_control_names(self):
        self.sql(r.BACKEND, "UPDATE projects SET name='' WHERE id='backend-a'")
        raw = self.raw.replace('Old desktop', r' \t\n')
        self.sql(r.RENDERER, "UPDATE settings SET value=? WHERE key='local-projects'", (raw,))
        backup = self.apply('New')
        snap, bi, li, names = r.undo_plan(self.home, backup)
        with self.assertRaises(r.RepairError):
            r.apply_names(self.home, r.inspect(self.home), bi, li, *names)
        redo = r.apply_names(self.home, snap, bi, li, *names)
        self.assertEqual(r.pair(r.inspect(self.home), bi, li), ('', ' \t\n'))
        self.assertEqual(r.pair(r.inspect(redo), bi, li), ('New', 'New'))
    def test_undo_cannot_change_targets_or_names(self):
        backup = self.apply('New')
        snap, bi, li, names = r.undo_plan(self.home, backup)
        with self.assertRaises(r.RepairError):
            r.apply_names(self.home, snap, 'backend-b', li, *names)
        with self.assertRaises(r.RepairError):
            r.apply_names(self.home, snap, bi, li, 'Other', names[1])
        self.assertEqual(r.pair(r.inspect(self.home), bi, li), ('New', 'New'))
        self.assertEqual(len(list(self.home.glob('project-name-repair-*'))), 1)
    def test_undo_stale_preview(self):
        backup = self.apply('New')
        snap, bi, li, names = r.undo_plan(self.home, backup)
        self.sql(r.BACKEND, "UPDATE projects SET name='Later' WHERE id='backend-b'")
        with self.assertRaises(r.RepairError):
            r.apply_names(self.home, snap, bi, li, *names)
        self.assertEqual(r.pair(r.inspect(self.home), bi, li), ('New', 'New'))
    def test_undo_rechecks_backup_after_preview(self):
        backup = self.apply('New')
        snap, bi, li, names = r.undo_plan(self.home, backup)
        manifest = backup / 'repair.json'
        text = manifest.read_text(encoding='utf-8')
        manifest.write_text(text.replace('Old desktop', 'Changed'), encoding='utf-8')
        with self.assertRaises(r.RepairError):
            r.apply_names(self.home, snap, bi, li, *names)
        self.assertEqual(r.pair(r.inspect(self.home), bi, li), ('New', 'New'))
        self.assertEqual(len(list(self.home.glob('project-name-repair-*'))), 1)
    def test_stale_snapshot(self):
        snap=r.inspect(self.home);self.sql(r.RENDERER,"UPDATE settings SET value=? WHERE key='local-projects'",(self.raw+' ',))
        with self.assertRaises(r.RepairError):r.apply_names(self.home,snap,'backend-a','local-a','New','New')
        self.assertEqual(r.inspect(self.home).backend['backend-a'],'Old backend')
    def test_duplicate_json_key(self):
        self.sql(r.RENDERER,"UPDATE settings SET value=? WHERE key='local-projects'",('{"x":{},"x":{}}',))
        with self.assertRaises(r.RepairError):r.inspect(self.home)
    def test_missing_schema(self):
        self.sql(r.BACKEND,'DROP TABLE projects')
        with self.assertRaises(r.RepairError):r.inspect(self.home)
    def test_trigger_refusal(self):
        self.sql(r.BACKEND,'CREATE TRIGGER change_chat AFTER UPDATE ON projects BEGIN UPDATE chats SET body="changed"; END')
        with self.assertRaises(r.RepairError):self.apply()
        self.assertEqual(self.sql(r.BACKEND,'SELECT body FROM chats'),[('untouched',)])
    def test_failed_backup_no_write(self):
        with patch.object(r,'backup_database',side_effect=r.RepairError('failed')):
            with self.assertRaises(r.RepairError):self.apply()
        self.assertEqual(r.inspect(self.home).raw,self.raw);self.assertEqual(r.inspect(self.home).backend['backend-a'],'Old backend')
    def test_invalid_name(self):
        for name in ('','   ','\n','x\x00','x\x7f','x'*121):
            with self.assertRaises(r.RepairError):self.apply(name)
    def test_wal(self):
        for file in (r.BACKEND,r.RENDERER):self.sql(file,'PRAGMA journal_mode=WAL')
        backup=self.apply('New');self.assertEqual(r.inspect(backup).raw,self.raw);self.assertEqual(r.inspect(self.home).backend['backend-a'],'New')
    def test_undo_conflict(self):
        backup=self.apply();self.sql(r.BACKEND,"UPDATE projects SET name='Later' WHERE id='backend-a'")
        with self.assertRaises(r.RepairError):r.undo_plan(self.home,backup)
    def test_noop(self):
        snap=r.inspect(self.home);self.assertIsNone(r.apply_names(self.home,snap,'backend-a','local-a','Old backend','Old desktop'))
        self.assertEqual(len(list(self.home.glob('project-name-repair-*'))),0)
    def test_cancel_cli(self):
        with patch('sys.argv',['repair','--codex-home',str(self.home)]),patch('builtins.input',side_effect=['1','1','New','NO']),contextlib.redirect_stdout(io.StringIO()):
            self.assertEqual(r.main(),0)
        self.assertEqual(r.inspect(self.home).raw,self.raw)
    def test_rollback_after_first_update(self):
        self.sql(r.RENDERER,'CREATE UNIQUE INDEX unique_value ON settings(value)')
        payload,_=r.replace_name(self.raw,'local-a','New')
        self.sql(r.RENDERER,"UPDATE settings SET value=? WHERE key='other'",(payload,))
        with self.assertRaises(sqlite3.IntegrityError):self.apply('New')
        self.assertEqual(r.inspect(self.home).backend['backend-a'],'Old backend')
        self.assertEqual(r.inspect(self.home).raw,self.raw)
    def test_lock_contention(self):
        with contextlib.closing(sqlite3.connect(str(self.home/r.BACKEND))) as db:
            db.execute('BEGIN IMMEDIATE')
            with self.assertRaises(sqlite3.OperationalError):self.apply()
            db.rollback()
        self.assertEqual(r.inspect(self.home).raw,self.raw)

    def test_cli_list(self):
        before=r.inspect(self.home)
        with patch('sys.argv',['repair','--codex-home',str(self.home),'--list']),patch('builtins.input',side_effect=AssertionError('unexpected prompt')),contextlib.redirect_stdout(io.StringIO()):
            self.assertEqual(r.main(),0)
        self.assertEqual(r.inspect(self.home),before)
    def test_cli_apply(self):
        with patch('sys.argv',['repair','--codex-home',str(self.home)]),patch('builtins.input',side_effect=['1','1','New','APPLY']),contextlib.redirect_stdout(io.StringIO()):
            self.assertEqual(r.main(),0)
        self.assertEqual(r.pair(r.inspect(self.home),'backend-a','local-a'),('New','New'))
    def test_undo_changed_identity(self):
        backup=self.apply('New')
        raw=r.inspect(self.home).raw.replace('C:/demo/a','C:/demo/changed')
        self.sql(r.RENDERER,"UPDATE settings SET value=? WHERE key='local-projects'",(raw,))
        with self.assertRaises(r.RepairError):r.undo_plan(self.home,backup)
    def test_escaped_keys_and_names(self):
        raw='{ "\\u0061" : {"id":"a", "na\\u006de":"old", "rootPaths":[], "other":"old"}}'
        result,_=r.replace_name(raw,'a','quoted "name" \\ test')
        self.assertEqual(r.parse_json(result)['a']['name'],'quoted "name" \\ test')
        self.assertTrue(result.endswith('"rootPaths":[], "other":"old"}}'))
    def test_wal_pending_frames(self):
        with contextlib.closing(sqlite3.connect(str(self.home/r.BACKEND))) as db:
            db.execute('PRAGMA journal_mode=WAL');db.execute('PRAGMA wal_autocheckpoint=0')
            db.execute("UPDATE chats SET body='committed in WAL'");db.commit()
            self.assertTrue((self.home/(r.BACKEND+'-wal')).exists())
            backup=self.apply('New')
            with contextlib.closing(sqlite3.connect(str(backup/r.BACKEND))) as saved:
                self.assertEqual(saved.execute('SELECT body FROM chats').fetchone(),('committed in WAL',))

if __name__ == '__main__': unittest.main()
