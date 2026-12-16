import assert from 'node:assert/strict'
import { test } from 'node:test'
import { listedInstallations, parseShellVersion, preferInstallations } from '../selection.mjs'

const zshSystem = { id: 'posix-zsh:sys', shell: 'zsh', path: '/bin/zsh', label: 'zsh · /bin/zsh' }
const zshBrew = { id: 'posix-zsh:brew', shell: 'zsh', path: '/opt/homebrew/bin/zsh', label: 'zsh · /opt/homebrew/bin/zsh' }
const bashSystem = { id: 'posix-bash:sys', shell: 'bash', path: '/bin/bash', label: 'bash · /bin/bash' }
const bashLocal = { id: 'posix-bash:local', shell: 'bash', path: '/usr/local/bin/bash', label: 'bash · /usr/local/bin/bash' }
const ksh = { id: 'posix-ksh:one', shell: 'ksh', path: '/bin/ksh', label: 'ksh · /bin/ksh' }

test('version banners parse to a comparable triple', () => {
  assert.deepEqual(parseShellVersion('zsh 5.9.2 (aarch64-apple-darwin25.4.0)'), [5, 9, 2])
  assert.deepEqual(parseShellVersion('GNU bash, version 3.2.57(1)-release (arm64-apple-darwin26)'), [3, 2, 57])
  assert.deepEqual(parseShellVersion('tcsh 6.21.00 (Astron) 2019-05-08'), [6, 21, 0])
  assert.equal(parseShellVersion('/bin/dash: 0: Illegal option --'), undefined)
  assert.equal(parseShellVersion(''), undefined)
})

test('the newer installation of one shell is preferred and the family is probed once', () => {
  const calls = []
  const run = (path) => {
    calls.push(path)
    return { stdout: path === zshBrew.path ? 'zsh 5.9.2 (arm64)' : 'zsh 5.9 (arm64)' }
  }
  const ordered = preferInstallations([zshSystem, zshBrew, ksh], run)
  assert.deepEqual(ordered.map(item => item.id), ['posix-zsh:brew', 'posix-zsh:sys', 'posix-ksh:one'])
  // Each candidate is probed once, in whatever order the sort compares them.
  assert.deepEqual([...calls].sort(), [zshBrew.path, zshSystem.path].sort())
  // A sole installation costs no probe at all.
  preferInstallations([ksh], run)
  assert.deepEqual([...calls].sort(), [zshBrew.path, zshSystem.path].sort())
})

test('an unknown version loses to a known one and ties fall back to the install prefix', () => {
  const run = (path) => (path === bashLocal.path ? { stdout: 'GNU bash, version 5.2.37(1)-release' } : { stdout: '' })
  assert.deepEqual(preferInstallations([bashSystem, bashLocal], run).map(item => item.id),
    ['posix-bash:local', 'posix-bash:sys'])
  const tie = () => ({ stdout: 'zsh 5.9 (arm64)' })
  assert.deepEqual(preferInstallations([zshSystem, zshBrew], tie).map(item => item.id),
    ['posix-zsh:brew', 'posix-zsh:sys'])
})

test('a chooser lists one row per family and leaves other platforms untouched', () => {
  const windows = [{ id: 'pwsh7', path: 'C:\\pwsh.exe' }, { id: 'git-bash:abc', path: 'C:\\Git\\bin\\bash.exe' }]
  const listed = listedInstallations([zshBrew, zshSystem, bashSystem, ksh, ...windows])
  assert.deepEqual(listed.map(item => item.id), ['posix-zsh:brew', 'posix-bash:sys', 'posix-ksh:one', 'pwsh7', 'git-bash:abc'])
})

test('version probing ignores non-zero exits and falls back to stderr when stdout is empty', () => {
  const run = (path) => (path === bashSystem.path
    ? { status: 1, stdout: 'error 9.9.9: illegal option --version' }
    : { status: 0, stdout: '', stderr: 'GNU bash, version 5.2.37(1)-release' })
  assert.deepEqual(preferInstallations([bashSystem, bashLocal], run).map(item => item.id),
    ['posix-bash:local', 'posix-bash:sys'])
})
