# 3D Asset Production Guide

這套教材整理《萬安出口》3D 資產製作時使用的 AI 協作流程。從外觀設定與四視圖開始，接續 Modly 混元 MV 建模、Texturizer 貼圖，再延伸到 Mac Blender、骨架、動畫、場景及展示。五篇文件保留完整操作步驟、可複製指令、驗收方法與技術參考資料。

## Reading Guide

| 文件 | 主題與適用情境 |
| --- | --- |
| [01｜閱讀入口與路線](modly_tutorial_01_main.md) | 依 Windows、Linux、Apple Silicon／Intel Mac 選擇閱讀順序，整理共用四視圖規格 |
| [02｜AI 四視圖製作](modly_tutorial_02_hunyuan3d_mv_meta_prompting.md) | 角色外觀定稿、正背側設定、2×2 四視圖、逐格驗收與 Modly 灰模確認 |
| [03｜Texturizer 貼圖](modly_tutorial_03_texturizer.md) | Pinokio／Texturizer 安裝、Retexture existing mesh 模式、參考圖、UV 與結果驗收 |
| [04｜Mac Blender 完整流程](modly_tutorial_04_Mac_howto.md) | Apple Silicon 環境、Codex 準備 Blender／bpy、技能、材質、骨架、動作、場景與展示 |
| [05｜Codex 開工包](modly_tutorial_05_codex_skills_bundle.md) | 提供 Mac 本機 Codex 的環境準備、技能安裝、來源模型檢查與交接指令 |

初次使用可從[第 01 篇](modly_tutorial_01_main.md)選擇路線。Mac Blender 路線以[第 04 篇](modly_tutorial_04_Mac_howto.md)、[第 05 篇](modly_tutorial_05_codex_skills_bundle.md)為主；多視角建模與 Texturizer 路線可參考[第 02 篇](modly_tutorial_02_hunyuan3d_mv_meta_prompting.md)、[第 03 篇](modly_tutorial_03_texturizer.md)。

## 版本與使用說明

**教材日期：2026-12-02。** Mac Blender／Codex 以 Apple Silicon 為主要路線；Texturizer 須依實際設備核對 GPU 與套件需求。開始製作前，確認目前使用的軟硬體版本，先用小型模型測試生成、貼圖與 GLB 匯出。

## Related Case Notes

* [Enabling Hunyuan Texture Generation in Modly](../enabling-hunyuan-texture-generation-in-modly.md)：Windows／Hunyuan3D Mini／Hunyuan Paint 的實際安裝、編譯與執行排查紀錄；與本教材中的 Hunyuan3D 2 MV 與 Texturizer 路線分開閱讀。
* [Belka 3D Showcase](../belka-3d-showcase.md)：3D 模型完成後的展示網站、管理介面與部署流程。
* [Digital Workflow Prototyping](../digital-workflow-prototyping.md)：AI 協作原型、實機測試、修改與文件化的整體工作方式。

## Navigation

* [返回 Case Notes](../README.md)
* [查看 Selected Works](../../profile/works.md)
* [返回根 README](../../README.md)
