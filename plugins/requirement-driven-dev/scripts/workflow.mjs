#!/usr/bin/env node
import {
  mkdirSync,
  openSync,
  closeSync,
  unlinkSync,
  realpathSync,
  renameSync,
  writeFileSync,
  lstatSync,
} from 'node:fs'
import { join, resolve } from 'node:path'
import {
  ensure,
  inactive,
  newRequirement,
  qaStatus,
  usesTdd,
  validateRows,
  validateState,
} from './model.mjs'
import { inspect, prerequisites, readJSON, snapshot, verifyHistory } from './evidence.mjs'

const usage = `workflow.mjs init DIR VERSION frontend|backend|fullstack
  plan|replan DIR INPUT.json
  ready DIR REQ-ID
  cases|develop|qa DIR REQ-ID INPUT.json
  review DIR REQ-ID PASS|FAIL|BLOCKED
  status|overview|trace|validate|check DIR [REQ-ID]
Run from the target project root. See shared/workflow.md for JSON formats.`

const stageOf = new Map([
  ['cases', 'qaDesign'],
  ['develop', 'development'],
  ['qa', 'qaExecution'],
  ['review', 'review'],
])
const output = (data) => console.log(JSON.stringify(data, null, 2))

function requireReady(dir, r, stage) {
  ensure(!inactive(r), r.id + ' ' + r.analysis)
  const { stages } = inspect(dir, r)
  for (const key of prerequisites(r)[stage]) {
    ensure(['CONFIRMED', 'PROVISIONAL', 'COMPLETED'].includes(stages[key]), key + ' ' + stages[key])
  }
}

function record(dir, r, action, input) {
  const stage = stageOf.get(action)
  requireReady(dir, r, stage)
  const data = action === 'review' ? input : readJSON(input)
  if (action === 'review') {
    ensure(['PASS', 'FAIL', 'BLOCKED'].includes(data), 'review 需要 PASS / FAIL / BLOCKED')
    r.stages.review = { PASS: 'PASSED', FAIL: 'FAILED', BLOCKED: 'BLOCKED' }[data]
  } else {
    const tdd = action === 'develop' && usesTdd(r)
    if (tdd) {
      ensure(data?.files && data.tdd && Object.keys(data).length === 2, 'TDD 需要 {files, tdd} 实施证据')
      r.tdd = data.tdd
    }
    const rows = tdd ? data.files : data
    ensure(Array.isArray(rows) && rows.length, '需要非空数组')
    r[{ cases: 'cases', develop: 'files', qa: 'results' }[action]] = rows
    if (action !== 'qa') {
      r.results = []
      r.stages.qaExecution = 'PENDING'
      delete r.snapshots.qaExecution
    }
    if (action === 'develop') {
      r.stages.review = 'PENDING'
      delete r.snapshots.review
    }
    validateRows(r)
    r.stages[stage] = action === 'qa' ? qaStatus(data) : 'COMPLETED'
  }
  r.snapshots[stage] = snapshot(dir, r, stage)
}

function update(state, dir, action, id, arg) {
  if (action === 'plan' || action === 'replan') {
    const r = newRequirement(readJSON(id))
    const i = state.requirements.findIndex((item) => item.id === r.id)
    ensure(action === 'plan' ? i === -1 : i !== -1, action + ' 编号冲突或不存在 ' + r.id)
    verifyHistory(dir, r)
    r.snapshots.analysis = snapshot(dir, r, 'analysis')
    if (i === -1) state.requirements.push(r)
    else state.requirements[i] = r
    return r
  }
  const r = state.requirements.find((item) => item.id === id)
  ensure(r, '未知需求 ' + id)
  record(dir, r, action, arg)
  return r
}

function query(state, dir, action, id) {
  const rows = state.requirements.filter((r) => !id || r.id === id)
  ensure(!id || rows.length, '未知需求 ' + id)
  if (action === 'ready') {
    ensure(id, usage)
    requireReady(dir, rows[0], 'development')
    return output({ id, ready: true, strategy: rows[0].strategy ?? null })
  }
  const errors = []
  const reports = rows.map((r) => {
    const { stages, issues } = inspect(dir, r)
    errors.push(...issues)
    if (action === 'check' && r.analysis !== 'REMOVED') {
      const goal = {
        analysis: 'CONFIRMED',
        qaDesign: 'COMPLETED',
        development: 'COMPLETED',
        qaExecution: 'PASSED',
        review: 'PASSED',
      }
      for (const [key, value] of Object.entries(goal)) {
        if (stages[key] !== value) errors.push(r.id + ' ' + key + ' ' + stages[key])
      }
    }
    const summary = {
      id: r.id,
      title: r.title,
      strategy: r.strategy ?? null,
      stages,
      blockingQuestions: r.blockingQuestions,
      issues,
    }
    if (action !== 'trace') return summary
    return {
      ...summary,
      changeType: r.changeType,
      tdd: r.tdd,
      relatedRequirements: r.relatedRequirements,
      reports: 'requirements/' + r.id + '/',
      criteria: r.criteria.map((ac) => ({
        ...ac,
        files: r.files.filter((f) => f.ac === ac.id),
        cases: r.cases
          .filter((c) => c.ac === ac.id)
          .map((c) => ({
            ...c,
            result: r.results.find((t) => t.id === c.id) ?? null,
          })),
      })),
    }
  })
  if (action === 'overview') {
    console.log(
      '| 编号 | 需求 | 策略（深度 / 行为 / 验收 / 实施） | 分析 | 用例 | 开发 | 验收 | 审查 | 阻塞 |'
    )
    console.log('|---|---|---|---|---|---|---|---|---|')
    for (const { id, title, strategy, stages: s, blockingQuestions } of reports) {
      const name = title.replace(/[|\r\n]/g, ' ').replaceAll('<', '&lt;')
      console.log(
        '| ' +
          [
            id,
            name,
            strategy
              ? [strategy.analysis, strategy.behavior, strategy.acceptance, strategy.development].join(
                  ' / '
                )
              : '旧版未记录',
            s.analysis,
            s.qaDesign,
            s.development,
            s.qaExecution,
            s.review,
            blockingQuestions.join(', '),
          ].join(' | ') +
          ' |'
      )
    }
    return
  }
  if (action === 'trace' || action === 'status')
    return output({ version: state.version, perspective: state.perspective, requirements: reports })
  ensure(action !== 'check' || rows.some((r) => r.analysis !== 'REMOVED'), '没有可交付需求')
  ensure(!errors.length, errors.join('\n'))
  console.log(action + ' OK (' + rows.length + ')')
}

function main([action, target, id, arg, ...extra]) {
  if (!action || action === '--help') return console.log(usage)
  const readonly = ['ready', 'status', 'overview', 'trace', 'validate', 'check'].includes(action)
  const plan = ['plan', 'replan'].includes(action)
  ensure(
    target &&
      !extra.length &&
      (readonly ? !arg : plan ? id && !arg : (action === 'init' || stageOf.has(action)) && id && arg),
    usage
  )
  if (action === 'init') mkdirSync(resolve(target), { recursive: true })
  const dir = realpathSync(target)
  const file = join(dir, 'workflow.json')
  const load = () => {
    ensure(lstatSync(file).isFile(), 'workflow.json 必须为普通文件')
    const state = readJSON(file)
    validateState(state)
    return state
  }
  if (readonly) return query(load(), dir, action, id)
  const lock = file + '.lock'
  const fd = openSync(lock, 'wx')
  let saved = false
  try {
    const init = action === 'init'
    if (init) ensure(!lstatSync(file, { throwIfNoEntry: false }), '已初始化，请勿覆盖')
    const state = init ? { schemaVersion: 1, version: id, perspective: arg, requirements: [] } : load()
    const changed = init ? null : update(state, dir, action, id, arg)
    validateState(state)
    writeFileSync(fd, JSON.stringify(state, null, 2) + '\n')
    renameSync(lock, file)
    saved = true
    console.log(changed ? changed.id + ' ' + action + ' OK' : 'init OK')
  } finally {
    closeSync(fd)
    if (!saved) unlinkSync(lock)
  }
}

try {
  main(process.argv.slice(2))
} catch (err) {
  console.error(err.message)
  process.exitCode = 1
}
