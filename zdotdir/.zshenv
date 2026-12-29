# dsh-shell：恢复用户原始 ZDOTDIR 后加载用户 .zshenv，并捕获 .zshenv 中对 ZDOTDIR 的修改。
__dsh_startup_zdotdir=$DSH_SHELL_STARTUP_ZDOTDIR
if [[ -n ${DSH_SHELL_HAS_ZDOTDIR-} ]]; then
  ZDOTDIR=$DSH_SHELL_USER_ZDOTDIR
  export ZDOTDIR
else
  unset ZDOTDIR
fi
if [[ -f "${ZDOTDIR:-$HOME}/.zshenv" && "${ZDOTDIR:-$HOME}" != "$__dsh_startup_zdotdir" ]]; then
  source "${ZDOTDIR:-$HOME}/.zshenv"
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
