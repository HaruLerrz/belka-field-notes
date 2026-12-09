# Texturizer 貼圖教學：把 Modly 灰模接成有材質的 GLB

這份教學接在「AI 四視圖 → Modly Hunyuan3D 2 MV → 灰模驗收」之後，目標是替已確認外形的模型生成材質與貼圖。沿用《萬安出口》的資產製作原則：本體與獨立配件分開處理、先確認幾何、保留原始檔，再以同一組視角比較結果。

**這次使用的模式是 `Retexture existing mesh`。** Texturizer 目前預設的 `New character + rig transfer` 會重新生成幾何，因此第一次使用時需要主動切換。[模式說明](https://github.com/cocktailpeanut/texturizer#texture-modes)

**操作路線：準備 GLB 與單張外觀參考圖 → 安裝及啟動 Texturizer → 選對模式 → 執行貼圖 → 旋轉模型驗收 → 保存成品。**

本文附的四組提示詞，是交給協助你準備圖片、看圖及讀錯誤紀錄的 AI。Texturizer 的目前介面直接接收模型與圖片，沒有文字提示詞輸入欄。

## 1. 開始前，準備這三份資料

| 資料 | 用途 | 準備重點 |
| --- | --- | --- |
| 已通過驗收的 `.glb` | 放進 Source mesh | 頭身比例、姿勢、衣物輪廓與手腳已確認。 |
| 一張外觀參考圖 | 放進 Reference image | 同一角色、同一套服裝，顏色與材質清楚。 |
| 四視圖與原始灰模 | 留作驗收對照 | 檢查背面、側面、厚度與配件位置。 |

先保存 Modly 原始 GLB。每輪貼圖另外保存結果，例如 `uncle_textured_v01_YYYY-MM-DD_HH-MM-SS.glb`，把日期時間換成實際保存時間。

人物與背包若已獨立建模，就分別上傳各自的模型，搭配各自的參考圖片。角色的外觀參考圖以人物本體為主，背包的參考圖以背包本身為主。

若灰模已經有手腳黏連、臉部變形或多餘形狀，先回到模型階段處理。貼圖後新增的顏色可能讓錯誤更難辨認，不能代替幾何修正。

## 2. Reference image 用單張參考圖

Texturizer 的 `Reference image` 只有一個圖片輸入。後端會把整張圖片作為參考影像處理，沒有依照 Modly 的 2×2 規則拆成前、左、後、右四個視角。[介面與參考圖處理程式](https://github.com/cocktailpeanut/texturizer/blob/1c71ac02d7bf53ec83f5f4da7cbac2b3bcdb4848/app/app.py)

**第一輪建議使用先前確認的正面全身圖。** 這是本教學的操作建議，重點是它與模型屬於同一個資產、服裝與顏色清楚，並能完整交代主要外觀。

若手邊只有四視拼圖，可以先取出清楚的正面單格，保留其餘角度供驗收。整張拼圖上傳後仍只會當成一張參考影像，無法當成四個精確配對的相機視角使用。

建議檢查：

1. 角色與模型的臉型、衣服、鞋子相符。
2. 主要顏色明確，沒有大面積被陰影壓黑。
3. 背景簡單，主體輪廓容易分辨。
4. 頭部、手腳及主要衣物完整入鏡。
5. 圖中配件與這次模型的範圍一致。
6. 圖片沒有視角標籤、尺寸線或其他設計說明。

單張參考圖沒有呈現的背面材質，仍需要生成流程推估。若背面有特定印花、顏色分區或不對稱細節，要把原設計保留作為驗收標準；不能只看正面上色成功就通過。

### 可複製指令 1：檢查貼圖參考圖

```text
我準備用 Pinokio 的 Texturizer，替已完成的 Modly GLB 貼圖，模式會選 Retexture existing mesh。

附件包含角色定稿／四視圖，以及灰模截圖。請先幫我選出最適合當單張 Reference image 的圖片或單一視角，這一步先不要重新生圖。

請檢查：
(1) 是否與灰模屬於同一個角色、同一套服裝。
(2) 主要配色與材質是否清楚，有沒有被陰影或背景干擾。
(3) 是否包含本次模型沒有的背包或手持物。
(4) 圖片是否完整，是否需要單純裁切出正面單格。
(5) 哪些背面或側面細節無法由這張圖確認，應保留為後續驗收項目。

請列出可直接使用的圖片、必要修正，以及無法確認的部分。若只需要裁切，請建議使用一般影像處理保留原圖內容。
```

### 可複製指令 2：需要重整參考圖時

```text
請依附件的角色定稿，整理一張供 Texturizer 參考的正面全身外觀圖。

(1) 固定原角色的臉型、髮型、身形、姿勢、衣物長度與鞋子形狀。
(2) 沿用已確認的服裝顏色與材質分區。
(3) 使用乾淨背景、均勻柔和光線，讓皮膚、頭髮、上衣、褲子與鞋子的顏色容易分辨。
(4) 主體完整入鏡，保留適量留白。
(5) 本次模型包含的部分：[填入範圍]。
(6) 需要修正的地方：[只列出本次確定要改的配色、光線或背景問題]。

請把修改集中在上述項目，輸出單張角色外觀參考圖，不加文字、格線或額外配件。完成後指出實際改動，供我對照原定稿。
```

修正後仍要比對原圖；生圖工具可能連帶改變衣服或臉部。若原定稿已清楚，直接使用原圖即可。

## 3. 安裝 Pinokio 與 Texturizer

1. 從 [Pinokio 官方網站](https://desktop.pinokio.co/) 下載並安裝 Pinokio。
2. 開啟 [Texturizer 安裝頁](https://pinokio.co/apps/github-com-cocktailpeanut-texturizer)，或在 Pinokio 的應用目錄搜尋 Texturizer，確認來源是 `cocktailpeanut/texturizer`。
3. 在 Texturizer 啟動器按 **Install**，等待安裝完成。
4. 按 **Start Web App**；啟動完成後，以 **Open App** 進入操作頁。
5. 若需要看啟動或執行細節，打開 **Terminal**。

安裝與首次執行會依本機快取狀態下載必要環境及模型資料。以 Terminal 的實際進度判斷，首次載入可能比後續使用久。[維護者操作說明](https://github.com/cocktailpeanut/texturizer#how-to-use)／[啟動器介面](https://github.com/cocktailpeanut/texturizer/blob/1c71ac02d7bf53ec83f5f4da7cbac2b3bcdb4848/pinokio.js)

維護者將 NVIDIA GPU、約 **8–12 GB VRAM** 列為既有模型貼圖的實際目標；個別模型與系統狀況仍會影響能否完成。開始前，先停止其他正在占用 GPU 的生圖或建模工作。[顯示記憶體說明](https://github.com/cocktailpeanut/texturizer#vram-notes)

目前啟動程式採自動記憶體配置，教學操作先保留原設定。網頁介面沒有 VRAM profile、貼圖解析度、steps 或 seed 的調整欄位。[實際啟動設定](https://github.com/cocktailpeanut/texturizer/blob/1c71ac02d7bf53ec83f5f4da7cbac2b3bcdb4848/start.js)

## 4. 先認清三種模式

| Texture mode | 行為 | 適用情況 |
| --- | --- | --- |
| **Retexture existing mesh** | 以既有模型進行 AI 貼圖 | **本次選這個：Modly 模型外形已確認。** |
| Apply exact UV map | 把圖片直接當成 UV 貼圖套用 | 手上已有與這個模型 UV 配對好的貼圖。 |
| New character + rig transfer | 從圖片重新生成幾何，再嘗試轉移來源骨架 | 要從圖片製作新角色；這是目前預設模式。 |

一般角色圖片、四視拼圖與 UV 貼圖的用途不同。`Apply exact UV map` 所需的圖片，必須對應模型展開後的 UV 位置；普通正面照片通常不符合這個條件。[模式定義](https://github.com/cocktailpeanut/texturizer#texture-modes)

## 5. 第一次貼圖：逐欄操作

### 5-1. 依這張表設定

| 畫面欄位 | 本次操作 | 要確認什麼 |
| --- | --- | --- |
| **Source mesh** | 上傳 Modly 匯出的 `.glb` | 預覽確實是自己的模型。 |
| **Reference image** | 上傳剛才選好的單張外觀圖 | 角色、服裝、顏色與模型一致。 |
| **Texture mode** | 選 **Retexture existing mesh** | 按下執行前再看一次選項。 |
| **Max generated faces** | 保留預設即可 | 只作用於新幾何生成，不會提高本模式的貼圖解析度。 |
| **Transfer/preserve rig when possible** | 一般未帶骨架的 MV GLB 可保留勾選 | 它不會替原本沒有骨架的模型自動加骨架。 |

目前程式的 `Max generated faces` 預設為 40000，但它只在新角色生成模式使用。調整這個數字不會替 Retexture 增加貼圖細節。[介面與模式分支](https://github.com/cocktailpeanut/texturizer/blob/1c71ac02d7bf53ec83f5f4da7cbac2b3bcdb4848/app/app.py)

### 5-2. 開始處理與下載

1. 按 **Texturize**。
2. 等待 **Status** 更新；需要詳細進度或錯誤時查看 Pinokio 的 **Terminal**。
3. 確認本輪處理已完成、沒有新的錯誤提示，並核對 **Status** 的完成訊息，再查看 **Source or conditioning image**，檢查實際參考圖／去背結果是否保留正確主體。
4. 在 **Final GLB preview** 旋轉查看模型。
5. 使用 **Download final GLB** 下載結果。
6. 另存新檔名，保留來源 GLB、參考圖與本輪結果。

貼圖模型採延後載入，第一次按 Texturize 才可能開始下載缺少的權重並建立模型。若預覽還沒出現，但 Terminal 仍在下載或處理，先依進度等待；若已有錯誤堆疊，依[第 8 節](#8-出錯或效果不好先分清楚是哪一類)分類處理。

多次嘗試時，同時查看最新錯誤提示與 Terminal。從目前程式更新方式推斷，失敗後可能仍留著上一輪預覽及狀態；如果本輪跳出錯誤，即使頁面還有模型或完成字樣，也先按本輪失敗處理，確認後再下載。

## 6. UV 與骨架：知道自己走哪一條路

**一般未帶骨架的 Modly 灰模：** 目前的 AI 貼圖路徑會進行 UV 展開，通常可直接從 GLB 開始，不必先手動做一張 UV 貼圖。UV 展開可能重新排列或複製頂點，所以本輪驗收重點是外形、姿勢與材質結果。[貼圖流程](https://github.com/deepbeepmeep/Hunyuan3D-2GP/blob/main/hy3dgen/texgen/pipelines.py)

**原本已帶骨架、且勾選保留的 GLB：** 目前程式要求來源已有可用 UV，再嘗試把生成材質合回原 GLB。合併仍受頂點及結構相容性限制；如果程式判斷不安全，會報錯。[骨架保留與合併實作](https://github.com/cocktailpeanut/texturizer/blob/1c71ac02d7bf53ec83f5f4da7cbac2b3bcdb4848/app/app.py)

已有動畫的資產，還要檢查骨架與動畫是否正常。只有灰模時，先完成一般貼圖流程即可。

## 7. 貼圖驗收：至少看完整一圈

請把來源灰模、外觀定稿與輸出模型放在一起對照。先旋轉查看正面、背面、左側、右側，再放大頭部、手部與材質交界。

| 驗收項目 | 具體要看什麼 |
| --- | --- |
| 外形與姿勢 | 頭身比例、四肢姿勢、衣物輪廓是否仍符合來源。 |
| 朝向與尺寸 | 匯入後的方向、比例是否符合原資產用途。 |
| 主要配色 | 皮膚、頭髮、上衣、褲子與鞋子是否上對顏色。 |
| 材質分區 | 膚色有沒有染到衣服，鞋色有沒有跑到褲管。 |
| 背面與側面 | 衣物背面是否合理，有沒有額外的臉或錯誤圖案。 |
| 接縫與細節 | 領口、袖口、腰部、鞋口等交界是否明顯錯位。 |
| 背包與配件 | 本體顏色、肩帶內側、厚度與接點是否可辨認。 |
| 檔案可用性 | 下載的 GLB 能否正常重新開啟並顯示材質。 |
| 骨架與動畫 | 來源有骨架時，再檢查動作及綁定是否正常。 |

看不清楚的位置先補截圖。若只是某個檢視器顯示偏黑，先比對光照與材質顯示，避免只憑單張畫面判定貼圖失敗。

### 可複製指令 3：請 AI 協助驗收貼圖結果

```text
請協助驗收這個 Texturizer 貼圖結果，這一步先不要重新生成或修改模型。

我使用 Retexture existing mesh。附件包含：
(1) 原始外觀參考圖／四視圖。
(2) 來源灰模截圖。
(3) 貼圖後模型的正面、背面與左右側面截圖。

請分成三類列出問題：
(1) 來源幾何本來就有的問題。
(2) 本輪材質、顏色、投影或接縫問題。
(3) 截圖不足，無法確認的部分。

逐項說明問題位置、你看見的證據，以及應修參考圖、重新貼圖、調整 UV／材質，或回到模型階段處理。請不要把來源模型已有的缺陷當成貼圖新造成的問題，也不要把看不到的背面判為通過。

最後列出目前可以保留的結果，以及必須修正的項目。
```

## 8. 出錯或效果不好，先分清楚是哪一類

| 狀況 | 先檢查 | 下一步 |
| --- | --- | --- |
| 生成後換了一個外形 | Texture mode、Source mesh | 確認使用自己的 GLB，模式為 Retexture existing mesh。 |
| 顏色、服裝跑掉 | Reference image 是否與模型一致 | 改用正確定稿或修正參考圖，再重新貼圖。 |
| 去背吃掉頭髮或衣物 | Source or conditioning image | 換更乾淨、主體更清楚的參考圖，重新檢查。 |
| 圖案亂貼、像整張照片攤上去 | 是否誤選 Apply exact UV map | 普通外觀參考圖使用 Retexture existing mesh。 |
| 想提高解析度卻找不到選項 | 目前介面欄位 | 目前沒有貼圖解析度控制；Max generated faces 不負責此項。 |
| CUDA out of memory | Terminal 完整錯誤、其他 GPU 工作 | 先停止其他占用，重啟該應用後用同一組檔案重試；若仍失敗，再依紀錄評估環境或模型負擔。 |
| ImportError、ModuleNotFoundError、Diffusers 或 trust_remote_code 相關錯誤 | 套件載入或呼叫的錯誤堆疊 | 保存完整紀錄，依實際版本診斷；修改角色提示詞通常無法解決環境錯誤。 |
| 下載卡住或連線錯誤 | Terminal 指向的下載來源與進度 | 確認網路與下載狀態，先分辨下載階段與生成階段。 |
| UV／rig merge 錯誤 | 來源是否帶骨架、是否已有 UV | 依[第 6 節](#6-uv-與骨架知道自己走哪一條路)判斷；保留原模型，先讀具體錯誤。 |
| GLB 載入失敗 | 來源檔能否在其他檢視器開啟 | 先確認檔案有效，必要時從來源重新匯出。 |

**排錯時先保存紀錄。** Pinokio 的 `Reset` 會刪除該應用的相關環境資料，不適合作為尚未定位原因時的第一步。[Reset 程式](https://github.com/cocktailpeanut/texturizer/blob/1c71ac02d7bf53ec83f5f4da7cbac2b3bcdb4848/reset.js)

### 可複製指令 4：把錯誤紀錄交給 AI 診斷

```text
我在 Pinokio 執行 cocktailpeanut/texturizer，目的是替既有 Modly GLB 貼圖。

目前資訊：
(1) 作業系統：[填入]
(2) 顯示卡與 VRAM：[填入]
(3) Texture mode：Retexture existing mesh
(4) 來源模型：[GLB；是否帶骨架；是否已有 UV；不知道就寫不知道]
(5) 失敗階段：[Install／Start Web App／下載模型／按 Texturize 後／輸出下載]
(6) 是否曾在同一環境成功執行：[填入實際情況]
(7) Status 與 Terminal 的完整錯誤：[貼上文字]

請先根據錯誤定位，分辨是安裝依賴、模型下載、GPU 記憶體、來源檔、UV／骨架合併，還是貼圖品質問題。

請指出判斷依據，先給最小範圍、可回復的處理步驟。若要改套件版本，請先核對此專案目前需求與相關程式，說明影響及還原方式；資訊不足時請指出缺哪一項。
```

## 9. 返工與保存，保持每輪可比較

1. 每輪先固定來源 GLB，只調整一個確定要改的條件，例如參考圖配色。
2. 保存原參考圖與修正版，說清楚哪張是本輪採用版本。
3. 再跑 Texturizer，重新檢查正面、背面與兩側。
4. 新結果使用新檔名，避免覆蓋原始模型或上一輪可用成果。
5. 記錄來源 GLB、參考圖、模式、是否保留骨架、輸出檔，以及目前通過和未通過的項目。

這樣遇到「顏色改善但背面變差」時，就能回到上一輪結果比較。模型幾何、參考圖與貼圖結果各自保留，也方便將後續修改交給其他協作者或 AI。

## 10. 本篇依據與版本

本篇依 2026-12-02 讀取的 Texturizer 程式與文件編寫，介面核對版本為 `1c71ac02d7bf53ec83f5f4da7cbac2b3bcdb4848`。本次核對範圍是文件與程式，沒有在此實際安裝或執行 GPU 貼圖。

1. [Texturizer README：使用方式、模式與硬體參考](https://github.com/cocktailpeanut/texturizer)
2. [Texturizer app.py：介面、單張參考圖、模式與骨架處理](https://github.com/cocktailpeanut/texturizer/blob/1c71ac02d7bf53ec83f5f4da7cbac2b3bcdb4848/app/app.py)
3. [Pinokio 啟動器按鈕](https://github.com/cocktailpeanut/texturizer/blob/1c71ac02d7bf53ec83f5f4da7cbac2b3bcdb4848/pinokio.js)
4. [start.js：實際啟動採用 auto profile](https://github.com/cocktailpeanut/texturizer/blob/1c71ac02d7bf53ec83f5f4da7cbac2b3bcdb4848/start.js)
5. [Hunyuan3D-2GP：貼圖 pipeline](https://github.com/deepbeepmeep/Hunyuan3D-2GP/blob/main/hy3dgen/texgen/pipelines.py)

記憶體啟動設定以實際 start.js 與 app.py 核對；README 的固定 profile 描述與目前啟動方式有差異。參考圖選擇、逐面驗收與返工順序，則是本教學整理的製作建議。

## Navigation

* [返回 3D 資產製作教學索引](README.md)
* [返回 Case Notes](../README.md)
* [返回根 README](../../README.md)
