# ChatGPT Usage Analytics Exporter

這是一支 Firefox／Tampermonkey Userscript，透過 ChatGPT 網頁使用的非公開 API 匯出每日用量、Token、分類統計與當前額度快照，產生 JSON 或 CSV，供本機整理與分析。

目前版本：**v1.3.5**。每日彙總與分類比例已有實際 Firefox 匯出紀錄；模型層 Token 曾因伺服器找不到目前帳戶的有效工作區而無法取得。v1.3.3 已透過離線重播驗證此錯誤的處理；v1.3.4 新增面板最小化；v1.3.5 修正診斷掃描與查詢中止後的區段紀錄。實際瀏覽器驗證進度及各版本證據見 [VALIDATION.md](VALIDATION.md)。

## Purpose

《萬安出口》的 AI 協作開發產生了用量管理需求，希望保存每日計量與分類資料，以分析不同工作階段的資源消耗。需求設定與實際測試由我執行，程式撰寫、資料結構排查與修正使用 AI 協助。相關應用見[大型 AI 專案的額度規劃](../../case-notes/ai-collaboration/ai-project-usage-planning.md)。

## Installation and Export

1. 在 Firefox 安裝並啟用 Tampermonkey。
2. 首次安裝可新建 Userscript，貼入 [`chatgpt-usage-analytics-exporter.user.js`](chatgpt-usage-analytics-exporter.user.js) 的完整內容並儲存，或使用 Tampermonkey 匯入檔案。更新時直接在原腳本編輯器全文替換，確認只有最新版啟用。
3. 開啟 [ChatGPT Usage Analytics](https://chatgpt.com/settings/usage?tab=analytics) 並重新整理。
4. 在左下角選擇「最近 45 天」、「自訂日期範圍」或「全部可查歷史」，再點擊「全分類 JSON」或「分類明細 CSV」。預設為最近 45 天，自訂日期包含起訖兩日；可使用「取消」中止查詢。
5. 點擊面板右上角「−」，將左下角面板收為「+」按鈕；再次點擊即可還原。查詢中收合會顯示「讀取中」。收合不影響正在執行的請求、已選日期或匯出結果；讀取中仍可展開取消。頁面重新整理後預設展開。

「全部可查歷史」從 2022-11-30 起查詢至當日，僅代表請求範圍，實際歷史保留期間取決於來源。每次最多 3,001 天，以最多 30 天為一段查詢；全歷史模式需要較多請求，建議依需求縮小範圍。

JSON 保留各來源及診斷結構；CSV 為長格式，每列記錄一項來源、分類及指標數值。兩種格式分別點擊時會重新查詢，可能取得不同時間的資料快照。需要核對缺口及錯誤時，優先閱讀 JSON 的 `diagnostics`。

## Data and Interpretation

| 欄位 | 內容與使用界線 |
| --- | --- |
| `daily_usage` | 每日彙總計量，包含 Credits、回合數及可取得的 Token 指標。 |
| `daily_model_tokens` | 模型層 Token 明細；可用性取決於該帳戶及來源端點。空陣列可能來自查詢失敗，需核對來源診斷。 |
| `daily_category_shares` | 使用 `units=percent` 的分類圖表資料；其中的 `credits` 亦按圖表比例解讀。 |
| `daily_plugin_activity`、`daily_skill_activity` | 相關來源回傳的資料，可能只有日期或空陣列，未必提供足以統計活動次數的欄位。 |
| `requested_range` | 查詢起日、排他結束日、天數及模式。 |
| `quota_windows`、`quota_snapshot` | 查詢當下可取得的額度窗口、方案及相關安全欄位，`scope = current_snapshot_only`。 |
| `diagnostics` | 來源狀態、請求結果、日期覆蓋、未查詢區段、重複／衝突及長格式列數上限。 |

### 已知限制

* 缺少日期或欄位、空資料及查詢失敗都需保留為未知；`partial_data=false` 亦不保證每一天、每個指標都有紀錄，應另核對 `source_coverage`。同來源的同日多筆資料會按日期去重，若內容衝突，保留首筆並記錄衝突；新資料結構宜用私人原始回應確認。
* 分類圖表比例與每日絕對 Credits 的單位不同；Credits 計量也無法直接換算成帳單金額或額度扣除比例。目前取得的欄位不足以可靠拆分模型、推理強度（例如歷史用語 High／Ultra）與逐次消耗的關係。
* 當前額度快照不能用來回推歷史方案、升級、重設事件或五小時／每週窗口。每日彙總也無法重建來源未提供的歷史窗口。
* 長格式數值列最多 500,000 筆；達上限時檢查 `truncated_rows`，必要時分段匯出。一般報告僅保留允許欄位，完整欄位結構與原始數字字面值的查核使用私人原始模式。回應結構診斷限制走訪 50,000 個物件／陣列；`scan_truncated=true` 表示結構掃描達上限，與長格式資料列上限分開判讀。
* 本工具依賴 ChatGPT 網頁的非公開 API，帳戶條件、欄位、日期覆蓋與請求行為可能改變。已驗證的範圍與尚未確認的事項見 [VALIDATION.md](VALIDATION.md)。

### 模型 Token 端點回傳 HTTP 400

2026-12-18 的 v1.3.1 實際請求回傳：

```json
{"detail":"No active workspace found for the current account."}
```

v1.3.3 將此固定訊息標記為 `workspace_unavailable_current_account`，保留 HTTP 狀態及安全訊息，停止模型端點的後續分段查詢；其他來源照常處理。此證據只確認該次請求的工作區限制，無法單憑它確定訂閱方案、工作區條件或平台整體的支援情形。未取得的模型明細不可當作零 Token。

帳戶或工作區條件改變後，若要確認模型 Token 來源是否恢復，可選擇自訂日期（例如起訖皆為今天），執行一次「全分類 JSON」，檢查 `diagnostics.source_coverage.model_token_details` 的 `source_status`、`probe_results` 與 `model_token_evidence`。若狀態仍為 `workspace_unavailable_current_account`，代表此次仍有工作區限制；若為 `model_token_records_observed`，則核對明細的模型與 Token 指標。HTTP 200 但沒有可確認的明細仍不足以建立模型消耗統計。

模型端點的其他 HTTP 400 若無明確診斷，仍保留為未確認的探測失敗；只有伺服器明示拒絕 `group_by` 時，模型端點才會以相同日期、移除該參數再試一次。單日探測最多兩次請求；辨識到上述工作區錯誤時不進行相容性變體。非模型來源遇到長區段 HTTP 400 時，每個來源至多進行一次單日探測及一次縮半流程，避免無限拆分。HTTP 401／429 中止整體查詢；每日來源遇到 HTTP 403 時停止該來源。本工具不發現或猜測其他端點，也不變更帳戶或工作區。

## Private Raw Export and Field Diagnostics

需要查核新欄位、來源錯誤或資料語意時，可選擇日期範圍，點擊「原始 JSON（私人）」並確認隱私警告。此模式沿用一般匯出的同源 GET 請求，保存每次回應的 HTTP 狀態、請求範圍、未篩選 JSON（`body`）、有效 JSON 原始文字（`body_json_text`）。原始文字可保留數字字面值及重複鍵；非 JSON 回應僅記錄狀態。中止或收集失敗時會嘗試保留已取得的部分回應與區段紀錄；未產生完整報告時，`exported_date_count_verified` 為 `null`，完整報告則核對實際匯出的日期數與來源覆蓋紀錄。原始回應較大，建議先使用短日期範圍。

完成後點擊「欄位診斷 JSON」，從同一次匯出產生固定候選欄位名稱、類型、出現次數、空值／陣列統計、HTTP 狀態及日期覆蓋摘要，無須重新查詢。診斷檔不包含任意原始欄位值或鍵路徑，分享前仍應檢查。私人原始檔的 `field_audit` 提供較完整的候選欄位路徑與回應索引；完整收集時 `filtered_report` 保留同一次查詢的一般報告。

候選欄位採名稱比對；發現候選名稱後仍需核對數值、資料結構及時間語意。`diagnostics.request_diagnostics` 與 `source_coverage` 可用來區分探測失敗、來源拒絕、明示不支援、成功但無法確認模型 Token、區間缺少紀錄等情形。只有伺服器明示不支援時才會標示 `confirmed_unsupported`，且限於該次請求語境。

### 離線證據檢查

先檢查既有私人檔，不必重新查詢。在工具資料夾使用 Node.js 18 以上執行：

```sh
node inspect-evidence.js "existing_PRIVATE_RAW.json" "prior-evidence.json"
```

工具離線執行、不讀登入資料、不發送請求；可檢查輸出後分享 evidence JSON。若錯誤訊息已遮罩，先在本機查閱原始回應，僅提供已去除帳號／工作區 ID、其他識別碼、認證資訊及敏感參數值的錯誤摘錄。

### 官方頁面的 Network 查核（選用）

當帳戶／工作區條件改變、出現新錯誤、新資料結構或有替代來源的具體線索時，可透過 Firefox DevTools 確認官方頁面實際發出的請求。已確認的工作區 HTTP 400 不必為了驗證相同錯誤反覆查詢。

1. 暫停此腳本，開啟 ChatGPT Usage Analytics；F12 → Network，清空紀錄並重新整理。若有相關日期／分類選單，可操作一次；有需要時於 Codex 官方用量分析頁面做相同觀察。
2. 篩選 `usage`／`analytics`，檢查官方請求的端點、參數、HTTP 狀態及 Response 結構。僅觀察官方頁面的正常操作，不自行改送請求或複製為 cURL。
3. 如需比較，可將 HAR（如可選，含 Response）留在本機，執行 `node inspect-evidence.js "network.har" "network-evidence.json"`。離線檢查工具僅處理 ChatGPT 同源的用量相關請求；僅分享檢查過的 evidence JSON。未知端點被遮罩時，只摘錄已確認無識別資訊的固定路徑及參數／欄位名稱。
4. 若取得新的模型明細，使用最小必要日期範圍，核對原始資料、日期、計量單位、筆數及一般匯出的一致性。未觀察到某個端點，只能描述這次官方頁面的操作結果。

## Privacy and Maintenance

腳本僅在使用者點擊匯出後，透過目前登入的 ChatGPT 頁面存取同源 API；一般 JSON／CSV 使用欄位允許清單及敏感欄位名稱排除規則。先前受檢的一般匯出未發現對話內容、登入憑證或個人帳號識別欄位。

**私人原始 JSON 與 HAR 可能包含帳戶識別資訊、認證資料或其他敏感內容，請僅在本機保存，勿直接分享或提交 Git。** 腳本的原始模式不記錄 HTTP 授權標頭、Cookie 或 bootstrap，也不將資料傳往其他網站；HAR 由瀏覽器另行取得，可能含有上述資訊。一般匯出同樣含個人用量紀錄，公開前應檢查檔案內容。

## Files and Validation

* [`chatgpt-usage-analytics-exporter.user.js`](chatgpt-usage-analytics-exporter.user.js)：v1.3.5 Userscript。
* [`inspect-evidence.js`](inspect-evidence.js)：離線檢查私人 JSON／HAR，產生經欄位過濾的證據摘要。
* [`test.js`](test.js)、[`test-dom.js`](test-dom.js)、[`test-raw.js`](test-raw.js)、[`test-compat.js`](test-compat.js)：合成 API、面板、原始回應、相容性及隱私回歸測試。
* [`VALIDATION.md`](VALIDATION.md)：各版本的實測、離線驗證與已知限制。

在本資料夾使用 Node.js 執行以下離線測試：

```sh
node --check chatgpt-usage-analytics-exporter.user.js
node --check inspect-evidence.js
node test.js
node test-dom.js
node test-raw.js
node test-compat.js
```

## References

* [ChatGPT Usage Analytics](https://chatgpt.com/settings/usage?tab=analytics)
* [Wangnov/codex-meter](https://github.com/Wangnov/codex-meter)：用量分類與 API 資料語意的參考專案。

## Navigation

* [返回 Tools Index](../)
* [返回 Selected Works](../../profile/works.md)
* [返回根 README](../../README.md)
