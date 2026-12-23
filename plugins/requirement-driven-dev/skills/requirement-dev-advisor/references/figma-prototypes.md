# Figma Design 原型发现、读取与刷新

适用于分析包含多个版本、需求分组或历史画稿的 Figma Design 文件，也支持直接提供单个 Frame 的链接。目标是为需求分析和 Coding Agent 指南准备可追溯的原型证据。

## 1. 发现原型与确认范围

1. 先查用户提供的原型索引、当前输出目录的 `figma-index/manifest.json`、可复用截图和 PRD 中的版本信息。用户已明确给出目标 Frame 或准确截图时，可以直接进入按需读取。
2. 用现有画布总览图识别版本区块、分隔线、分组和 Frame 排列。需要看清标题时再用版本区域图或局部放大截图。可通过已授权的浏览器补图，或请用户提供刚好覆盖缺口的图片。默认用视觉识别，必要时结合可用的 OCR。
3. 以「版本 → 分组 → Frame」记录可见标题、颜色、位置、顺序、缩略图和识别把握。读不清的原文记为 `unknown`，可保留看清的部分。颜色和空间位置用于找图，业务归属与交互关系仍需 PRD、可交互预览或用户确认。截图无法提供 Figma Node ID，未知时填 `null`。
4. 用 PRD、指定版本或用户给出的链接锁定目标，可一次确定多个需求。历史版本、同名 Frame 或相似状态仍有歧义时，展示少量候选及其截图位置，把选择问题并入现有澄清回合。其余可确认的需求继续分析。

发现阶段默认不调用 Figma MCP。仅有文件链接且缺少定位证据时，先使用可读取的总览图，或请求目标版本截图、一个父容器链接。已知目标区域并且其 Page 无法确定时，如当前工具支持，可用一次省略 `nodeId` 的 `get_metadata` 获取顶层 Page 清单，再仅定位相关 Page。切勿遍历全部 Page 来试探范围。

## 2. 按需读取已选目标

1. **先复用。** 高分辨率目标截图已能支撑界面规格时直接使用。可用的已确认 Node ID、结构和设计上下文均优先用本地缓存。文件或节点 URL 有 `node-id` 时可提取并规范化为 `123:456`。分支链接使用分支的 key，避免复用主文件的缓存。真实链接可提供 Node ID，链接本身无法证明它是 Page、父容器或目标 Frame。
2. **按父节点批量定位。** 目标 Frame 的 ID 缺失时，优先用已知的最小真实父容器，例如 Section 或父 Frame，调用 `get_metadata` 一次。解析实际返回的 XML，按名称、类型、层级、位置、尺寸和画布顺序匹配其后代 Frame。彩色分隔线可能只是普通图层，视觉分组没有独立父节点时才上移至包含目标的最近已知容器，必要时取相关 Page。普通 Frame 的返回范围不能覆盖兄弟节点。响应截断时仅缩窄到必要的子容器。仍有歧义时记录候选及依据，集中确认一个父容器链接或局部截图，避免逐个索取 Frame 链接。
3. **只读缺失的设计证据。** 已定位的 Frame 若缺少清晰图，优先复用已有导出或可授权截取的画面。仅需要渲染图时可按目标调用 `get_screenshot`。确实需要精确布局、样式、组件信息等结构化上下文时，先加载当前 Figma 工具要求的 `figma-design-to-code` 指引，再针对选中 Frame 调用 `get_design_context` 并保留同一响应里的截图。截图缺失或看不清所需细节时才补图。较大的响应按必要子节点缩小范围。按客户端工具说明使用会话和参数。
4. **交付可核对的证据。** 页面的可见内容以清晰截图为依据。`get_metadata` 只证明其返回的节点结构和基础属性，无法佐证按钮文案、状态或交互。无法读取的目标及细节记录为 `UNKNOWN`，只有缺口影响必要需求或验收时才将相关部分标为 `BLOCKED`。缩略图可用于定位，其中可辨认的局部可作为有限证据，不能覆盖不可辨认的状态或文案。

只使用已授权的 Figma 连接、浏览器或用户提供的文件。只读流程无需运行编辑插件，也不修改 Figma 文件。遇到限流或额度耗尽时，本轮停止 Figma MCP 读取并保留已成功取得的缓存。使用现有证据继续可完成的部分，有缺口时提供具体的导出或补图范围。对失败调用先判断原因，只在输入或条件已修正时重试。REST API 有独立的限流规则，避免把它当成绕过 MCP 额度的路径。当前限制和工具能力参照官方文档。 [Tools and prompts](https://developers.figma.com/docs/figma-mcp-server/tools-and-prompts/) · [MCP rate limits](https://developers.figma.com/docs/figma-mcp-server/rate-limits-access/) · [REST API rate limits](https://developers.figma.com/docs/rest-api/rate-limits/)

## 3. 保存索引、缓存和交付图

- 在已选分析输出目录下按需创建 `figma-index/`。`manifest.json` 是可复用索引，`assets/` 保存用于定位的截图或裁剪图，`cache/` 保存有复用价值的节点结构、目标截图和设计上下文。可在索引里引用可访问的用户原图，避免重复复制。路径以 `figma-index/` 为基准，用户原图可记录为附件引用。缺失的可选值写 `null` 或省略。
- `manifest.json` 按 `sources[].versions[].groups[].frames[]` 组织。每个来源记录本地 ID、文件 URL、`fileKey`（只有截图时可为空）、截图来源和读取时间。分组记录本地 ID、标题、颜色和位置。Frame 记录稳定的本地 ID、标签、组内顺序、位置（注明截图坐标或 Figma 坐标）、可选尺寸、缩略图和识别把握。再记录 `nodeId`、ID 来源和候选、范围（已选 / 未选 / 待确认）以及适用的 `Pxx` 或 REQ 对应关系。未获确认的候选 Node ID 另列，不能当作已匹配的 `nodeId`。
- 缓存用 `fileKey + nodeId + dataType` 匹配，`dataType` 为 `metadata`、`screenshot` 或 `design-context`。每条记录附本地路径、来源、`fetchedAt` 和状态（可用 / 过期 / 缺失）。只有本地内容可读且符合目标的版本和精度时才复用。只有临时 URL 的响应不能作为可用的本地缓存。记录实际 MCP 调用的工具、目标、用途、时间和结果，可用 `calls.jsonl` 便于回查。索引和日志不保存凭证或带临时授权的 URL。
- `prototypes/Pxx.<ext>` 仅保存用于交付的可读目标图。`README.md` 链接索引并列出选中范围和待确认项，交付清单给出 Pxx、版本/分组/Frame、原始节点链接或截图来源、本地路径、REQ-ID 和遗漏。未选历史 Frame 留在索引，目标图缺失时在 README 和相关 REQ 记录缺口。Coding Agent 通过本地图做视觉对照，截图不作为产品实现素材。

首次发现的截图索引示例。此时已看到标为 `04` 的 Frame，实际节点尚未查证。

```json
{
  "sources": [{
    "id": "source-01",
    "sourceUrl": "https://www.figma.com/design/EXAMPLE/Example",
    "fileKey": "EXAMPLE",
    "imagePath": "assets/overview.png",
    "readAt": "2026-01-01T10:00:00+08:00",
    "versions": [{
      "label": "v1.40.0",
      "groups": [{
        "id": "group-01",
        "label": "unknown",
        "color": "green",
        "position": { "imagePath": "assets/overview.png", "x": 520, "y": 180 },
        "frames": [{
          "id": "frame-01",
          "label": "04",
          "order": 1,
          "position": { "imagePath": "assets/overview.png", "x": 540, "y": 215 },
          "thumbnailPath": "assets/frame-01.png",
          "confidence": "high",
          "nodeId": null,
          "scope": "待确认"
        }]
      }]
    }]
  }],
  "cache": []
}
```

## 4. 按范围刷新

用户要求刷新，或设计变更、节点失效等迹象使缓存需要验证时，只刷新受影响的版本、分组或 Frame。保留其余条目以及同一原型已分配的本地 ID 和 Pxx。结构变更时重新匹配受影响的 Frame，并更新其关联缓存和时间。已知失效的内容标记为过期。刷新失败时保留上次成功结果及日期，并明确现有证据是否仍适用于目标。全量重建仅在用户明确要求时执行，仍优先用总览图盘点。
