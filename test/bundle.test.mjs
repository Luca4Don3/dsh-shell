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

test('the bundle declares one managed executor for each startup mode', () => {
  const ids = [...patch.matchAll(/^\s*- id: (\S+)\s*$/gm)].map((match) => match[1])
  assert.deepEqual(ids.filter((id) => id.startsWith('selected-')), ['selected-shell'])
  assert.ok(ids.includes('shell-executor'))
  assert.doesNotMatch(patch, /dsh-shell\/shell-windows/)
})

test('exactly one executor row is enabled for the selected startup mode', () => {
  assert.doesNotMatch(patch, /process\.platform/)
  assert.match(row('selected-shell'), /name: dsh-shell\/assembly/)
  assert.match(row('selected-shell'), /disabled: !!js .*selected\?\.id !== 'default'/)
  assert.match(row('shell-executor'), /name: dsh-shell\/shell/)
  assert.match(row('shell-executor'), /disabled: !!js .*selected\?\.id === 'default'/)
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
