# Contributing

`main` is protected: every change except the repository owner's must arrive through a pull request, and direct pushes are rejected.

## Workflow

1. Open an issue first for bug reports, feature requests, or behavior changes.
2. Fork the repository and work on a branch.
3. Open a pull request against `main`, describing the motivation and how you verified the change.
4. Keep `npm test` green (`npm test` needs Node.js 24; PTY tests also need Python 3).

## 贡献指南

`main` 已启用分支保护：除仓库所有者外，所有改动都必须通过 Pull Request，直接推送会被拒绝。

1. 反馈缺陷、需求或行为变更，请先在 Issues 中开 issue。
2. Fork 仓库，在独立分支上开发。
3. 向 `main` 提交 Pull Request，说明改动动机与验证方式。
4. 保持 `npm test` 通过（需要 Node.js 24，PTY 测试另需 Python 3）。

## 版本提升 / Version bump

`package.json#files` 内的发布包内容发生实质变化（功能、修复、许可、面向用户的说明）时，必须同时提升版本：

1. `package.json#version`（仓库无 lockfile）
2. `README.md` 与 `README.zh-CN.md` 顶部的版本声明（`vX.Y.Z supports DSH ...`）
3. `README.md` 的 Release notes 与 `README.zh-CN.md` 的「发布说明」各加一条本版本条目
4. `npm run check` 与 `npm test` 通过
5. 提交后打轻量 tag `vX.Y.Z`，推送 `main` 与 tag

`Release discipline` 工作流会在发布包文件变化而版本未提升时失败；本地可先运行 `node scripts/check-release-discipline.mjs HEAD~1` 预检。

Release discipline fails when shipped files change without a version bump; run `node scripts/check-release-discipline.mjs HEAD~1` locally to preflight.

## 新增 DSH 宿主版本 / Adding a DSH host version

`package.json#engines.dsh` 是唯一事实源：

1. 先把版本写进 `engines.dsh`
2. 运行 `npm test`，按失败项补齐 CI `dsh` matrix、两版 README 的支持范围与 peer 依赖
3. 在隔离的官方安装上运行 `DSH_OFFICIAL_ROOT=... npm run test:host`；最新宿主还会由 `differential` 作业跑 `node --test test/native-differential.test.mjs`
4. 全绿后再提交；不以「CI 没报错」推断兼容

`engines.dsh` is the single source of truth: add the version there first, then fix whatever `npm test` reports (CI matrix, both READMEs, peer dependencies), and verify on an isolated official install before declaring support.

