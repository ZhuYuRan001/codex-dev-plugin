# 跟踪模式 · 插件 v1.1 · 索引格式 1

每个新 plan 或 replan 按[策略规则](strategy.md)填写 strategy。v1.0 存量索引沿用原校验逻辑，status 中 strategy 为 null，读取不会改写或推定历史策略。新约束从显式 replan 开始。旧版 CLI 不能读取含新字段的索引。

只在已授权的版本目录跟踪。独立调用无需建档。从业务项目根目录运行 Node.js 20+，将 CLI 指向**当前安装的插件**内 [scripts/workflow.mjs](../scripts/workflow.mjs) 的绝对路径。以下 D 为版本目录。CLI 只读指定的报告、映射的项目文件和输入 JSON，只写 D/workflow.json。不要直接改索引，按阶段命令同步。不同会话使用同一工作区和项目根。

```sh
D=docs/plans/v2
CLI=/absolute/path/to/requirement-driven-dev/scripts/workflow.mjs
node "$CLI" init "$D" v2 frontend
node "$CLI" plan "$D" plan.json
node "$CLI" cases "$D" REQ-001 cases.json
node "$CLI" ready "$D" REQ-001
node "$CLI" develop "$D" REQ-001 develop.json
node "$CLI" qa "$D" REQ-001 results.json
node "$CLI" review "$D" REQ-001 PASS
node "$CLI" status "$D"
node "$CLI" overview "$D"
node "$CLI" trace "$D" REQ-001
node "$CLI" validate "$D"
node "$CLI" check "$D" REQ-001
```

[workflow.json 结构](../schemas/workflow.schema.json)供编辑器使用，跨条目约束以 CLI 为准。输入文件名和位置任选，可使用临时文件。一个版本仅初始化一次。每次写入前先准备 D/requirements/REQ-001 下相应的非空报告。只登记已取得的证据，命令不执行项目测试或自动审查。

### plan · summary.md 和 agent-development-guide.md

```json
{
  "id":"REQ-001", "title":"撤销类型限制", "changeType":"REMOVE",
  "analysis":"CONFIRMED", "relatedRequirements":["v1/REQ-002"],
  "blockingQuestions":[],
  "strategy":{
    "analysis":"standard","behavior":"bdd","acceptance":"atdd","development":"tdd",
    "reason":"撤销跨入口的历史类型限制，需验证提交参数"
  },
  "criteria":[{"id":"AC-001","given":"对原受限类型有写权限","when":"提交有效 config","expected":"请求保留 config","source":"USER 本次确认，API 保存契约"}]
}
```

behavior=bdd 的每个 AC 必填 given、when 和 expected（Then）。plain 仅用 id、expected、source。顶层 analysis 表示确认状态，strategy.analysis 描述分析深度。

版本号与目录同名便于追踪。changeType 为 ADD / MODIFY / REMOVE / REPLACE / FIX。relatedRequirements 可省略，跨版本格式为同级目录名/REQ-ID，引用须能在旧 workflow.json 或 requirements/REQ-xxx/summary.md 中找到，历史不明时留空并在总结写明缺口。分析状态 CONFIRMED / PROVISIONAL / BLOCKED / REMOVED。BLOCKED 必须有 blockingQuestions 如 ["Q-001"]，其余状态不得带阻塞问题。BLOCKED、REMOVED 可用空 criteria，均不能进入实施。PROVISIONAL 只能推进已确定的 AC，最终交付须 CONFIRMED。更新已存在条目用 replan，保留原 ID，重置该项下游索引。先在报告中留存被替换的决定和证据，不覆盖旧版目录。

### cases · qa-cases.md

```json
[{"id":"TC-001","ac":"AC-001","steps":"授权用户选择原受限类型并保存","expected":"请求保留合法 config"}]
```

每个 AC 至少一条 TC。改变用例后重新验收。basic 可稍后补齐。atdd 要求先登记，更新先行用例后需复核实现和相关报告。

### ready · 开工前只读检查

按 REQ 执行 ready。分析被阻塞、已撤销、已过期或 atdd 尚无有效用例时返回非零。通过后核实返回策略，再开始改代码。develop 再执行相同检查。CLI 不会拦截编辑器写入。

### develop · implementation.md

development=tdd 的 develop.json 是对象。每轮按顺序填写 red、green，两者 AC 和命令一致。最后一条为 regression。填写真实失败差异、通过结果与回归范围，保留可复查的输出。CLI 不执行记录里的命令。

```json
{
  "files":[{"ac":"AC-001","path":"src/form.ts","symbol":"submit"}],
  "tdd":[
    {"phase":"red","ac":"AC-001","command":"node --test form.test.mjs","evidence":"原受限类型提交后 config 缺失"},
    {"phase":"green","ac":"AC-001","command":"node --test form.test.mjs","evidence":"原条件复跑，config 原样送达，1/1 通过"},
    {"phase":"regression","command":"node --test","evidence":"三项通过，含无权限与普通类型对照"}
  ]
}
```

development=minimal 或 standard，以及未登记策略的旧记录，沿用数组。

```json
[{"ac":"AC-001","path":"src/form.ts","symbol":"submit"}]
```

每个 AC 至少一个实现位置，按实际触及范围追加测试及依赖文件，路径相对项目根。已删除的文件加 "deleted":true。先复核文件归属，不映射凭据、报告或外部路径。

### qa · qa-report.md

```json
[{"id":"TC-001","status":"PASS","evidence":"本地 Mock，保存请求含 config，详见报告第 1 条"}]
```

提交本轮完整结果列表，未测项用 NOT_RUN，其他状态 PASS / FAIL / BLOCKED。每项需有证据或原因。汇总依次优先 FAILED、BLOCKED、PENDING、PASSED。局部复测不可用来替代其他未验证项。

### review · review.md

结论参数 PASS / FAIL / BLOCKED，分别登记 PASSED / FAILED / BLOCKED。针对当前实现完成要求的评审才登记。审查可先于 QA。只读咨询不登记。

### 校验和接续

- status、overview、trace、validate、check 可选 REQ-ID。overview 打印 Markdown 进度表（不要覆盖已有 overview.md 的来源和依赖说明），status 显示策略、理由和实时阶段，trace 输出关联 AC、TC、文件符号、报告及历版引用。validate 检查结构、关联、报告和输入是否过期，允许待办。check 额外要求选中范围内所有有效需求均已确认、用例完整、已实现且 QA 与审查通过。失败返回非零。
- summary 或指南变化需 replan。用例文档变更重做 cases。atdd 会把用例快照纳入实施依据，变更后重核实现及依赖阶段。已有行为仍满足时，保留真实历史 Red / Green 并刷新回归，不能伪造失败。实际源码或实施记录变更重做 develop。报告变化重核对应阶段。变更仅影响依赖阶段。STALE 是读取时计算的结果，原快照留作对照。代码检测只覆盖列入映射的文件，未登记的路径、外部依赖和真实业务结果仍需人工或 Agent 核实。
- 维护 overview.md、dependencies.md、open-questions.md 中的业务说明和依赖，按需记录 decisions.md 和 findings.md。独立问题不要混入实施范围。不同需求间业务依赖由协调者核实，历史关联不代表依赖。
