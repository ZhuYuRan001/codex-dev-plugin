import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const plugin = 'requirement-driven-dev'
const bundle = join(root, 'plugins', plugin)
const read = (path) => readFileSync(path, 'utf8')
const manifest = JSON.parse(read(join(bundle, 'plugin.json')))

test('local marketplace resolves the installable 1.1.0 plugin', () => {
  const marketplace = JSON.parse(read(join(root, '.agents/plugins/marketplace.json')))
  assert.equal(marketplace.name, 'requirement-tools')
  const matches = marketplace.plugins.filter((entry) => entry.name === plugin)
  assert.equal(matches.length, 1)
  const [entry] = matches
  assert.equal(entry.source.source, 'local')
  assert.equal(entry.source.path, './plugins/' + plugin)
  assert.equal(entry.policy.installation, 'AVAILABLE')
  assert.equal(entry.policy.authentication, 'ON_INSTALL')
  assert.equal(manifest.name, entry.name)
  assert.equal(manifest.version, '1.1.0')
  assert.equal(manifest.$schema, 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json')
  const ui = manifest.extensions['com.openai'].interface
  assert.equal(ui.category, entry.category)
  assert.ok(Array.isArray(ui.defaultPrompt) && ui.defaultPrompt.length > 0)
  for (const field of [
    manifest.description,
    ui.displayName,
    ui.shortDescription,
    ui.category,
    ...ui.defaultPrompt,
  ]) {
    assert.ok(typeof field === 'string' && field.trim().length > 0)
  }
})

test('all five skills have discoverable entries matching their directory', () => {
  const skills = join(bundle, 'skills')
  const names = readdirSync(skills, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort()
  assert.deepEqual(names, [
    'dev-workflow',
    'frontend-code-review',
    'qa-test-advisor',
    'requirement-dev-advisor',
    'requirement-dev-executor',
  ])
  for (const name of names) {
    const source = read(join(skills, name, 'SKILL.md'))
    const header = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/)
    assert.ok(header, name)
    assert.equal(header[1].match(/^name: +(.+)$/m)?.[1], name)
    assert.match(header[1], /^description: +\S/m, name)
    assert.ok(header[2].trim(), name)
  }
})

test('the plugin alone contains its CLI and all referenced local resources', () => {
  const files = new Set()
  function collect(dir) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name)
      if (entry.isDirectory()) collect(path)
      else {
        assert.ok(entry.isFile(), path)
        files.add(path)
      }
    }
  }
  collect(bundle)
  const missing = new Set()
  if (!files.has(join(bundle, 'scripts/workflow.mjs'))) missing.add('scripts/workflow.mjs')
  for (const path of files) {
    if (!path.endsWith('.md')) continue
    // Fenced examples may reference files in a future project plan.
    const body = read(path).replace(/^ {0,3}(`{3,}|~{3,})[^\n]*\n[\s\S]*?^ {0,3}\1\s*$/gm, '')
    const links = body.matchAll(/\]\(([^\s)]+)\)/g)
    const refs = body.matchAll(/`((?:references|assets|scripts)\/[\w./-]+\.\w+)`/g)
    for (const [, link] of [...links, ...refs]) {
      if (/^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(link)) continue
      const target = resolve(dirname(path), decodeURIComponent(link.split(/[?#]/)[0]))
      if (!files.has(target)) missing.add(`${relative(bundle, path)} → ${link}`)
    }
  }
  assert.deepEqual([...missing], [])
})

test('交付示例能从新会话追溯三项验收标准并通过检查', () => {
  const cwd = join(root, 'examples/submit')
  const run = (action) =>
    execFileSync(process.execPath, [join(bundle, 'scripts/workflow.mjs'), action, 'docs/plans/v2'], {
      cwd,
      encoding: 'utf8',
    })
  const [r] = JSON.parse(run('trace')).requirements
  assert.deepEqual(r.relatedRequirements, ['v1/REQ-001'])
  assert.equal(r.criteria.length, 3)
  for (const ac of r.criteria) {
    assert.ok(ac.files.length > 0)
    assert.equal(ac.cases.length, 2)
    for (const c of ac.cases) assert.equal(c.result.status, 'PASS')
  }
  run('check')
})

test('单独恢复按钮和提交仍不足以通过载荷验收', async () => {
  const { visible, submit } = await import('../examples/submit/src/form.mjs')
  const old = await import('../examples/baseline/src/form.mjs')
  const { serialize } = await import('../examples/baseline/src/request.mjs')
  const model = { type: 1, config: { options: [false, 0] } }
  assert.equal(old.visible(model, true), false)
  assert.equal(visible(model, true), true)
  assert.equal(old.submit(model, true, assert.fail), false)
  const requests = []
  submit(model, true, (payload) => requests.push(serialize(payload)))
  assert.deepEqual(requests, [{ type: 1 }])
  const fixed = []
  submit(model, true, (payload) => fixed.push(payload))
  assert.deepEqual(fixed, [model])
  assert.equal(submit(model, false, assert.fail), false)
})
