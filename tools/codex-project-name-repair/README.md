# Codex Project Name Repair

Windows 上的 Codex 本機專案顯示名稱修復工具（v0.1.1，2026-12-18）。使用 Python 標準函式庫，依本案已確認的雙 SQLite 結構，提供唯讀盤點、指定配對、備份、改名與名稱復原。

**適用情境：** Codex 桌面版無法透過正常介面儲存專案名稱，且已確認本機資料庫符合本文的結構。正常的改名操作請優先使用官方介面。

## Files

- [`codex_project_name_repair.py`](codex_project_name_repair.py)：通用修復工具。
- [`test_repair.py`](test_repair.py)：使用臨時 SQLite 資料庫的離線測試，不接觸真實 Codex 資料。
- [原始故障排除案例](../../case-notes/codex-windows-cross-account-project-rename.md)：2026-12-17 的實機修復背景與證據。

## Requirements and Scope

- Windows、Python 3.8+（無須安裝第三方套件）；已驗證 Python 3.13 環境及 3.8 語法相容性。
- 預設讀取 `CODEX_HOME` 環境變數；未設定時使用使用者家目錄的 `.codex`。可用 `--codex-home` 明確指定。
- 資料目錄必須包含 `state_5.sqlite`（`projects.id`、`projects.name`）與 `.codex-global-state.sqlite`（`settings` 的 `global`／`local-projects` JSON 物件）。其他 schema 可能不相容。
- 寫入前完整關閉 Codex、ChatGPT 桌面程式及可能寫入的 CLI，暫停資料夾同步。工具不會自動關閉程序。

## Usage

工具處理兩份資料庫中的名稱紀錄。資料位置及對應關係見[雙 SQLite 結構圖](../../case-notes/codex-windows-cross-account-project-rename.md#2-確定修復的最小範圍)。

### 1. 唯讀盤點

在包含腳本的資料夾開啟 PowerShell：

```powershell
py -3 .\codex_project_name_repair.py --list
```

工具會分別列出後端與桌面專案的 ID、名稱，以及桌面專案的工作目錄和雲端關聯是否存在。ID 不一定相同；同名也可能屬於不同專案。先確認兩筆紀錄確實代表同一個本機專案。若無法可靠配對，停在盤點即可。

### 2. 修改名稱

關閉相關程式並暫停同步後執行：

```powershell
py -3 .\codex_project_name_repair.py
```

依序選擇桌面紀錄編號、已核對的後端紀錄編號、輸入新名稱。確認預覽的 ID、工作目錄與兩筆舊名稱，輸入 `APPLY` 才會備份並寫入；其他輸入取消。完成後重啟 Codex，核對名稱及原有對話。

自訂資料目錄可加上 `--codex-home`，例如 `--codex-home 'D:\CodexData'`。

### 3. 復原先前名稱

每次實際寫入前，工具會在 Codex 資料目錄建立唯一的 `project-name-repair-*` 私人備份資料夾，內含兩份 SQLite 與 `repair.json`（此次改名的兩筆 ID 及前後名稱）。若需復原，先關閉程式並暫停同步，再以本次備份的完整路徑執行：

```powershell
py -3 .\codex_project_name_repair.py --undo '<本次備份資料夾完整路徑>'
```

工具比對原備份、目前名稱、桌面專案身分欄位；符合條件才提供復原預覽。確認後輸入 `APPLY`，會再次備份，並只復原原先的兩個名稱，即使它們原本不同。其他專案後續的修改仍保留。

v0.1.1 可沿用 v0.1.0 的備份。新名稱需為 1 至 120 個字元，不能全為空白或含控制字元。經備份核對的原名可照原樣復原，不受新名稱規則限制。

若交易中斷、雲端覆寫或資料變動導致復原條件不符合，請停止寫入並保留兩份備份，先執行唯讀盤點確認狀態。避免直接用舊資料庫覆蓋後續工作，或自行刪除 WAL／SHM 檔案。

## Safety and Limitations

工具不需要帳密、網路或額外套件。選擇與預覽階段使用 SQLite `mode=ro` 和 `query_only`；SQLite 在特定 WAL 狀態下仍可能建立輔助檔案。寫入階段會取得兩份資料庫的寫入鎖，重新比對預覽內容、執行一致性備份與 `quick_check`。以條件式 SQL 更新兩列，驗證寫入數量及新狀態後提交，再重新讀取確認。若資料結構不符、目標表有觸發器、資料在預覽後改變或備份失敗，會停止。

工具僅替換後端名稱及桌面 JSON 中目標 `name` 的文字範圍，保留原有 JSON 其他字元、工作目錄、帳號關聯和對話紀錄。使用者仍須負責核對配對；目前的後端查詢只有 ID 與名稱，沒有足夠資訊自動證明兩筆紀錄的關係。雲端權限與同步行為亦不在修復範圍內。

SQLite [ATTACH DATABASE](https://www.sqlite.org/lang_attach.html) 說明 WAL 模式下跨檔案交易的原子性限制。即使普通失敗能回滾，也不能保證斷電或系統崩潰時兩份檔案必定同步提交。備份包含實際帳戶資料，請保存在私人環境；如資料目錄由同步工具管理，須防止備份意外同步或公開。盤點結果也含本機 ID 和路徑，分享前請去識別。

## Validation

2026-12-17 在 Linux 容器使用 Python 3.13.5、SQLite 3.46.1 執行：

```powershell
py -3 -m unittest -v test_repair
```

容器實際命令為 `python -m unittest -v test_repair`，**20/20 通過**。測試覆蓋：唯讀盤點、正常寫入、取消、無變更、備份、JSON 精確替換（含高精度數字及跳脫字元）、保留其他設定和對話、schema／重複鍵／觸發器拒絕、過期預覽、備份失敗、資料庫鎖定、寫入失敗回滾、WAL 與未 checkpoint 的已提交資料、名稱復原及復原衝突。另以 Python AST 的 3.8 語法模式解析兩份 Python 檔。

2026-12-18，v0.1.1 在 Linux、Python 3.12.16 的合成 SQLite 測試中 **25/25 通過**，新增舊版備份復原、長名稱、空白及控制字元原名的完整復原，以及過期預覽、備份變更與目標違規拒絕。回歸測試使用臨時資料庫。

## Navigation

* [返回 Tools Index](../)
* [查看原始故障排除案例](../../case-notes/codex-windows-cross-account-project-rename.md)
* [返回根 README](../../README.md)
