// State invariants shared by CLI writes and read-only verification.
export function ensure(condition, message) {
  if (!condition) throw new Error(message)
}

function shape(value, keys, label) {
  ensure(value && typeof value === 'object' && !Array.isArray(value), label + ' 需要对象')
  const extra = Object.keys(value).filter((key) => !keys.includes(key))
  ensure(!extra.length, label + ' 未知字段 ' + extra.join(', '))
}

function required(value, key) {
  ensure(typeof value === 'string' && value.trim(), '缺少有效值 ' + key)
}

function oneOf(value, choices, name) {
  ensure(choices.includes(value), name + ' 必须为 ' + choices.join('/'))
}

function list(items, label, empty = false) {
  ensure(
    Array.isArray(items) && (empty || items.length),
    label + ' 需要' + (empty ? '' : '非空') + '数组'
  )
}

function unique(rows, pattern, name) {
  const ids = new Set()
  for (const row of rows) {
    ensure(typeof row?.id === 'string' && pattern.test(row.id), name + ' 编号无效')
    ensure(!ids.has(row.id), '重复编号 ' + row.id)
    ids.add(row.id)
  }
  return ids
}

export const planKeys = [
  'id',
  'title',
  'changeType',
  'analysis',
  'blockingQuestions',
  'relatedRequirements',
  'criteria',
]
export const inactive = (r) => ['BLOCKED', 'REMOVED'].includes(r.analysis)
export const versionPattern = /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/
export const usesAtdd = (r) => r.strategy?.acceptance === 'atdd'
export const usesTdd = (r) => r.strategy?.development === 'tdd'

function validateStrategy(strategy) {
  shape(strategy, ['analysis', 'behavior', 'acceptance', 'development', 'reason'], 'strategy')
  oneOf(strategy.analysis, ['light', 'standard'], 'strategy.analysis')
  oneOf(strategy.behavior, ['plain', 'bdd'], 'strategy.behavior')
  oneOf(strategy.acceptance, ['basic', 'atdd'], 'strategy.acceptance')
  oneOf(strategy.development, ['minimal', 'standard', 'tdd'], 'strategy.development')
  required(strategy.reason, 'strategy.reason')
}

export function validatePlan(r) {
  // Existing v1.0 indexes carry no strategy. Never infer past testing practice.
  if (r.strategy !== undefined) validateStrategy(r.strategy)
  unique([r], /^REQ-\d{3,}$/, 'REQ')
  required(r.title, 'title')
  oneOf(r.changeType, ['ADD', 'MODIFY', 'REMOVE', 'REPLACE', 'FIX'], 'changeType')
  oneOf(r.analysis, ['CONFIRMED', 'PROVISIONAL', 'BLOCKED', 'REMOVED'], 'analysis')
  list(r.blockingQuestions, 'blockingQuestions', true)
  ensure(
    r.blockingQuestions.every((q) => typeof q === 'string' && /^Q-\d{3,}$/.test(q)),
    '阻塞问题需要 Q-001 等编号'
  )
  ensure((r.analysis === 'BLOCKED') === !!r.blockingQuestions.length, r.id + ' 阻塞状态与问题不符')
  list(r.relatedRequirements, 'relatedRequirements', true)
  for (const ref of r.relatedRequirements) {
    ensure(
      typeof ref === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9._-]*\/REQ-\d{3,}$/.test(ref),
      '历史引用无效'
    )
  }
  list(r.criteria, 'criteria', inactive(r))
  unique(r.criteria, /^AC-\d{3,}$/, 'AC')
  for (const c of r.criteria) {
    const keys = ['id', 'expected', 'source']
    if (r.strategy?.behavior === 'bdd') {
      keys.push('given', 'when')
      required(c.given, c.id + ' given')
      required(c.when, c.id + ' when')
    }
    shape(c, keys, c.id)
    required(c.source, 'source')
    ensure(!/^(INFERENCE|UNKNOWN)\b/i.test(c.source.trim()), c.id + ' 需要已确认的依据')
    required(c.expected, 'expected')
  }
}

export function newRequirement(input) {
  shape(input, [...planKeys, 'strategy'], 'plan')
  ensure(input.strategy, '新建或重排计划需要 strategy，见 shared/workflow.md')
  const r = { blockingQuestions: [], relatedRequirements: [], ...input }
  validatePlan(r)
  return {
    ...r,
    cases: [],
    files: [],
    results: [],
    snapshots: {},
    stages: {
      analysis: r.analysis,
      qaDesign: 'PENDING',
      development: 'PENDING',
      qaExecution: 'PENDING',
      review: 'PENDING',
    },
  }
}

function covers(r, rows, label) {
  const missing = r.criteria.filter((c) => !rows.some((row) => row.ac === c.id))
  ensure(!missing.length, label + ' 缺少 ' + missing.map((c) => c.id).join(', '))
}

export function qaStatus(results) {
  if (results.some((t) => t.status === 'FAIL')) return 'FAILED'
  if (results.some((t) => t.status === 'BLOCKED')) return 'BLOCKED'
  if (!results.length || results.some((t) => t.status === 'NOT_RUN')) return 'PENDING'
  return 'PASSED'
}

function validateTdd(events, ac) {
  list(events, 'tdd')
  ensure(events.length >= 3 && events.length % 2 === 1, '需要至少一轮 Red、Green 和最终回归')
  events.forEach((event, i) => {
    const final = i === events.length - 1
    const phase = final ? 'regression' : i % 2 === 0 ? 'red' : 'green'
    const keys = ['phase', 'command', 'evidence']
    if (!final) keys.push('ac')
    shape(event, keys, 'tdd[' + i + ']')
    ensure(event.phase === phase, 'tdd[' + i + '] 应为 ' + phase)
    required(event.command, phase + ' command')
    required(event.evidence, phase + ' evidence')
    if (!final) ensure(ac.has(event.ac), 'TDD 关联了未知 AC')
    if (phase === 'green') {
      const red = events[i - 1]
      ensure(event.ac === red.ac && event.command === red.command, 'Green 应复跑 Red 的同一 AC 和命令')
    }
  })
}

export function validateRows(r) {
  list(r.cases, 'cases', true)
  list(r.files, 'files', true)
  list(r.results, 'results', true)
  const tc = unique(r.cases, /^TC-\d{3,}$/, 'TC')
  const ac = new Set(r.criteria.map((c) => c.id))
  if (r.files.length && usesAtdd(r)) ensure(r.cases.length, 'ATDD 缺少开发前用例')
  if (r.files.length && usesTdd(r)) validateTdd(r.tdd, ac)
  else ensure(r.tdd === undefined, '仅 TDD 实施记录可包含 tdd')
  for (const c of r.cases) {
    shape(c, ['id', 'ac', 'steps', 'expected'], c.id)
    ensure(ac.has(c.ac), c.id + ' 关联了未知 AC')
    required(c.steps, 'steps')
    required(c.expected, 'expected')
  }
  if (r.cases.length) covers(r, r.cases, '用例')
  for (const f of r.files) {
    shape(f, ['path', 'ac', 'symbol', 'deleted'], 'files')
    ensure(ac.has(f.ac), '实现关联了未知 AC')
    required(f.path, 'path')
    required(f.symbol, 'symbol')
    ensure(f.deleted === undefined || typeof f.deleted === 'boolean', 'deleted 需要布尔值')
  }
  if (r.files.length) covers(r, r.files, '实现')
  if (r.results.length) {
    ensure(r.files.length && r.results.length === tc.size, '请提供全部已登记用例的执行情况')
    unique(r.results, /^TC-\d{3,}$/, 'TC')
    for (const result of r.results) {
      shape(result, ['id', 'status', 'evidence'], result.id)
      ensure(tc.has(result.id), '未知用例 ' + result.id)
      oneOf(result.status, ['PASS', 'FAIL', 'BLOCKED', 'NOT_RUN'], result.id)
      required(result.evidence, 'evidence')
    }
  }
}

export function validateState(state) {
  shape(state, ['schemaVersion', 'version', 'perspective', 'requirements'], 'workflow')
  ensure(state.schemaVersion === 1, '不支持的 schemaVersion')
  ensure(typeof state.version === 'string' && versionPattern.test(state.version), '版本标识无效')
  oneOf(state.perspective, ['frontend', 'backend', 'fullstack'], 'perspective')
  list(state.requirements, 'requirements', true)
  unique(state.requirements, /^REQ-\d{3,}$/, 'REQ')
  for (const r of state.requirements) {
    shape(r, [...planKeys, 'strategy', 'tdd', 'cases', 'files', 'results', 'stages', 'snapshots'], r.id)
    validatePlan(r)
    validateRows(r)
    const { stages: s, snapshots: h } = r
    const expected = {
      analysis: r.analysis,
      qaDesign: r.cases.length ? 'COMPLETED' : 'PENDING',
      development: r.files.length ? 'COMPLETED' : 'PENDING',
      qaExecution: qaStatus(r.results),
      review: s?.review,
    }
    shape(s, Object.keys(expected), 'stages')
    shape(h, Object.keys(expected), 'snapshots')
    oneOf(s.review, ['PASSED', 'FAILED', 'BLOCKED', 'PENDING'], 'review')
    ensure(s.review === 'PENDING' || r.files.length, '审查缺少实现')
    const recorded = {
      analysis: true,
      qaDesign: !!r.cases.length,
      development: !!r.files.length,
      qaExecution: !!r.results.length,
      review: s.review !== 'PENDING',
    }
    for (const [stage, value] of Object.entries(expected)) {
      ensure(s[stage] === value, r.id + ' 状态不一致 ' + stage)
      ensure(
        recorded[stage]
          ? typeof h[stage] === 'string' && /^[a-f0-9]{64}$/.test(h[stage])
          : h[stage] === undefined,
        r.id + ' 快照不一致 ' + stage
      )
      ensure(!inactive(r) || stage === 'analysis' || !recorded[stage], r.id + ' 不可进入 ' + stage)
    }
  }
}
