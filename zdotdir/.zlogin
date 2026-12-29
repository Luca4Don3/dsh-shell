# dsh-shell：彻底恢复用户 ZDOTDIR、清理引导环境变量，并加载用户 .zlogin。
__dsh_startup_zdotdir=$DSH_SHELL_STARTUP_ZDOTDIR
if [[ -n ${DSH_SHELL_HAS_ZDOTDIR-} ]]; then
  ZDOTDIR=$DSH_SHELL_USER_ZDOTDIR
  export ZDOTDIR
else
  unset ZDOTDIR
fi
unset DSH_SHELL_STARTUP_ZDOTDIR DSH_SHELL_USER_ZDOTDIR DSH_SHELL_HAS_ZDOTDIR
if [[ -f "${ZDOTDIR:-$HOME}/.zlogin" && "${ZDOTDIR:-$HOME}" != "$__dsh_startup_zdotdir" ]]; then
  source "${ZDOTDIR:-$HOME}/.zlogin"
fi
unset __dsh_startup_zdotdir
