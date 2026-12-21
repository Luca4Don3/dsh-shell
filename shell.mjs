import { SandboxBashExecutor } from '@deepseek-ai/dsh-bash-sandbox'
import { SelectedWindowsExecutor } from './shell-windows.mjs'
import { quoteBash } from './bash-runtime.mjs'
import { inheritPosixEnvironment, posixShellArgs } from './posix-runtime.mjs'

export function quoteForBash(value) {
  return quoteBash(value)
}

export class SelectedPosixExecutor extends SandboxBashExecutor {
  static inject = [...SandboxBashExecutor.inject, 'shellSelection']

  constructor(ctx, config) {
    if (ctx.shellSelection.selected.id === 'default') {
      throw new Error('dsh-shell: default requires dsh-shell/assembly, not a SelectedExecutor; update the profile and restart DSH')
    }
    super(ctx, config)
    this.selection = ctx.shellSelection.selected
    this.selectionService = ctx.shellSelection
  }

  async execute(spec) {
    const selection = typeof this.selectionService?.current === 'function'
      ? this.selectionService.current() : this.selection
    const { shell, path } = selection
    if (shell === 'bash' && selection.id === 'auto' && !selection.environmentShell) return super.execute(spec)
    const target = selection.id === 'auto' ? ['bash', '-c', spec.command]
      : [path, ...posixShellArgs(selection, spec.command, spec.workdir)]
    const argv = inheritPosixEnvironment(target, selection, spec.workdir)
    return super.execute({ ...spec, command: `exec ${argv.map(quoteForBash).join(' ')}` })
  }
}

export default process.platform === 'win32' ? SelectedWindowsExecutor : SelectedPosixExecutor
