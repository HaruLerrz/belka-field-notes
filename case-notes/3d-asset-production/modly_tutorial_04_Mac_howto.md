# Mac 版：AI 四視圖、Modly 建模與 Codex × Blender 完整教學

[回到閱讀入口](modly_tutorial_01_main.md)｜[給 Codex 的開工包](modly_tutorial_05_codex_skills_bundle.md)

**教材查核日期：2026-12-02。主線適用 Apple Silicon（M 系列）Mac；Intel Mac 的分支與限制另列。**

這份教材延續《萬安出口》的資產製作做法：人物採 T-pose、背包與手持物獨立製作、四視圖固定排列、Modly 明確選擇 2x2 view sheet，再把同一資產的圖片和 3D 結果逐角度比較。貼圖階段採「Codex 在 Mac 本機執行 Blender」；模型完成後，可繼續做骨架、動作、場景、Three.js 展示與即時特效。

你不需要先學會撰寫 Blender Python。每一階段都有可以交給 AI 或 Codex 的指令；你的工作是提供素材、確認畫面、指出具體錯誤，再決定進入下一階段。

本教材提供 **20 個可安裝技能，另附 1 個需按專案適配的戰鬥動作參考**。技能來源、用途與相依條件已核對；各項功能仍需在你的 Mac 上完成環境檢查、小尺寸烘焙與匯出驗收，才能確認適用情況。

## 1. 先看整條流程與完成標準

| 階段 | 主要工作 | 你要拿到什麼，才能往下走 |
| --- | --- | --- |
| 外觀定稿 | 生圖 AI 協助固定角色設計與四個角度 | 同一角色、同一姿勢、比例一致的四視圖 |
| 幾何建模 | Modly＋Hunyuan3D 2 MV | 只有一個正確資產、輪廓可用的來源 GLB |
| 模型檢查 | Codex＋Blender | 模型清單、尺寸、UV／材質／骨架狀態、四視灰模圖 |
| 材質與貼圖 | Codex＋Blender | 經你確認的分區配色、UV、必要的圖片貼圖 |
| 可攜交付 | Codex＋Blender | 重新匯入後仍正確的 GLB、可編輯 BLEND 與驗收圖 |
| 動作選修 | 骨架與動畫技能 | 有命名的骨架／動作片段、關節變形與循環驗收 |
| 場景選修 | 道具、程序場景與燈光技能 | 按尺寸搭好的場景、相機畫面及可匯出資產 |
| 展示與特效選修 | Three.js 與 rng-vfx | 可載入資產、播放動作、切換燈光與效果的本機展示 |

**第一次做，先完成一個靜態、帶顏色與材質的 GLB。** 骨架、步行、場景和特效可以接著做；一次只處理一個可驗收的目標。

Codex＋Blender 能幫忙做材質分區、UV、參考圖投影、程序材質、烘焙與匯出。這條流程需要逐階段檢查；安裝 skills 本身不會提供 Hunyuan 類模型的「一張圖自動補完整貼圖」能力。臉部、眼睛、背面細節與衣物接縫尤其需要你看圖確認。

## 2. Mac 準備：讓 Codex 自動準備 Blender 執行環境

### 2-1. 依電腦環境選擇流程

| 電腦／環境 | 本教材的做法 |
| --- | --- |
| M 系列 Mac | 主線：Modly MV 建模，再用本機 Blender 完成材質、動作或場景。 |
| M 系列但記憶體較少 | 先測 MV；若無法完成，取得其他電腦產生的 GLB 後，仍可另測 Blender 小型材質作業。兩段需求分別判斷。 |
| Intel Mac | Modly 本體官方支援目標為 Apple Silicon；Blender 官方最後提供 Intel Mac 的版本為 4.5 LTS。可從已有 GLB 開始，但本教材的 5.2／5.3 技能腳本需由 Codex 按 4.5 API 適配，不能當成已驗證主線。 |
| Codex 在雲端環境執行 | 先確認它實際能存取哪台機器。雲端工作區不會自動看見本機 Mac 的應用程式與檔案。 |

MV 作者估計 Apple Silicon 約需 **12 GB 以上統一記憶體，且註明尚未實測**。本教材不把這個估計當作保證；8 GB 機器不能預設可以順利完成 MV。Blender 的一般最低記憶體需求也不能用來保證 MV 能跑。

來源：[Modly 平台說明](https://github.com/lightningpixel/modly#platform-notes)、[MV 擴充需求](https://github.com/open-southeners/modly-hunyuan3d-mv-extension#requirements)、[Blender 官方硬體需求](https://www.blender.org/download/requirements/)。

### 2-2. 把環境準備交給 Codex

1. 使用能讀取這台 Mac 本機資料夾、執行本機命令的 Codex，開啟一個獨立專案，例如 Mac_3D_Project。若尚未設定本機入口，參考 [官方開始使用說明](https://learn.chatgpt.com/docs/quickstart)。
2. 貼下方[指令 A](#給-codex-的指令-a自動準備執行環境與資料夾)，讓 Codex 自己讀取 macOS、晶片、記憶體、Python 與已存在的 Blender。已有相容環境就沿用；不必先自行尋找執行檔路徑。
3. 缺少可用環境時，由 Codex 從官方來源下載並準備完整 Blender；適合純 Python 背景作業時，也可以建立獨立環境安裝官方 bpy。是否能自動完成，取決於當下下載、執行命令和寫入位置的權限。
4. 優先使用專案或使用者可寫入的位置，保留原本的 Blender 與 Python。遇到實際需要本人完成的 macOS 系統確認、管理員操作或受限權限時，才由使用者處理該步驟。
5. 由 Codex 實際完成一次小型讀寫、匯出與渲染測試，再進入技能和資產作業。安裝套件成功、腳本能跑、實際烘焙成功，分別是不同的確認點。

**開始前先開啟本機 Codex 專案、提供素材並確認結果；Blender 的尋找、下載、版本選擇及測試可交給 Codex 處理。** 本教材查核時，官網提供 Blender 5.3.0 Apple Silicon；官方需求頁列 macOS 13 或以上。下載時仍應重新確認實際機器與穩定版本的相容性。

Scenario 這組技能以 Blender 5.2 為背景，作者測試為 5.2.1；EL4CTEO 標示 5.2 LTS 以上、在 5.3 驗證。教學採用同一台機器的一個實際 Blender 版本，讓 Codex 依其版本改寫 API；不用讓兩組技能各自開不同版本處理同一檔案。

來源：[Blender 官方下載](https://www.blender.org/download/)、[macOS 安裝說明](https://docs.blender.org/manual/en/latest/getting_started/installing/macos.html)、[Scenario Blender 技能說明](https://github.com/scenario-labs/skills/blob/main/skills/dcc/blender/README.md)、[EL4CTEO Blender skills](https://github.com/EL4CTEO/blender-skills)。

### 2-3. 專案資料夾

以下位置可以請 Codex 建立。來源檔保留，工作版本另存。

| 資料夾 | 放什麼 |
| --- | --- |
| 01_source/ | Modly 匯出的原始 GLB，例如 asset_source.glb |
| 02_reference/ | 正面定稿、四視圖、材質圖片、角色規格 |
| 03_work/ | 每階段 BLEND 工作檔 |
| 04_textures/ | Base Color、Roughness 等實際圖片貼圖 |
| 05_exports/ | 匯出與驗收通過的 GLB |
| 06_review/ | 四視圖、局部特寫、動作檢查圖或影片 |
| scripts/ | Codex 撰寫的 Blender Python 或展示程式 |
| tools/ | 專案使用的執行環境、啟動器與最小測試；也可記錄外部環境位置 |
| logs/ | 環境、模型、匯出與錯誤報告 |
| .agents/skills/ | 本專案的完整技能資料夾 |
| references/skill_sources/ | 需要先適配、供閱讀的外部技能參考 |

### 給 Codex 的指令 A：自動準備執行環境與資料夾

~~~text
請協助我在這台 Mac 製作 3D 資產，並自行準備本專案需要的 Blender Python 執行環境。你可以在專案或使用者可寫入的位置下載、安裝及設定必要的官方工具；保留原有軟體和專案資料。

(1) 先確認你目前實際執行的位置、是否能讀取我的本機專案，以及是否能執行 Mac 本機命令。若你在遠端環境，請指出實際環境；遠端安裝不代表已安裝到我的 Mac。若本階段必須本機執行，保留已完成工作，說明需要切換的本機入口。
(2) 自行讀取 macOS、晶片架構、總記憶體、可用空間和 Python。檢查 PATH、/Applications、使用者的 Applications、專案 tools 與現有 Python 環境，找出可用的 Blender 或 bpy；已有相容版本就沿用，不用先問我要 Blender 路徑。
(3) 若缺少可用環境，從 Blender 官方來源準備與此機器相容的穩定版本。優先放在專案或使用者可寫入的位置，記錄下載來源、版本、架構與實際路徑。只有實際權限限制、管理員操作或系統確認無法代辦時，才指出我需要完成的具體一步。
(4) 本教材的技能含 Blender CLI、Rigify 與外掛相關流程，預設優先準備完整 Blender 並使用它內附的 Python。若本階段適合獨立 bpy，先查官方套件支援的 Python、macOS 與架構，建立獨立虛擬環境並固定相容版本；不要改動系統 Python。
(5) 若採 bpy，請調整腳本執行方式；不要假設 pip install bpy 會提供 Blender CLI、GUI 或自動啟用桌面外掛。若技能要求可執行檔、CLI 參數或 Rigify，實際確認可用性，必要時切換完整 Blender。
(6) 在 tools/runtime_check/ 完成最小測試：建立簡單物件、保存 BLEND、匯出 GLB、重新匯入並檢查物件，再渲染一張小尺寸圖片。列出渲染引擎與運算裝置；能使用時測 Metal，遇到相容性問題可改 CPU 完成小測試，保留錯誤及實際命令、結束碼與輸出檔。
(7) 讀取現有專案設定，再建立缺少的 01_source、02_reference、03_work、04_textures、05_exports、06_review、scripts、tools、logs、references/skill_sources 資料夾。
(8) 將實際環境、執行方式與驗收結果寫入 logs/environment.md。尚未測試的烘焙、Rigify 或外掛要明列；在需要使用的階段補做最小測試，不要由單次匯出成功推論所有技能都可用。

請完成可用環境與最小測試，再回報結果；只有實際受阻的步驟才交給我處理。已確認的資訊不用重問。
~~~

### 2-4. Blender Python、bpy 與完整程式的差別

你可能看過的 **bpy**，就是 Blender 的 Python 模組。同樣使用 import bpy，執行方式可以有兩種：

| 路線 | Codex 準備什麼 | 如何執行 | 適合本教材的情況 |
| --- | --- | --- | --- |
| 完整 Blender 應用程式 | 官方 Blender 與內附 Python，並確認必要外掛 | Blender --background --python 腳本.py | 本教材預設路線；較容易銜接既有技能的 CLI、Rigify 與需要時開啟的 GUI |
| 官方 bpy Python 套件 | 與套件相容的 Python 虛擬環境，再安裝 bpy | 用該環境的 Python 執行含 import bpy 的腳本 | 適合可在背景完成的建模、材質、轉檔與渲染；逐項確認本案所需功能 |

完整 Blender 已內附 Python API，走第一條路不用額外在系統 Python 安裝 bpy。第二條路的 pip install bpy 不會同時提供 Blender CLI 或桌面 GUI；模組的 bpy.app.binary_path 預設為空字串，既有技能使用的 Blender 命令列參數也不能直接套到 Python 執行器。

bpy 預設忽略桌面使用者的啟動檔與偏好設定。外掛可能可以另行載入與註冊，但不能假設桌面已啟用的 Rigify 會自動出現在新環境；涉及外掛與 GUI 的技能，需要 Codex 確認並適配。

以本次查核的官方 bpy 5.3.0 為例，Mac 預編譯套件對應 **CPython 3.13、macOS 13 以上、ARM64**。其他版本的相容條件可能不同，讓 Codex 依實際機器查核後選擇即可。不必自行猜測 Python 版本。

來源：[Blender as a Python Module](https://docs.blender.org/api/current/info_advanced_blender_as_bpy.html)、[官方 bpy 5.3.0 與支援平台](https://pypi.org/project/bpy/5.3.0/)。

以下是完整 Blender 的命令範例。可讓 Codex 代為執行，不必手動輸入；實際路徑應使用 Codex 找到或準備好的位置：

~~~bash
"/Applications/Blender.app/Contents/MacOS/Blender" --version
~~~

之後執行腳本的形式為：

~~~bash
"/Applications/Blender.app/Contents/MacOS/Blender" \
  --background \
  --factory-startup \
  --python-exit-code 1 \
  --python scripts/inspect_asset.py
~~~

這條路徑使用 Blender 的背景 Python 執行能力，因此本教材不要求先裝 MCP。真正需要操控已開啟視窗的筆刷工作時，再處理 GUI／MCP 連線。上面的 inspect_asset.py 是後續請 Codex 建立的腳本名稱，現在尚未存在。

來源：[Blender macOS 命令列](https://docs.blender.org/manual/en/latest/advanced/command_line/launch/macos.html)、[命令列參數](https://docs.blender.org/manual/en/latest/advanced/command_line/arguments.html)。

## 3. 技能清單：模型、動作、場景與特效各有分工

以下整理 20 個可安裝技能，涵蓋模型、材質、骨架、動作、場景與即時特效；另提供 Game Dev Combat Animation 作為需依專案適配的動作參考。

### 3-1. 20 個可安裝技能

表格中的技能名稱都連到正式上游的完整資料夾。

| 編號 | 技能與來源 | 用在哪裡 | 用途 |
| --- | --- | --- | --- |
| 1 | [`scenario-blender-expert`](https://github.com/scenario-labs/skills/tree/main/skills/dcc/blender/scenario-blender-expert) | Blender 主線 | 協調 Blender 任務、檢查模型、讀取版本、安排多視角驗收。 |
| 2 | [`scenario-blender-retopology`](https://github.com/scenario-labs/skills/tree/main/skills/dcc/blender/scenario-blender-retopology) | Blender 主線 | 檢查 AI 網格；確有需要時清理、重新拓撲，準備 UV 與變形。 |
| 3 | [`scenario-blender-uv-baking`](https://github.com/scenario-labs/skills/tree/main/skills/dcc/blender/scenario-blender-uv-baking) | Blender 主線 | UV 展開、接縫、貼圖密度、烘焙與瑕疵檢查。 |
| 4 | [`scenario-blender-texturing-shading`](https://github.com/scenario-labs/skills/tree/main/skills/dcc/blender/scenario-blender-texturing-shading) | Blender 主線 | 材質分區、配色、PBR、圖片紋理與程序材質。 |
| 5 | [`scenario-blender-export`](https://github.com/scenario-labs/skills/tree/main/skills/dcc/blender/scenario-blender-export) | Blender 主線 | GLB 等格式匯出、貼圖整理及重新匯入檢查。 |
| 6 | [`scenario-blender-lighting-rendering`](https://github.com/scenario-labs/skills/tree/main/skills/dcc/blender/scenario-blender-lighting-rendering) | Blender 場景 | 建立中性驗收燈光、相機、EEVEE／Cycles 預覽與場景照明。 |
| 7 | [`scenario-blender-geometry-nodes`](https://github.com/scenario-labs/skills/tree/main/skills/dcc/blender/scenario-blender-geometry-nodes) | Blender 場景 | 重複模組、沿曲線排列、表面散布與程序場景。 |
| 8 | [`scenario-blender-hard-surface`](https://github.com/scenario-labs/skills/tree/main/skills/dcc/blender/scenario-blender-hard-surface) | Blender 場景 | 門框、牆板、椅子、機櫃等道具的布林、倒角與法線。 |
| 9 | [`scenario-blender-rigging`](https://github.com/scenario-labs/skills/tree/main/skills/dcc/blender/scenario-blender-rigging) | 骨架與動作 | 骨架、蒙皮權重、關節變形與綁定檢查。 |
| 10 | [`scenario-blender-animation`](https://github.com/scenario-labs/skills/tree/main/skills/dcc/blender/scenario-blender-animation) | 骨架與動作 | 關鍵格、待機、步行、循環與動作檢查。 |
| 11 | [`blender-character-rigging`](https://github.com/EL4CTEO/blender-skills/tree/main/skills/blender-character-rigging) | 骨架與動作 | 另一套 Rigify／遊戲骨架工具；依角色需要選用。 |
| 12 | [`blender-core`](https://github.com/EL4CTEO/blender-skills/tree/main/skills/blender-core) | 執行與驗收 | 供 EL4CTEO 技能使用的執行、環境與 API 共通規則。 |
| 13 | [`blender-asset-qa`](https://github.com/EL4CTEO/blender-skills/tree/main/skills/blender-asset-qa) | 執行與驗收 | 幾何、法線、UV、權重、缺圖及視覺品質檢查。 |
| 14 | [`threejs-fundamentals`](https://github.com/CloudAI-X/threejs-skills/tree/main/skills/threejs-fundamentals) | 網頁與遊戲場景 | 建立 scene、camera、renderer、畫面更新與尺寸調整。 |
| 15 | [`threejs-loaders`](https://github.com/CloudAI-X/threejs-skills/tree/main/skills/threejs-loaders) | 網頁與遊戲場景 | 載入 GLB、取得動畫片段、處理載入失敗。 |
| 16 | [`threejs-animation`](https://github.com/CloudAI-X/threejs-skills/tree/main/skills/threejs-animation) | 網頁與遊戲場景 | 在 Three.js 播放、混合及切換骨架或 morph 動畫。 |
| 17 | [`threejs-lighting`](https://github.com/CloudAI-X/threejs-skills/tree/main/skills/threejs-lighting) | 網頁與遊戲場景 | 網頁端燈光、陰影與環境照明。 |
| 18 | [`threejs-postprocessing`](https://github.com/CloudAI-X/threejs-skills/tree/main/skills/threejs-postprocessing) | 網頁與遊戲場景 | 網頁端 bloom、景深及螢幕後製。 |
| 19 | [`threejs-shaders`](https://github.com/CloudAI-X/threejs-skills/tree/main/skills/threejs-shaders) | 網頁與遊戲場景 | 自訂材質、遮罩、頂點變形與著色器效果。 |
| 20 | [`rng-vfx`](https://github.com/MRRengi/rng-vfx/tree/main/skills/rng-vfx) | 即時特效 | three.js／Unity／Unreal 的粒子、煙霧、光環與衝擊效果。 |

同一個角色由 **scenario-blender-expert** 統整製作。若綁骨階段選用 **blender-character-rigging**，同時讀取其 **blender-core** 與 **blender-asset-qa**；後續動作及匯出可以交回 Scenario 那組。兩套 rigging 技能提供不同工具，同一角色最後只保留一套正式骨架。

**Blender skills** 負責修改模型與製作資產；**Three.js skills** 負責網頁／遊戲端載入、照明、動畫播放與顯示效果；**rng-vfx** 放在角色或場景已能正常顯示之後。即時粒子、bloom、shader 動畫需要對應的執行程式，不會因為交付一個 GLB 就自動出現。

來源：[Scenario Blender 家族](https://github.com/scenario-labs/skills/blob/main/skills/dcc/blender/README.md)、[Blender Character Rigging](https://github.com/EL4CTEO/blender-skills/blob/main/skills/blender-character-rigging/SKILL.md)、[Three.js skills](https://github.com/CloudAI-X/threejs-skills)、[rng-vfx](https://github.com/MRRengi/rng-vfx)。

### 3-2. 戰鬥動作參考：先適配再執行

[game-dev-combat-animation](https://github.com/MengTo/Skills/tree/main/agent-skills/game-combat/game-dev-combat-animation) 適合學習預備、發力、命中、收勢、手肘方向與多鏡頭驗收。

但它附帶的 scripts/install.sh 與量測工具原本依賴 Thornvigil 專案、HumGen 骨架和特定檔案路徑；文件也保留原作者的發布授權、素材偏好與帳號條件。這些無法直接套用到目前專案的角色。

[指令 B](#給-codex-的指令-b一次準備整組技能)會請 Codex 將完整資料夾保存為**參考資料**，先不放進自動載入的技能目錄。做到戰鬥動作時，請 Codex 讀取適用的方法，依自己的骨名、骨軸、動作系統與專案結構重寫量測。原作者的發布流程與授權不隨教材轉移。

來源：[技能主文件](https://github.com/MengTo/Skills/blob/main/agent-skills/game-combat/game-dev-combat-animation/SKILL.md)、[專案工具安裝腳本](https://github.com/MengTo/Skills/blob/main/agent-skills/game-combat/game-dev-combat-animation/scripts/install.sh)。

### 3-3. 安裝方式與確認

目前官方文件列出專案技能目錄 .agents/skills/，也提供使用者共用目錄 ~/.agents/skills/。本教學優先裝在目前專案；請 Codex 使用自己環境可用的技能安裝器，回報實際落地位置。

Scenario 各技能需要並排保存，因為專項腳本會使用 expert 的共用工具。**完整保留 SKILL.md、scripts、references 等內容；只貼一份 SKILL.md 會漏掉程式依賴。** 技能清單尚未更新時，再重新載入或重啟 Codex。

本機 Blender 的模型、UV、材質與烘焙路線不需要先接 Scenario 的雲端生成 API。若日後主動選用該服務生成素材，再另外處理服務設定。

來源：[Codex 官方技能文件](https://learn.chatgpt.com/docs/build-skills)、[Scenario 安裝與執行要求](https://github.com/scenario-labs/skills/blob/main/skills/dcc/blender/README.md)。

### 給 Codex 的指令 B：一次準備整組技能

~~~text
$skill-installer

請使用你目前環境可用的技能安裝器，把下列 20 個完整技能資料夾裝到本專案 .agents/skills/。

(1) 先確認本機技能目錄與目前安裝方式；已存在同名技能時，檢查來源和版本，保留既有使用者修改，不直接覆寫。
(2) 保留每個資料夾的 SKILL.md、scripts、references 與其他依賴檔案。所有 scenario-blender-* 資料夾必須在同一個技能根目錄下並排。
(3) 不要把技能資料夾內的任意 install.sh 當成通用技能安裝器。先閱讀每個待執行腳本的用途。
(4) 安裝完成後列出名稱、正式來源、實際路徑、可讀狀態與可取得的版本／commit。任一失敗要逐項標明，繼續完成其他獨立項目。
(5) 先核對 Blender 的實際版本；Scenario 以 5.2／作者測試 5.2.1 為背景，EL4CTEO 標示 5.2+ 並在 5.3 驗證。按本機版本處理 API，先不要執行資產修改。
(6) 這次使用本機 Blender；不用為了這份教材註冊生成服務、填 API 金鑰或新增雲端服務。

完整技能資料夾：
(1) https://github.com/scenario-labs/skills/tree/main/skills/dcc/blender/scenario-blender-expert
(2) https://github.com/scenario-labs/skills/tree/main/skills/dcc/blender/scenario-blender-retopology
(3) https://github.com/scenario-labs/skills/tree/main/skills/dcc/blender/scenario-blender-uv-baking
(4) https://github.com/scenario-labs/skills/tree/main/skills/dcc/blender/scenario-blender-texturing-shading
(5) https://github.com/scenario-labs/skills/tree/main/skills/dcc/blender/scenario-blender-export
(6) https://github.com/scenario-labs/skills/tree/main/skills/dcc/blender/scenario-blender-lighting-rendering
(7) https://github.com/scenario-labs/skills/tree/main/skills/dcc/blender/scenario-blender-geometry-nodes
(8) https://github.com/scenario-labs/skills/tree/main/skills/dcc/blender/scenario-blender-hard-surface
(9) https://github.com/scenario-labs/skills/tree/main/skills/dcc/blender/scenario-blender-rigging
(10) https://github.com/scenario-labs/skills/tree/main/skills/dcc/blender/scenario-blender-animation
(11) https://github.com/EL4CTEO/blender-skills/tree/main/skills/blender-character-rigging
(12) https://github.com/EL4CTEO/blender-skills/tree/main/skills/blender-core
(13) https://github.com/EL4CTEO/blender-skills/tree/main/skills/blender-asset-qa
(14) https://github.com/CloudAI-X/threejs-skills/tree/main/skills/threejs-fundamentals
(15) https://github.com/CloudAI-X/threejs-skills/tree/main/skills/threejs-loaders
(16) https://github.com/CloudAI-X/threejs-skills/tree/main/skills/threejs-animation
(17) https://github.com/CloudAI-X/threejs-skills/tree/main/skills/threejs-lighting
(18) https://github.com/CloudAI-X/threejs-skills/tree/main/skills/threejs-postprocessing
(19) https://github.com/CloudAI-X/threejs-skills/tree/main/skills/threejs-shaders
(20) https://github.com/MRRengi/rng-vfx/tree/main/skills/rng-vfx

另外請將下列完整資料夾存到 references/skill_sources/game-dev-combat-animation/ 作為閱讀參考，不放進本次自動載入的技能目錄：
https://github.com/MengTo/Skills/tree/main/agent-skills/game-combat/game-dev-combat-animation

其中 Thornvigil 的 scripts/install.sh、HumGen imports、骨名、私人路徑、發布授權及帳號／素材偏好，均屬原作者專案背景。保留原文，後續只擷取適合本專案的動作設計與驗收方法；不要執行該 installer，也不要套用原作者的 commit、push 或發布授權。

最後建立 logs/skills_inventory.md，列出 20 個技能與 1 份參考的實際結果，並標示相依缺口。這一步做到安裝與讀取確認即可。
~~~

## 4. 指揮生圖 AI 製作四視圖

這一節交給有生圖能力的 AI。四視圖、正面定稿和角色規格完成後，才一起交給 Modly 與 Codex。

### 4-1. 開始前：先說清楚要做什麼資產

先準備一張已選定的參考圖，或一份簡短角色規格。參考圖可以是照片、草圖、先前生圖，或已確認的角色設計；多張參考圖要說明各自負責臉、服裝、配件哪個部分。

| 要決定的項目 | 要告訴 AI 的內容 |
| --- | --- |
| 用途 | 遊戲 NPC、展示模型，或獨立道具。 |
| 外觀 | 年齡感、臉型、髮型、身形與整體氣質。 |
| 風格 | 寫實、風格化、卡通等，先固定一種。 |
| 服裝 | 上衣、褲子、鞋子、顏色與長短。 |
| 左右差異 | 手錶、口袋、髮分線等實際位於角色哪一側。 |
| 拆分資產 | 人物本體、背包、手持物分別列出。 |
| 製作姿勢 | 人物採 T-pose；四個角度保持同一姿勢。 |

以《萬安出口》社畜叔叔的方向示範，可以說「台灣中年通勤男性，帶有疲憊感，人物比例較接近成人，背包獨立製作」。具體衣服、臉型與顏色仍依你選定的參考圖確認。疲憊可以表現在眼神與表情，建模姿勢維持穩定。

#### 可複製指令 1：建立製作規格

```text
你現在協助我製作遊戲用 3D 資產，圖片之後會交給 Modly 的 Hunyuan3D 2 MV 建模。

請依序協助我完成：角色規格、正面定稿、側面與背面設定、2×2 四視圖、驗收與修正。每次先完成目前階段，等我確認後再進入下一階段。

我的需求：
(1) 資產用途：[填入用途]
(2) 角色外觀與氣質：[填入年齡感、身形、髮型等]
(3) 視覺風格：[填入風格]
(4) 服裝與顏色：[填入服裝]
(5) 參考圖片：[說明附件各自參考哪個部分]
(6) 獨立製作的配件：[例如背包、鉛筆]

人物使用 T-pose：身體站直、雙臂水平向左右伸展至肩膀高度、雙腳略微分開。人物本體只保留已確認的身體、服裝與鞋子，獨立配件另做。

這一步先整理角色規格，列出不明確的細節及你建議的補完方案，先不要生成四視圖。
```

**這一步完成的標準：** 你已能清楚指出「同一個角色有哪些固定特徵」，並知道哪些配件要拆開。

### 4-2. 先確認正面，再補定背面與側面

先看清楚角色長相、身形與衣著，比一次確認四個角度更容易。若你已經有滿意的正面定稿，就直接沿用原圖。

這裡要的正交感，是讓畫面便於比較比例：鏡頭平視、沒有明顯近大遠小或廣角變形。正交投影中，平行線維持平行，也不會因物件距離改變而產生透視縮放；生圖指令只能要求這種呈現，仍須檢查結果。[Blender 相機文件](https://docs.blender.org/manual/en/3.0/render/cameras.html)

#### 可複製指令 2：生成正面定稿

```text
請依剛才確認的角色規格與附件，生成一張供 3D 建模參考的正面全身定稿。

(1) 保持已確認的臉型、髮型、年齡感、身形、衣著與顏色。
(2) 人物採固定 T-pose：站直、雙臂水平伸展、雙腳略分，頭部朝正前方。
(3) 使用正面平視、正交感的視角，避免廣角變形與俯仰角。
(4) 頭頂、左右手指與鞋底完整入鏡，四周留白。
(5) 純白背景、均勻柔和照明，讓輪廓與服裝細節容易辨認。
(6) 人物本體只呈現已確認的身體、衣物與鞋子；背包與手持道具另做。
(7) 畫面不加文字標籤、尺寸線、邊框、水印或場景裝飾。

這一步只輸出一張正面全身圖，供我確認外觀。
```

正面確認後，保存這張原圖。下一步的生圖與修改都附上它，並明確稱為「角色定稿參考」。換一個對話或工具時，也把角色規格一起貼上。

**單張正面沒有交代的部位，要補成明確設定。** 常見項目有後腦髮型、上衣背面、後口袋、鞋後跟，以及左右不對稱細節。

#### 可複製指令 3：鎖定設計與不可見部位

```text
附件這張圖作為角色正面定稿。後續請以它與已確認的角色規格為依據。

請先列出正面看不到、但製作側面與背面必須決定的細節，包括後腦髮型、衣服背面、鞋後跟及左右不對稱特徵。

對缺少參考的部位，提出與現有設計相容、結構簡單的補完方案；把已確定內容與待確認內容分開列出。我確認後，再把這些決定併入角色規格並生成四視圖。
```

### 4-3. 生成符合 Modly 的 2×2 四視圖

這個擴充套件的四格位置及左右定義如下。[擴充套件四視圖說明](https://github.com/open-southeners/modly-hunyuan3d-mv-extension#giving-it-several-views)

| 左半邊 | 右半邊 |
| --- | --- |
| 左上：正面 Front | 右上：角色自身左側 Left，鼻尖朝畫面左邊 |
| 左下：背面 Back | 右下：角色自身右側 Right，鼻尖朝畫面右邊 |

這個表格是教學示意。交給 MV 的實際圖片使用乾淨背景，不把上述文字或表格線畫進去。

**四格必須從畫布正中等分。** 程式會直接在寬、高的一半裁切，因此手臂或頭髮跨過中央，即使肉眼看起來還分得出來，也會被切進另一個視角。[切格實作](https://github.com/open-southeners/modly-hunyuan3d-mv-extension/blob/main/generator.py)

畫布使用 1:1 正方形。若生圖工具可選尺寸，可把 2048×2048 當成方便排版的目標；這是本教學的建議尺寸。T-pose 也是本流程的人物製作選擇，這些都不應寫成 MV 強制接受的唯一尺寸或姿勢。

#### 可複製指令 4：正式生成四視圖

```text
請以附件的角色正面定稿，以及已確認的側面／背面設定，生成一張供 Modly Hunyuan3D 2 MV 使用的 2×2 四視圖。

(1) 四格呈現同一個角色、同一套衣服、同一個 T-pose、同一套身體比例；只改變觀看方向。

(2) 使用正方形畫布，從正中央水平與垂直等分為四格：
左上：正面，角色朝向觀看者。
右上：角色自身的左側面，鼻尖朝畫面左邊。
左下：背面，角色背對觀看者。
右下：角色自身的右側面，鼻尖朝畫面右邊。

(3) 每格使用正交感、平視、嚴格正面／背面／側面的角度。側面不能變成斜前方或斜後方。

(4) 四格保持相同的人物高度與比例。頭頂、肩線、腰線、膝蓋及鞋底的位置應能互相對照；側面自然較窄，不要為了填滿格子而放大。

(5) T-pose 在所有角度保持一致。正面與背面可見橫向張開的手臂；嚴格側面允許手臂因投影而縮短或重疊，不能為了露出兩隻手改變姿勢。

(6) 每個視角完整留在自己的四分之一畫布內。可見的頭髮、手指與鞋底不能切邊或跨格，外緣保留適量空白。

(7) 臉型、髮型、衣物長度、口袋位置、鞋子形狀及左右不對稱細節都沿用定稿。獨立製作的背包與手持物不加入人物本體。

(8) 純白背景、均勻柔和照明，不加文字、視角標籤、分隔線、邊框、尺寸線、場景或裝飾。

請輸出四視圖圖片。
```

**T-pose 側面特別提醒：** 角色姿勢相同，不代表每個角度都有相同輪廓。嚴格側面中，兩臂可能沿觀看方向重疊；為了讓兩隻手都露出來而扭身，反而會破壞四視一致性。

### 4-4. 逐格驗收：先確認能不能拿去建模

看完圖片先比對以下項目。AI 可以協助找錯，最後仍由人檢查圖像；它可能漏看或誤判。

| 檢查項目 | 通過條件 |
| --- | --- |
| 同一個角色 | 臉型、髮型、身形、服裝與鞋子一致。 |
| 格子順序 | 正面／左側／背面／右側符合指定位置。 |
| 觀看角度 | 正面與背面端正；兩張側面是真側面。 |
| 身體比例 | 頭頂、肩線、腰線、膝蓋、腳底可對照，側面沒有被額外放大。 |
| 同一姿勢 | 四視保持同一個 T-pose，遮擋合理。 |
| 配件與左右 | 口袋、手錶等仍在角色的正確一側；獨立配件保持分開。 |
| 完整入格 | 頭、手、腳沒有切邊，主體沒有越過中央。 |
| 乾淨背景 | 沒有文字、格線、裝飾物或搶眼陰影。 |

#### 可複製指令 5：請 AI 協助驗收

```text
請檢查附件的四視圖是否適合交給 Modly Hunyuan3D 2 MV，這一步先不要修改圖片。

請逐格檢查：角色外觀、服裝細節、視角方向、T-pose、頭身比例、人物高度、左右不對稱特徵、跨格或切邊，以及背景雜物。

請用表格列出：格子位置、你實際看到的問題、問題可能造成的影響、具體修正指令。看不清楚的地方請標示「無法確認」，不要假設正確。

尤其注意：側面手臂自然重疊可以成立；請檢查空間姿勢是否一致，不要要求每格都同時看見全部肢體。

最後列出必須修正的項目，並指出哪些格子已可保留。
```

優先修正會改變形狀的問題，例如身材不一致、側面角度錯誤、手臂切斷或衣物長度改變。細小紋理差異可以等幾何確認後，再到貼圖階段處理。

### 4-5. 返工：把位置、錯誤與目標說清楚

修圖時附上兩張圖：原先的角色定稿，以及這次需要修正的四視圖。先保存目前版本，避免失去已合格的角度。

例如「右上角是斜前方，請改為嚴格左側面，鼻尖朝左；其餘設定沿用定稿」，就比「再修好看一點」更容易驗收。

#### 可複製指令 6：指定範圍修正

```text
請以附件的角色定稿和這張四視圖進行修正。

本次修改：
(1) 格子位置：[例如右上角]
(2) 目前問題：[例如身體呈斜前方，仍能明顯看到胸前兩側]
(3) 目標結果：[改為嚴格左側面，鼻尖朝畫面左邊]
(4) 必須維持：[臉型、髮型、服裝、T-pose、人物高度與四格配置]

請把修改集中在上述問題，沿用其他已確認設定。若工具支援局部選取／遮罩，請限定修改區域。

完成後列出實際變更；若其他格子也產生變化，請明確指出，供我重新驗收。
```

要求局部修正，仍可能連帶改到其他位置。每次修完都要重新比對四格，不能只檢查剛才出錯的格子。

**若整張修正會反覆破壞合格視角：** 保留已合格的圖，把錯誤視角獨立重做，再使用一般排版或影像工具組回四格。純拼版能保留已確認的像素；重新要求生圖模型繪製整張，仍可能改動內容。

#### 可複製指令 7：四張合格圖的純拼版

```text
我已提供 front、left、back、right 四張驗收通過的圖片，請使用一般影像處理方式排成一張 2×2 圖片。

左上 front，右上 left，左下 back，右下 right。從畫布正中等分，背景一致，每張主體完整落在自己的格子內。

只做必要的等比例縮放、定位與留白，對齊人物高度與腳底；保留每張原圖內容，不重新生成或補畫角色，不加文字或格線。

如果圖片本身有比例矛盾、裁切缺失或需要重畫的地方，請先指出，不能用拉伸人物來掩蓋問題。
```

這個指令適用於有影像處理能力的工具。只有生成圖片能力時，可在一般影像編輯器中依同一規格手動排版。

### 4-6. 背包與手持物：各自製作獨立資產

《萬安出口》的背包採獨立建模。對背包來說，除了長相，還要決定肩帶的空間形狀：像有人正揹著，能看出肩帶和包體之間的空隙，上下接點合理。

也要先約定「正面」是哪一面。本教學範例將外側主袋／拉鍊面叫正面，貼背及肩帶面叫背面；若專案已有命名規則，就沿用並寫清楚。

#### 可複製指令 8：背包獨立四視圖

```text
請把附件角色使用的背包製作成獨立 3D 資產參考四視圖。

(1) 畫面只呈現背包，沿用已確認的外觀、顏色、口袋、拉鍊與厚度。
(2) 本次定義：正面是外側主袋／拉鍊面；背面是貼背及肩帶面。
(3) 肩帶保持像有人揹著時的弧度與間距，能看出肩帶和包體之間的空間；上、下連接點合理，左右肩帶各自完整。
(4) 四個角度保持同一個背包形狀與同一個肩帶狀態，只改變觀看方向。
(5) 正方形 2×2：左上正面、右上背包自身左側面、左下背面、右下自身右側面。左側圖的正面朝畫面左邊，右側圖的正面朝畫面右邊。
(6) 正交感平視、相同比例、完整入格、純白背景、均勻照明，畫面不加人物、文字或分隔線。

請先指出附件看不到、需要補定的結構；設定確認後再生成圖片。
```

鉛筆等手持物也可獨立製作。若需要交代握法，另外保留手握道具的參考圖，供後續組裝對照；純道具四視圖仍以道具本身為主。


## 5. 在 Modly 用四視圖生成來源 GLB

### 5-1. 安裝與選擇

1. 依 [Modly 官方安裝頁](https://modly3d.app/docs/install) 安裝適合 Apple Silicon 的版本。
2. 開啟 Models → Install from GitHub，貼入 MV 擴充網址：

~~~text
https://github.com/open-southeners/modly-hunyuan3d-mv-extension
~~~

3. 安裝擴充並下載 Hunyuan3D 2 MV 模型，等待下載與環境準備完成。
4. 使用 Hunyuan3D 2 MV／Generate Mesh (Multi-view)，上傳驗收通過的四格圖。
5. **Input Layout 明確選 2x2 view sheet。** 本工作流固定使用這個設定；輸入前再檢查左上正面、右上自身左側、左下背面、右下自身右側。
6. 先用目前版本預設設定產出一個測試模型；有錯誤就記下當下設定和錯誤文字，再調整對應項目。

介面名稱依擴充作者目前說明整理；若版本改名，以實際介面及官方文件對照。MV 這段產出幾何，貼圖在後面的 Blender 階段處理。

來源：[MV 安裝與多視圖操作](https://github.com/open-southeners/modly-hunyuan3d-mv-extension)。

### 5-2. 匯出前先旋轉檢查

| 檢查點 | 看什麼 |
| --- | --- |
| 資產數量 | 應該是一個人物或道具；若出現四個人物，先回頭查 Input Layout |
| 輪廓 | 正、左、背、右都接近參考圖，側面厚度合理 |
| 肢體 | 手臂、腿、腳沒有黏在一起或缺失，T-pose 可辨識 |
| 配件 | 人物與獨立背包仍分開處理，肩帶輪廓符合設定 |
| 大面缺陷 | 沒有明顯穿洞、懸空碎片、多出頭手或異常大塊幾何 |

模型幾何有問題時，先修正參考圖或重做模型。上材質無法補回缺掉的手，也無法把兩條黏住的腿變成可正常行走的拓撲。

匯出 GLB，放進 01_source/asset_source.glb。把四視圖、正面定稿、必要的獨立側面與背面圖放進 02_reference/；準備簡短角色規格，寫明固定色彩、左右差異與哪些配件獨立。

**四視圖是外觀與投影參考。** 不能把整張 2×2 圖直接接上模型的 UV，就認為四個角度已經貼到正確表面。

## 6. 交給 Codex：先檢查模型與製作用途

第一次請 Codex 處理時，先說明成果要「靜態展示」或「之後要動」。可用的靜態幾何不一定適合肘、膝、肩與髖關節變形；若確定要動畫，拓撲問題宜在花時間精修貼圖前找出。

### 給 Codex 的指令 C：讀取、檢查、四視灰模

~~~text
請讀取 scenario-blender-expert、scenario-blender-retopology、blender-asset-qa 與 scenario-blender-lighting-rendering。

來源模型：01_source/asset_source.glb
參考資料：02_reference/
預定用途：[靜態展示／後續要待機與走路動作，請選一項]

(1) 先讀取角色規格與參考圖；保留原始 GLB，建立獨立工作檔。
(2) 建立並執行 scripts/inspect_asset.py，輸出物件與網格數、三角面數、尺寸、縮放、法線、材質、UV、圖片、骨架、動畫及 shape keys 狀態。
(3) 若有破面、非預期重疊、分離碎片、退化面或難以變形的關節拓撲，指出具體位置與對後續工作的影響。開口要依資產設計判斷，避免把合理開口全都封住。
(4) 建立正面、角色自身左側、背面、角色自身右側的同倍率驗收相機，另補一張斜角圖，輸出到 06_review/。先對齊模型實際朝向，不要盲猜座標軸。
(5) 若需要修正拓撲，先給最小修正方案與預期影響；只做貼圖時保留可用輪廓。需要動畫時，先檢查肩、肘、髖、膝等區域。
(6) 將報告寫到 logs/mesh_audit.md；可看圖時實際開啟驗收圖，不能看圖時明說並交給我確認。

請先完成檢查、工作檔與驗收圖，列出影響製作的必要修正，等我確認。
~~~

**你要確認：** 模型正反面辨識正確、四張圖倍率一致、人物沒有被翻面或拉長；有問題時，用「哪個視角、哪個部位、看到什麼」描述。

角色沒有固定通用面數。先依輪廓、變形需求與展示距離決定，再談減面；《萬安出口》曾為次要背包挑選的面數不應套到所有角色。

## 7. 材質分區：先讓配色與部位正確

AI 建模結果常是一個連在一起的網格。Codex 需要辨識哪些面屬於皮膚、頭髮、衣服與鞋子；單靠高度切分，可能把垂下的手當成褲子，也可能把袖口與手臂混在一起。

第一版先用明顯的暫時色塊標出區域。你確認分區後，再換正式配色、粗糙度與紋理。臉和眼睛若在幾何上沒有足夠資訊，需要局部參考圖、投影或手動修補。

### 給 Codex 的指令 D：分區與配色預覽

~~~text
請讀取 scenario-blender-expert、scenario-blender-texturing-shading 與 scenario-blender-lighting-rendering，從已確認的 Blender 工作檔繼續。

(1) 依 02_reference/ 與角色規格，先建立皮膚、頭髮、上衣、褲子、鞋與獨立配件的材質區域表；實際沒有的部位不用新增。
(2) 先用易辨識的暫時色塊呈現面集合，輸出四視圖及手、袖口、臉等交界特寫。不要只依高度或左右座標武斷分區。
(3) 對無法可靠辨識的面區，標出位置與候選分法，讓我確認。不要把無法辨識寫成已完成。
(4) 我確認分區後，才按參考圖換成正式色彩與基本 PBR 參數；使用中性照明檢查，另提供容易看清底色的版本。
(5) 保留皮膚、布料、皮革、橡膠或金屬之間的材質差異；不必一開始就加大量污漬與細紋。
(6) 另存工作檔並回報分區依據、已確認內容與待修部位。

這一輪先提交分區預覽，等我確認後再進行細節貼圖。
~~~

若這時已滿足簡單風格的靜態需求，部分材質可用 Principled 的固定色彩與參數交付；需要圖片紋理、程序效果或高低模細節時，繼續 UV 與烘焙。

## 8. UV、參考圖與烘焙：把材質做成可攜貼圖

### 8-1. 先決定怎麼取得表面細節

| 方式 | 適合用途 | 要注意 |
| --- | --- | --- |
| 色塊與 PBR 參數 | 先完成一致配色、卡通或簡單 NPC | 不能憑空增加參考圖裡的細部圖案 |
| 程序材質 | 衣料、塑膠、細微粗糙度、規律紋理 | 複雜節點效果要烘成圖片，才能可靠帶到一般 GLB |
| 對齊參考圖投影 | 臉部、胸前圖案、背面設計 | 要處理遮擋、側面拉伸、接縫與多視角顏色差異 |
| 局部繪製／修補 | 眼睛、文字、袖口接縫、圖案邊緣 | 真正筆刷操作可能需要 Blender 視窗；背景腳本能力不保證涵蓋每種筆刷 |

一張 2D 圖沒有提供背面真實資訊。缺少的細節先決定簡化方案，或補充背面／側面參考；不要讓 Codex 把猜測寫成從原圖讀到的內容。

### 給 Codex 的指令 E：UV 與局部紋理

~~~text
請讀取 scenario-blender-expert、scenario-blender-uv-baking 與 scenario-blender-texturing-shading。

(1) 檢查現有 UV 是否可用。可用的先保留；沒有 UV 或確實不適用時，再建立新 UV，記錄接縫、重疊與貼圖密度。
(2) 在臉、手、衣物圖案與鞋等重要部位檢查拉伸。需要左右不同圖案的部位，避免用鏡像重疊 UV 抹掉左右差異。
(3) 先以簡單棋盤或測試圖確認 UV，再處理正式圖片。
(4) 四視圖只作對照；若採投影，先取得單獨視角，對齊相機、輪廓與可見表面，處理遮擋，避免把背面投影到正面。
(5) 每次只處理一個指定部位：[填臉部／上衣／背包等]。缺少參考的面先採已確認的簡單材質。
(6) 輸出該部位的正視、側視、斜角與接縫特寫，列出投影或修補後仍有的問題。

先完成 UV 檢查與指定部位預覽，等我確認再擴展到其他部位。
~~~

### 8-2. 烘焙輸出怎麼選

一般 GLB 的金屬／粗糙度 PBR 可以使用 Base Color、Roughness、Metallic、Normal 等資料。不是每個角色都必須產生所有貼圖：固定值足夠就保留固定值；需要細節才增加圖片。

| 輸出 | 用途 | 常見檢查 |
| --- | --- | --- |
| Base Color | 材質本色與圖案 | 顏色正確；本教學的一般 PBR 主線不把場景陰影烘死在底色 |
| Roughness | 表面粗糙或光滑 | 資料貼圖用 Non-Color；沒有把黑白方向接反 |
| Metallic | 金屬區域 | 布料、皮膚等一般維持非金屬；固定值可省貼圖 |
| Normal | 不改輪廓的表面凹凸 | Non-Color、切線空間，方向符合 glTF 的 +Y 慣例 |
| AO（需要時） | 局部遮蔽資訊 | 依 glTF 支援方式連接，避免無意間重複加深陰影 |

Blender 的 Noise、ColorRamp、複雜混合節點不會整套變成 glTF 的執行節點。先把需要的效果烘成影像，再接回匯出器能辨識的材質。若使用合併通道貼圖，glTF 的 AO／Roughness／Metallic 對應 R／G／B；交給 Codex 按實際匯出器處理，不要自己把三張圖隨意混合。

來源：[Blender glTF 材質文件](https://docs.blender.org/manual/en/5.3/addons/scene_gltf2.html)、[Cycles 烘焙](https://docs.blender.org/manual/en/latest/render/cycles/baking.html)。

### 給 Codex 的指令 F：先測小圖，再輸出正式貼圖

~~~text
請讀取 scenario-blender-uv-baking、scenario-blender-texturing-shading、scenario-blender-export。

(1) 先說明哪些材質可直接匯出，哪些效果需要烘焙；保留已確認的配色和分區。
(2) 先在一個簡單區域以 512 像素測試 UV、目標 Image Texture 節點、色彩空間與烘焙路徑。Metal 可用時先測；若失敗，保留錯誤並以 Cycles CPU 做同一測試。
(3) 小測試成功後，角色資產先以 2048 像素作為整體貼圖的起始建議；依實際畫面距離、可用記憶體與細節需求調整。這是本教學建議，不是軟體硬性限制。
(4) 匯出必要的 Base Color、Roughness、Metallic、Normal 等影像；不需要的貼圖用相容常數。Base Color 不加入本場景的燈光陰影。
(5) 確認 UV 島邊緣留白，檢查接縫、空白塊、黑圖、遺漏面與法線方向，將影像保存到 04_textures/。
(6) 將最終材質接回 glTF 支援的 Principled＋圖片節點配置；列出圖檔名稱、尺寸、色彩空間、用途和材質對應。
(7) 另存 Blender 工作檔，提供中性燈光四視圖與重要接縫特寫。

只有實際完成的小測試與貼圖可以寫成功；未執行的設定或尚未存檔的影像要另外標示。
~~~

512／2048 是本教材用來縮小試錯成本的建議。高解析度不會自動修好分區、UV 或投影錯誤；先修影像內容，再提高尺寸。

來源：[Blender Cycles GPU 與 Metal](https://docs.blender.org/manual/en/latest/render/cycles/gpu_rendering.html)。

## 9. 匯出 GLB：在乾淨場景重新載入才算驗收

### 給 Codex 的指令 G：匯出與重新匯入

~~~text
請讀取 scenario-blender-export、scenario-blender-lighting-rendering 與 blender-asset-qa。

(1) 從目前已確認工作檔輸出一般 glTF 2.0 的 GLB。第一版以通用 PBR 與內嵌圖片為主，先完成未壓縮版本。
(2) 核對要輸出的物件、方向、單位、尺寸、材質、圖片與必要的動畫片段；不要把驗收相機、燈光或測試物件混入資產。
(3) 另開乾淨 Blender 程序／場景，只匯入剛產出的 GLB，再建立相同驗收燈光和相機。
(4) 比較匯出前後的尺寸、輪廓、材質、影像、UV、骨架與動畫。輸出重新匯入後的正、左、背、右與斜角圖。
(5) 實際查看圖片，檢查白模、缺圖、翻面、透明度、粗糙度、接縫與漏掉的配件；不能看圖就交給我判讀並標示。
(6) 若採壓縮或額外 glTF extension，先確認最終讀取器支援。通用版先通過，才另外輸出最佳化版本。
(7) 將匯出命令、結束碼、檔案大小與比對結果記入 logs/export_review.md。

交付：
可編輯 BLEND、最終 GLB、必要圖片貼圖、四視驗收圖、處理腳本與簡短交接說明。
每次對外交付使用新檔名並附 Asia/Taipei 時間碼 _YYYY-MM-DD_HH-MM-SS，保留來源與前一個已通過版本。
~~~

GLB 讀得到不代表材質完整。請真的開匯出檔；Blender 工作檔內看起來正常、外部 GLB 白掉，是兩個不同的結果。

來源：[Scenario 匯出技能](https://github.com/scenario-labs/skills/blob/main/skills/dcc/blender/scenario-blender-export/SKILL.md)、[Blender glTF 文件](https://docs.blender.org/manual/en/5.3/addons/scene_gltf2.html)。

## 10. 動作選修：先骨架，再待機與走路

### 10-1. 讓角色動起來之前

人物四視圖沿用 T-pose。綁骨前先確認肩、肘、髖、膝等位置有足夠且合理的幾何；自動權重只提供起點，實際抬手、彎肘、抬腿後才看得出品質。

若來源已有骨架，先檢查並沿用適合的部分。新建時選一套正式骨架方案；Scenario 與 EL4CTEO 的綁骨技能共同提供參考與工具，不各做一份互相覆蓋。

獨立背包可以依需求掛到適合的骨頭，或使用少量必要權重；手持物先考慮掛點。是否需要變形，依實際動作決定。

### 給 Codex 的指令 H：骨架與關節驗收

~~~text
請讀取 scenario-blender-expert、scenario-blender-rigging、blender-character-rigging、blender-core 與 blender-asset-qa。

目標是讓這個已確認角色接著製作待機與走路動作。

(1) 先檢查模型原本有無骨架、shape keys 與動畫；回報骨名、朝向及縮放。保留已可用資料。
(2) 選定一套正式骨架方案。若使用 Rigify，先確認本機可用與對目前 Blender 版本的安裝／啟用方式。
(3) 保持已確認 T-pose 與外觀，依實際關節位置建立或修正骨架、權重與必要掛點。
(4) 用站立、抬臂、彎肘、抬腿、彎膝等測試姿勢檢查肩腋、手肘、髖與膝；輸出多視角圖片。
(5) 指出穿模、塌陷、拉絲、左右權重錯誤與未綁定部位；必要時局部修正拓撲或權重，並保留修改前版本。
(6) 背包與手持物維持獨立資產，依用途建立掛點或權重，檢查與身體的間距。
(7) 回報正式骨架名稱、已測姿勢與剩餘缺陷。先交付姿勢測試，等我確認再作動畫。
~~~

### 給 Codex 的指令 I：第一組動作

~~~text
請讀取 scenario-blender-animation 與 scenario-blender-export，使用剛通過驗收的骨架。

先做兩個命名清楚的動作片段：
(1) Idle：自然待機，約 3 秒，30 fps，循環。
(2) Walk_InPlace：原地走路，約 1 秒，30 fps，循環。

上述秒數與 fps 是本課起始設定，可依角色節奏提出調整。

要求：
(1) 先確認動作在哪個骨架上，動作片段命名固定，避免誤覆寫其他動作。
(2) 檢查重心、左右腳交替、膝蓋方向、手臂擺動、肩帶穿模及循環接縫。
(3) 原地走路需說明站立階段腳相對身體的移動，並在配合角色前進的預覽中檢查地面接觸；不能只憑原地播放就宣稱沒有腳滑。
(4) 匯出前，將必要控制器／約束效果烘到可匯出的骨架關鍵格，確認 GLB 內確實有 Idle 與 Walk_InPlace clips。
(5) 重新匯入 GLB 並實際播放兩個 clips；提供正常速度預覽、側面腳部特寫、循環首尾對照與剩餘問題。

先完成這兩個動作並驗收，其他動作另開一輪。
~~~

### 10-2. 戰鬥動作參考怎麼用

只有確定要揮擊、受擊或閃避時，再讀取先前保存的 Game Dev Combat Animation。可採用「預備 → 發力 → 接觸 → 收勢」的分段方式，從側面看弧線、從遊戲鏡頭看可讀性。

### 給 Codex 的指令 J：使用戰鬥動作方法

~~~text
請閱讀 references/skill_sources/game-dev-combat-animation/ 的動作設計與驗收文件，並結合本專案已確認的骨架。

本次動作：[例如右手揮擊一次後回到待機]

(1) 先將動作拆成預備、發力、接觸與收勢，說明腳、骨盆、胸、肩、肘、手與道具如何配合。
(2) 讀取本案骨名、骨軸、動作 API 與檔案結構；需要量測時，依本案另寫 probes。
(3) 原技能的 Thornvigil、HumGen、私人路徑、帳號與素材偏好、發布授權都只屬原作者案例，不套用到本專案。
(4) 不執行原始 Thornvigil install.sh，不沿用其中的 commit、push 或發布流程。
(5) 先交簡單動作，輸出側面、正面與實際遊戲相機預覽，以及逐幀的關節／穿模問題。比較修改前後是否改善。

本輪只處理動作與驗收，特效在動作確認後另外加入。
~~~

來源：[Scenario Rigging](https://github.com/scenario-labs/skills/blob/main/skills/dcc/blender/scenario-blender-rigging/SKILL.md)、[Scenario Animation](https://github.com/scenario-labs/skills/blob/main/skills/dcc/blender/scenario-blender-animation/SKILL.md)、[Game Dev Combat Animation](https://github.com/MengTo/Skills/blob/main/agent-skills/game-combat/game-dev-combat-animation/SKILL.md)。

## 11. 場景選修：先空間尺寸，再道具、燈光與細節

場景可以直接用 Blender 的幾何與程序工具製作。牆、地板、門框、天花板先建立正確尺寸，再擺家具與角色；單個道具需要複雜外形時，才接前面的參考圖與建模流程。

場景不套用人物四視圖的格子規則。要提供的是平面配置、尺寸、觀看位置、角色活動範圍、風格與必要道具清單。

以下是教學用的走廊例子，尺寸由本教材示範，沒有宣稱是《萬安出口》的原場景尺寸。

### 給 Codex 的指令 K：走廊場景

~~~text
請讀取 scenario-blender-expert、scenario-blender-hard-surface、scenario-blender-geometry-nodes、scenario-blender-lighting-rendering 與 scenario-blender-export。

教學場景：寬 3 公尺、長 8 公尺、高 2.8 公尺的室內走廊，兩側有門框，牆邊放一張長椅。風格採簡單可辨識的遊戲場景。
角色：使用本專案已完成的 GLB，作為比例參考。

請依序執行：
(1) 先依公尺建立地板、牆、天花板、門洞與角色位置，列出尺寸、座標軸及資產命名，輸出俯視與人眼高度預覽。
(2) 等我確認空間後，再加入門框、長椅、燈具與必要牆面細節。
(3) 重複模組可使用 Geometry Nodes 或實例；保留可編輯工作檔，另準備符合目標 GLB 匯出方式的幾何版本。
(4) 加上中性工作燈光檢查材質與穿插，再做一版有氣氛的展示照明。
(5) 檢查牆面厚度、門框交界、重疊面、懸空物件、法線、角色尺度及實際視角能看見的範圍。
(6) 整理可重用的模組與獨立道具；有碰撞需求時另外說明碰撞幾何與目標引擎的接法。
(7) 匯出後重新載入 GLB，檢查程序實例、材質和幾何是否真正保留。

先提交空間與尺寸預覽，等我確認再加入細節與氣氛燈光。
~~~

Geometry Nodes 的節點圖保存在 BLEND 工作檔；一般 GLB 不會接收整套 Blender 程序系統。要輸出的是當下結果幾何或目標讀取器支援的實例表示，需檢查匯出結果。Blender 的世界環境、渲染器與後製也不會整套轉進 Three.js，展示端需要另設。

來源：[Geometry Nodes 技能](https://github.com/scenario-labs/skills/blob/main/skills/dcc/blender/scenario-blender-geometry-nodes/SKILL.md)、[Hard Surface 技能](https://github.com/scenario-labs/skills/blob/main/skills/dcc/blender/scenario-blender-hard-surface/SKILL.md)、[Lighting Rendering 技能](https://github.com/scenario-labs/skills/blob/main/skills/dcc/blender/scenario-blender-lighting-rendering/SKILL.md)。

## 12. Three.js 展示與 rng-vfx：把成果放進可操作場景

這一階段使用 Three.js 技能與 rng-vfx。先讓 GLB 能正常載入、旋轉、播放動畫，再加效果，才能看出錯誤是資產還是顯示程式造成。

如果接入既有專案，先讀 package.json 與 lockfile，按實際 Three.js 版本修改；不能因為技能範例用了較新版本，就直接升級整個專案。

### 給 Codex 的指令 L：模型展示與動畫播放

~~~text
請讀取 threejs-fundamentals、threejs-loaders、threejs-animation 與 threejs-lighting。

請在獨立的 viewer/ 資料夾建立本機 Three.js 展示，載入本專案已通過驗收的 GLB。

(1) 先讀現有套件與版本；新專案固定套件版本並保留 lockfile。技能範例按本案實際版本調整。
(2) 第一次用 WebGLRenderer 建立基本展示。相機能旋轉、縮放與重設，畫面隨視窗調整。
(3) 清楚顯示載入中、成功與失敗；只有實際載入完成才顯示成功。
(4) 有動畫時列出 GLB 真正存在的 clips，提供選擇、播放、暫停、速度及循環控制；沒有動畫時說明狀態。
(5) 提供中性燈光與展示燈光切換，方便比對材質。先保留沒有後製效果的驗收畫面。
(6) 啟動本機 HTTP／開發伺服器，交付可開啟的 localhost 網址與停止方法。不要只叫我雙擊 HTML 後猜測外部模型為什麼載不到。
(7) 檢查實際 GLB 的材質、動畫、尺度、方向與貼圖；如果用了壓縮，確認相應 decoder 可用。

先完成資產載入與播放，待確認後再加入特效。這一輪不發布網站。
~~~

### 給 Codex 的指令 M：加入一個可關閉的特效

~~~text
請讀取 rng-vfx、threejs-shaders 與 threejs-postprocessing，在已能正常顯示資產的 viewer/ 繼續。

本次只加一種效果：[例如腳邊短暫出現一圈青色光環]
視覺風格：[填寫寫實／風格化／卡通等]
觸發方式：[例如按按鈕]

(1) 先說明效果的出現、擴散、衰減與結束，使用者需能看清輪廓與作用範圍。
(2) 將效果和角色資產分開管理，提供開關及重播。關閉效果後，模型仍能正常顯示。
(3) 需要 bloom 時才用後製；保留無 bloom 的畫面，不用過亮效果掩蓋形狀。
(4) 按目前 renderer 與 Three.js 版本選擇相容寫法；不要混用 WebGPU／TSL 與不相容的 WebGL 範例。
(5) 確認反覆播放後，粒子、材質、幾何與計時器能釋放或重用；記錄簡單的效能觀察。
(6) 提供實際遊戲相機距離的預覽，檢查效果是否遮住角色或重要資訊。

交付可運作的展示程式、效果設定與預覽。說明哪些效果由 Three.js 程式提供，哪些內容包含在 GLB。
~~~

來源：[Three.js 技能目錄](https://github.com/CloudAI-X/threejs-skills)、[rng-vfx 正式專案](https://github.com/MRRengi/rng-vfx)。

## 13. 常見卡關與返工指令

| 現象 | 先查哪裡 | 下一步 |
| --- | --- | --- |
| 找不到 Blender | Codex 執行環境與安裝路徑 | 回到[指令 A](#給-codex-的指令-a自動準備執行環境與資料夾)，讓 Codex 自行尋找或下載準備相容版本 |
| bpy 安裝失敗 | Python 版本、macOS、CPU 架構與 wheel 支援 | 查官方對應版本，另建相容環境，必要時改用完整 Blender |
| 已裝 bpy，但 blender 指令不存在 | 技能是否要求完整 Blender CLI | 改用 Python 執行器並適配技能，或由 Codex 準備完整 Blender |
| Skills 顯示已裝，但找不到腳本 | 是否只有 SKILL.md、Scenario 是否並排 | 補完整資料夾，列出實際缺少檔案 |
| 5.x 腳本出現屬性不存在 | 實際 Blender 版本與 API | 依當前版本改寫該段，保留完整 traceback |
| MV 產出四個人物 | Input Layout 與四格排列 | 明確選 2x2 view sheet，重新檢查輸入 |
| 上衣與手臂被塗成同色 | 材質分區的面集合 | 先回到色塊分區圖，修正選面 |
| 臉部或側面圖案被拉長 | UV、投影角度與遮擋 | 修正單一部位，補側面參考再試 |
| 烘出黑圖／空圖 | 目標影像、活動節點、UV、物件選取與烘焙設定 | 先用單一物件與 512 圖重現，再修最小原因 |
| Metal 失敗或記憶體不夠 | 裝置、材質複雜度、貼圖尺寸 | 留錯誤，改 CPU 小測試或降低作業量 |
| Blender 看得到，GLB 白掉 | 圖片是否保存、材質節點是否受支援 | 檢查匯出報告與重新匯入結果 |
| 動作播放時衣服拉絲 | 骨架、權重、拓撲與縮放 | 回到關節測試，修權重或局部網格 |
| GLB 沒有動畫 | 動作片段、烘焙與匯出設定 | 列出實際 clips，重新匯入播放 |
| 場景物件匯出後消失 | 實例、修改器、選取範圍與匯出設定 | 檢查當下幾何輸出，保留原程序工作檔 |
| 網頁模型載不到 | URL、本機 HTTP 服務、載入錯誤與 decoder | 看瀏覽器真實錯誤，先讓未壓縮 GLB 正常載入 |

### 給 Codex 的指令 N：最小範圍返工

~~~text
這一輪只修下面的問題：

(1) 工作版本：[檔名]
(2) 問題位置：[視角／物件／部位／動作片段與時間]
(3) 實際現象：[具體描述，附截圖或錯誤文字]
(4) 期待結果：[可驗收的目標]
(5) 已確認要保留的內容：[例如臉、身高、衣服顏色、正式骨架]

請先查看對應檔案、圖片或錯誤，判斷最小原因，再修改直接相關部分。其他可獨立完成的檢查可以繼續，不用反覆詢問已提供的資訊。

保留修改前版本，輸出相同相機／相同動作時間的前後對照。重新驗收會受影響的 GLB、貼圖或動作，回報實際結果與仍未確認的項目。
~~~

若你只能說「怪怪的」，先補一張截圖，圈出部位，寫「比參考圖寬了」「袖子被當成皮膚」「背包穿進肩膀」等可觀察差異。這會讓 AI 的修正範圍清楚很多。

## 14. 最後交付與快速操作順序

### 14-1. 交付清單

| 成果 | 必要內容 |
| --- | --- |
| 原始素材 | 來源 GLB、正面定稿、四視圖與角色規格 |
| 可編輯檔 | 保留階段版本的 BLEND，圖檔路徑可解析或已打包 |
| 最終資產 | 已重新匯入驗收的 GLB；需要時另附圖片貼圖 |
| 視覺證據 | 正、左、背、右與斜角圖；有動畫再附播放與關節檢查 |
| 可重現工作 | scripts、環境版本、技能清單與匯出紀錄 |
| 展示程式（選修） | viewer/ 原始碼、依賴版本、啟動與停止說明 |
| 交接說明 | 已完成範圍、已知缺陷、未實測環境與下一步 |

### 14-2. 首次使用的建議流程

1. 在 Mac 開啟本機 Codex 專案，貼[第 2 節的指令 A](#給-codex-的指令-a自動準備執行環境與資料夾)，讓它自動準備 Blender 執行環境與資料夾。
2. 貼[第 3 節的指令 B](#給-codex-的指令-b一次準備整組技能)，完成技能安裝與清單確認。
3. 用[第 4 節](#4-指揮生圖-ai-製作四視圖)指揮生圖 AI，保存定稿與四視圖。
4. 按[第 5 節](#5-在-modly-用四視圖生成來源-glb)在 Modly 生成 GLB，放入來源資料夾。
5. 依序使用[指令 C](#給-codex-的指令-c讀取檢查四視灰模)、[指令 D](#給-codex-的指令-d分區與配色預覽)、[指令 E](#給-codex-的指令-euv-與局部紋理)、[指令 F](#給-codex-的指令-f先測小圖再輸出正式貼圖)、[指令 G](#給-codex-的指令-g匯出與重新匯入)；每輪看完預覽，再往下做。
6. 靜態資產完成後，依用途選[第 10 節動作](#10-動作選修先骨架再待機與走路)、[第 11 節場景](#11-場景選修先空間尺寸再道具燈光與細節)、[第 12 節展示與特效](#12-threejs-展示與-rng-vfx把成果放進可操作場景)。

完成[指令 A](#給-codex-的指令-a自動準備執行環境與資料夾)、[指令 B](#給-codex-的指令-b一次準備整組技能)的環境與技能準備後，已有 GLB 和參考圖時，可以略過[第 4 節](#4-指揮生圖-ai-製作四視圖)、[第 5 節](#5-在-modly-用四視圖生成來源-glb)，從[指令 C](#給-codex-的指令-c讀取檢查四視灰模)開始；只需要製作場景時，可以接續[指令 K](#給-codex-的指令-k走廊場景)，再加入已有角色。

本文的指令需依階段交給生圖 AI 或本機 Codex 執行。閱讀教材不會自動安裝技能或啟動 Blender；官方連結、技能與模型下載，以及服務型生圖仍需要網路。

## 15. 來源與查核範圍

本教材查核日期為 2026-12-02。GitHub 的 main 分支與軟體介面會更新；安裝時請記錄實際版本或 commit。教材中的尺寸、貼圖解析度、動畫秒數與分階段指令屬本次教學建議。

1. [Modly 主專案／Apple Silicon 支援](https://github.com/lightningpixel/modly)
2. [Modly 官方安裝](https://modly3d.app/docs/install)
3. [Hunyuan3D 2 MV：安裝、四視圖與記憶體估計](https://github.com/open-southeners/modly-hunyuan3d-mv-extension)
4. [MV 四格裁切程式](https://github.com/open-southeners/modly-hunyuan3d-mv-extension/blob/main/generator.py)
5. [Blender 官方下載](https://www.blender.org/download/)
6. [Blender 硬體與 macOS 要求](https://www.blender.org/download/requirements/)
7. [Blender macOS 命令列](https://docs.blender.org/manual/en/latest/advanced/command_line/launch/macos.html)
8. [Blender 命令列參數](https://docs.blender.org/manual/en/latest/advanced/command_line/arguments.html)
9. [Blender Cycles GPU／Metal](https://docs.blender.org/manual/en/latest/render/cycles/gpu_rendering.html)
10. [Blender Cycles 烘焙](https://docs.blender.org/manual/en/latest/render/cycles/baking.html)
11. [Blender glTF 2.0](https://docs.blender.org/manual/en/5.3/addons/scene_gltf2.html)
12. [Codex 官方技能文件](https://learn.chatgpt.com/docs/build-skills)
13. [官方開始使用說明](https://learn.chatgpt.com/docs/quickstart)
14. [Scenario Blender 家族：版本、完整安裝與背景執行](https://github.com/scenario-labs/skills/blob/main/skills/dcc/blender/README.md)
15. [EL4CTEO Blender skills](https://github.com/EL4CTEO/blender-skills)
16. [CloudAI-X Three.js skills](https://github.com/CloudAI-X/threejs-skills)
17. [MRRengi rng-vfx](https://github.com/MRRengi/rng-vfx)
18. [Game Dev Combat Animation](https://github.com/MengTo/Skills/tree/main/agent-skills/game-combat/game-dev-combat-animation)
19. [Blender as a Python Module：與背景模式的差別](https://docs.blender.org/api/current/info_advanced_blender_as_bpy.html)
20. [官方 bpy 5.3.0：Python 與 Mac 套件條件](https://pypi.org/project/bpy/5.3.0/)
21. [Blender macOS 安裝與多版本位置](https://docs.blender.org/manual/en/latest/getting_started/installing/macos.html)

技能的精確子資料夾已列在[第 3 節](#3-技能清單模型動作場景與特效各有分工)，材質、骨架、動畫、場景等章節另附對應主文件。查核包含公開文件、技能內容與相關程式；尚未包含讀者實際 Mac 環境的安裝、GPU 烘焙、角色綁骨或瀏覽器執行結果。

## Navigation

* [返回 3D 資產製作教學索引](README.md)
* [返回 Case Notes](../README.md)
* [返回根 README](../../README.md)
