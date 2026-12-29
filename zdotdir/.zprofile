# dsh-shell：按 zsh 原生登录顺序加载用户 .zprofile（遵循用户 ZDOTDIR）。
__dsh_startup_zdotdir=$DSH_SHELL_STARTUP_ZDOTDIR
if [[ -n ${DSH_SHELL_HAS_ZDOTDIR-} ]]; then
  ZDOTDIR=$DSH_SHELL_USER_ZDOTDIR
  export ZDOTDIR
else
  unset ZDOTDIR
fi
if [[ -f "${ZDOTDIR:-$HOME}/.zprofile" && "${ZDOTDIR:-$HOME}" != "$__dsh_startup_zdotdir" ]]; then
  source "${ZDOTDIR:-$HOME}/.zprofile"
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
