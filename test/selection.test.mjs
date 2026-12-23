import assert from 'node:assert/strict'
import { syncBuiltinESMExports } from 'node:module'
import os from 'node:os'
import { test } from 'node:test'
import { detectWslDistributions, resolveSelection } from '../selection.mjs'

test('WSL detection supports a CLI without --status and decodes UTF-16 names', () => {
  const calls = []
  const distributions = detectWslDistributions('wsl.exe', (_program, args) => {
    calls.push(args)
    if (args[1] === '--quiet') return { status: 0, stdout: Buffer.from('Ubuntu\r\nDebian\r\nUbuntu\r\n', 'utf16le') }
    return { status: 1, stderr: Buffer.from('Invalid command line option') }
  })
  assert.deepEqual(distributions, ['Ubuntu', 'Debian'])
  assert.deepEqual(calls, [['--list', '--quiet'], ['--list', '--verbose'], ['--help']])
})

test('WSL detection hides the option when distribution queries fail, time out or are empty', () => {
  for (const result of [
    { status: 1 },
    { status: null, error: new Error('ETIMEDOUT') },
    { status: 0, stdout: Buffer.alloc(0) },
  ]) assert.deepEqual(detectWslDistributions('wsl.exe', () => result), [])
  assert.deepEqual(detectWslDistributions(undefined), [])
})

test('WSL selection uses a detected distribution and rejects an absent one', () => {
  const available = [{ id: 'wsl', path: 'wsl.exe', distributions: ['Debian'] }]
  assert.equal(resolveSelection({ shell: 'wsl' }, 'win32', {}, available).distribution, 'Debian')
  assert.throws(() => resolveSelection({ shell: 'wsl', wslDistribution: 'Ubuntu' }, 'win32', {}, available), /not installed/)
  assert.throws(() => resolveSelection({ shell: 'wsl' }, 'win32', {}, []), /unavailable/)
})

test('platform-incompatible selections fail before launching a command', () => {
  assert.throws(() => resolveSelection({ shell: 'wsl' }, 'darwin'), /requires Windows/)
  assert.throws(() => resolveSelection({ shell: 'zsh' }, 'win32'), /select wsl on Windows/)
})

test('unused shell settings fail instead of being silently ignored', () => {
  assert.throws(() => resolveSelection({ shell: 'auto', shellPath: '/bin/zsh' }, 'darwin'), /shellPath requires/)
  assert.throws(() => resolveSelection({ shell: 'bash', wslDistribution: 'Ubuntu' }, 'darwin'), /requires wsl/)
})

test('default resolves the official POSIX/Windows dialect without reading environment or inventory', () => {
  const forbidden = new Proxy({}, { get() { throw new Error('native selection must not read host shell environment') } })
  for (const platform of ['darwin', 'linux']) {
    assert.deepEqual(resolveSelection({ shell: 'default' }, platform, forbidden, forbidden),
      { id: 'default', dialect: 'bash', shell: 'bash' })
  }
  assert.deepEqual(resolveSelection({ shell: 'default' }, 'win32', forbidden, forbidden),
    { id: 'default', dialect: 'pwsh' })
  assert.throws(() => resolveSelection({ shell: 'default', shellPath: '/bin/zsh' }), /shellPath requires/)
  assert.throws(() => resolveSelection({ shell: 'default', wslDistribution: 'Debian' }), /requires wsl/)
})

test('one component serves every Windows selection', () => {
  assert.deepEqual(resolveSelection({ shell: 'auto' }, 'win32', {}, []), { id: 'auto', dialect: 'pwsh' })
  const wsl = resolveSelection({ shell: 'wsl' }, 'win32', {}, [{ id: 'wsl', path: 'wsl.exe', distributions: ['Debian'] }])
  assert.equal(wsl.id, 'wsl')
  assert.equal(wsl.dialect, 'bash')
  assert.equal(wsl.distribution, 'Debian')
})

test('auto keeps the shipped one-shot path on a POSIX host', { skip: process.platform === 'win32' ? 'needs a POSIX host' : false }, () => {
  const selection = resolveSelection({ shell: 'auto' }, 'darwin', {}, [])
  assert.equal(selection.id, 'auto')
  assert.equal(selection.shell, 'bash')
  assert.equal(selection.dialect, 'bash')
})

test('legacy shell: "live" from v0.3.23/v0.3.24 maps cleanly to auto', () => {
  assert.deepEqual(resolveSelection({ shell: 'live' }, 'win32', {}, []), { id: 'auto', dialect: 'pwsh' })
  if (process.platform !== 'win32') {
    const selection = resolveSelection({ shell: 'live' }, 'darwin', {}, [])
    assert.equal(selection.id, 'auto')
    assert.equal(selection.shell, 'bash')
    assert.equal(selection.dialect, 'bash')
  }
  assert.throws(() => resolveSelection({ shell: 'live', shellPath: '/bin/zsh' }, 'darwin'), /shellPath requires/)
  assert.throws(() => resolveSelection({ shell: 'live', wslDistribution: 'Debian' }, 'win32'), /requires wsl/)
})

test('POSIX selection survives a missing passwd record when SHELL is unset', { skip: process.platform === 'win32' }, t => {
  const lookup = t.mock.method(os, 'userInfo', () => {
    throw Object.assign(new Error('uv_os_get_passwd returned ENOENT'), { code: 'ERR_SYSTEM_ERROR' })
  })
  syncBuiltinESMExports()
  try {
    const warnings = []
    const report = message => warnings.push(message)
    const auto = resolveSelection({ shell: 'auto' }, process.platform, {}, [], report)
    const explicit = resolveSelection({ shell: 'sh', shellPath: '/bin/sh' }, process.platform, {}, [], report)
    assert.equal(auto.shell, 'bash')
    assert.equal(explicit.path, '/bin/sh')
    assert.equal(auto.environmentShell, undefined)
    assert.equal(explicit.environmentShell, undefined)
    assert.equal(warnings.length, 2)
    for (const warning of warnings) assert.match(warning, /skipping environment inheritance.*original user shell lookup failed/)

    const configured = resolveSelection({ shell: 'auto' }, process.platform, { SHELL: '/bin/sh' }, [], report)
    assert.deepEqual(configured.environmentShell, { shell: 'sh', path: '/bin/sh' })
    assert.equal(lookup.mock.callCount(), 2)
  } finally {
    lookup.mock.restore()
    syncBuiltinESMExports()
  }
})
