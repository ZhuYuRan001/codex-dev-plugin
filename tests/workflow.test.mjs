import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const cli = fileURLToPath(
  new URL('../plugins/requirement-driven-dev/scripts/workflow.mjs', import.meta.url)
)
const version = 'docs/plans/v2'
const id = 'REQ-001'
const folder = `${version}/requirements/${id}`
const plan = {
  id,
  title: '解除类型限制',
  changeType: 'REMOVE',
  strategy: {
    analysis: 'standard',
    behavior: 'plain',
    acceptance: 'basic',
    development: 'standard',
    reason: '验证允许先实施再补验收的兼容路径',
  },
  analysis: 'CONFIRMED',
  criteria: [
    { id: 'AC-001', expected: '类型 1 的合法字段能正常提交', source: 'USER 解除类型限制并保留 config' },
  ],
}
const cases = [{ id: 'TC-001', ac: 'AC-001', steps: '选择类型 1 后提交', expected: '请求包含 config' }]
const files = [{ ac: 'AC-001', path: 'src/form.ts', symbol: 'submit' }]
const results = [{ id: 'TC-001', status: 'PASS', evidence: '本地 Mock 收到合法 config' }]

function project(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'requirement-workflow-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  function write(path, body) {
    const file = join(cwd, path)
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, body)
  }
  const index = () => readFileSync(join(cwd, version, 'workflow.json'), 'utf8')
  function run(command, ...args) {
    const inputs = args.map((arg) => {
      if (typeof arg === 'string') return arg
      write('input.json', JSON.stringify(arg))
      return 'input.json'
    })
    const proc = spawnSync(process.execPath, [cli, command, version, ...inputs], {
      cwd,
      encoding: 'utf8',
    })
    assert.ifError(proc.error)
    assert.equal(proc.signal, null)
    return proc
  }
  function ok(...args) {
    const proc = run(...args)
    assert.equal(proc.status, 0, `${args[0]}\n${proc.stdout}\n${proc.stderr}`)
    return proc.stdout
  }
  function reject(...args) {
    const before = index()
    const proc = run(...args)
    assert.notEqual(proc.status, 0, `unexpected success: ${args[0]}`)
    assert.equal(index(), before, `${args[0]} changed workflow.json on failure`)
  }
  write('src/form.ts', 'export const submit = form => ({ ...form })')
  write(`${folder}/summary.md`, '解除类型限制，允许提交合法 config。')
  write(`${folder}/agent-development-guide.md`, '核对表单序列化和权限。')
  write(`${folder}/qa-cases.md`, 'TC-001 有权限的用户提交类型 1，检查请求体。')
  write(`${folder}/implementation.md`, 'AC-001 变更 submit，保留 config。')
  write(`${folder}/qa-report.md`, 'TC-001 本地 Mock 收到合法 config。')
  write(`${folder}/review.md`, '确认旧过滤逻辑已移除。')
  ok('init', 'v2', 'frontend')
  return { write, ok, reject, index }
}

test('允许先开发和审查，验收通过后才可交付；源码变化需重新验证', (t) => {
  const { ok, reject, write, index } = project(t)
  ok('plan', plan)
  ok('validate')
  reject('check')
  ok('develop', id, files)
  ok('cases', id, cases)
  ok('review', id, 'PASS')
  reject('check', id)
  ok('qa', id, results)
  ok('validate')
  ok('check')
  const original = index()
  write('src/form.ts', 'export const submit = form => ({ ...form, config: form.config })')
  const status = ok('status', id)
  assert.match(status, /REQ-001/)
  assert.match(status, /STALE/)
  assert.equal(index(), original)
  reject('validate')
  reject('check')
  ok('develop', id, files)
  reject('check')
  ok('qa', id, results)
  reject('check')
  ok('review', id, 'PASS')
  ok('check', id)
})

test('追溯包含跨版本来源、验收标准、测试和实现，拒绝不存在的历史引用', (t) => {
  const { ok, reject, write } = project(t)
  const linked = { ...plan, relatedRequirements: ['v1/REQ-002'] }
  reject('plan', linked)
  write('docs/plans/v1/requirements/REQ-002/summary.md', '隐藏类型 1 的提交按钮。')
  ok('plan', linked)
  ok('cases', id, cases)
  ok('develop', id, files)
  const trace = JSON.stringify(JSON.parse(ok('trace', id)))
  for (const token of [id, 'v1/REQ-002', 'AC-001', 'TC-001', 'src/form.ts', 'submit']) {
    assert.ok(trace.includes(token), `missing ${token} in trace`)
  }
})

test('阻塞时拒绝实施，解除后仍须完成验收和审查', (t) => {
  const { ok, reject } = project(t)
  const blocked = { ...plan, analysis: 'BLOCKED' }
  reject('plan', blocked)
  ok('plan', { ...blocked, blockingQuestions: ['Q-001'] })
  assert.match(ok('status'), /BLOCKED/)
  reject('develop', id, files)
  reject('check')
  ok('replan', plan)
  ok('cases', id, cases)
  ok('develop', id, files)
  ok('review', id, 'PASS')
  for (const [status, aggregate] of [
    ['FAIL', 'FAILED'],
    ['BLOCKED', 'BLOCKED'],
    ['NOT_RUN', 'PENDING'],
  ]) {
    ok('qa', id, [{ id: 'TC-001', status, evidence: '详见本轮报告' }])
    assert.ok(ok('status', id).includes(aggregate))
    reject('check')
  }
  ok('qa', id, results)
  ok('review', id, 'FAIL')
  reject('check')
  ok('review', id, 'PASS')
  ok('check')
})

test('变更用例需要重验，变更需求需要重新规划', (t) => {
  const { ok, reject, write } = project(t)
  ok('plan', plan)
  ok('cases', id, cases)
  ok('develop', id, files)
  ok('qa', id, results)
  ok('review', id, 'PASS')
  ok('check')
  write(`${folder}/qa-cases.md`, 'TC-001 从类型 2 切换至 1，检查请求体。')
  reject('validate')
  ok('cases', id, [{ ...cases[0], steps: '从类型 2 切换至 1 后提交' }])
  reject('check')
  ok('qa', id, results)
  ok('check')
  write(`${folder}/summary.md`, '解除类型限制，保留原权限规则。')
  reject('validate')
  ok('replan', plan)
  ok('validate')
  reject('check')
})

test('拒绝覆盖、错误关联、不完整结果和越界路径，不损坏已有索引', (t) => {
  const { ok, reject, write } = project(t)
  write('bad.json', '{')
  reject('init', 'v2', 'frontend')
  reject('plan', 'bad.json')
  reject('plan', { ...plan, criteria: [{ ...plan.criteria[0], source: '' }] })
  ok('plan', plan)
  reject('plan', plan)
  reject('cases', id, [{ ...cases[0], ac: 'AC-999' }])
  reject('cases', id, [...cases, ...cases])
  reject('develop', id, [{ ...files[0], path: '../outside.ts', deleted: true }])
  ok('cases', id, [...cases, { ...cases[0], id: 'TC-002', steps: '从类型 2 切换至 1 后提交' }])
  ok('develop', id, files)
  reject('qa', id, results)
  reject('qa', id, [...results, { ...results[0], id: 'TC-002', evidence: '' }])
  ok('validate')
})

test('多个需求独立推进，未确认的部分不可算作完整交付', (t) => {
  const { ok, reject, write } = project(t)
  ok('plan', plan)
  const second = 'REQ-002'
  for (const report of ['summary.md', 'agent-development-guide.md']) {
    write(`${version}/requirements/${second}/${report}`, '保持原有查询行为，待核实历史来源')
  }
  ok('plan', { ...plan, id: second, analysis: 'PROVISIONAL' })
  ok('cases', id, cases)
  ok('develop', id, files)
  ok('qa', id, results)
  ok('review', id, 'PASS')
  ok('check', id)
  reject('check')
  assert.match(ok('overview'), /REQ-002.*PROVISIONAL/)
  ok('replan', { ...plan, id: second, analysis: 'REMOVED', criteria: [] })
  reject('cases', second, cases)
  reject('check', second)
  ok('check')
})

test('只让输入发生变化的阶段过期，禁止拿旧报告证明新结果', (t) => {
  const { ok, reject, write } = project(t)
  ok('plan', plan)
  ok('cases', id, cases)
  ok('develop', id, files)
  ok('qa', id, results)
  ok('review', id, 'PASS')
  write(`${folder}/qa-report.md`, '更换了验证环境，需要重新确认')
  const { stages } = JSON.parse(ok('status')).requirements[0]
  assert.equal(stages.qaExecution, 'STALE')
  assert.equal(stages.review, 'PASSED')
  reject('check')
  write(`${folder}/qa-report.md`, ' ')
  reject('qa', id, results)
  write(`${folder}/summary.md`, '目标已改变')
  reject('develop', id, files)
  reject('review', id, 'PASS')
})

test('删除文件的记录在文件恢复时失效，禁止无依据验收及空覆盖', (t) => {
  const { ok, reject, write } = project(t)
  reject('plan', { ...plan, criteria: [{ ...plan.criteria[0], source: 'INFERENCE 未确认' }] })
  ok('plan', { ...plan, criteria: [...plan.criteria, { ...plan.criteria[0], id: 'AC-002' }] })
  reject('cases', id, cases)
  reject('develop', id, files)
  ok('develop', id, [...files, { ac: 'AC-002', path: 'src/legacy.ts', symbol: 'filter', deleted: true }])
  ok('validate')
  write('src/legacy.ts', 'export const filter = true')
  reject('validate')
})

const strict = {
  ...plan,
  strategy: {
    analysis: 'standard',
    behavior: 'bdd',
    acceptance: 'atdd',
    development: 'tdd',
    reason: '撤销旧限制并验证提交契约',
  },
  criteria: [{ ...plan.criteria[0], given: '用户有写权限，类型 1', when: '提交含 config 的表单' }],
}
const red = {
  phase: 'red',
  ac: 'AC-001',
  command: 'node --test form.test.mjs',
  evidence: '断言失败，未收到 config',
}
const green = { ...red, phase: 'green', evidence: '相同用例通过，收到 config' }
const regression = { phase: 'regression', command: 'node --test', evidence: '权限及原类型对照 3/3 通过' }
const tdd = [red, green, regression]

test('策略跨会话可读，BDD 需要前提、动作和有来源的预期', (t) => {
  const { ok, reject, index } = project(t)
  const { strategy, ...missing } = strict
  reject('plan', missing)
  reject('plan', { ...strict, strategy: { ...strategy, reason: ' ' } })
  reject('plan', { ...strict, strategy: { ...strategy, behavior: 'other' } })
  reject('plan', { ...strict, criteria: plan.criteria })
  reject('plan', { ...strict, criteria: [{ ...strict.criteria[0], when: ' ' }] })
  ok('plan', strict)
  const before = index()
  for (const cmd of ['status', 'trace']) {
    assert.deepEqual(JSON.parse(ok(cmd, id)).requirements[0].strategy, strategy)
  }
  assert.match(ok('overview'), /bdd.*atdd.*tdd/)
  assert.equal(index(), before)
  reject('replan', missing)
})

test('ATDD 开工前检查用例及快照，修改后要求复核关联实现、QA 和审查', (t) => {
  const { ok, reject, write } = project(t)
  ok('plan', { ...strict, strategy: { ...strict.strategy, development: 'standard' } })
  reject('ready', id)
  reject('develop', id, files)
  ok('cases', id, cases)
  ok('ready', id)
  write(folder + '/qa-cases.md', '已有用例发生变化')
  reject('ready', id)
  reject('develop', id, files)
  ok('cases', id, cases)
  ok('develop', id, files)
  ok('qa', id, results)
  ok('review', id, 'PASS')
  ok('check')
  ok('cases', id, [{ ...cases[0], steps: '从普通类型切换至原受限类型再提交' }])
  assert.equal(JSON.parse(ok('status')).requirements[0].stages.development, 'STALE')
  reject('review', id, 'PASS')
  reject('qa', id, results)
  reject('check')
  ok('develop', id, files)
  ok('qa', id, results)
  ok('review', id, 'PASS')
  ok('check')
})

test('TDD 登记拒绝缺失、乱序、无法关联的证据，支持多轮与回归', (t) => {
  const { ok, reject, index, write } = project(t)
  ok('plan', strict)
  reject('develop', id, { files, tdd })
  ok('cases', id, cases)
  reject('develop', id, files)
  for (const bad of [
    [],
    [green, red, regression],
    [red, green],
    [red, regression],
    [red, { ...green, ac: 'AC-009' }, regression],
    [red, { ...green, command: 'unrelated' }, regression],
    [{ ...red, ac: 'AC-999' }, { ...green, ac: 'AC-999' }, regression],
    [red, green, { ...regression, evidence: ' ' }],
  ])
    reject('develop', id, { files, tdd: bad })
  const history = [red, green, ...tdd]
  ok('develop', id, { files, tdd: history })
  assert.deepEqual(JSON.parse(ok('trace', id)).requirements[0].tdd, history)
  ok('qa', id, results)
  ok('review', id, 'PASS')
  ok('check')
  const changed = JSON.parse(index())
  changed.requirements[0].tdd[0].evidence = '事后修改的记录'
  write(version + '/workflow.json', JSON.stringify(changed))
  reject('check')
})

test('轻量开发无需 BDD、先行用例或 TDD 证据，阻塞和调整策略不能沿用旧进度', (t) => {
  const { ok, reject } = project(t)
  ok('plan', { ...plan, strategy: { ...plan.strategy, analysis: 'light', development: 'minimal' } })
  ok('ready', id)
  ok('develop', id, files)
  ok('replan', { ...plan, analysis: 'BLOCKED', blockingQuestions: ['Q-001'] })
  reject('ready', id)
  ok('replan', strict)
  reject('ready', id)
  reject('check')
})

test('v1.0 原始分析快照可接续，切换新策略必须显式重排', (t) => {
  const { ok, write, index, reject } = project(t)
  ok('plan', plan)
  const old = JSON.parse(index())
  delete old.requirements[0].strategy
  // Digest captured from the released v1.0 CLI with the same plan and reports.
  old.requirements[0].snapshots.analysis =
    '98fabb0824bed75c946f0114ac91411fbce628c807a8ac1fa471273eb744d6c6'
  write(version + '/workflow.json', JSON.stringify(old))
  const before = index()
  ok('validate')
  assert.equal(JSON.parse(ok('ready', id)).strategy, null)
  assert.equal(index(), before)
  ok('develop', id, files)
  ok('replan', strict)
  reject('ready', id)
  assert.equal(JSON.parse(ok('status')).requirements[0].stages.development, 'PENDING')
})

test('TDD 可以独立使用，BDD 也可与轻量实施组合', (t) => {
  const { ok, reject } = project(t)
  ok('plan', {
    ...plan,
    strategy: { ...plan.strategy, development: 'tdd', reason: '单一计算错误，可做单元测试' },
  })
  ok('ready', id)
  reject('develop', id, files)
  ok('develop', id, { files, tdd })
  ok('cases', id, cases)
  ok('qa', id, results)
  ok('review', id, 'PASS')
  ok('check')
  ok('replan', {
    ...strict,
    strategy: {
      ...strict.strategy,
      acceptance: 'basic',
      development: 'minimal',
      reason: '仅修改明确状态下的文案',
    },
  })
  ok('ready', id)
  ok('develop', id, files)
  assert.equal(JSON.parse(ok('trace', id)).requirements[0].tdd, undefined)
})
