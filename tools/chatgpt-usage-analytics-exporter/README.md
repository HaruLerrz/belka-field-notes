# ChatGPT Usage Analytics Exporter

這是一支 Firefox／Tampermonkey Userscript，可從 ChatGPT Usage Analytics 匯出每日用量、Token、分類統計與目前的額度窗口，產生 JSON 或 CSV，方便在本機整理資料。

## Purpose

《萬安出口》的 AI 協作開發產生了用量管理需求，希望能把每日計量與分類資訊保存下來，進一步分析不同工作階段的資源消耗。因此製作這支從 ChatGPT 用量頁面擷取資料的工具。

需求設定與實際測試由我執行，程式撰寫、資料結構排查與修正則使用 AI 協助。v1.1.0 已在 Firefox 成功匯出；v1.2.0 新增歷史日期查詢，並於 2026-12-17 取得超過原本 45 天範圍的資料。v1.3.0 新增私人原始 JSON 與欄位診斷，方便查核來源實際提供的欄位與時間語意。目前取得的資料仍不足以精確拆分 High／Ultra 的消耗。

## Files

* [`chatgpt-usage-analytics-exporter.user.js`](chatgpt-usage-analytics-exporter.user.js)：v1.3.3 原始碼。
* [`VALIDATION.md`](VALIDATION.md)：各版本實測結果、資料語意與已知限制。
* [`test.js`](test.js)、[`test-dom.js`](test-dom.js)、[`test-raw.js`](test-raw.js)：Node.js 合成 API、面板互動及原始回應測試。

## Installation and Export

1. 在 Firefox 安裝並啟用 Tampermonkey。
2. 首次安裝可新建 Userscript，貼入本資料夾的 `.user.js` 內容並儲存，或使用 Tampermonkey 匯入檔案。已有舊版時，直接在原腳本編輯器全文替換並儲存，以免新增同名腳本；確認只有最新版啟用。
3. 開啟 [ChatGPT Usage Analytics](https://chatgpt.com/settings/usage?tab=analytics) 頁面並重新整理。
4. 在左下角選擇最近 45 天、自訂日期範圍或全部可查歷史，再點擊「全分類 JSON」或「分類明細 CSV」。自訂日期包含起訖兩日，可使用「取消」中止查詢。

預設查詢最近 45 天；自訂日期預填同一區間。v1.2.0 將日期範圍拆成最多 30 天的區段，合併時依日期去重、記錄衝突並過濾界外資料。v1.3.1 對非模型的長區間 400 每來源至多一次單日探測及一次縮半，避免遞迴擴張。

「全部可查歷史」自 2022-11-30 起掃描至當日，查詢次數較多。實際可取得的日期與欄位取決於帳戶及 API 回傳結果。CSV 使用長格式，每列記錄一項來源、分類與指標數值；兩個按鈕會分別取得各自的資料快照。

## Private Raw Export and Field Diagnostics

選擇日期範圍後，點擊「原始 JSON（私人）」並確認隱私警告。此模式沿用一般匯出的同源 GET 請求，保存每次回應的 HTTP 狀態、請求範圍、未篩選 JSON（`body`）及有效 JSON 的原始文字（`body_json_text`）。原始文字可保留數字字面值及重複鍵；非 JSON 回應僅記錄狀態。中止或收集失敗時會嘗試保留已取得的部分回應。

完成後可點擊「欄位診斷 JSON」，從同一次匯出產生固定欄位名稱、類型、出現次數、空值／陣列統計、HTTP 狀態及日期覆蓋摘要，無須重新查詢。診斷檔不包含原始欄位值或任意原始鍵路徑，分享前仍應檢查。原始檔的 `field_audit` 提供較完整的候選欄位路徑及回應索引；`filtered_report` 則保留同一次查詢的普通報告。

候選欄位搜尋採名稱比對，需依原始值及時間語意驗證。`quota_snapshot.scope = current_snapshot_only` 明確標示目前方案與額度快照，`reset_at` 可能是下一次重設時間。歷史方案、升級及重設事件是否存在仍待實機查核。私人原始匯出保存的資料較多，建議先以較短日期範圍測試。

## Data and Interpretation

* `daily_usage`：每日彙總計量，包含 Credits、回合數及可取得的 Token 指標。
* `daily_model_tokens`：模型層 Token 明細；本次測試對應端點回傳 HTTP 400，因此為空陣列。
* `daily_category_shares`：來自 `units=percent` 的分類圖表數值，其中名為 `credits` 的欄位也應按照圖表比例理解，不適合與每日絕對 Credits 相加。
* `daily_plugin_activity`、`daily_skill_activity`：相關端點的回傳資料，可能只有日期或空陣列。
* `requested_range`：實際查詢起日、排他結束日、天數與查詢模式。
* `quota_windows`、`quota_snapshot`：匯出當下的額度窗口及經欄位篩選的方案、額度資訊快照。歷史方案及歷史重設事件目前未取得。
* `diagnostics`：各來源的成功、失敗、未查詢區段、缺少日期、重複及衝突紀錄，以及資料列數截斷狀態。缺少當日紀錄時保留缺口。

目前成功回傳的資料無法可靠辨識 `reasoning_effort=high/ultra`。詳細的欄位限制與驗證結果見 [VALIDATION.md](VALIDATION.md)。

## Validation

v1.1.0（2026-11-04）：Firefox／Tampermonkey 實測成功，JSON 與 CSV 共 **1,414 筆分類資料**一致。

v1.2.0（2026-12-17）：開發版實測查詢 2026-10-01 至 2026-11-30，取得 32 天每日用量與 61 天分類比例資料，JSON 與 CSV 各 2,785 列；模型 Token 細項端點仍回傳 HTTP 400。正式入庫版已將日期選擇通用化並通過本機合成測試，尚未重新進行真實瀏覽器匯出。詳見 [VALIDATION.md](VALIDATION.md)。

v1.3.0（2026-12-17）：本機語法、既有合成 API 測試、面板模擬及新增原始回應測試通過；12:44 於 Firefox／Tampermonkey 取得實際欄位診斷，確認歷史日期覆蓋及當前快照的欄位界線；私人原始檔完整內容留在本機，未獨立檢查。詳見 [VALIDATION.md](VALIDATION.md)。

可在本資料夾使用 Node.js 執行 `node --check chatgpt-usage-analytics-exporter.user.js`、`node test.js`、`node test-dom.js` 與 `node test-raw.js`，離線檢查程式及模擬操作。

## v1.3.1 — 模型 Token HTTP 400 證據與相容性

本版以 repo main `7e26eede09af43f0780604816e368eaa165fabb3` 的 v1.3.0 為基礎。HTTP 400 不是「端點不支援」的證明。模型端點首次以既有參數查詢一天；僅當錯誤本文明示 `group_by` 為未知／不受接受參數時，允許相同日期、相同端點再查一次，唯一變更為移除該參數。單日探測最多兩個請求，無自動重試。成功且日期範圍相同可重用回應；模型分段 400/403 停止該來源，401/429 中止整體查詢。不發現或猜測其他端點，不變更帳號或工作區。

* `diagnostics.request_diagnostics`：每次請求的階段、HTTP 狀態、許可參數、經固定模板處理的錯誤代碼／訊息與回應結構統計。未知代碼／自由文字遮罩；完整錯誤僅在私人原始檔保留。
* `source_coverage.model_token_details.probe_results`、`source_status`、`confirmed_unsupported`：區分未確認的探測失敗、權限拒絕、API 明示不支援（限此次請求／帳戶語境）、模型 Token 明細候選已觀察、成功但無法確認明細、成功但無區間紀錄。
* `failed_segments`、`unattempted_segments`、`empty_segments`、`no_in_range_segments` 各自列出。即使成功，缺少紀錄仍不代表零用量。模型 Token 證據只辨認同一明細物件內的模型維度及數字 Token 指標；新的未知結構須人工核對私人原始 JSON，比例不能當作 Token。
* 欄位診斷增加模型、推理強度、速度、共享用量／額度、Token 等候選欄位的存在及型別。只做欄位稽核，不將候選名稱解讀為已驗證的新制度欄位；額度快照仍是當前狀態。普通 JSON、CSV 欄位與既有私人匯出介面保留，CSV 格式未改。

### 本機先檢查既有私人檔，無需再次查詢

ZIP 解壓後，在工具資料夾執行（Node.js 18 以上）：

```sh
node inspect-evidence.js "既有_PRIVATE_RAW.json" "prior-evidence.json"
```

只需回傳檢查過的 `prior-evidence.json`。工具離線執行、不讀登入資料、不傳送請求。若錯誤訊息已遮罩，可在本機開啟原始 JSON，搜尋端點與 HTTP 400；人工提供已移除帳號 ID、工作區 ID、識別碼、認證資訊、URL 內敏感值的錯誤代碼和訊息。不要直接提供原始檔。

### 官方頁面 Network 證據（Firefox，已登入本機）

1. 暫停 Tampermonkey 此腳本，開啟 ChatGPT 用量分析頁面；F12 → Network，清空既有紀錄、重新整理。若有模型／推理強度／日期選單，操作一次官方選單。再於 Codex 官方 Analytics 頁面重複。不要改送請求、不要複製為 cURL。
2. 篩選 `usage`／`analytics`，觀察官方頁面實際出現的請求方法、端點、日期與分類參數、狀態，以及 Response 中 data／error 結構；將兩頁各自另存 HAR（如可選，含 Response）。HAR 可能含 Cookie 或登入憑證，只留本機。
3. 分別執行 `node inspect-evidence.js "chatgpt.har" "chatgpt-evidence.json"`、`node inspect-evidence.js "codex.har" "codex-evidence.json"`。可回傳兩份經檢查的 evidence JSON，而不是 HAR。若有未知端點被遮罩，人工只提供已確認不含識別碼的固定路徑與非敏感參數名稱、資料欄位名稱；切勿提供 Headers、Cookie、Authorization、原始 HAR 或帳號識別資訊。
4. 啟用最新版；自訂 2026-10-01 至 2026-11-30，點「原始 JSON（私人）」後點「欄位診斷 JSON」。只回傳檢查後的 FIELD_DIAGNOSTIC JSON。若出現模型明細，另核對原始資料的日期、筆數、計量單位與普通匯出是否一致。若官方無該端點，僅代表本次操作未觀察到，不能推定平台永遠不提供。

新增 `node test-compat.js` 驗證相容性與隱私過濾；前述舊版回歸測試仍適用。2026-12-18 16:29 的 v1.3.1 實際回應經使用者提供去識別錯誤本文後確認為 `No active workspace found for the current account.`。v1.3.3 會保留此固定訊息、將來源標示為 `workspace_unavailable_current_account`，並停止該來源後續查詢；其他來源照常處理。此為當次帳戶／端點的工作區限制，不能據以判定整個平台不支援模型明細，也不能推定所有個人帳戶的行為。官方頁面替代來源仍待合法 Network 證據確認。v1.3.2 已簡化最近 45 天選項文字。

## Privacy and Maintenance

腳本在使用者點擊匯出按鈕後，透過目前登入的 ChatGPT 頁面存取同源 API，一般 JSON／CSV 使用欄位允許清單與敏感欄位名稱排除規則整理資料。先前受檢的一般匯出未發現對話內容、登入憑證或個人帳號識別欄位。

**私人原始 JSON 可能包含帳戶識別資訊或其他敏感內容，請僅在本機保存，勿直接分享或提交 Git。** 此模式不記錄 HTTP 授權標頭、Cookie 或 bootstrap，也不將資料傳往其他網站。若需要協助分析，優先使用經檢查的欄位診斷摘要或已遮蔽敏感資訊的相關摘錄。

匯出檔包含使用時間與計量紀錄，應視為個人資料妥善保存，公開前也應檢查檔案內容。程式依賴 ChatGPT 網頁使用的非公開 API，網站改版可能影響相容性。

## References

* [ChatGPT Usage Analytics](https://chatgpt.com/settings/usage?tab=analytics)
* [Wangnov/codex-meter](https://github.com/Wangnov/codex-meter)：用量分類與 API 資料語意的參考專案。

## Navigation

* [返回 Tools Index](../)
* [返回 Selected Works](../../profile/works.md)
* [返回根 README](../../README.md)
