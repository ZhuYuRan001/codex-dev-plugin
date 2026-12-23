---
name: dev-workflow
description: 协调多阶段需求交付，恢复版本进度，检查需求追溯、阻塞项和过期验证。用于跨阶段工作、继续开发和查看版本状态。单独分析、开发、QA 或审查直接使用对应技能。
---

# 版本工作流

按[决策规则](../../shared/policy.md)判断本次授权。状态查询只读。指定范围优先，不因“继续”自动发布、重跑外部测试或修改无关需求。

1. 从用户指定的版本目录或项目现有计划定位 workflow.json。多版本无法辨别时只问一次。按[状态协议](../../shared/workflow.md)从业务仓库根运行 status，必要时 trace。没有索引时先读 overview、历史交付物和代码；仅在授权建立追踪时初始化。旧 Markdown 不可直接当作已通过的验证。
2. 按[策略选择与交接](../../shared/strategy.md)复用每项 strategy 和 reason。列出本次目标、前置依赖和验证标准。先解决已有证据可回答的问题，合并 L3，只跳过受影响的 REQ 和依赖项。状态记录不构成写入权限。
3. 仅加载当前阶段的同插件技能，按其 SKILL.md 执行。单点小改可直接在对话交付，不强制建目录。完整版本按以下阶段串联，同一时间只让一个写入者更新索引。
   
   | 意图 | 读取 | 产出 |
   |---|---|---|
   | 拆解、调整或撤销需求 | [requirement-dev-advisor](../requirement-dev-advisor/SKILL.md) | 来源、影响、AC、策略、指南 |
   | 开发前设计用例 | [qa-test-advisor](../qa-test-advisor/SKILL.md) design | 来源可核对的 TC |
   | 实施、自测和修复 | [requirement-dev-executor](../requirement-dev-executor/SKILL.md) | 代码、实现映射、自测 |
   | 独立验收、回归、正式用例比对 | [qa-test-advisor](../qa-test-advisor/SKILL.md) | 结果、证据、差异 |
   | 审查 | [frontend-code-review](../frontend-code-review/SKILL.md) | 双向追踪与技术结论，纯后端交给适用审查流程 |

4. 开发前先运行 ready。若 ATDD 缺少用例且在授权范围，先执行 design 并登记 cases。发现 STALE 先查对应输入的变更，只重做失效的环节。失败后保留证据，已获实现授权时修复范围内问题，再做受影响验证。缺授权则报告失败原因。用户只要求开发时，允许 QA、审查待办。
5. 独立验收先给原始需求、决策、AC、用例与运行环境，先确定预期再查实现。仅在授权且工具可用时交给独立代理。单会话执行要标注自测，不能声称另一个会话已验证。新会话可按版本目录和 REQ 接续。
6. 收尾运行 validate 和 status，声称完整交付前运行 check。报告代码版本或工作区、实际命令和证据、每项状态、未覆盖项、下一个可执行步骤。结构检查通过仍需语义核验。
