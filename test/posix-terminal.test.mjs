import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { adaptTerminalConfig, terminalLauncher, terminalShellPath, terminalStatePath, writeTerminalState } from '../posix-terminal.mjs'

test('the launcher replaces only the official terminal launch command', () => {
  const adapted = adaptTerminalConfig({
    shellDialect: 'pwsh', shellPath: '/bin/bash', shellArgs: ['--login'], rows: 20, timeoutMs: 5000,
  }, '/tmp/dsh-shell.state')
  assert.deepEqual(adapted, {
    rows: 20, timeoutMs: 5000, shellPath: terminalLauncher, shellArgs: ['/tmp/dsh-shell.state'],
  })
  // 空配置也要得到可用的启动命令。
  assert.deepEqual(adaptTerminalConfig(undefined, '/tmp/dsh-shell.state'), {
    shellPath: terminalLauncher, shellArgs: ['/tmp/dsh-shell.state'],
  })
})

test('terminal state is one shell path replaced atomically', () => {
  const path = terminalStatePath(import.meta.url)
  assert.match(path, /dsh-shell-terminal-[0-9a-f]{16}\.state$/)
  writeTerminalState(path, { path: '/opt/homebrew/bin/zsh' })
  assert.equal(readFileSync(path, 'utf8'), '/opt/homebrew/bin/zsh\n')
  writeTerminalState(path, { path: '/bin/bash' })
  assert.equal(readFileSync(path, 'utf8'), '/bin/bash\n')
})

test('auto keeps the official bash for terminals while commands inherit the environment', () => {
  assert.equal(terminalShellPath({ id: 'auto', shell: 'bash', environmentShell: { path: '/bin/zsh' } }), '/bin/bash')
  assert.equal(terminalShellPath({ id: 'posix-zsh:abc', shell: 'zsh', path: '/opt/homebrew/bin/zsh' }), '/opt/homebrew/bin/zsh')
})

test('the shipped launcher is an executable POSIX shell script', () => {
  const source = readFileSync(terminalLauncher, 'utf8')
  assert.match(source, /^#!\/bin\/sh\n/)
  assert.match(source, /exec "\$shell" --noprofile --rcfile "\$startup\/bashrc" -i/)
  assert.match(source, /ZDOTDIR=\$startup/)
  assert.match(source, /csh\|tcsh\)/)
  // Windows 不保留 POSIX 执行位，也不使用该引导脚本。
  if (process.platform !== 'win32') assert.ok(statSync(terminalLauncher).mode & 0o111)
})

test('the zsh startup files install the official prompt completion protocol and honor user ZDOTDIR', () => {
  const source = readFileSync(new URL('../zdotdir/.zshrc', import.meta.url), 'utf8')
  // 官方 terminal-bash 等待 OSC 133;D 与受控提示符 'dsh> '。
  assert.match(source, /\\033\]133;D;%d\\007/)
  assert.match(source, /PS1="dsh> "/)
  assert.match(source, /source "\$\{ZDOTDIR:-\$HOME\}\/\.zshrc"/)
  assert.match(readFileSync(new URL('../zdotdir/.zshenv', import.meta.url), 'utf8'), /source "\$\{ZDOTDIR:-\$HOME\}\/\.zshenv"/)
  assert.match(readFileSync(new URL('../zdotdir/.zprofile', import.meta.url), 'utf8'), /source "\$\{ZDOTDIR:-\$HOME\}\/\.zprofile"/)
  assert.match(readFileSync(new URL('../zdotdir/.zlogin', import.meta.url), 'utf8'), /source "\$\{ZDOTDIR:-\$HOME\}\/\.zlogin"/)
})

test('posix-terminal zsh startup loads .zshenv/.zprofile/.zshrc/.zlogin from user ZDOTDIR and restores ZDOTDIR', (t) => {
  if (process.platform === 'win32') {
    t.skip('needs a POSIX host')
    return
  }
  const which = spawnSync('/bin/sh', ['-c', 'command -v zsh'], { encoding: 'utf8' })
  const zshPath = which.status === 0 ? which.stdout.trim() : ''
  if (!zshPath) {
    t.skip('zsh is not installed on this host')
    return
  }
  const dir = mkdtempSync(join(tmpdir(), 'dsh-shell-zdotdir-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const home = join(dir, 'home')
  const customZdot = join(dir, 'zdot')
  const stateFile = join(dir, 'terminal.state')
  spawnSync('/bin/mkdir', ['-p', home, customZdot])
  writeFileSync(join(customZdot, '.zshenv'), 'DSH_TEST_ORDER="${DSH_TEST_ORDER-}env:"\n')
  writeFileSync(join(customZdot, '.zprofile'), 'DSH_TEST_ORDER="${DSH_TEST_ORDER-}profile:"\n')
  writeFileSync(join(customZdot, '.zshrc'), 'DSH_TEST_ORDER="${DSH_TEST_ORDER-}rc:${ZDOTDIR}:"\n')
  writeFileSync(join(customZdot, '.zlogin'), 'DSH_TEST_ORDER="${DSH_TEST_ORDER-}login"\n')
  writeTerminalState(stateFile, { path: zshPath })

  const run = spawnSync(terminalLauncher, [stateFile], {
    input: 'printf "__RESULT__%s|%s|%s__\\n" "$DSH_TEST_ORDER" "${ZDOTDIR-unset}" "${DSH_SHELL_STARTUP_ZDOTDIR-clean}"\nexit\n',
    encoding: 'utf8',
    timeout: 5000,
    env: { HOME: home, ZDOTDIR: customZdot, PATH: process.env.PATH ?? '/usr/bin:/bin', TERM: 'dumb' },
  })
  assert.equal(run.status, 0, run.stderr)
  assert.match(run.stdout, new RegExp(`__RESULT__env:profile:rc:${customZdot.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}:login\\|${customZdot.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\|clean__`))
})
