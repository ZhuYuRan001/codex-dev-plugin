import { createHash } from 'node:crypto'
import { existsSync, lstatSync, readFileSync, realpathSync } from 'node:fs'
import { isAbsolute, join, resolve } from 'node:path'
import { ensure, planKeys, usesAtdd, usesTdd } from './model.mjs'

export const readJSON = (file) => JSON.parse(readFileSync(file, 'utf8'))
const hash = (value) => createHash('sha256').update(value).digest('hex')
const digest = (data) => hash(JSON.stringify(data))

// Reject traversal and symlinks at every component, including a deleted file's parent.
function localFile(root, name, deleted = false) {
  const parts = name.split(/[\\/]/)
  ensure(
    !isAbsolute(name) && parts.every((x) => x && x !== '.' && x !== '..'),
    '只接受项目内相对路径 ' + name
  )
  let file = root
  for (const part of parts) {
    file = join(file, part)
    const info = lstatSync(file, { throwIfNoEntry: false })
    if (!info && deleted) return null
    ensure(info && !info.isSymbolicLink(), '缺少文件或存在符号链接 ' + name)
  }
  ensure(!deleted && lstatSync(file).isFile(), '文件存在状态不符 ' + name)
  return file
}

export function verifyHistory(dir, r) {
  for (const ref of r.relatedRequirements) {
    const [version, id] = ref.split('/')
    const parent = resolve(dir, '..')
    const prior = join(parent, version)
    ensure(prior !== dir && realpathSync(prior) === prior, '无效历史目录 ' + version)
    if (existsSync(join(prior, 'workflow.json'))) {
      const old = readJSON(localFile(prior, 'workflow.json'))
      ensure(
        old.requirements.some((v) => v.id === id),
        '历史引用不存在 ' + ref
      )
    } else {
      report(prior, id, 'summary.md')
    }
  }
}

function report(dir, id, file) {
  const path = localFile(dir, join('requirements', id, file))
  const content = readFileSync(path, 'utf8')
  ensure(content.trim(), id + ' 空报告 ' + file)
  return hash(content)
}

export function snapshot(dir, r, stage) {
  const doc = (file) => report(dir, r.id, file)
  const { analysis, qaDesign, development } = r.snapshots
  switch (stage) {
    case 'analysis': {
      // Preserve the exact v1.0 digest for records without a strategy.
      const plan = planKeys.map((k) => r[k])
      if (r.strategy) plan.push(r.strategy)
      return digest([plan, doc('summary.md'), doc('agent-development-guide.md')])
    }
    case 'qaDesign':
      return digest([analysis, r.cases, doc('qa-cases.md')])
    case 'development': {
      const paths = new Map()
      for (const f of r.files) {
        const file = localFile(process.cwd(), f.path, f.deleted)
        if (file && !paths.has(file)) paths.set(file, hash(readFileSync(file)))
      }
      const inputs = [analysis, r.files, Array.from(paths.values()), doc('implementation.md')]
      if (usesAtdd(r)) inputs.push(qaDesign)
      if (usesTdd(r)) inputs.push(r.tdd)
      return digest(inputs)
    }
    case 'qaExecution':
      return digest([development, qaDesign, r.results, doc('qa-report.md')])
    case 'review':
      return digest([development, r.stages.review, doc('review.md')])
  }
}

export const prerequisites = (r) => ({
  analysis: [],
  qaDesign: ['analysis'],
  development: usesAtdd(r) ? ['analysis', 'qaDesign'] : ['analysis'],
  qaExecution: ['qaDesign', 'development'],
  review: ['development'],
})

export function inspect(dir, r) {
  const stages = { ...r.stages }
  const issues = []
  for (const [stage, depends] of Object.entries(prerequisites(r))) {
    if (!r.snapshots[stage]) continue
    try {
      if (stage === 'analysis') verifyHistory(dir, r)
      ensure(!depends.some((key) => stages[key] === 'STALE'), '上游依据已变化')
      ensure(snapshot(dir, r, stage) === r.snapshots[stage], '输入或报告已变化')
    } catch (err) {
      stages[stage] = 'STALE'
      issues.push(r.id + ' ' + stage + ' STALE ' + err.message)
    }
  }
  return { stages, issues }
}
