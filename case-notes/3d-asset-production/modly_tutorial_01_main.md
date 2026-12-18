# 3D 資產製作教學

**AI 四視圖 → Modly 混元 MV 建模 → 材質與貼圖 → 動作、場景與展示**

這份教學整理《萬安出口》的資產製作做法，提供可以直接交給生圖 AI 與 Codex 的分階段指令。先完成同一資產的外觀與四視圖，再檢查 3D 幾何，接著處理材質、UV、動作或場景。每一階段保留來源檔，確認結果後再往下做。

教材更新：2026-12-02。本次更新加入由 Codex 自行尋找、下載及準備 Blender／bpy 環境的流程。

## 1. 先依你的電腦選擇閱讀路線

| 你的情況 | 從哪裡開始 | 接下來怎麼做 |
| --- | --- | --- |
| **Apple Silicon（M 系列）Mac** | [第 04 篇：Mac 完整教學](modly_tutorial_04_Mac_howto.md) | 內容已包含四視圖、Modly、Blender 材質、動作與場景。把 [第 05 篇開工包](modly_tutorial_05_codex_skills_bundle.md) 交給本機 Codex，讓它先準備環境與技能。 |
| Windows／Linux，具 NVIDIA GPU，想用 Texturizer 貼圖 | [第 02 篇：AI 四視圖](modly_tutorial_02_hunyuan3d_mv_meta_prompting.md) | 先用 Modly 生成並驗收灰模，再按 [第 03 篇：Texturizer](modly_tutorial_03_texturizer.md) 操作。依實際機器確認套件與 GPU 條件。 |
| Intel Mac | [第 04 篇第 2-1 節：環境分流](modly_tutorial_04_Mac_howto.md#2-1-依電腦環境選擇流程) | 先確認可用的 Blender 版本與技能相容性；可從已有的 GLB 開始。Modly 官方平台目標為 Apple Silicon。 |
| 已有 GLB，準備用 Mac 繼續做材質、動作或場景 | [第 05 篇：Codex 開工包](modly_tutorial_05_codex_skills_bundle.md) | 完成環境與技能準備後，再接[第 04 篇](modly_tutorial_04_Mac_howto.md)對應章節。 |

**使用 Mac 的讀者建議先看[第 04 篇](modly_tutorial_04_Mac_howto.md)、[第 05 篇](modly_tutorial_05_codex_skills_bundle.md)。** 不必預先手動尋找 Blender 路徑；Codex 會先檢查現有環境，缺少時準備相容的完整 Blender 或官方 bpy，並實際測試保存、匯出與渲染。遇到它無法代辦的系統確認或權限步驟，再依具體提示處理。

Texturizer 的這份教學以 NVIDIA GPU 為實際目標。Mac 的材質、UV 與烘焙流程，放在[第 04 篇](modly_tutorial_04_Mac_howto.md)的 Codex＋Blender 路線。來源：[Modly 平台說明](https://github.com/lightningpixel/modly#platform-notes)、[MV 擴充支援與需求](https://github.com/open-southeners/modly-hunyuan3d-mv-extension#requirements)、[Texturizer 硬體說明](https://github.com/cocktailpeanut/texturizer#vram-notes)。

## 2. 五份文件各自負責什麼

| 文件 | 內容 | 適合怎麼用 |
| --- | --- | --- |
| [01｜閱讀入口與路線](modly_tutorial_01_main.md) | 本頁：選擇流程、查找文章、確認四視規格。 | 第一次先看。 |
| [02｜指揮 AI 製作四視圖](modly_tutorial_02_hunyuan3d_mv_meta_prompting.md) | 從角色設定、正面定稿、背側設定，到四格驗收與 Modly 建模。 | 想專心練習生圖與多視角建模時使用。 |
| [03｜Texturizer 貼圖](modly_tutorial_03_texturizer.md) | Pinokio 安裝、參考圖、模式選擇、貼圖驗收與排錯。 | 使用符合需求的 NVIDIA 環境時使用。 |
| [04｜Mac 完整流程](modly_tutorial_04_Mac_howto.md) | 自動準備 Blender／bpy、20 個技能、四視建模、材質、UV、骨架、動畫、場景與 Three.js／rng-vfx。 | Mac 端的完整製作流程；四視圖內容已整合在內。 |
| [05｜給 Codex 的開工包](modly_tutorial_05_codex_skills_bundle.md) | 環境準備、技能安裝、來源模型檢查與完整技能連結。 | 整份交給本機 Codex 閱讀並執行，再依[第 04 篇](modly_tutorial_04_Mac_howto.md)逐階段確認。 |

## 3. 所有路線共用的四視圖規格

![Modly 四視圖排列示意：左上正面、右上角色左側且鼻尖朝左、左下背面、右下角色右側且鼻尖朝右；四格等大、姿勢與高度一致。](assets/modly-four-view-layout.svg)

*教學示意。實際交給 MV 的圖片不加文字與格線。*

| 左半邊 | 右半邊 |
| --- | --- |
| 左上：正面 Front | 右上：物件自身左側 Left |
| 左下：背面 Back | 右下：物件自身右側 Right |

1. 四格呈現同一資產、同一姿勢、相同高度與比例。
2. 本教材的人物使用 T-pose；背包與手持物各自製作。
3. 左右依物件自身判定。人物左側面的鼻尖朝畫面左邊，右側面朝畫面右邊。
4. 每個視角留在自己的四分之一畫布內，避免跨格或切掉頭髮、手指、鞋底。
5. 交給 Modly 時，本流程明確選擇 **Input Layout → 2x2 view sheet**。
6. MV 輸出的是幾何模型；先旋轉查看完整一圈，確認輪廓後再進入材質或貼圖。

四格順序、左右定義與幾何輸出依據：[MV 擴充套件說明](https://github.com/open-southeners/modly-hunyuan3d-mv-extension#giving-it-several-views)。T-pose、獨立配件及明確指定輸入排列，是本教材採用的製作流程。

## 4. 記憶體需求要分開看

MV 作者提供的參考為 NVIDIA 約 6 GB VRAM；Apple Silicon 使用 MPS／fp32，作者估計約 12 GB 以上統一記憶體，並註明這是尚未量測的估計。這兩個數字分別對應不同硬體環境；實際能否完成仍需用自己的素材測試。[MV 需求](https://github.com/open-southeners/modly-hunyuan3d-mv-extension#requirements)

Blender／bpy 的版本、Python、CPU 架構與渲染裝置由[第 04 篇](modly_tutorial_04_Mac_howto.md)、[第 05 篇](modly_tutorial_05_codex_skills_bundle.md)的環境指令確認。Texturizer 的硬體與貼圖注意事項請依[第 03 篇](modly_tutorial_03_texturizer.md)逐項檢查。

## 5. 官方入口

1. [Modly 安裝教學](https://modly3d.app/docs/install)
2. [Modly 擴充套件安裝](https://modly3d.app/docs/installing-extensions)
3. [Hunyuan3D 2 MV 擴充套件](https://github.com/open-southeners/modly-hunyuan3d-mv-extension)
4. [Pinokio 下載](https://desktop.pinokio.co/)
5. [Texturizer 專案與操作說明](https://github.com/cocktailpeanut/texturizer)
6. [Blender 官方下載](https://www.blender.org/download/)
7. [Blender as a Python Module](https://docs.blender.org/api/current/info_advanced_blender_as_bpy.html)
8. [官方 bpy 套件](https://pypi.org/project/bpy/)

軟體介面與技能會持續更新。教材已核對公開文件與相關程式；你的機器仍需完成環境測試、模型檢查與實際輸出驗收。保存每輪素材、版本、指令和結果，遇到問題時就能沿原步驟追查。

## Navigation

* [返回 3D 資產製作教學索引](README.md)
* [返回 Case Notes](../README.md)
* [返回根 README](../../README.md)
