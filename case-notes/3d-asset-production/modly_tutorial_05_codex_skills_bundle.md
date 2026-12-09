# 給 Codex：Mac Blender 自動準備環境、技能安裝與開工指令

本檔可以整份交給 Mac 本機 Codex 閱讀並執行。完整操作與各階段指令請見 [第 04 篇：Mac 完整教學](modly_tutorial_04_Mac_howto.md)。
本包先完成環境與技能，再檢查素材；每一個視覺製作階段需依完整教學逐輪確認。

本專案採 AI 四視圖 → Modly Hunyuan3D 2 MV → Blender 材質／UV／烘焙 → GLB 驗收。
選修包含骨架、動畫、場景與 Three.js／rng-vfx。

## 1. 自動準備實際執行環境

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

## 2. 安裝完整技能與保存動作參考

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

## 3. 安裝後的分工與階段規則

(1) 本機 Blender 是資產製作主線；自行尋找或準備相容環境，優先使用完整 Blender 的背景 Python。採用 bpy 時需確認執行器、外掛與版本相容性。需要 GUI 筆刷時再說明具體步驟。

(2) scenario-blender-expert 統整 Blender 工作。選用 blender-character-rigging 時讀取 blender-core 和 blender-asset-qa；同一角色只有一套正式骨架。

(3) threejs-* 與 rng-vfx 用於展示／遊戲端。先讓 GLB 正常載入與播放，再加 shader、後製與特效。

(4) 先檢查來源與參考圖，再做材質分區預覽；分區確認後才做 UV、圖片與烘焙。若之後要動畫，先檢查關節拓撲。

(5) 原始 GLB 保留。程序材質需轉成可匯出圖片或相容節點；每次交付 GLB 必須重新匯入，實際檢查四視圖、材質與動作。

(6) 沿用完整教學中的 T-pose、獨立配件與角色自身左右規則；已知規格不用重問。缺資料時先完成獨立工作，再指出會影響下一步的缺口。

(7) 使用外部技能時，依本案實際環境、檔案、骨架與軟體版本判斷；範例的私人路徑與發布授權不適用本專案。

(8) 正式對外交付使用全新檔名與 Asia/Taipei 日期時間碼 _YYYY-MM-DD_HH-MM-SS。報告區分已執行、僅檢查程式和未確認結果。

## 4. 有來源 GLB 時進行第一輪模型檢查

先確認 01_source/asset_source.glb 與 02_reference/ 內有實際素材。沒有素材時，交付環境與技能結果，列出需要補齊的檔案；不要自行生成不同角色代替。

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

## 5. 完整技能來源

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

## Navigation

* [返回 3D 資產製作教學索引](README.md)
* [返回 Case Notes](../README.md)
* [返回根 README](../../README.md)
