import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { spawnSync } from 'node:child_process'
import { chmodSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { detectPosixShells, resolveSelection } from '../selection.mjs'

// Remove the per-test HOME trees this file creates; without cleanup they
// accumulate under .temp/ on every run.
const temporaryDirectories = []
function track(path) { temporaryDirectories.push(path); return path }
after(() => {
  for (const directory of temporaryDirectories) rmSync(directory, { recursive: true, force: true })
})


test('POSIX discovery covers system shells, Homebrew, MacPorts, PATH and /etc/shells without executing them', () => {
  const paths = new Set(['/bin/bash', '/opt/homebrew/bin/bash', '/bin/zsh', '/bin/sh', '/bin/dash', '/bin/ksh',
    '/bin/csh', '/bin/tcsh', '/opt/local/bin/fish', '/custom/ash', '/registered/mksh', '/alias/bash'])
  const options = { present: path => paths.has(path), read: () => '# shells\n/registered/mksh\n/missing/zsh\n',
    realpath: path => path === '/alias/bash' ? '/opt/homebrew/bin/bash' : path }
  const found = detectPosixShells({ PATH: '/alias:/custom' }, options)
  assert.equal(found.filter(item => item.shell === 'bash').length, 2)
  assert.equal(found.find(item => item.shell === 'bash').path, '/bin/bash')
  assert.equal(found.find(item => item.shell === 'fish').dialect, 'fish')
  assert.equal(found.find(item => item.shell === 'tcsh').dialect, 'csh')
  assert.ok(found.some(item => item.path === '/registered/mksh'))
  assert.ok(found.some(item => item.path === '/custom/ash'))
  const reordered = detectPosixShells({ PATH: '/custom:/alias' }, options)
  assert.deepEqual(found.map(item => item.id), reordered.map(item => item.id))
})

test('POSIX installation IDs survive removal and insertion of an earlier installation', () => {
  const discover = paths => detectPosixShells({ PATH: '' }, {
    present: path => paths.includes(path), read: () => '', realpath: path => path,
  })
  const first = '/opt/homebrew/bin/fish', second = '/usr/local/bin/fish'
  const before = discover([first, second])
  const after = discover([second])
  assert.equal(before.find(item => item.path === second).id, after[0].id)
  assert.equal(discover([first])[0].id, before.find(item => item.path === first).id)
  assert.ok(before.every(item => item.id.startsWith('posix-fish:')))
})

test('legacy family names and existing hashed selections both resolve', { skip: process.platform === 'win32' }, () => {
  const installed = [{ id: 'posix-sh:fixture', shell: 'sh', path: '/bin/sh' }]
  for (const shell of ['sh', installed[0].id]) {
    const resolved = resolveSelection({ shell }, process.platform, { SHELL: '/bin/sh' }, installed)
    assert.equal(resolved.path, '/bin/sh')
    assert.equal(resolved.shell, 'sh')
  }
})

test('relative POSIX overrides, PATH selections and SHELL launch from another cwd', { skip: process.platform === 'win32' }, () => {
  const directory = fileURLToPath(new URL('../.temp/', import.meta.url))
  mkdirSync(directory, { recursive: true })
  const root = track(mkdtempSync(`${directory}shell-selection-`))
  const bin = `${root}/bin`
  mkdirSync(bin)
  const path = `${bin}/sh`
  writeFileSync(path, '#!/bin/sh\nprintf "selected shell\\n"\n', { mode: 0o755 })
  const env = { PATH: relative(process.cwd(), bin), SHELL: '/bin/sh' }
  const relativePath = `${env.PATH}/sh`
  const installed = detectPosixShells(env)
  const candidate = installed.find(item => item.path === relativePath)
  assert.ok(candidate)
  const configs = [{ shell: 'sh', shellPath: relativePath }, { shell: candidate.id }]
  const paths = configs.map(config => resolveSelection(config, process.platform, env, installed).path)

  mkdirSync(`${bin}/nested`)
  symlinkSync(`${bin}/nested`, `${root}/link`)
  const relativeShell = `${relative(process.cwd(), root)}/link/../sh`
  const auto = resolveSelection({ shell: 'auto' }, process.platform, { ...env, SHELL: relativeShell }, installed)
  assert.equal(auto.environmentShell?.shell, 'sh')
  paths.push(auto.environmentShell.path)

  for (const selected of paths) {
    const launched = spawnSync(selected, [], { cwd: root, encoding: 'utf8', timeout: 3000 })
    assert.ifError(launched.error)
    assert.equal(launched.status, 0, launched.stderr)
    assert.equal(launched.stdout, 'selected shell\n')
  }
})

test('POSIX discovery excludes nonexecutable files and broken symlinks', { skip: process.platform === 'win32' }, () => {
  const directory = fileURLToPath(new URL('../.temp/', import.meta.url))
  mkdirSync(directory, { recursive: true })
  const root = track(mkdtempSync(`${directory}shell-discovery-`))
  writeFileSync(`${root}/bash`, '#!/bin/sh\n')
  chmodSync(`${root}/bash`, 0o644)
  symlinkSync(`${root}/missing`, `${root}/fish`)
  assert.ok(detectPosixShells({ PATH: root }).every(item => !item.path.startsWith(root)))
  assert.throws(() => resolveSelection({ shell: 'bash', shellPath: `${root}/bash` }, 'darwin'), /executable was not found/)
})

test('POSIX installation ids resolve to their family and are rejected on Windows', { skip: process.platform === 'win32' }, () => {
  const installed = [{ id: 'posix-dash:test', shell: 'dash', path: '/bin/dash', label: 'dash installation' }]
  const resolved = resolveSelection({ shell: installed[0].id }, 'darwin', {}, installed)
  assert.equal(resolved.shell, 'dash')
  assert.equal(resolved.dialect, 'posix')
  assert.throws(() => resolveSelection({ shell: installed[0].id }, 'win32', {}, installed), /requires a POSIX host/)
  assert.throws(() => resolveSelection({ shell: 'fish' }, 'win32'), /requires a POSIX host/)
})
