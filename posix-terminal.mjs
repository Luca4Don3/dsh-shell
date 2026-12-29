import { createHash, randomUUID } from 'node:crypto'
import { renameSync, unlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

// 官方 terminal-bash 直接启动配置里的 shellPath。要让新终端跟随运行时选择，
// shellPath 必须是一个每次 spawn 都重新读取选择的引导脚本。引导脚本是 POSIX
// Shell 文件而不是 ES 模块，所以 DSH HMR 不会把它当作已加载模块比较；主插件
// 只需要在启动和运行时切换时原子地更新状态文件。
export const terminalLauncher = fileURLToPath(new URL('./posix-terminal', import.meta.url))

// 同一份安装（同一 profile）共享一个状态文件；不同安装路径得到不同摘要。
export function terminalStatePath(key) {
  const digest = createHash('sha256').update(String(key)).digest('hex').slice(0, 16)
  return join(tmpdir(), `dsh-shell-terminal-${digest}.state`)
}

// 状态文件只有一行可执行路径。Auto 的初始选择没有单独路径，保持官方默认的
// /bin/bash（一次性命令的环境继承由执行器负责，终端不复制该启动链）。先写
// 临时文件再 rename，包装脚本不会读到半行。
export function terminalShellPath(selection) {
  return selection.path ?? '/bin/bash'
}

export function writeTerminalState(path, selection) {
  const temporary = `${path}.${process.pid}.${randomUUID()}.tmp`
  try {
    writeFileSync(temporary, `${terminalShellPath(selection)}\n`, { mode: 0o600 })
    renameSync(temporary, path)
  } catch (error) {
    try { unlinkSync(temporary) } catch {}
    throw error
  }
}

// 接管官方 terminal-bash 的启动命令，同时保留其余设置（尺寸、超时、backend）。
// shellDialect 固定为默认的 bash 方言：zsh 的提示符协议由引导脚本安装。
export function adaptTerminalConfig(config, statePath) {
  const { shellPath, shellArgs, shellDialect, ...rest } = config ?? {}
  return { ...rest, shellPath: terminalLauncher, shellArgs: [statePath] }
}
