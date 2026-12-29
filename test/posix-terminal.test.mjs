import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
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

test('the zsh startup file installs the official prompt completion protocol', () => {
  const source = readFileSync(new URL('../zdotdir/.zshrc', import.meta.url), 'utf8')
  // 官方 terminal-bash 等待 OSC 133;D 与受控提示符 'dsh> '。
  assert.match(source, /\\033\]133;D;%d\\007/)
  assert.match(source, /PS1="dsh> "/)
  assert.match(source, /source \$HOME\/\.zshrc/)
})
