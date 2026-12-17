# ChatGPT Usage Analytics Exporter

這是一支 Firefox／Tampermonkey Userscript，可從 ChatGPT Usage Analytics 匯出每日用量、Token、分類統計與目前的額度窗口，產生 JSON 或 CSV，方便在本機整理資料。

## Purpose

《萬安出口》的 AI 協作開發產生了用量管理需求，希望能把每日計量與分類資訊保存下來，進一步分析不同工作階段的資源消耗。因此製作這支從 ChatGPT 用量頁面擷取資料的工具。

需求設定與實際測試由我執行，程式撰寫、資料結構排查與修正則使用 AI 協助。v1.1.0 已在 Firefox 成功匯出；v1.2.0 新增歷史日期查詢，並於 2026-12-17 取得超過原本 45 天範圍的資料。目前取得的資料仍不足以精確拆分 High／Ultra 的消耗。

## Files

* [`chatgpt-usage-analytics-exporter.user.js`](chatgpt-usage-analytics-exporter.user.js)：v1.2.0 原始碼。
* [`VALIDATION.md`](VALIDATION.md)：各版本實測結果、資料語意與已知限制。
* [`test.js`](test.js)、[`test-dom.js`](test-dom.js)：Node.js 合成 API 與面板互動測試。

## Installation and Export

1. 在 Firefox 安裝並啟用 Tampermonkey。
2. 新建 Userscript，貼入本資料夾的 `.user.js` 內容並儲存，或直接使用 Tampermonkey 匯入檔案。
3. 開啟 [ChatGPT Usage Analytics](https://chatgpt.com/settings/usage?tab=analytics) 頁面並重新整理。
4. 在左下角選擇最近 45 天、自訂日期範圍或全部可查歷史，再點擊「全分類 JSON」或「分類明細 CSV」。自訂日期包含起訖兩日，可使用「取消」中止查詢。

預設查詢最近 45 天；自訂日期預填同一區間。v1.2.0 將日期範圍拆成最多 30 天的區段，合併時依日期去重、記錄衝突並過濾界外資料。部分長區間遭拒時會嘗試縮小範圍。

「全部可查歷史」自 2022-11-30 起掃描至當日，查詢次數較多。實際可取得的日期與欄位取決於帳戶及 API 回傳結果。CSV 使用長格式，每列記錄一項來源、分類與指標數值；兩個按鈕會分別取得各自的資料快照。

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

可在本資料夾使用 Node.js 執行 `node --check chatgpt-usage-analytics-exporter.user.js`、`node test.js` 與 `node test-dom.js`，離線檢查程式及模擬操作。

## Privacy and Maintenance

腳本在使用者點擊匯出按鈕後，透過目前登入的 ChatGPT 頁面存取同源 API，並使用欄位允許清單與敏感欄位名稱排除規則整理資料。本次測試輸出未發現對話內容、登入憑證或個人帳號識別欄位。

匯出檔包含使用時間與計量紀錄，應視為個人資料妥善保存，公開前也應檢查檔案內容。程式依賴 ChatGPT 網頁使用的非公開 API，網站改版可能影響相容性。

## References

* [ChatGPT Usage Analytics](https://chatgpt.com/settings/usage?tab=analytics)
* [Wangnov/codex-meter](https://github.com/Wangnov/codex-meter)：用量分類與 API 資料語意的參考專案。

## Navigation

* [返回 Tools Index](../)
* [返回 Selected Works](../../profile/works.md)
* [返回根 README](../../README.md)
