import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const patch = readFileSync(new URL('../cordis.patch.yml', import.meta.url), 'utf8')
const shell = readFileSync(new URL('../shell.mjs', import.meta.url), 'utf8')

function row(id) {
  const start = patch.indexOf(`- id: ${id}\n`)
  if (start < 0) return ''
  const rest = patch.slice(start + 1)
  const end = rest.search(/^\s*- id: /m)
  return end < 0 ? rest : rest.slice(0, end)
}

test('the bundle declares one managed executor entry', () => {
  const ids = [...patch.matchAll(/^\s*- id: (\S+)\s*$/gm)].map((match) => match[1])
  assert.deepEqual(ids.filter((id) => id.startsWith('selected-')), ['selected-shell'])
  assert.ok(!ids.includes('shell-executor'))
  assert.doesNotMatch(patch, /dsh-shell\/shell-windows/)
})

test('the single executor row delegates the startup mode to the assembly', () => {
  assert.doesNotMatch(patch, /process\.platform/)
  assert.match(row('selected-shell'), /name: dsh-shell\/assembly/)
  assert.doesNotMatch(row('selected-shell'), /disabled:/)
})

test('the shell module exports the executor its platform needs', () => {
  assert.match(shell, /import \{ SelectedWindowsExecutor \} from '\.\/shell-windows\.mjs'/)
  assert.match(shell, /export default process\.platform === 'win32'\s*\?\s*SelectedWindowsExecutor\s*:\s*SelectedPosixExecutor/)
  assert.match(shell, /export function quoteForBash\(value\)/)
})

test('DSH version ranges stay consistent across package.json and CI host matrix', () => {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  const workflow = readFileSync(new URL('../.github/workflows/test.yml', import.meta.url), 'utf8')
  const dshRange = pkg.engines.dsh
  const dshPeers = Object.entries(pkg.peerDependencies).filter(([name]) => name === '@deepseek-ai/dsh' || name.startsWith('@deepseek-ai/dsh-'))
  assert.ok(dshPeers.length > 0)
  for (const [name, range] of dshPeers) {
    assert.equal(range, dshRange, `${name} peerDependency drifted from engines.dsh`)
  }
  const versions = new Set(dshRange.split('||').map(part => part.trim()))
  const matrixMatch = workflow.match(/dsh:\s*\[([^\]]+)\]/)
  assert.ok(matrixMatch, 'CI workflow must declare a host dsh matrix')
  const matrixVersions = matrixMatch[1].split(',').map(part => part.trim()).filter(Boolean)
  for (const version of matrixVersions) {
    assert.ok(versions.has(version), `CI host matrix version ${version} is missing from engines.dsh`)
  }
})

test('READMEs follow the engines.dsh host range and the package version', () => {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  const versions = pkg.engines.dsh.split('||').map(part => part.trim()).filter(Boolean)
  const latest = versions[versions.length - 1]
  const readmes = [
    { name: 'README.md', text: readFileSync(new URL('../README.md', import.meta.url), 'utf8') },
    { name: 'README.zh-CN.md', text: readFileSync(new URL('../README.zh-CN.md', import.meta.url), 'utf8') },
  ]
  for (const { name, text } of readmes) {
    assert.ok(text.includes(`v${pkg.version}`), `${name} must state the package version v${pkg.version}`)
    assert.ok(text.includes(latest), `${name} must state the latest supported DSH version ${latest}`)
  }
})
