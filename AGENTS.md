# 项目维护约定

- 项目与包名固定为 `dsh-shell`（GitHub 仓库 `Luca4Don3/dsh-shell`），是 DSH 的纯 JS 插件：为智能体一次性命令与持久终端选择 Shell。
- 许可证为 MITNC-1.1（`LicenseRef-MITNC-1.1`，source-available，非 OSI 开源），随包分发（`package.json#files` 含 `LICENSE`）；`scripts/verify-package-files.mjs` 的第三方 MIT 致谢与 `docs/reference-designs.md` 的来源说明不得删除或改写。
- 不发布 npm（`private: true`）；不强制推送——仅在修正自己的 PR 分支时允许 `--force-with-lease`，且不得覆盖他人提交。
- 推送前必须跑 `npm run check` 与 `npm test`（Node 24；PTY 测试需要 Python 3）；涉及宿主、执行器或终端的改动还须跑 `npm run test:host`（需要 `DSH_OFFICIAL_ROOT` 指向隔离的官方 DSH 安装）。不把单元测试或模拟宿主结果当作真实终端验收。
- 临时资料、测试状态、日志、备份、打包产物与隔离环境放项目 `.temp/`；不得为通过检查删除、改名或隐藏证据。
- 无用户确认不得删除未知文件、覆盖用户状态、修改既有权限或服务。

## 版本与升级纪律

- **发布包内容变化必须升版本**：插件详情页的升级入口只比较 SemVer（`github-update.mjs` 读取已安装版本，`client.js` 用 `compareVersions(latest.version, installed) > 0` 判断），版本号相同的内容变化不会触发更新提示。凡进入 `package.json#files` 的内容（`client.js`、各 `.mjs`、`cordis.patch.yml`、`README.md`、`README.zh-CN.md`、`docs/`、`locale/`、`icon.svg`、`LICENSE` 等）发生实质变化——功能、修复、许可、面向用户的说明——都必须同时提升 `version`；不进入发布包的文件（`AGENTS.md`、`CONTRIBUTING.md`、`test/`、`.github/`、`scripts/`）改动无需发版。MITNC-1.1 落地后补的 v0.6.18 即此规则的一次应用。
- **版本提升的完整动作**：`package.json#version` → 两版 README 第 8 行的 `vX.Y.Z supports ...`（中文版为「vX.Y.Z 支持 ...」）→ `README.md` 的 Release notes 与 `README.zh-CN.md` 的「发布说明」各加一条本版本条目 → 跑 `npm run check` 与 `npm test` → 提交 → 打轻量 tag `vX.Y.Z` → 推送 `main` 与 tag。仓库无 lockfile，无需同步锁文件。`main` 受保护：仓库所有者可绕过（`enforce_admins=false`），其他人必须通过 PR，且 `test (macos-latest)`、`test (windows-latest)` 两个必需检查全绿。
- **新增 DSH 宿主版本**：必须同步三处——`package.json#engines.dsh`、`.github/workflows/test.yml` 的 `dsh` matrix、两版 README 第 8 行的支持范围。`test/bundle.test.mjs` 会校验 matrix 中每个版本都在 `engines.dsh` 内，且 `@deepseek-ai/dsh` 与所有 `@deepseek-ai/dsh-*` 的 peerDependencies 必须与 `engines.dsh` 字符串完全一致（新增版本要同时改这些 peer 条目）。逐版本在隔离官方树上核对后再声明，不靠「CI 没报错」推断兼容。
- **已安装副本只走应用内升级**：在插件详情页点「检查更新」（手动检查带 `force=1`，可绕过 5 分钟检查缓存）→「升级到 X」（`pluginManager.updateBundle`，会热重载或返回 `restart-required`）。不要在 DSH 运行中直接替换 profile 的 `~/.dsh/profiles/desktop/node_modules`：手动替换后磁盘版本会领先运行版本，管理器会以「x is not a version newer than the installed x」拒绝同版本安装，界面也会按运行版本给出无效的升级按钮。确需手动安装（`link:` 或隔离验证）时，装完立即重启，不要再用界面升级同一版本。
- **热更新回归**：包内升级会卸载并重挂 `shell` 服务；必须确认 Auto（`auto-review`）权限预设不被改写为完全权限、Auto 模式的当前 Shell 选择与终端状态文件保留（v0.6.16 的行为），并用插件页自带的更新入口实际验证一次升级路径。
- **CI 注意**：`Tests` 在 push 与 pull_request 都会触发，tag push 也会触发。`macos-latest` 的 runner 排队过久会被取消，取消结果计入 `statusCheckRollup`，可能让 PR 的必需检查失败；遇到时重跑该 run 或推进新提交，不要把取消当成代码失败。
