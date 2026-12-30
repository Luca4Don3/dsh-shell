# dsh-shell

[![Tests](https://github.com/Luca4Don3/dsh-shell/actions/workflows/test.yml/badge.svg)](https://github.com/Luca4Don3/dsh-shell/actions/workflows/test.yml)
[![License: MITNC-1.1](https://img.shields.io/badge/License-MITNC--1.1-red.svg)](LICENSE)

[English](README.md) | 中文

> 本项目授权 [DSH Plugin](https://dsh-plugin.org/) 收录本仓库，并在该站展示插件信息。
>
> 未发布 npm 包；安装请用 `dsh plugin --profile web add github:Luca4Don3/dsh-shell#<完整 40 位提交>`（必须 pin 提交）。

在 DSH 界面选择模型命令与 `minimal` 持久终端使用的 Shell。v0.6.32 支持 DSH `0.2.2-rc.1` 至 `0.2.2-rc.5`、`0.2.3-alpha.2` 至 `0.2.3-alpha.4`、`0.3.0-alpha.1` 至 `0.3.0-rc.5`、`0.4.0-alpha.1` 至 `0.4.0-rc.2`，以及 `0.4.1-alpha.1`。安装器按顶层 `engines.dsh` 中列出的精确版本校验。

## 模式

| 选择 | 行为 |
| --- | --- |
| `auto` | 默认行为：一次性命令保留导出环境继承并支持运行时 POSIX Shell 热切换，终端由随包引导脚本启动并跟随同一选择。**不等于**原生透传。 |
| `default` | POSIX 直接装配 DSH 官方沙箱 Bash，Windows 直接装配官方 PowerShell；预设保留官方工具、Terminal Backend 和 Persistent Tool。 |
| 检测到的 Shell／旧版类型名称 | 手动选择，继续使用既有适配器及启动规则，保留全部已支持类型。 |

Default 不创建 SelectedExecutor，不包装命令，不启动额外登录 Shell 采集环境，不注入 dsh-shell 初始化脚本，不改写工具注册，不调用 Job Kind 劫持逻辑。Bash Job 保留官方 `kind: 'bash'`、ID、Owner、生命周期、取消、超时与输出管理。不改动官方父环境过滤、允许的 `env`／`dshEnv` 注入、沙箱与审批；被官方过滤的凭据仍被过滤，并非继承所有宿主变量。

组件选择发生在 Cordis 装配阶段，而非执行阶段。原官方 Executor 条目保留为禁用的配置声明，装配入口只加载一个官方或自定义执行器。Default 读取原官方条目的配置及用户覆盖，不沿用 selected-shell 的超时；原厂 POSIX 超时 60 秒，PowerShell Schema 默认 120 秒。原生条目缺失、重复、已启用或指向非官方模块时明确报错，不回退。

四个原厂预设不再整份重述。运行时配置 hook 只在 Auto/Manual 适配官方 `preset-standard`、`preset-ptc`、`preset-cordis`、`preset-minimal` 承载条目；Default 原样保留。用户插件行、嵌套组、表达式及覆盖配置均保留，不自动改写独立自定义预设。自定义预设可主动使用 `dsh-shell/preset` 或既有适配器；其全局执行器仍跟随当前模式。Auto/Manual 对与原厂完全相同的 minimal 描述使用旧版适配器说明，不同的自定义描述予以保留。

## 支持环境

| 平台 | 可选环境 |
| --- | --- |
| macOS / Linux | Bash、Zsh、sh、dash、ksh、mksh、ash、fish、csh、tcsh |
| Windows | PowerShell 7、Windows PowerShell、Git Bash、MSYS2、Cygwin、WSL |

只列出检测到的安装，来源包括常见目录、`PATH`、`/etc/shells`、Git 注册表，以及 `MSYS2_ROOT` / `CYGWIN_ROOT`。POSIX ID 根据安装路径生成，增删其他安装不影响；旧的 `bash` 等名称仍指向该类型第一个检测到的安装。

## 使用

在 **Plugins → dsh-shell** 详情页选择 Shell（使用 WSL 时选择发行版），保存后重启 DSH 并新建会话。安装新环境后需再次重启以刷新列表。

| 选择 | 启动行为 |
| --- | --- |
| Zsh | 加载 `.zshenv`、`.zprofile`、`.zshrc`、`.zlogin`，遵循 `ZDOTDIR` |
| POSIX Bash | 读取 `/etc/profile`，以及首个存在的 `.bash_profile`、`.bash_login`、`.profile`；均不存在时才读 `.bashrc` |
| 其他 POSIX | 先加载本机原 Shell，继承已导出的环境变量 |
| Windows Bash | 通过能力检查后沿用 POSIX Bash 的加载规则，由登录配置决定是否 source `.bashrc` |

Default 保留官方平台工具名称。Auto/Manual 的一次性工具也保持官方注册名（POSIX 为 `bash`，Windows 为 `pwsh`），实际执行的 Shell 由系统提示说明；运行时切换只影响执行，不改变注册名。自定义预设可显式指向 `dsh-shell/tool-posix`、`dsh-shell/terminal`、`dsh-shell/persistent` 或 `dsh-shell/tool-windows` 覆盖。

`shellPath` 可在 profile patch 中覆盖已检测到的同类 Shell 路径。POSIX 下，相对路径以 DSH 启动时的工作目录解析。此项用于 WSL 以外的手动选择。启动模式只在启动时选择：保存后必须**完整重启 DSH 并新建会话**。Auto 额外提供「当前 Shell」运行时选择：切换后下一条一次性命令与新开终端跟随，已有持久终端保持原 Shell。同一运行时以不同启动选择重新启用插件会明确报错，要求重启。

## 安装

**桌面端** —— 侧栏打开「插件」页面，点「添加插件」，粘贴下面任一 spec，再点「立即启用」并重启 DSH：

```
github:Luca4Don3/dsh-shell#<完整 40 位提交>
/absolute/path/to/dsh-shell
```

**CLI 管理的 Web profile** —— `add` 会同时安装并选中该组合包，重启 DSH 后生效：

```bash
dsh plugin --profile web add github:Luca4Don3/dsh-shell#<完整 40 位提交>
# 或从本地 checkout 安装
dsh plugin --profile web add /absolute/path/to/dsh-shell
```

安装 `github:` spec 时必须 pin 完整 40 位提交：DSH 只从「pin 到完整提交」的安装 spec 规划应用内更新，用未 pin 的 `github:owner/repo` 装出来的 profile 无法在插件页更新（现在对话框会明确说明，并给出可重装的 pin 地址）。`github:` spec 通过 HTTPS 从 codeload.github.com 拉取，npm 镜像不代理它，因此需要宿主机能访问 GitHub。

## 限制

- WSL 只允许 `danger-full-access`，受限模式下明确失败；其他 Windows Shell 继续经过 DSH 沙箱。
- v0.3.8 按当前 Cordis 的根上下文接口缓存启动选择，使插件重新加载后仍能识别启动时选定的 Shell。Auto 和 Manual 支持 DSH 0.2.2 的两种持久终端初始化帧，并按选定的 Shell 方言转换。
- v0.3.10 验收（2026-12-13）：在隔离的官方 `0.3.0-rc.1` 树上，host 套件 42/43 通过（唯一跳过是本 clone 缺少固定 v0.2 legacy blob 的环境性跳过），差分套件 6/6 通过，含真实子进程环境对照、真实工作区沙箱拒绝与官方 PTY 传输——首次让沙箱与 PTY 用例真实执行而非延后补测。DSH 0.3.0-rc.1 新增不含 Shell 工具的 `chat` 预设，无需适配；四个 Shell 预设不变。官方 jobs 夹具在宿主需要时挂载 `dsh-session-data-persisted`：0.3.0 起 projection／policy／提示词／工作目录链依赖其 `ctx.sessionData`，旧宿主自动跳过。
- v0.3.11 验收（2026-12-13）：剩余预发布版本逐版本在隔离固定夹具上验收并加入 `engines.dsh`——`0.2.3-alpha.3`、`0.2.3-alpha.4` 与 `0.3.0-alpha.1`（三者均为 cordis 4.2.0／loader 1.2.0／schemastery 3.20.0 稳定版）。`0.3.0-alpha.1` 与 `0.3.0-rc.1` 共享 sessionData／exec-host／chat 预设面；`0.2.3-alpha.3` 与 `-alpha.4` 仍是 sessionData 之前的形态，持久帧在全部支持版本逐字一致。差分套件的有意超时阶段现在接受官方 deadline 的两种浮出形式（渲染标记，或每个支持版本都相同的 startSend 拒绝竞态）；合成 session 补上了 alpha.4 工作目录读取所要求的不带守卫的 `readonlyView`。
- v0.3.12 把组合包页面改成 DSH 官方设置卡片样式：14/500 小标题、13 号次级说明、`--dsw-alias-bg-module-platform` 灰底字段面板配 0.5px 分隔线、13/500 字段标签、34px 选择控件与 12 号三级提示；保存按钮取自官方 `Button` 原语，全部文案走 Client locale 服务。原生控件统一重置为与标签一致的中文字体栈。页面还去掉了渲染后 effect：草稿为 null 时直接跟随 Host 值，保存被拒时立刻显示重新读取的配置。
- v0.3.13 只列出真实检测到的安装。`bash`、`zsh` 这类族名别名仍保留在 Config union 里，旧配置照常加载；但当同一族已有按路径列出的安装时，页面不再显示这些别名。别名只在它正是当前保存值时出现，并标注为兼容旧值。以出厂 macOS 为例，列表由 17 行降到 10 行，其余全部是可执行文件。
- v0.3.14 默认只列常用 Shell——Bash、Zsh、Fish 的安装项，加上 Native Default 与平台自带的 PowerShell／WSL 行——其余收进 **显示全部 Shell (N)** 控件。macOS 和多数 Linux 无论你是否用过都会自带 `sh`、`dash`、`ksh`、`csh`、`tcsh`，它们不再挤占下拉；展开后仍可选中，且当它正是保存值时始终显示。
- v0.3.15 每个 POSIX 家族只提供一个安装项。同一 Shell 装了两份时，含义是「用更新的那份」，因此按自报 `--version` 取最高者，其次按安装前缀优先级（Homebrew、MacPorts、`/usr/local` 高于 `/usr/bin`、`/bin`），最后按检测顺序。只有存在重复的家族才会执行探测，只装一份的机器不会多跑任何进程；其他安装仍可用完整安装 id 或 `shellPath` 解析。本机 Zsh 因此选用 Homebrew 5.9.2，而不是系统自带的 5.9.0。
- v0.3.16 只修测试夹具：重新求值出厂 `Config` 声明的沙箱补上「去重后的列表」这个名字，`npm run test:host` 不再在每个固定 DSH 版本上以 `ReferenceError` 失败。0.3.15 的运行时未改动，已安装的用户不需要更新。
- v0.3.17 新增 DSH `0.3.0-rc.2`。它唯一的升级条目（自动电脑操作改为内置设置）不涉及本插件使用的任何接口；本插件引入的全部包与 `0.3.0-rc.1` 逐字相同，仅两处注释差异。已在隔离固定树上验收：host 套件 42/43 通过（剩余跳过为固定 v0.2 legacy blob），差分套件 6/6 通过。
- v0.3.18 加固运行时与设置页边界场景：POSIX 与 Windows/WSL 持久终端共享兼容 `set -u` 的 Bash prompt 钩子；折叠回常用 Shell 时保留未保存的非常用草稿；`adoptJobKinds` 释放函数幂等化；POSIX 环境继承的 `realpathSync` 增加容错；Shell 版本探测忽略非零退出并支持回退读取 `stderr`；`detectWsl` 在 `--quiet` 超时时直接短路；收口 Cordis Proxy 封装（`proxyWith`）并导出纯函数 `createConfig`；新增 `package.json` 与 CI 版本矩阵一致性校验。
- v0.3.19 修复四处补充边界场景：已保存的 WSL 发行版被卸载后自动回退到首个可用发行版，避免设置页保存按钮死锁；`resolveSelection` 按需探测 POSIX Shell 时同样执行 `preferInstallations`；`tool-posix` 注册同步抛错时立即释放 `jobs` 适配 fiber；非 WSL Windows Bash 环境按大小写不敏感去重 `MSYSTEM` / `CHERE_INVOKING`。
- v0.3.20 新增 DSH `0.3.0-rc.3`。rc.2→rc.3 的四条升级指南涉及聊天预设收窄工具集并省略工作目录上下文、电脑操作技能默认提供、自动电脑操作默认开启，以及旧 CUA 构建产物清理；均不触及本插件的执行器、终端、持久终端或四个 Shell 预设。本插件导入的 16 个包除 agent-preset 另改了一份内置参考文档外均只有版本变化；cordis 4.2.1、loader 1.2.1、schemastery 3.20.1 仍落在已声明的 peer 范围内。已在隔离固定树上验收：host 42/43 通过（唯一跳过为固定 v0.2 legacy blob），差分套件 6/6 通过。
- v0.3.21 新增 DSH `0.3.0-rc.4`（npm `next`）。该版本没有 `v0.3.0-rc.3` 升级指南目录，因此没有列出的迁移项。本插件导入的 16 个包中 12 个只有版本变化；`dsh-tool-bash` 是唯一的功能改动（执行层接受省略 `description`，模型 schema 仍要求 `description` 与 `command`，适配器的定义展开会保留该 `required` 列表）；cordis 4.2.1、loader 1.2.1、schemastery 3.20.1 未变。其余实质变化集中在客户端 UI、`dsh-exec-host` 与 `dsh-timeline`，本插件未导入。已在隔离固定树上验收：host 42/43 通过（唯一跳过为固定 v0.2 legacy blob），差分套件 6/6 通过，全量单测 164/193 通过，29 项按声明跳过。
- v0.3.22 吸收第一批参考项目设计，运行时行为不变：新增中英文插件管理器元数据与原创图标，并加入发布包完整性校验（`npm run check`），在 `files` 漏掉导出或相对导入时让 CI 失败。热切换与 Windows 私有 Bash 工具仍处于设计阶段，记录在 [`docs/reference-designs.md`](docs/reference-designs.md)。
- v0.3.23 新增可选的 POSIX Live 模式。选择 `live` 后以已安装的 bash 为初始 Shell，并保持 `bash` 工具名；设置页新增由 `/api/dsh-shell/live` 支持的热切换选择器，后续一次性命令无需重启即可改用其他 bash 兼容 Shell。首次切换到 live 仍需重启；持久终端保持启动时的 Shell；Windows 继续使用既有模式。已在 rc.3/rc.4 上验证：host 42/43、差分 6/6、全量单测 166/195 通过（29 项按声明跳过）；live 路由有独立测试。
- v0.3.24 让新开终端跟随 Live 选择：终端后端在 spawn 时重新读取 `ShellSelection.current()`，按新 Shell 重新计算登录环境继承；已有持久终端保持原 Shell。已在 rc.3/rc.4 上验证：host 42/43、差分 6/6、全量单测 166/195 通过（29 项按声明跳过）。
- v0.4.0 将之前的运行时 Shell 切换并入 Auto，并移除额外的下拉选项。Auto 成为默认入口：设置页保留“当前 Shell”选择器，一次性命令和新开终端跟随它，已有持久终端保持原 Shell。选定执行器现在是由 Loader 管理的 `dsh-shell/shell` 条目，不再由 assembly 动态挂载子插件。预设行此时仍加载 dsh-shell 模块，因此包内版本更新依然会触发 HMR `unmanaged-plugin`；该阻塞在 v0.5.0 移除。Default 仍为启动时官方直通。
- v0.4.1 保持运行时行为不变，记录 Loader 管理执行器路径的首次热更新验证。
- v0.6.3 仅版本发布，用于验证插件页「立即更新」到 GitHub main 的完整热更新路径。
- v0.6.5 仅版本发布，用于在 0.6.4 上验证插件页「立即更新」完整路径。
- v0.6.7 仅版本发布，用于在 0.6.6 上验证「立即更新」成功后的状态刷新。
- v0.6.9 仅版本发布，用于在 0.6.8 上验证单条目更新流程不再重复注册 shell 服务。
- v0.6.18 仅版本发布：包内许可证改为 MITNC-1.1（`LicenseRef-MITNC-1.1`，source-available，非 OSI 开源）。运行时与 API 行为不变；提升版本号是为了让已安装的插件能通过按版本号判断的 GitHub 更新检查拿到新许可证。
- v0.6.17 将 GitHub 更新按钮移至插件详情页顶部（`plugins.detail.actions` 与 `plugins.detail.badge`），对齐 DSH 原生 npm 更新样式：标题旁展示「可更新」标签，顶部操作栏展示主按钮「升级到 {version}」与「检查更新」，点击升级使用 DSH 原生 `Modal` 弹窗展示版本对比、提交摘要、更新进度与结果。
- v0.6.16 热更新期间保留运行时状态：（1）修复热更新后「自动审查（Auto）」权限变成完全权限：官方 permission-presets 依赖 `shell` 服务，热更新 `dsh-shell` 时会连带卸载 `auto-review`，后者会把所有 Auto 会话改写为 `danger-full-access`；现在仅在 `dsh-shell` 自身或其 `shell` 提供者下线时记录 Auto 会话（含委派子代理的 `approval: 'never'` 覆盖），新版本装回且 Auto 重新注册后自动恢复（按 Cordis root 隔离存于内存，10 分钟过期；手动禁用 `auto-review` 或手动修改会话预设不会被覆盖）；（2）Auto 模式下通过「当前 Shell」切换的运行时选择（及终端状态文件）现在也会在热更新后保留，并在 `clearLive()` 时同步回写终端状态文件。
- v0.6.15 全面加固前后向兼容：将 Cordis／Loader／Schemastery 的预发布 peer 范围放宽为 `~4.2.0-alpha.1`／`~1.2.0-alpha.1`／`~3.20.0-alpha.1` 以覆盖 `0.2.3-alpha.3` 至 `0.3.0-alpha.1`；在 `dsh.client.inject` 显式声明 `@deepseek-ai/dsh-api-remotes`；`client.js` 顶层不再强依赖 `remote.pluginManager`（改为按需可选注入，避免裁剪 profile 下阻塞 Shell 配置页），并自动探测宿主代际在 Cordis 4.2.2+ 使用 `remote:pluginManager`、旧宿主使用 `remote.pluginManager`；兼容映射 `v0.3.23`/`v0.3.24` 遗留的 `shell: 'live'` 配置至 `auto`；新增基于真实 Cordis 运行时的 `test/native-client.test.mjs` 纳入 CI host 矩阵。注：GitHub `spec` 热更新需要 DSH `0.2.2-rc.2` 及以上版本（`0.2.2-rc.1` 仅支持版本检查，更新需通过 CLI 或手动重装）。
- v0.6.14 适配 DSH `0.3.0-rc.5`（npm `next`）与 `0.4.0-alpha.1`（npm `alpha`），并把 Cordis、Loader 与 Schemastery 的 peer 范围扩展至覆盖 `0.4.0-alpha.1` 的 `~4.2.2-alpha.3`／`~1.2.2-alpha.3`／`~3.20.2-alpha.3` 预发布版。`0.3.0-rc.5` 在 `dsh-tool-pwsh` 中对齐了省略 `description` 兼容（`tool-windows.mjs` 展开拷贝原样保留）；`0.4.0-alpha.1` 的 `JobRegistry.detach()` 与前台 `attached` 任务、父级沙箱提权继承、多目录工作区及双栏插件管理页插槽契约均无需改运行时代码（`client.js` 暂保留 `remote.pluginManager` 以借助 Cordis P19 兼容层同时支持 `0.2.x`/`0.3.x`）。
- v0.6.13 重新设计插件详情页的「GitHub 版本」卡片：标题栏加入状态徽标与仓库链接，版本面板展示 `vX → vY` 升级对比、可点击 commit 胶囊、提交时间与最新提交摘要，确认更新收进面板内独立确认区并恢复主/次按钮层级，状态与失败详情使用独立提示条展示，手动点击「检查更新」时通过 `?force=1` 绕过 5 分钟缓存。
- v0.6.12 把操作按钮行移到版本面板之外，作为卡片最下面一行；提示仍在按钮右侧。
- v0.6.11 把「最新提交」从独立行并入「最新版本」行（显示为 `0.6.11 (53db850)`），版本信息保持两行，操作按钮与提示统一放在面板最后一行。
- v0.6.10 统一 GitHub 版本卡片的操作行：检查、立即更新、确认、取消都用 outline 样式，所有提示（已是最新版本、可更新、确认问句、更新完成、失败原因）统一显示在按钮右侧，不再占用底部说明行。
- v0.6.8 把 `selected-shell` 与 `shell-executor` 两个互斥条目合并为单个 assembly 条目，由 assembly 按启动选择挂官方执行器或 `dsh-shell/shell`；修复插件更新时两个条目同时求值、重复注册 `shell` 服务（service shell has been registered at <SandboxBashExecutor>）。
- v0.6.6 修正更新结果的读取路径：`updateBundle` 的 `application` 在 `result` 内，之前的顶层读取会把失败误报成「更新已安装」；成功后立即隐藏「立即更新」。
- v0.6.4 修复客户端更新调用：`remote` 与 `remote.pluginManager` 都是必需注入，缺少外层 `remote` 时宿主拒绝访问并报 cannot get property "remote" without inject。
- v0.6.2 更新失败时在插件页显示宿主返回的具体原因，便于区分参数拒绝、网络失败与 profile 锁冲突。
- v0.6.1 只在手动点击「检查更新」后短暂显示「已是最新版本」，页面打开时的自动检查不再常驻该提示。
- v0.6.0 在插件详情页加入「GitHub 版本」区域：只读检查 GitHub main 的最新提交与该提交的 `package.json`，显示当前版本、最新版本与最新提交；更新由 DSH 插件管理器的 `updateBundle` 执行，不绕过 pnpm 改写 profile。检查路由为 `/api/dsh-shell/github-update`，带同源校验与 5 分钟缓存。
- v0.5.0 移除预设行的 dsh-shell 模块，Auto/Manual 只注入官方行的运行时配置：终端后端仍是官方 `@deepseek-ai/dsh-terminal-bash`，`shellPath` 指向随包发布的 POSIX 引导脚本，由它读取主插件维护的当前 Shell；bash 用官方 rcfile 协议，zsh 用 `ZDOTDIR` 安装同一套 `dsh> ` 与 OSC 133 完成标记协议；持久工具仍是官方模块，只在描述为官方原文时改写。预设树不在 profile Loader 条目树中，之前任何由预设行加载的包内模块变化都无法被 HMR 替换；现在所有已加载模块都在 `dsh-shell`、`selected-shell`、`shell-executor` 三个顶层条目的模块图中，安装新版本无需重启。首次从 0.4.x 升级仍需重启一次，因为运行中的 0.4.x 预设行仍引用旧的适配器模块。代价：一次性工具保持官方名称 `bash`；Windows 仍使用适配器模块，包内更新仍需重启。
- v0.3.3 修复 Auto/Manual 下的工具注册参数丢失：适配代理原先只转交 definition，会吞掉 DSH 0.2.2 的 `register(definition, { when })` 第二参数，导致按步骤的条件工具激活失效。现按原样透传全部尾随参数（含显式 undefined）。Default 模式完全绕过该代理，不受影响。
- v0.3.4 修复 DSH `0.2.2-rc.1`／Cordis `4.1.0` 的配置事件兼容问题：新版通过首参传入作用域，不再绑定 `this`。预设监听器同时接受新旧调用方式，避免空值异常连带阻断其他插件和官方组件加载。终端与持久工具继承官方依赖声明，补齐新版工作目录服务；原生终端同时兼容新旧原始配置入口，保留作者指定的方言。不改写个人配置或自定义预设。
- 保存配置不会热切换启动 Shell；Auto 模式请使用设置页的当前 Shell 选择器。POSIX 下启用、禁用或升级组合包由 Loader 热更新接管，无需重启；Windows 适配器、启动模式变更与官方 Executor 条目配置变更仍需完整重启。DSH rc.2 的可选插件失败不会必然使整个 GUI 退出；装配失败会报告错误，但本插件不强制终止应用。修复错误后才能继续运行命令。
- 独立自定义预设不会自动适配；Auto/Manual 的一次性工具保持官方名称 `bash`，系统提示会说明实际执行的 Shell。自定义预设仍可显式指向适配器模块。官方配置编辑器持久化的仍是原始作者配置。
- 官方 PTY 的就绪协议已用真实终端实测：bash 走官方 rcfile 注入，zsh 走 `ZDOTDIR` 注入同一套 `dsh> ` 与 OSC 133 完成标记；其他 POSIX Shell 依赖 DSH 的静默兜底（首条命令可能有约 3 秒延迟）。
- 自定义 Executor 作用域（官方或 assembly 行上的 `isolate`／`intercept`／`inject`）以及被移入其他 loader 组的官方条目会明确报错。请保持官方条目与 `dsh-shell/assembly` 位于同一未修改作用域；移动它们会改变沙箱作用域语义。
- 官方 Executor 条目保持禁用，实时修改其原始配置与切换模式一样，需完整重启后生效；Auto/Manual 的 volatile 热配置行为不变。
- 已在 macOS 15+（arm64）配合完整提取的官方源码树验收：官方 Executor 以身份精确装配，Job／终端／持久注册与官方模块仅差适配行，真实沙箱／子进程／PTY 结果与官方基线一致。Windows／WSL 只有模拟平台下对真实官方模块的断言，没有 Windows 真机运行。
- 本机已用隔离配置实测 Bash、Zsh、sh、dash、ksh、csh、tcsh；fish、mksh、ash 的启动验证待补；Windows / WSL **尚未真机验收**。
- 两个用例在托管 CI（`CI=true`）上带 `known:` 跳过：fish 的帧与 sh 的初始化握手在 CI 上失败，本地 macOS 运行则通过。跳过原因写在测试内联处；PTY 交互修好后应移除。
- `npm test` 需要 Node.js 24，PTY 测试另需 Python 3。

## 升级、停用与回退

升级前备份 Profile，保留上次安装的 spec／commit。沿用插件管理器或 CLI 安装路径更新，重启 DSH 并新建会话。默认仍为 `auto`，不迁移既有选择、不写预设文件。旧 Profile 若明确把执行器指向 `dsh-shell/shell`，选择 Default 前需使用新的 `dsh-shell/assembly` 装配；旧 SelectedExecutor 在 Default 会明确失败。Loader 报告的旧 `name` 身份断言不匹配也须检查。

回退前先保存旧的 Auto／手动选择，收集或取消活动 Job、关闭持久终端，再停止 DSH。重新安装原 spec／commit（v0.2.0 不认识 `default`），或通过插件管理器停用／移除组合包；之后重启并新建会话。移除组合包会恢复 base 的官方装配，但无法删除用户主动写入自定义 Profile／预设的适配器引用；请保留自定义文件，明确更新相关引用，不整份覆盖预设。

## 验证

CI 在 macOS 和 Windows 运行 Shell 回归，并在 Linux 上用官方 `0.2.2-rc.5`、`0.2.3-alpha.2` 至 `0.2.3-alpha.4`、`0.3.0-alpha.1`、`0.3.0-rc.1` 至 `0.3.0-rc.5`、`0.4.0-alpha.1` 至 `0.4.0-rc.2` 以及 `0.4.1-alpha.1` 运行 `npm run test:host`，覆盖本地链接加载、审批名称和装配。完整套件还检查真实子进程、沙箱和 PTY，可用以下命令运行。

```sh
DSH_OFFICIAL_ROOT=/absolute/path/to/isolated/dsh npm run test:native
```

跑多版本矩阵时，可同时设置 `DSH_OFFICIAL_VERSION` 为期望宿主版本；夹具版本不符会明确失败。测试读取实际官方包版本，不再固定为旧 rc.2 基线。注册回归覆盖旧版单参数和 alpha `register(definition, { when })`，包括 Auto/Manual 单次工具及手动持久工具适配分支。Default 仍完全绕过代理，不能用它通过代替代理验收。

需要完整的 DSH 目录及其 `node_modules`，包括匹配的原生 PTY 绑定。不需要、也不会修改活动 Profile。测试比较真实官方构造类型、注册、执行、环境变量布尔谓词、超时、沙箱拒绝与 PTY 行为，不打印宿主环境变量值。跳过项会明确标记；未提供官方目录时，独立 native 命令直接失败，不冒充验收成功。

## 发布说明

- `v0.6.32` — 新增 DSH `0.4.0-rc.2`（npm `latest`/`next`）与 `0.4.1-alpha.1`（npm `alpha`），并把 Cordis、Loader、Schemastery 的 peer 范围扩展至 `~4.3.1-alpha.1`、`~1.3.1-alpha.1`、`~3.21.1-alpha.1`。`0.4.0-rc.2` 与本插件相关的包代码相对 `0.4.0-rc.1` 完全一致；`0.4.1-alpha.1` 移除了 `dsh-web-app` 的 `presets/cordis.patch.yml`（`cordis.patch.yml` 保留旧宿主兼容，宿主测试按存在性动态校验），并将 `auto-review` 卸载时的回退预设改为 `workspace-write`（有打开持久终端无法收窄沙箱时回退 `danger-full-access`），`permission-guard.mjs` 同步支持在热更新后从 `workspace-write` 与 `danger-full-access` 恢复 Auto 会话。
- `v0.6.31` — 修复 `HEAD /api/dsh-shell/github-update` 违规携带响应体的问题（保留 `content-length` 但不写出正文），并在宿主支持 Cordis 4.3.0+ `ctx.fiber.signal` 时自动联动中止卸载期间仍在进行的 GitHub 版本检查请求。
- `v0.6.30` — 补齐 `client.js` 对 `remote:pluginManager` 服务的读取回退（`ctx.get('remote:pluginManager')` / `ctx['remote:pluginManager']`），使插件在未来移除 Cordis P19 `.` → `:` 兼容层的宿主上仍能正常调用 `updateBundle`。
- `v0.6.29` — 修复 `job-kinds.mjs` 在重叠挂载时锁定首个 `shell` 闭包的问题：改为按每次挂载记录有序 `shell` 令牌，使预设/插件重叠重载期间始终以最新生效的 Shell 标记后台任务 `kind`。
- `v0.6.28` — 修复 POSIX 终端引导下 Zsh 丢失用户 `ZDOTDIR` 与 `.zshenv` / `.zlogin` 的问题：`zdotdir/` 补齐 `.zshenv`、`.zprofile`、`.zshrc`、`.zlogin` 完整链路，按原生顺序加载 `${ZDOTDIR:-$HOME}` 下的配置（同时支持用户在 `.zshenv` 等脚本内动态修改 `ZDOTDIR`），并在启动完成后恢复原始 `ZDOTDIR`、清理临时环境变量，避免子进程继承 `dsh-shell/zdotdir`。
- `v0.6.27` — 加固 GitHub HMR 两阶段更新体验：针对 DSH `removeBundle` 阶段清空详情页与卸载弹窗的问题，新增独立于 React 生命周期的悬浮更新状态条（明确提示勿关闭/重启 DSH），在更新成功或自动回滚后通过 `pluginNavigation.openBundle('dsh-shell')` 自动恢复详情页；若安装与回滚同时失败，持久保留报错详情与 `github:Luca4Don3/dsh-shell` 重装指引；保留 `v0.6.24` 的未 pin 源警告（不追加回滚文案）；并在宿主未来向 `plugins.detail.actions` 透传官方 `openGitUpdate` 时自动优先委托。
- `v0.6.26` — 加固 POSIX 终端引导脚本与状态文件写入：`posix-terminal` 为 `csh`/`tcsh` 增加独立分支（仅传 `-i`，避免 `-l` 与其他参数组合报错）；`writeTerminalState()` 改用 `randomUUID()` 唯一临时文件与 `0600` 权限并在失败时清理临时文件。
- `v0.6.25` — 为 `github-update.mjs` 新增并发请求去重（single-flight）与 `If-None-Match`（`ETag` / `304 Not Modified`）缓存复用，减少未认证 GitHub API 限流消耗；同时将 `github-update.mjs` 与 `live.mjs` 重复的 HTTP JSON 响应与同源校验抽离至 `http-utils.mjs`。
- `v0.6.24` — 把 DSH 原本的「installed neither from a registry under its own name nor from a Git commit」拒绝改成可照做的提示：用未 pin 的 `github:owner/repo` 安装时，插件详情页会说明 DSH 无法在没有提交 pin 的情况下规划更新，并给出可直接重装的 pin 地址（指向最新版本提交）。两版 README 的安装说明同步要求 pin 完整提交——这是 DSH 规划应用内 Git 更新的前提。
- `v0.6.23` — 当宿主未返回可热切换的 POSIX Shell（例如 Windows 上的 Auto 模式）时，设置页隐藏空的「当前 Shell」下拉选择器，并将页脚提示恢复为重启生效说明。
- `v0.6.22` — Auto 模式下运行时切换或重置 POSIX Shell（`setLive()` / `clearLive()`）时同步更新 `shell:selected-runtime` 系统提示词段，并显式声明 `interpolate: false`，确保模型收到的语法提示与当前实际执行的 Shell 保持一致。
- `v0.6.21` — 新增 DSH `0.4.0-alpha.3`（npm `alpha`）与 `0.4.0-rc.1`（npm `next`），并把 Cordis、Loader、Schemastery 的 peer 范围扩展到稳定版 `~4.3.0`、`~1.3.0`、`~3.21.0`。alpha.3 唯一升级项是把 LLM `MessageSourceMap` 声明迁到 `@deepseek-ai/dsh-llm/types`，其余为整包版本重打；rc.1 把依赖升级到稳定版 Cordis 4.3.0 / Loader 1.3.0 / Schemastery 3.21.0，其代码与 `4.2.2-alpha.4` / `1.2.2-alpha.4` / `3.20.2-alpha.4` 预发布版除 `package.json` 外完全一致。执行器、终端、持久终端、预设与客户端适配均无需改动。已在隔离固定树验收：两版 host 均为 44/45（唯一跳过为固定 v0.2 legacy blob），rc.1 差分 6/6。
- `v0.6.20` — 新增 DSH `0.4.0-alpha.2`（npm `alpha`），并把 Cordis、Loader、Schemastery 的 peer 范围扩展到对应的 `~4.2.2-alpha.4`、`~1.2.2-alpha.4`、`~3.20.2-alpha.4`。alpha.2 新增的 5 个包（`dsh-client-commands`、`dsh-client-input-trigger`、`dsh-session-search`、`dsh-session-search-sqlite`、`dsh-util-text-detection`）本插件均未导入；导入包内的变化集中在声明格式、压缩后的客户端产物与 subprocess 类型面，执行器、终端、持久终端与预设适配无需运行时改动。已在隔离固定树验收：host 44/45（唯一跳过为固定 v0.2 legacy blob）。注意 DSH `0.4.0-alpha.2` 自身声明 Node `^24.22.3 || >=26.13.1`。
- `v0.6.19` — 两版 README 补充 DSH Plugin 市场收录声明与 `github:` 安装入口；`repository` 统一到正式仓库名 `dsh-shell`。

## 许可证

[MITNC-1.1](LICENSE)（`LicenseRef-MITNC-1.1`）
