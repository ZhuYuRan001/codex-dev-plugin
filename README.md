# Requirement Driven Dev · v1.1.0

一个本地 Codex 插件，把需求依据、实现位置、测试用例和审查结果关联起来。可以只做一次分析或审查，也可以在不同会话之间接续同一版本。插件源代码位于 [plugins/requirement-driven-dev](plugins/requirement-driven-dev/)，原目录名保留以免已有工作区路径失效。

## 安装

使用支持 `codex plugin` 的 Codex CLI。从源码目录或解压后的目录执行。请把目录保存在固定位置，本地市场通过该路径找到插件。

```sh
codex plugin marketplace add "$PWD"
codex plugin add requirement-driven-dev@requirement-tools
```

市场入口为 [.agents/plugins/marketplace.json](.agents/plugins/marketplace.json)，复制时保留隐藏目录。打开新会话，在插件列表里选 **Requirement Driven Dev**。已经安装同名独立 Skill 时，在选择器里选插件名下的条目，避免继续调用旧版。原独立副本不会自动合并或更新。安装和使用无需给插件配置密钥。跟踪命令使用 Node.js 20+，无第三方运行依赖。

## 快速开始

选择插件，在业务项目的会话里直接提出任务。以下五句可分别发送，也可按授权范围合并。版本目录、来源和范围换成你的实际项目。

1. “从 frontend 视角分析这份 PRD，输出到 docs/plans/v2。按跟踪模式关联 v1 的旧需求，先生成计划和 QA Case，暂不写业务代码。”
2. “按 docs/plans/v2 实施 REQ-001，用 TDD，停在开发自测完成后。”
3. “独立验收 docs/plans/v2 的 REQ-001。在本地核对原受限类型、正常类型和无权限场景，记录实际参数。不要访问 Staging。”
4. “对 v2 REQ-001 做 full 审查并登记结论。沿提交调用链检查未修改的代码，报告额外改动，不要修复。”
5. “查看 v2 的进度和过期证据，只列出下一步，不改文件。”

单点请求也可直接提出，例如“只审查暂存区”或“把这份正式 QA 用例和自测列表做对比”。一次咨询不必创建版本索引。业务意图不明确时会先检查现有依据，能够维持现状的疑问集中记录，只对影响交付的问题提问。

## 五个入口

| Skill | 职责 |
|---|---|
| [dev-workflow](plugins/requirement-driven-dev/skills/dev-workflow/SKILL.md) | 接续进度、选取阶段、控制范围、汇总交付 |
| [requirement-dev-advisor](plugins/requirement-driven-dev/skills/requirement-dev-advisor/SKILL.md) | 原文、原型、历史变更、依据、验收标准与 Plan |
| [qa-test-advisor](plugins/requirement-driven-dev/skills/qa-test-advisor/SKILL.md) | design、execute、regression、reconcile，分别用于设计、执行、回归和正式用例比对 |
| [requirement-dev-executor](plugins/requirement-driven-dev/skills/requirement-dev-executor/SKILL.md) | minimal、standard、tdd 三种实施策略及开发者自测 |
| [frontend-code-review](plugins/requirement-driven-dev/skills/frontend-code-review/SKILL.md) | technical、requirement、full 三种前端审查，双向核对需求与实现 |

[决策规则](plugins/requirement-driven-dev/shared/policy.md)区分明确需求、必要实现、维持现状和阻塞决策。[前端约定](plugins/requirement-driven-dev/shared/frontend-conventions.md)保留 UI 与业务逻辑拆分、按需求拆分 composable、同实例状态共享、独立实例隔离和常量复用。遵守项目局部规范，额外防御逻辑需要具体风险依据。

## v1.1 的策略选择

分析时 Agent 为每条 REQ 写入 strategy 和 reason。新会话用 status 或 trace 读取原决定。用户可指定某一个维度，其余按[策略规则](plugins/requirement-driven-dev/shared/strategy.md)选择。

| 示例 | 分析深度 | 行为描述 | 验收设计 | 开发方式 |
|---|---|---|---|---|
| 修改按钮文字 | light | plain | basic | minimal |
| 还原复杂页面布局 | standard | plain | atdd | standard |
| 修复独立计算错误 | standard | plain | basic | tdd |
| 取消历史提交限制 | standard | bdd | atdd | tdd |

- **BDD** 用业务正例和反例澄清角色、条件、动作和结果，每条 AC 保存 given、when、expected 和来源。
- **ATDD** 在写业务代码前准备验收用例。运行 `ready` 预检，缺少有效用例时 `ready` 与 `develop` 都会拒绝。basic 允许稍后补齐用例。
- **TDD** 在 `develop` 登记一轮或多轮 Red、Green 和最后的回归。CLI 校验同一轮的 AC、命令、证据和顺序。测试是否真的先执行、失败原因和断言质量需核实实测输出。
- **旧数据** 仍能按 v1.0 规则读取、接续和检查，未记录的策略显示为 null。新建或重新规划需要提供 strategy。旧计划启用策略时先保留历史证据，再显式 replan，并重新核对下游阶段。含新字段的索引需使用 v1.1 CLI。

## 查看可运行样例

[示例项目](examples/submit/)保留了从“类型 1 隐藏按钮”到“所有类型均可按权限正常提交”的真实本地演练。对照 [旧规则](examples/submit/docs/plans/v1/requirements/REQ-001/summary.md)、[变更分析](examples/submit/docs/plans/v2/requirements/REQ-001/summary.md)、[自测过程](examples/submit/docs/plans/v2/requirements/REQ-001/implementation.md)、[QA 证据](examples/submit/docs/plans/v2/requirements/REQ-001/qa-report.md)和[审查报告](examples/submit/docs/plans/v2/requirements/REQ-001/review.md)。[计划输入](examples/submit/docs/plans/v2/requirements/REQ-001/plan.json)和[实施输入](examples/submit/docs/plans/v2/requirements/REQ-001/develop.json)展示了策略与两轮失败、通过证据。示例只使用本地回调，不需要浏览器或真实服务。

```sh
cd examples/submit
CLI=../../plugins/requirement-driven-dev/scripts/workflow.mjs
node --test
node "$CLI" ready docs/plans/v2 REQ-001
node "$CLI" overview docs/plans/v2
node "$CLI" trace docs/plans/v2 REQ-001
node "$CLI" check docs/plans/v2
```

## 跟踪和交接

从业务项目根运行 CLI。完整输入示例、报告路径和状态定义见[工作流协议](plugins/requirement-driven-dev/shared/workflow.md)。`workflow.json` 只记录该版本的索引和快照，文档及代码随业务项目保留。将需要跨设备交接的版本目录与对应代码一同交接，提交前检查脱敏及原型授权。

- `status`、`overview` 和 `trace` 只读取证据。切换会话优先查实时状态，旧文件中的 PASSED 可能已过期。
- `validate` 检查关联、结构和快照，允许待办。`check` 还要求有效需求全部确认、已实现、用例覆盖且验收和审查通过。可指定单个 REQ。
- 通过 `plan` 增加需求，已有编号用 `replan` 明确替换。先归档旧决定和证据，避免覆盖历史。重新登记实现将重置该项 QA 和 Review，重新登记用例重置 QA。atdd 的用例内容或报告变化还会使依赖它的实现和审查过期。写入时使用短时独占锁和同目录重命名。异常中断后若遗留 workflow.json.lock，先核对是否仍有写入进程并保留现场。
- 插件按需协调，不在后台常驻，不自动打开新会话、安装依赖、推送或部署。只有不同执行者实际核验过的结果才能标为独立验收。外部系统需已有授权和可用工具。纯后端技术审查需另配适用流程。
- CLI 检查的是已登记的文件和证据。缺失的映射、语义错误、未记录的服务变化、测试是否真的执行仍需审查。报告内容和映射文件按字节校验，换行符变化也会要求复核。完整测试结果仅针对声明的工作区和环境。

## 维护

在本目录运行 `node --test tests/*.test.mjs`。测试使用临时项目，覆盖本地市场、插件资源、失败路径和跨阶段回归。示例自身的验证命令见上文。插件包与测试项目相互独立，Codex 只安装 plugins/requirement-driven-dev 下的文件。

参考 [Codex 插件打包](https://developers.openai.com/plugins/build/plugins) 和 [Skill 开发](https://developers.openai.com/plugins/build/skills)。
