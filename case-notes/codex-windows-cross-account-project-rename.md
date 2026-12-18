# Codex Windows 專案改名失敗：雙 SQLite 的排查與修復

案例日期：2026-12-17（台灣時間）｜Windows／Codex 桌面版／本機資料持久化

## Background

一個長期在 Windows 本機以 Codex 開發的專案，最初由 ChatGPT 帳號 A 建立，後來改用帳號 B 持續開發。原本只存在於本機的專案，後來出現在 A 帳號的 ChatGPT 網頁版。使用者回想，自己曾不慎在 Codex 桌面版開啟一次雲端 Codex 對話，隨後將該對話刪除，推測網頁專案可能是在這次操作後出現的。網頁專案沒有原本的本機 Codex 對話，符合本機與雲端對話分開保存的預期。

後來，B 帳號的桌面版仍保有本機專案及既有對話，但嘗試改名時顯示「無法儲存專案」；在 A 帳號的網頁版改名後，B 帳號的桌面名稱也沒有同步更新。

排查因此從介面操作延伸到本機專案中繼資料與雲端關聯。

## Investigation

### 1. 找出兩份實際使用的資料來源

早期嘗試集中在 `.codex-global-state.json`，但改動未解決問題。使用者提出資料可能另存 SQLite 的假說，並在 Windows PowerShell 5.1 以 Python 標準函式庫 `sqlite3` 唯讀查詢。

| 來源 | 當日觀察 |
| --- | --- |
| `state_5.sqlite` | `projects` 資料表有四筆專案紀錄。 |
| `.codex-global-state.sqlite` | `settings` 中的 `local-projects` JSON 有四筆專案，與桌面清單數量一致。 |
| `.codex-global-state.json` | 當時只顯示問題專案，無法完整反映目前桌面清單。 |

兩個 SQLite 查詢分別為：

```sql
SELECT id, name FROM projects;
```

```sql
SELECT value FROM settings
WHERE scope = 'global' AND key = 'local-projects';
```

`local-projects` 是以本機專案 ID 為鍵的 JSON 物件。進一步查看目標物件，確認其中保有帳號 A 的雲端專案關聯。以下是經去識別的欄位結構：

```json
{
  "<local-project-id>": {
    "id": "<local-project-id>",
    "name": "<project-name>",
    "rootPaths": ["<workspace-path>"],
    "chatGptBacking": {
      "accountId": "<account-a-id>",
      "userId": "<user-a-id>",
      "projectId": "<web-project-id>"
    },
    "chatGptBackingCreation": {
      "accountId": "<account-a-id>",
      "userId": "<user-a-id>",
      "state": "requested"
    }
  }
}
```

這些欄位顯示本機專案仍保有帳號 A 的雲端關聯，為帳號 B 的改名故障提供了進一步排查的線索。

### 2. 確定修復的最小範圍

![同一個本機專案對應 state_5.sqlite 的 projects 資料列與 .codex-global-state.sqlite 的 local-projects JSON，兩個識別碼可以不同；僅修改兩處 name，保留工作目錄及雲端關聯。](assets/codex-project-name-repair/dual-sqlite-name-storage.svg)

兩份資料庫中，對應同一個專案的識別碼不同。只改後端資料庫的早期工具曾因舊名稱多一個空格而停止。最終改用已查明的兩個 ID 與工作目錄核對目標，將修復範圍縮小到兩個名稱值。

| 層次 | 修正位置 |
| --- | --- |
| 後端 | `state_5.sqlite` → `projects` → 指定 ID 的 `name` |
| 桌面 | `.codex-global-state.sqlite` → `settings(global, local-projects)` → 指定本機 ID 的 `name` |

專案 ID、工作目錄、雲端帳號關聯及對話資料均維持在原有位置。修復只需要使兩個名稱一致，因此沒有必要遷移對話或改寫帳號歸屬。

## Repair and Outcome

最後使用 AI 協助撰寫的 Python 工具完成修復：

1. 依兩個已核對的 ID、來源工作目錄及雲端關聯結構，確認唯一目標。
2. 關閉桌面程式，透過 SQLite Backup API 分別備份兩份資料庫，執行 `PRAGMA quick_check`。
3. 使用 `ATTACH DATABASE`、`BEGIN IMMEDIATE` 及限定條件的 `UPDATE`，將兩個名稱更新為指定值。
4. 提交後重新查詢兩份資料庫，確認名稱一致，再重新開啟 Codex 檢查。

使用者於當日回報「成功了」，確認本機改名目標達成。原始工具更新兩個名稱值，其中桌面 JSON 採整份重新序列化；後續通用版將此步驟改為精確替換目標名稱。

## From One-off Repair to a Reusable Tool

個案工具將兩個 ID、來源資料夾名稱與舊名稱固定在原始碼中。這能鎖定當時的目標，其他人則需要先核對自己的兩筆紀錄。後續整理出 [Codex Project Name Repair](../tools/codex-project-name-repair/) 通用初版，將調查和修復流程轉成可重複使用的操作：

- 唯讀列出兩份專案清單，讓使用者確認對應關係；缺乏足夠資訊時可以直接退出。
- 在確認寫入後鎖定資料庫，重新比對預覽快照，建立並核對兩份 SQLite 備份。
- 對桌面 JSON 只替換目標 `name` 的文字範圍，保留其他欄位與原始格式。
- 交易內驗證、提交後讀回，以及符合條件時只復原先前的兩個名稱。

通用初版已通過 20 項合成資料測試。由於 SQLite 在 WAL 模式下無法保證跨資料庫檔案的整組交易原子性，雙份備份仍是必要步驟。適用資料結構、操作限制及驗證狀態統一記載於工具的 README。

## References and Navigation

- [通用工具、操作說明與測試紀錄](../tools/codex-project-name-repair/)
- [SQLite Online Backup API](https://www.sqlite.org/backup.html)
- [SQLite ATTACH DATABASE](https://www.sqlite.org/lang_attach.html)
- [返回 Case Notes](README.md)
- [返回根 README](../README.md)
