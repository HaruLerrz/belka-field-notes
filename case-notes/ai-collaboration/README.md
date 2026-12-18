# AI Collaboration & GitHub PR

這裡整理一套可以交接的 AI 協作方式：把需求、審查、實作與驗收分配給不同對話或協作者，再用 GitHub 保存正式工單與版本。內容以一般讀者為對象，從最小團隊的做法開始說明，也提供可直接複製的初始化、交接與實作指令。

## Reading Guide

| 文件 | 適合什麼時候閱讀 |
| --- | --- |
| [讓 AI 組成能交接的專案團隊](ai-collaboration-github-pr-guide.md) | **先從這篇開始。** 一個 AI 帳號即可開始，也可搭配不同 AI 服務；建立獨立工作對話與 GitHub 共用紀錄。了解監工與實作者分工、預備監工接班、工具選擇及 Skill 載入，並查看真實案例與可複製提示詞。 |
| [一件東西為什麼會出現在這裡？](hegelian-design-reasoning-guide.md) | 需要審查介面、遊戲、故事、系統或工作流程的設計理由時，使用「存在、位置、關係」與反事實檢查。 |
| [大型 AI 專案的額度規劃](ai-project-usage-planning.md) | 準備密集開發或升級訂閱時，先安排額度窗口、重設券、施工量與驗收資源。 |

GitHub 的 **Branch（分支）**、**Fork（專案複本）** 與 **Pull Request（PR）** 是這套協作流程的基礎；[主指南第 4 節](ai-collaboration-github-pr-guide.md#4-github-pr把-ai-對話變成有紀錄的工作流程)有白話解釋、兩種實際做法與真實案例。

## Real Example

[belka-avatar-cam PR #1](https://github.com/HaruLerrz/belka-avatar-cam/pull/1) 保存了照片人物動畫與虛擬鏡頭程式的實際協作過程。你可以從 [第一階段正式工單](https://github.com/HaruLerrz/belka-avatar-cam/pull/1#issuecomment-7406775255) 開始，對照 [產品規格](https://github.com/HaruLerrz/belka-avatar-cam/blob/main/docs/product-spec.md) 與 [驗證紀錄](https://github.com/HaruLerrz/belka-avatar-cam/blob/main/docs/verification-expression-profile-consistency.md)，看看需求如何轉成可追蹤的修改與驗收。

## Hegelian Design Reasoning Skill

[**取得原始 `hegelian-design-reasoning.zip`（v1.0.0）**](assets/hegelian-design-reasoning.zip)

ZIP 保留 `hegelian-design-reasoning/SKILL.md` 及 `hegelian-design-reasoning/references/examples-and-evaluation.md`，供支援檔案或 Skill 載入的 AI 環境使用。如何讀取與驗證，請看[主指南第 9 節](ai-collaboration-github-pr-guide.md#9-skill-怎麼帶進專案當平台不會自己載入時)。

## Related Notes

* [Digital Workflow Prototyping](../digital-workflow-prototyping.md)：AI 輔助原型、修改、測試與成果驗證的既有案例。
* [Prompting / Structured Writing](../../prompting/README.md)：早期工作型 Prompt、模組化指令與版本設計。

## Navigation

* [返回 Case Notes](../README.md)
* [返回 Selected Works](../../profile/works.md)
* [返回根 README](../../README.md)
