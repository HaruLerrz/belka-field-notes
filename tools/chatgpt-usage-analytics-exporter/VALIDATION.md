# Validation and Known Limitations

v1.1.0 驗證日期：2026-11-04（Asia/Taipei）

## Confirmed Results

* 使用者在 Firefox／Tampermonkey 成功以 v1.1.0 匯出 JSON 與 CSV。
* 離線檢查確認 JSON 可解析，CSV **1,414 筆資料**與 JSON `rows` 的 1,414 筆內容和數值一致。
* 六個資料來源中，`quota`、`counts`、`category_shares`、`plugin_activity`、`skill_activity` 成功取得；`model_token_details` 失敗。
* `truncated_rows=false`，本次未達 20,000 列的輸出上限。
* 本次受檢匯出資料未發現對話內容、access token 或個人帳號識別欄位。

## Known Limitations

1. **模型 Token 端點**：`model_token_details`（`/backend-api/wham/usage/daily-workspace-user-token-usage-breakdown`）回傳 HTTP 400，導致 `daily_model_tokens=[]`，其他成功來源仍可匯出。
2. **分類單位**：`daily_category_shares` 請求使用 `units=percent`，`models[].credits` 與 `attribution[].value` 表示圖表比例值，與 `daily_usage[].totals.credits` 的絕對計量單位不同。本次樣本呈現相對比例的特徵；若要比較實際 Credits，需使用對應的絕對計量來源。
3. **High／Ultra 拆分**：成功取得的欄位包含 `model` 與 `speed`，未取得可確認推理強度的 `reasoning_effort`，目前無法精確拆分 High／Ultra 消耗。
4. **日期邊界**：`daily_category_shares` 曾回傳排他上界當日的零值紀錄，後續需補上日期範圍過濾。
5. **Plugin／Skill 統計**：本次 `daily_plugin_activity` 主要只有日期，`daily_skill_activity=[]`；資料不足以推定實際活動次數。
6. **計量回填**：本次樣本出現有 Credits／Token 而 `turns=0` 的日期；各指標可能具有不同的更新時點或資料語意。
7. **模型層 Credits**：樣本中的 `daily_usage.models[].credits` 為 0，即使當日 `totals.credits` 有值。應先確認來源欄位語意，再用於模型成本分配。

## v1.2.0 — 歷史查詢驗證

驗證日期：2026-12-17（Asia/Taipei）。基準 commit：`0375a473b175808792637fa20bdfd3cc92258b1c`。

原版的 `DAYS = 45` 決定查詢範圍。v1.2.0 新增自訂日期及分段查詢、日期邊界過濾、合併去重、衝突與來源缺口診斷，以及目前方案與額度的安全欄位快照。

### 實際匯出結果

使用者提供 v1.2.0 開發版於 2026-12-17 11:56 匯出的 JSON 與 CSV。要求範圍為 2026-10-01 至 2026-11-30（61 天，排他上界 12-01），每個每日來源分為三段。

| 來源 | 成功區段 | 有紀錄日期數 | 結果 |
| --- | ---: | ---: | --- |
| `counts` | 3 | 32 | 最早 10-25、最晚 11-30，29 天缺少紀錄 |
| `category_shares` | 3 | 61 | 完整日期覆蓋；比例值仍須按來源單位解讀 |
| `plugin_activity` | 3 | 26 | 11-01 至 11-29 的部分日期 |
| `skill_activity` | 3 | 0 | 成功回傳空資料 |
| `model_token_details` | 0 | 0 | 單日探測 HTTP 400，停止後續查詢 |
| `quota` | 即時快照 | — | 取得當前方案及額度窗口 |

- 歷史查詢確實取得超出原 45 天範圍的用量紀錄。缺少日期的實際活動狀態仍未知。
- JSON 與 CSV 各 2,785 列；逐列比對五個分類欄位完全相同。2,740 列數值完全相同，45 列有浮點末位差異，最大絕對差約 `1.82e-12`，全部符合 `rel_tol=1e-12, abs_tol=1e-12` 的比較容差。兩檔為分別匯出的快照，差異原因未獨立確認。
- 四個成功的每日來源共過濾 6 筆界外紀錄；未見日期重複或衝突。`partial_data=true`、`truncated_rows=false`。
- 本次僅取得匯出時的方案與額度快照，沒有歷史訂閱方案、升級或重設事件可供核對。

### 正式入庫版的本機驗證

日期模式統一為最近 45 天、自訂日期及全部可查歷史；自訂欄位預填最近 45 天。查詢及匯出核心沿用開發版。Node.js v22.16.0 於本機執行語法檢查、`test.js`（10 組合成情境，另檢查預設日期）及 `test-dom.js`（三種日期選項、預設值、手動輸入及匯出流程），均通過。合成 JSON／CSV 另逐列比對。

正式入庫版尚未重新進行真實 Firefox／Tampermonkey 測試。全部歷史掃描的實際保留年限、大量請求行為及模型 Token 細項仍待驗證。

## v1.3.0 — 原始回應保存與欄位診斷

驗證日期：2026-12-17（Asia/Taipei）。基準 commit：`3c1daf0bc897c7692a6420dfeb1b312dbac00b16`。以 GitHub 已入庫並核對 Git blob 的正式 v1.2.0 檔案為本機基準，保留其通用日期模式、預填日期與既有回歸測試。v1.3.0 新增原始回應保存、欄位稽核、獨立診斷摘要，以及當前額度快照的 scope 標記。

### 本機驗證

Linux 容器、Node.js v22.16.0，執行：

* `node --check chatgpt-usage-analytics-exporter.user.js`：語法檢查通過。
* `node test.js`：既有 10 組合成 API 情境通過，含最近 45 天、自訂 61 天、分段降級、日期缺口、合併衝突及 JSON／CSV 相容性。
* `node test-dom.js`：通用日期選項及預填日期、普通 JSON、原始匯出確認取消、確認後匯出、欄位診斷解鎖與免重新查詢的模擬操作通過。
* `node test-raw.js`：未篩選 JSON 與原始文字、未知欄位、超出 JavaScript 安全整數的數字字面值、錯誤 JSON、部分失敗保存、欄位候選、當前快照隔離、一般報告篩選及診斷摘要測試通過。

### 資料與隱私界線

原始模式沿用既有同源請求，保存回應而不保存 HTTP 標頭、Cookie 或 bootstrap。原始 JSON 本身可能包含敏感資訊，應留在本機；診斷摘要使用固定欄位名稱及統計，不包含原始欄位值或任意原始鍵路徑。名稱比對的候選結果需進一步查核，不能直接推定歷史訂閱方案或重設事件存在。

### 真實欄位診斷（2026-12-17 12:44）

使用者安裝 v1.3.0 後提供 `ChatGPT_Usage_FIELD_DIAGNOSTIC_2026-12-17_12-44-14.json`，自訂範圍為 2026-10-01 至 2026-11-30。檢查結果如下：

* 14 次實際請求，13 次 HTTP 200、1 次 HTTP 400；`collection_status=completed_with_partial_data`。
* `counts` 三段成功，32 天有紀錄（10-25 至 11-30）；`category_shares` 三段成功，61 天完整覆蓋；Plugin 26 天，Skill 成功回傳空資料。模型 Token 細項單日探測 HTTP 400。其餘區段未繼續請求。
* 明確的已知方案及額度窗口、重設時間等欄位來自 `current_snapshot_endpoint`；歷史日期查詢未取得可確認的歷史方案及額度重設事件。診斷自身標記 `historical_subscription_status`、`historical_quota_status` 為 `unverified`。
* v1.3.0 的實際欄位診斷已完成；原始私人 JSON 的內容完整性、瀏覽器視覺及大量歷史回應的記憶體需求仍未獨立驗證。原始帳戶資料留在本機。

用量彙總及方案規劃的應用見[大型 AI 專案的額度規劃](../../case-notes/ai-collaboration/ai-project-usage-planning.md)。

## Future Work

* 進一步確認分類比例的分母與模型層 Credits 語意，並在輸出中明確標示來源單位。
* 待來源提供可驗證的推理強度資料後，再評估 High／Ultra 分類。
* 持續驗證不同帳戶、日期範圍與 API 變動下的行為。

驗證依據為使用者於 2026-11-04 與 2026-12-17 匯出的實際檔案，以及 v1.2.0、v1.3.0 的合成測試。公開 repo 僅保留檢查結果，原始帳戶用量資料留在本機。

## Navigation

* [返回工具 README](README.md)
* [返回 Tools Index](../)
* [返回 Selected Works](../../profile/works.md)
* [返回根 README](../../README.md)
