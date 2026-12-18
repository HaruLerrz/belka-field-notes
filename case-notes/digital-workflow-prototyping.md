# Digital Workflow Prototyping

本頁整理我如何使用 AI 輔助程式撰寫、流程拆解與快速原型開發，處理實際工作或裝置使用中遇到的問題。

這些案例多半起於具體限制：重複性操作太多、現有介面不符合需求、裝置功能失效、模型輸出不穩定，或多人使用後出現原先沒有預期的錯誤。接下來再把問題拆成可驗證的步驟，使用 AI 協助產生初版程式，自己進行測試、修正、補充條件，最後整理成可重複操作的工具與文件。

## Working Method

這類實作大致遵循以下流程：

```text
發現實際問題
        ↓
確認使用情境、限制與預期結果
        ↓
將問題拆成可測試的小步驟
        ↓
使用 AI 協助建立初版程式或修改方案
        ↓
在實際環境中測試
        ↓
依錯誤訊息與使用結果修正
        ↓
補上例外處理、安裝流程與文件
        ↓
整理成可重複使用的工具或 workflow
```

---

## Selected Cases

### Systems and Workflow Projects

#### Endwalker / T7C Interactive Narrative Systems

說明文件：  
[Game / Interactive Narrative Projects](../projects/)

《犬伴求生：末日行者》與《七日終途 -The La7t Correction-》將 AI 文字生成接入 Node.js、狀態管理、API 與前端 UI。

實作內容包含：

* Node.js / Express 後端
* prompt loading 與 packaging
* `userId` 與 `lastStatus` 管理
* 模型輸出格式限制與解析
* 前端故事區與狀態區分離
* reset endpoint
* 互動紀錄 logging
* 背景音樂、狀態欄與 Enter 送出切換
* 虛擬主機部署與維護

這兩個專案的多項功能來自實際使用者回報。例如：

* 使用者未注意到背景音樂被瀏覽器阻擋，因此加入啟動提示。
* 有人不希望播放音樂，因此增加切換功能。
* 有人不想顯示狀態欄，因此將狀態欄改為可切換。
* Enter 送出曾因誤觸被取消，後來又因其他使用者偏好而改成選項。
* 模型回覆有延遲，因此加入新回覆紅點提示。
* 早期多人共用上下文造成角色設定污染，後續才逐步加入 `userId`、伺服器端狀態與 prompt 防污染處理。
* 近期 API 增加歷史訊息限制與 memory 開關後，再補入平台端 context control。

這些修改分別落在 UI、Node.js、prompt、API 與狀態管理層，依照問題實際發生的位置處理。

#### Issue Trace Public Prototype

說明文件：  
[Issue Trace Public Prototype](../projects/issue-trace-public-prototype/)

公開網站：  
[如果有這種議題追蹤器就好了](https://myth.haruz.art/)

這個專案整理公共議題查證與來源追蹤流程的 Web 原型，將 request-driven 投稿、來源搜尋、source map、AI 查證草稿、來源驗證、發布判斷與後台審核拆成可維護的模組。

實作重點包含：

* request-driven 投稿與狀態流轉。
* 外部預搜尋與多組 query 合併。
* 投稿 URL、系統搜尋來源與 AI 回傳來源的 source map。
* 來源數量、來源有效性與 verdict 的發布判斷。
* 搜尋服務 key pool 誤判修正，避免成功內容中的 `token` 字樣燒掉 key。
* 後台審核、重新調查、解除冷卻與 request 控制。
* DirectAdmin Node.js App 環境下的部署與保留資料夾規劃。

公開版本只保留架構文件、範例資料與安全化程式片段，不包含正式站 production code、資料庫、密鑰、完整後台路由或完整 prompt。

#### Belka 3D Showcase

說明文件：  
[Belka 3D Showcase](belka-3d-showcase.md)

公開網站：  
[3D Model Showcase](https://3d.haruz.art/)

這個案例起於我學習 Modly 時，想把匯出的 3D 模型放到可直接分享的網頁。展示站從一開始就是另外製作，沒有使用 Modly API 或特殊檔案格式；現行版本可處理一般 GLB、OBJ、STL 與 PLY。

網站由首頁、`works.json` 作品清單、共用 3D 檢視器，以及各作品的模型與原圖資料夾組成。訪客點進作品頁後才下載對應模型；旋轉、縮放、材質切換、輪廓與模型資訊都由瀏覽器處理，因此一般靜態網站主機就能部署，不需要 Node.js 背景程序、API 或資料庫。

作品數量增加後，原本的手動發布步驟另外整理成 Belka 3D Showcase Manager。管理工具在下方的 Media & Publishing 章節另行說明；完整 Case Note 則保留網站架構、部署、載入調整與錯誤排查的整體脈絡。

#### Enabling Hunyuan Texture Generation in Modly

說明文件：  
[Enabling Hunyuan Texture Generation in Modly](enabling-hunyuan-texture-generation-in-modly.md)

這個案例起於 Modly 安裝版的 Hunyuan3D Mini 介面沒有提供 Texture 選項，但擴充套件後端已包含 Hunyuan Paint 路徑。

實作與排查包含：

* 在 `manifest.json` 加入 `enable_texture` 參數。
* 補齊 xatlas、GLB 處理與建置相依項。
* 在 Windows 編譯 `custom_rasterizer` 與 `mesh_processor`。
* 以 `module.__file__` 檢查 runtime 匯入路徑，發現套件內相對匯入仍選到慢速 `mesh_processor.py` fallback。
* 將編譯後的 `mesh_processor` `.pyd` 放進實際 package 目錄，使貼圖補洞階段改用 C++ extension 並大幅縮短處理時間。
* 處理 Diffusers 自訂 pipeline 權限與 UNet 類別路徑不一致。
* 保留官方 `.bin` loader，撤回不相容的 safetensors 嘗試。
* 使用 CPU offload 讓 Hunyuan Paint 在 RTX 2080 8GB 環境完成輸出。
* 分辨 VAE fallback 與 Turbo timestep 警告，避免把非致命訊息誤判成生成失敗。

目前成果保留為版本特定的 Case Note，沒有重新散布第三方套件與模型權重。

#### Prompt Module Development

說明文件：  
[`prompting/README.md`](../prompting/README.md)

Prompting 相關實作同樣使用版本與補丁方式整理。

案例包括：

* 將新聞撰稿規格拆成可重複的工作 prompt
* 從 GPT 語言去魅對照表發展出語氣自我檢查模組
* 將大型 prompt 拆成基底模組與可選補丁
* 依公開測試修正模式選擇被覆蓋的問題
* 保留輸出 Demo，同時不公開完整京都腔與低溫剝皮 prompt

相關文件主要記錄任務邊界、載入順序、觸發條件、固定輸出格式、版本差異與實測後補丁。

### Web & Browser

#### ChatGPT Usage Analytics Exporter

路徑：  
[`tools/chatgpt-usage-analytics-exporter/`](../tools/chatgpt-usage-analytics-exporter/)

這個 Firefox／Tampermonkey Userscript 起於 AI 協作期間的用量管理需求，希望把 ChatGPT Usage Analytics 的每日計量、Token、分類統計與目前額度窗口匯出成 JSON 或 CSV，方便在本機保存與分析。

開發與驗證過程包含：

* 由使用者主動點擊後，透過已登入的 ChatGPT 網頁向同源 API 取得用量與分類資訊。
* 整合多個端點的回傳資料，輸出結構化 JSON 與長格式 CSV。
* 在 Firefox／Tampermonkey 實測匯出，離線交叉核對 JSON 與 CSV 共 1,414 筆分類資料。
* 以分段查詢取得超出原 45 天的歷史資料，處理日期邊界、去重及來源缺口。
* 比對欄位診斷與去識別錯誤原文，確認特定帳戶的模型 Token 請求因伺服器找不到有效工作區而回傳 HTTP 400；v1.3.3 透過離線重播驗證停止該來源、保留其餘資料的行為。
* 區分每日絕對 Credits 與 `units=percent` 分類圖表的相對數值，避免不同計量單位混用。
* 確認已取得的資料尚無法可靠拆分推理強度（如 High／Ultra）及模型層消耗；將當前額度快照與歷史計量分開解讀，保留未確認事項。

這個案例呈現非公開 API 的資料擷取、跨格式核對與資料語意驗證流程。需求設定、Firefox 實測與結果判斷由我負責；AI 協助程式撰寫、資料結構排查與修正。詳細實測紀錄見 [VALIDATION.md](../tools/chatgpt-usage-analytics-exporter/VALIDATION.md)。

#### ChatGPT Promo Cards Hider

路徑：  
[`tools/chatgpt-codex-promo-hider/`](../tools/chatgpt-codex-promo-hider/)

這個 userscript 用來處理 ChatGPT 回覆後動態插入的產品與功能提示卡。

開發過程包含：

* 初版依提示卡文字往上尋找容器，曾選到過大的上層元素並造成整頁空白。
* 加入 `html`、`body`、`main`、輸入區與 contenteditable 等危險容器排除。
* 改為選取最大的安全候選，解決只隱藏內層內容後留下空白外框的問題。
* 將 Codex、Pro、外掛程式資訊與 ChatGPT Work 整理成獨立 `PROMOS` 規則。
* v0.6.0 增加 composer-adjacent 結構 fallback，利用提示卡與輸入框的位置、水平重疊、尺寸、關閉控制、行動控制與促銷訊號辨識尚未收錄的新文案。
* 以 `data-belka-promo-reason` 區分 `text:<rule-name>` 與 `structure:composer-adjacent`，方便定位辨識方式。
* v0.6.1 加入對話及其上層容器排除、可見操作線索與父層內容核對，降低一般對話被誤藏的風險。

這個案例的重點逐漸從「補一條 selector 或文案」移到建立可維護的辨識策略：已知案例走明確規則，新案例則在嚴格安全條件下嘗試使用共通 UI 結構，同時保留可觀察的命中原因。

#### Google Search Result Count Restorer

路徑：  
[`tools/google-search-result-count-restorer/`](../tools/google-search-result-count-restorer/)

Google 將搜尋結果預估數量移入「工具」選單後，日常查詢需要額外展開選單才能查看。我希望將這項資訊恢復到搜尋結果上方，因此使用 AI 協助製作 Firefox／Tampermonkey Userscript，並在實際搜尋頁面反覆測試。

開發過程先處理結果數量重複顯示、顯示位置，以及有無 AI 摘要時的版面差異。後續發現工具選單仍殘留水平線與空白，便透過 Firefox DevTools 檢查 `#result-stats` 周邊 DOM，找到相鄰分隔元素的 `margin` 與 `border-top` 樣式。實際取消這兩項樣式後確認問題解決，再將修正整合至 v1.7。

2026-11-10 又發現部分 Google 搜尋頁面中，結果數量因負邊距向上位移，與搜尋導覽列重疊。v1.8.0 改以導覽列的實際下緣及至少 8px 的安全間距校正位置，並在視窗大小變動時重新計算。Firefox 當次實測未再觀察到重疊。

這個案例呈現了從使用需求、AI 輔助撰寫程式，到透過實際 DOM 與 CSS 檢查定位問題的過程。使用者負責功能需求、實機測試及結果判斷，AI 協助分析與修改程式。

#### Coursera Google Cloud Course Text Copier

路徑：  
[`tools/coursera-google-cloud-course-text-copier/`](../tools/coursera-google-cloud-course-text-copier/)

這個 Userscript 源自跨語言學習時的閱讀可及性需求：使用者需要將 Coursera 內嵌的 Google Cloud 英文教材交給翻譯工具理解，但文字分散於必須手動切換的字卡、輪播與摺疊內容中，難以一次取得完整文字，也打斷連續閱讀的節奏。

開發與排查過程包含：

* 區分 Firefox Browser Console、網頁 DevTools 與 iframe 的 JavaScript 執行環境。
* 確認未展開的教材卡片文字已預先載入 DOM。
* 使用 JavaScript DOM traversal 擷取文字並整理基本換行。
* 使用 `postMessage` 設計跨來源 iframe 的請求與結果傳遞。
* 加入訊息來源、request ID、複製狀態與逾時處理。
* 在真實教材頁面確認五項轉型驅動因素、六項 Google Cloud 優勢及逐字稿均被擷取。

2026-10-09 的真實教材頁面測試確認可擷取未展開的輪播文字與 Podcast Transcript；適用範圍及 iframe 操作方式見工具 README。

這個案例記錄了從翻譯與閱讀需求、瀏覽器環境排查、技術方案選擇，到 AI 輔助實作與人工驗證的過程。

#### Gmail Hide Report Spam Button

路徑：  
[`tools/gmail-hide-report-spam-button/`](../tools/gmail-hide-report-spam-button/)

這個 userscript 源自 Gmail 郵件整理過程中的誤觸問題。對於很少使用「回報垃圾郵件」功能的操作情境，工具會透過 CSS 隱藏對應按鈕，降低誤按後改變郵件分類的風險。

實作內容包含：

* 使用 userscript 管理工具載入程式
* 透過 `GM_addStyle` 注入 CSS
* 使用 Gmail 現行 DOM 屬性定位按鈕
* 限定 selector 只處理具有 `role="button"` 與 `act="9"` 的元素
* 保留停用 script 後恢復原始介面的方式
* 記錄 Gmail 改版可能造成 selector 失效的限制

這個案例的程式規模很小，但呈現了從日常操作問題出發，選擇符合需求規模的實作方式，而不必為單一介面調整建立完整瀏覽器擴充套件。

#### Threads Follow Guard

路徑：  
[`tools/threads-follow-guard/`](../tools/threads-follow-guard/)

這個 Userscript 源自 Threads 動態河道容易誤觸「追蹤」按鈕的問題，目標是為追蹤操作增加一道確認程序。

v0.1.0 採取攔截第一次點擊、顯示確認介面，再由 JavaScript 模擬點擊的設計。實際測試發現個人頁面可以正常追蹤，但動態河道在確認後未完成追蹤。

v0.2.0 改成保留第二次真實使用者操作：第一次攔截追蹤，確認間隔達 0.5 秒且未逾 8 秒時，將同一按鈕的第二次實體點擊交由 Threads 原本的事件處理流程。v0.2.1 將確認綁定原按鈕與手勢，並處理手勢取消。腳本另提供 Esc、點擊其他位置或逾時取消，以及隱藏控制和停用保護模式。

開發期間以模擬測試檢查事件攔截、連點、鍵盤、取消、逾時及模式切換。使用者於 Threads 實際操作 v0.2.0 後，回報目前未發現問題。這個案例記錄了依實機回饋修正事件處理假設的過程；需求、實測與結果判斷由我負責，AI 協助分析與修改程式。

#### Facebook Invite Helper

路徑：  
[`tools/facebook-invite-helper/`](../tools/facebook-invite-helper/)

這個 userscript 源自 Facebook 反應名單中反覆點擊「邀請」的操作需求，採用頁面 DOM 操作，不串接 Facebook 私有 API 或 GraphQL request。

開發與實測包含：

* 以批次上限與隨機延遲控制邀請節奏，並加入手動停止與已知限制訊息自停。
* 初版以畫面面積選擇主要 dialog，在貼文 modal 與反應名單 modal 同時存在時抓到錯誤容器；後續改成依實際「邀請／已邀請」按鈕數量評分 dialog。
* 邀請只處理目前已載入的按鈕，本身不自動捲動。
* UI 預設縮小，展開後可調整批次與延遲；完整停用仍交由 Tampermonkey 控制。
* 新增獨立「捲到底」功能，持續捲動反應名單並等待 Facebook 載入更多內容；連續多輪沒有新內容後才停止。
* 邀請與捲動功能互相排斥，避免兩種 DOM 操作同時改變名單狀態。

這個案例保留了「先從保守操作開始，再依真實頁面結構修正容器判斷」的過程。實際 bug 來自對 DOM 層級的錯誤假設，修正方向也因此集中在 dialog 選取，而沒有改動已驗證可用的點擊與節流流程。

#### Belka Firefox Add-on Order Helper

獨立 Repo：  
[HaruLerrz/belka-firefox-addon-order-helper](https://github.com/HaruLerrz/belka-firefox-addon-order-helper)

這是一組直接在 Firefox `about:addons` Web Console 執行的 console hack，用來調整擴充套件拼圖按鈕中的項目順序。

開發過程包含：

* 讀取既有 DOM 結構
* 尋找可重新排序的節點
* 將原始腳本改成繁體中文介面
* 增加拖曳／排序輔助
* 加入備份輸出
* 加入可貼入備份內容的還原介面
* 保留可直接在 console 執行的形式

此工具最後保留 console hack 形式，未包裝成完整擴充套件；需求只發生在特定頁面與操作情境中，較輕量的形式也較容易維護。

### Windows & Devices

#### MSI Claw RGB Slot GUI

路徑：  
[`tools/msi-claw-rgb-slot-gui/`](../tools/msi-claw-rgb-slot-gui/)

此工具源自 MSI Claw A1M 在特定控制器韌體版本下，Mystic Light 無法正常控制按鍵燈與燈環顏色的問題。

實作過程包含：

* 透過 `hidapitester.exe` 測試 HID payload
* 整理 slot 與實際燈區的對應
* 確認顏色 channel mapping
* 將測試結果包裝成 PowerShell GUI
* 加入亮度、Quick Fill、Save／Load preset 等功能
* 將第三方依賴改為獨立安裝流程
* 補上 PATH fallback、`.gitignore` 與 README

除了 GUI，這個案例也整理了硬體測試、協定推測、外部工具依賴與可重現的安裝流程。

#### MSI Claw Mode Switcher

路徑：  
[`tools/msi-claw-mode-switcher/`](../tools/msi-claw-mode-switcher/)

此工具源自 MSI Claw A1M 將傳統 Win32 小視窗或原本不支援最大化的視窗強制撐滿，以及修改裝置姿態後部分觸控操作失效的取捨問題。

實作與排查包含：

* 排除 Xbox Full Screen Experience、Windows Snap 與 PowerToys 等可能原因
* 透過 `Win + ↓` 確認視窗可由 Windows shell 配置狀態還原
* 實機驗證 `ConvertibilityEnabled = 0` 對視窗行為的影響
* 確認刪除覆蓋值後，Windows／MSI 會恢復裝置姿態自動判定
* 將目前狀態、登錄切換與 Explorer 重啟包裝成 PowerShell GUI
* 加入權限提升、錯誤訊息與 Debug 啟動流程
* 因 VBScript 引擎相容性問題移除 VBS 啟動器，改以 CMD 作為一般入口
* 向 Microsoft Feedback Hub 提交問題回報

這個案例保留兩種模式與各自副作用，重點在於將系統層問題拆成可驗證步驟，並把一次性的登錄操作整理成可逆、可讀取狀態的工具。

#### Animad WSA Fullscreen Helper

路徑：  
[`tools/animad-wsa-fullscreen/`](../tools/animad-wsa-fullscreen/)

此工具處理巴哈姆特動畫瘋 App 在 Windows Subsystem for Android 環境中的啟動與全螢幕流程。

原始問題需要依序處理多個步驟：

1. 啟動 WSA App
2. 等待視窗出現
3. 切換到正確前景視窗
4. 執行全螢幕操作
5. 處理啟動時間與視窗狀態差異

我先在 Windows 筆電上測試兩種前景切換情境。冷啟動期間繼續操作其他程式，觀察啟動器能否將前景交給動畫瘋並完成全螢幕切換；另一輪在動畫瘋取得前景後，刻意切換到其他程式，確認啟動器會在送出 F11 前偵測前景變更並停止操作。

換到 MSI Claw 後，動畫瘋首頁已經出現，啟動器卻仍回報找不到裝置。從診斷紀錄可以看到，ADB 連線重設後，指定的 WSA 裝置也從清單消失。修正後的兩次冷啟動都重現了這個情況，啟動器重新登記裝置，等動畫瘋就緒，再完成全螢幕切換。

### Media & Publishing

#### Belka 3D Showcase Manager

獨立 Repo：  
[HaruLerrz/belka-3d-showcase-manager](https://github.com/HaruLerrz/belka-3d-showcase-manager)

這個工具承接 Belka 3D Showcase 的本機內容管理與發布流程，將原本需要手動處理的資料夾、作品清單與 ZIP 打包步驟集中到 Windows 圖形化介面。

主要功能包含：

* 新增、更新與重新命名作品
* 更換模型與原始參考圖
* 上架、下架、刪除與本機封存
* 從公開網站同步 `works.json`
* 產生增量更新 ZIP
* 產生完整網站部署包
* 啟動本機預覽
* 修復舊 ZIP 的 Windows 路徑格式

介面以 PowerShell WinForms 製作，一般使用者透過 CMD 啟動即可。工具同時保留 Viewer 可讀原始碼、固定套件版本與第三方授權文件，方便重建及公開散布。

完整的網站與工具演進請見：  
[Belka 3D Showcase](belka-3d-showcase.md)

#### YouTube Thumbnail Cropper

路徑：  
[`tools/youtube-thumbnail-cropper/`](../tools/youtube-thumbnail-cropper/)

這個工具用來處理影音工作中的重複性素材整理。

原始需求包含：

* 依 YouTube 連結抓取縮圖
* 使用影片標題命名
* 裁切成固定尺寸
* 減少手動另存、重新命名與裁圖的步驟

這類工作單次操作並不困難，但在新聞與影音製作中反覆出現時，容易累積大量機械性時間。程式負責抓取、命名與裁切等固定步驟，剪輯與編輯判斷仍留在原有工作流程中。

---

## AI Use and Manual Validation

這些工具與專案有相當一部分使用 AI 協助撰寫、解釋與修改程式，也可以歸類為 vibe coding。

AI 主要用於：

* 建立初版程式
* 解釋既有程式碼與錯誤訊息
* 提出修改方向
* 協助重構、補充例外處理與整理文件

需求定義、功能取捨、實際環境測試、修改方向與後續維護則由我處理。

這些案例涉及 Windows、Firefox Web Console、WSA、ADB、PowerShell、HID 裝置、Node.js、模型 API、Three.js、靜態網站主機與瀏覽器 UI。程式是否符合預期，仍需回到各自的實際環境中驗證。

測試過程也會進一步形成新的需求，例如：

* 缺少外部執行檔時，工具應如何提示或安裝。
* preset 不存在時，程式是否仍能正常啟動。
* API 操作失敗時，前端是否會錯誤顯示成功。
* 備份內容能否直接還原，避免只在 console 中留下輸出。
* 不同使用者對同一功能的偏好是否需要改成可切換選項。
* JavaScript 依賴檔案缺少時，是否會讓載入狀態與整組控制功能一起失效。
* Windows 產生的 ZIP 能否在 Linux 主機上正確解壓縮。
* 本機設定、模型檔案與公開網站內容是否已明確分開。

## Patterns Across These Cases

這些案例涉及的工具、裝置與使用情境不同，但實作過程中反覆出現幾個共同特徵：

* 問題通常來自實際工作或日常使用，技術選擇則依需求決定。
* 優先製作能驗證需求的小型原型，不一開始就重建完整系統。
* 將重複操作、狀態判斷與固定格式交由程式處理，保留仍需人工判斷的部分。
* 依照問題實際發生的位置，分別調整 UI、程式、資料格式、prompt 或 API 設定。
* 透過實機測試、錯誤訊息與使用者回報修正初版。
* 將一次性的解法整理成可重複執行的工具、安裝流程與說明文件。
* 記錄工具目前能處理的範圍，以及仍未處理的限制。

這些工具多半規模不大，也不以成熟產品為前提；文件主要記錄問題如何被拆解、原型如何形成，以及實際測試後又做了哪些修改。

## Keywords

AI-assisted prototyping, vibe coding, digital workflow, workflow automation, rapid prototyping, human-in-the-loop, prompt workflow, UI iteration, state management, static hosting, Three.js, 3D viewer, documentation

## Navigation

* [返回 Case Notes](README.md)
* [返回 Selected Works](../profile/works.md)
* [查看簡歷摘要](../profile/resume-lite.md)
* [返回根 README](../README.md)
