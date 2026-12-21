# 参考设计与吸收记录

本项目参考 DSH 生态中的实现来改进插件管理器展示、发布包完整性和后续运行时设计。参考项目均为 MIT 或 Apache-2.0 许可；这里只学习设计，不复制其运行时实现。

## 已落地（v0.3.22–0.3.24）

- **插件管理器显示信息与图标**：新增 `locale/en.json`、`locale/zh.json` 与 `icon.svg`，并声明 `./icon`、`./locale/*.json` 导出。面板在插件未启用时也能读取标题、说明和图标。设计参考：[dsh-shell-switch](https://github.com/tianxingdao/dsh-shell-switch)、[dsh-gitbash-shell](https://github.com/KannaKuron/dsh-gitbash-shell) 的展示资源组织方式，以及 DSH 官方的插件详情规范。
- **发布包完整性检查**：新增 `scripts/verify-package-files.mjs`，检查 `files` 是否覆盖 `exports` 目标、相对导入和声明资源；`npm run check` 在 CI 的 `npm test` 之前执行。该设计参考 [dsh-shell-switch](https://github.com/tianxingdao/dsh-shell-switch) 的 `scripts/verify-package-files.mjs`。
- **兼容性回归**：保留按 DSH 版本逐项验证的精确枚举和 `engines.dsh`/peer 一致性测试；新增展示资源后仍用 rc.3、rc.4 固定树验收。
- **Live POSIX 切换（v0.3.23）**：新增 `live` 启动模式、`ShellSelection.current()` 每命令解析、`/api/dsh-shell/live` 状态/切换 API 和设置页热切换选择器。当前实现作用于全局一次性工具和新开终端；已有持久终端保持原 Shell；尚未移植参考项目的按 Agent 隔离作用域。

## 下一阶段（尚未实现）

以下设计需要单独的实现与验收，不在 v0.3.22–0.3.24 的改动范围内：

1. **按 Agent 隔离的 live 作用域**：参考 [dsh-shell-switch](https://github.com/tianxingdao/dsh-shell-switch) 的私有 `shell` 作用域、按 Agent 工具注册和工具面裁剪；当前 live 模式只做全局一次性工具切换，持久终端仍固定启动 Shell。
2. **Windows 私有 Bash 工具**：参考 [dsh-gitbash-shell](https://github.com/KannaKuron/dsh-gitbash-shell) 和 [dsh-windows-shell-policy](https://github.com/LAN-TINA-WS/dsh-windows-shell-policy) 的按会话工具注册、路径转换和失败兜底，减少替换官方 PowerShell 执行器带来的差异。
3. **可选运行时管理**：参考 [dsh-niu-shell](https://github.com/yangxu52/dsh-niu-shell) 的随包运行时、进程隔离和输出落盘；只有在决定随包分发 Shell 时才需要。
4. **PTY 命令面板**：参考 [dsh-shell-command](https://github.com/CHplus0/dsh-shell-command) 的输入触发和交互式终端界面；它超出当前 Shell 选择范围，暂不并入。

`dsh-remote` 不纳入参考范围。
