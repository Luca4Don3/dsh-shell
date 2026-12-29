# dsh-shell：官方 terminal-bash 的提示符协议移植到 zsh。
# DSH 以登录交互 Shell 启动终端；这里先执行用户自己的启动配置，再安装
# OSC 133;D 完成标记与受控提示符，使 PTY 就绪检测走精确路径而不是静默兜底。
__dsh_startup_zdotdir=$DSH_SHELL_STARTUP_ZDOTDIR
if [[ -n ${DSH_SHELL_HAS_ZDOTDIR-} ]]; then
  ZDOTDIR=$DSH_SHELL_USER_ZDOTDIR
  export ZDOTDIR
else
  unset ZDOTDIR
fi
if [[ -f "${ZDOTDIR:-$HOME}/.zshrc" && "${ZDOTDIR:-$HOME}" != "$__dsh_startup_zdotdir" ]]; then
  source "${ZDOTDIR:-$HOME}/.zshrc"
fi
if [[ ${+ZDOTDIR} -eq 1 && $ZDOTDIR != $__dsh_startup_zdotdir ]]; then
  DSH_SHELL_USER_ZDOTDIR=$ZDOTDIR
  DSH_SHELL_HAS_ZDOTDIR=1
else
  DSH_SHELL_USER_ZDOTDIR=""
  DSH_SHELL_HAS_ZDOTDIR=""
fi
ZDOTDIR=$__dsh_startup_zdotdir
export DSH_SHELL_USER_ZDOTDIR DSH_SHELL_HAS_ZDOTDIR ZDOTDIR
unset __dsh_startup_zdotdir

__dsh_pending_end=""
if (( $+functions[precmd] )); then
  functions[__dsh_zsh_user_precmd]=$functions[precmd]
fi
__dsh_zsh_status() { return "$1"; }
precmd() {
  local command_status=$? hook hook_status=0
  if [[ -n $__dsh_pending_end ]]; then
    printf "%s%s\n" "$__dsh_pending_end" "$command_status"
    __dsh_pending_end=""
  fi
  if (( $+functions[__dsh_zsh_user_precmd] )); then
    __dsh_zsh_status "$command_status"
    __dsh_zsh_user_precmd || hook_status=$?
  fi
  if (( hook_status == 0 && $+precmd_functions )); then
    for hook in "${precmd_functions[@]}"; do
      if (( $+functions[$hook] )); then
        __dsh_zsh_status "$command_status"
        "$hook" || { hook_status=$?; break }
      fi
    done
  fi
  __dsh_zsh_next_hooks=()
  if (( $+precmd_functions )); then
    __dsh_zsh_next_hooks=("${precmd_functions[@]}")
  fi
  precmd_functions=()
  printf "\033]133;D;%d\007" "$command_status"
  setopt PROMPT_SUBST
  unsetopt PROMPT_SP
  PS1='${${(@A)precmd_functions::=${__dsh_zsh_next_hooks[@]}}:+}dsh> '
  RPS1=""
  return "$hook_status"
}
unsetopt PROMPT_SP
PS1="dsh> "
RPS1=""
