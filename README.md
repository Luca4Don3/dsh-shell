# dsh-shell

[![Tests](https://github.com/Luca4Don3/dsh-shell/actions/workflows/test.yml/badge.svg)](https://github.com/Luca4Don3/dsh-shell/actions/workflows/test.yml)
[![License: MITNC-1.1](https://img.shields.io/badge/License-MITNC--1.1-red.svg)](LICENSE)

English | [中文](README.zh-CN.md)

> 本项目授权 [DSH Plugin](https://dsh-plugin.org/) 收录本仓库，并在该站展示插件信息。
>
> This project authorizes [DSH Plugin](https://dsh-plugin.org/) to list this repository and display its plugin information on that site.
>
> Not published to npm; install with `dsh plugin --profile web add github:Luca4Don3/dsh-shell`.

Selects the shell for DSH agent commands and the `minimal` persistent terminal. v0.6.23 supports DSH `0.2.2-rc.1` through `0.2.2-rc.5`, `0.2.3-alpha.2` through `0.2.3-alpha.4`, `0.3.0-alpha.1` through `0.3.0-rc.5`, and `0.4.0-alpha.1` through `0.4.0-rc.1`. The installer checks the exact versions listed in `engines.dsh`.

## Modes

| Selection | Behavior |
| --- | --- |
| `auto` | Default behavior: one-shot commands keep exported-environment inheritance and support live POSIX shell switching; terminals start through the shipped launcher and follow the same selection. It is **not** native passthrough. |
| `default` | Directly assembles DSH's official sandboxed Bash (POSIX) or PowerShell (Windows) executor and keeps official preset tools, terminal backend and persistent tools. |
| A detected shell / legacy shell name | Manual selection; all existing shell adapters and startup behavior remain supported. |

Default does not instantiate a SelectedExecutor, wrap shell commands, collect a login-shell environment, inject dsh-shell startup code, rewrite tool registrations or adopt Job kinds. Bash jobs keep official `kind: 'bash'`, IDs, owners, lifecycle, cancellation, timeout and output management. It leaves DSH's parent-environment scrubbing, allowed `env`/`dshEnv` injection, sandbox and approvals intact. Credentials filtered by official DSH stay filtered; Default does not make every ambient variable available.

Verified on macOS 15+ (arm64) with an extracted official DSH tree: the official executor class mounts by identity with the official row's configuration and expression scope, jobs, terminal and persistent registration differ from the official modules only in the adapter's own rows, and the real sandbox, subprocess and PTY outcomes match the official baseline. Windows and WSL behavior is asserted with the real official modules on a simulated platform, not on a Windows host.

Configuration is selected during Cordis composition, not execution. The official executor rows remain disabled declarations; the assembly plugin loads exactly one official or selected executor. Default reads the original official row's configuration (including user overrides), not the selected executor's timeout. Shipped POSIX timeout is 60s; PowerShell's schema default is 120s. Missing, duplicate, enabled or non-official native declarations fail explicitly without falling back.

The four shipped presets are no longer restated wholesale. A scoped runtime configuration hook adapts only the official `preset-standard`, `preset-ptc`, `preset-cordis` and `preset-minimal` carriers in Auto/Manual; Default leaves their configuration unchanged. User plugin rows, nested groups, expressions and overrides are retained. Independent custom presets are not automatically rewritten. For selected shells they can opt in through `dsh-shell/preset` or the existing adapters; their global executor still follows the selected mode. Identical stock minimal descriptions use the previous adapter guidance in Auto/Manual; different custom descriptions are retained.

## Environments

| Platform | Selectable |
| --- | --- |
| macOS / Linux | Bash, Zsh, sh, dash, ksh, mksh, ash, fish, csh, tcsh |
| Windows | PowerShell 7, Windows PowerShell, Git Bash, MSYS2, Cygwin, WSL |

Only detected installations are listed, found through common locations, `PATH`, `/etc/shells`, the Git registry, and `MSYS2_ROOT` / `CYGWIN_ROOT`. POSIX IDs derive from installation paths, so they survive other installations changing; a legacy name such as `bash` still selects that family's first installation.

## Usage

Open **Plugins → dsh-shell**, choose a shell (and a WSL distribution when asked), save, then restart DSH and start a new session. Restart again after installing new environments to refresh the list.

| Selection | Startup |
| --- | --- |
| Zsh | `.zshenv`, `.zprofile`, `.zshrc`, `.zlogin`, honoring `ZDOTDIR` |
| POSIX Bash | `/etc/profile`, then the first of `.bash_profile`, `.bash_login`, `.profile`; `.bashrc` only when none exists |
| Other POSIX | The original user shell loads first, carrying exported variables over |
| Windows Bash | After a capability check, uses the same profile rules as POSIX Bash; a profile controls whether to source `.bashrc` |

Default uses the official platform tool names. Auto/Manual one-shot tools also keep their official registration names (`bash` on POSIX, `pwsh` on Windows); the system prompt states which shell actually runs, and a runtime switch changes execution without renaming the tool. Custom presets can opt into `dsh-shell/tool-posix`, `dsh-shell/terminal`, `dsh-shell/persistent` or `dsh-shell/tool-windows`.

`shellPath` in the profile patch overrides a detected installation with a same-family executable. On POSIX, relative overrides resolve against the DSH process directory at startup. The setting is available for manual selections other than `wsl`. The startup mode is still startup-only: after saving, **restart the entire DSH runtime and create a new session**. Auto additionally offers a runtime current-shell picker: one-shot commands and newly opened terminals follow it, while existing persistent terminals keep their shell. Re-enabling the plugin with a different startup selection in the same runtime fails with a restart-required error.

## Install

**Desktop** — open **Plugins** in the sidebar, click **Add plugin**, paste one of the specs below, then choose **Enable now** and restart DSH:

```
github:Luca4Don3/dsh-shell
/absolute/path/to/dsh-shell
```

**CLI-managed Web profile** — `add` both installs and selects the bundle; restart DSH to compose it:

```bash
dsh plugin --profile web add github:Luca4Don3/dsh-shell
# or from a local checkout
dsh plugin --profile web add /absolute/path/to/dsh-shell
```

The `github:` spec downloads over HTTPS from codeload.github.com; an npm mirror does not proxy it, so the host needs reachable GitHub access.

## Limits

- v0.3.3 fixes lost registration arguments in Auto/Manual: the adapter proxy forwarded only the definition, swallowing DSH 0.2.2's second `register(definition, { when })` argument and disabling per-step conditional tool activation. All trailing arguments (including an explicit `undefined`) are now forwarded unchanged. Default mode bypasses that proxy entirely and is unaffected.
- WSL requires `danger-full-access` and fails in confined modes; other Windows shells keep DSH's sandbox.
- v0.3.8 uses the root-context API of the installed Cordis version to keep the startup choice across plugin reloads. For DSH 0.2.2, Auto and Manual accept both versions of the persistent terminal's initialization frame and translate it for the selected shell.
- v0.3.10 acceptance (2026-12-13): against an isolated official `0.3.0-rc.1` tree the host suite passes 42/43 (one skip is the pinned v0.2 legacy blob, unavailable in this clone) and the differential suite passes 6/6, including real scrubbed-environment subprocess runs, a genuine workspace sandbox denial, and the official PTY transport — the first run with sandbox and PTY cases executed rather than deferred. DSH 0.3.0-rc.1 adds the shell-free `chat` preset, which needs no adaptation; the four shell presets are unchanged. The official jobs fixture now mounts `dsh-session-data-persisted` when the host requires it: from 0.3.0 the projection/policy/prompt/working-directory chain depends on its `ctx.sessionData`. Older hosts skip that mount.
- v0.3.11 acceptance (2026-12-13): the remaining prereleases are verified per-version on isolated pinned fixtures and added to `engines.dsh` — `0.2.3-alpha.3`, `0.2.3-alpha.4` and `0.3.0-alpha.1` (all cordis 4.2.0 / loader 1.2.0 / schemastery 3.20.0 stable). 0.3.0-alpha.1 shares 0.3.0-rc.1's sessionData/exec-host/chat-preset surfaces; 0.2.3-alpha.3 and -alpha.4 keep the pre-sessionData shape, and the persistent frame is byte-identical across every supported release. The differential's intentional-timeout stage now accepts both official deadline forms (rendered markers, or the startSend refusal race that exists identically on every supported release), and its synthetic session provides the `readonlyView` that alpha.4's working-directory read requires unguarded.
- v0.3.12 restyles the bundle page as a DSH settings card: a 14/500 section title, a 13 secondary description, a `--dsw-alias-bg-module-platform` panel whose fields are split by 0.5px hairlines, 13/500 labels, 34px select controls and 12 tertiary hints, with Save taken from the official `Button` primitive and every string routed through the Client locale service. Native controls are reset to the same CJK font stack as the labels. The page also drops its post-paint effect: a null draft follows the Host values, so a rejected save shows the reloaded configuration immediately.
- v0.3.13 lists only detected installations. Family aliases such as `bash` or `zsh` stay in the Config union so an existing profile keeps loading, but the page hides them whenever an installation of that family is already listed by path; an alias appears only while it is the saved value, labelled as the current legacy choice. On a stock macOS host the list drops from 17 rows to 10, all of them verified executables.
- v0.3.14 starts the list with the shells people actually pick — Bash, Zsh and Fish installations, plus Native Default and the platform's own PowerShell/WSL rows — and folds the rest behind a **Show all shells (N)** control. macOS and most Linux hosts ship `sh`, `dash`, `ksh`, `csh` and `tcsh` whether or not anyone chose them, so those no longer crowd the control; they remain selectable after the toggle and always stay visible when one is the saved value.
- v0.3.15 offers one installation per POSIX family. A second installation of the same shell means "use the newer build", so the family keeps the highest self-reported `--version`, then the higher-priority prefix (Homebrew, MacPorts and `/usr/local` ahead of `/usr/bin` and `/bin`), then the first detected path. Only families with duplicates pay for a probe, so a host with one Zsh runs no extra process; other installations stay resolvable by their full installation id or `shellPath`. On this machine Zsh resolves to the Homebrew 5.9.2 build instead of the vendor 5.9.0.
- v0.3.16 fixes the host test harness only: the sandbox that re-evaluates the shipping `Config` declaration now provides the deduplicated list name, so `npm run test:host` stops failing with a `ReferenceError` on every pinned DSH version. The 0.3.15 runtime itself is unchanged and needs no update.
- v0.3.17 adds DSH `0.3.0-rc.2`. Its only listed upgrade item (computer use becoming a built-in setting) does not touch a surface this bundle uses, and every package it imports is byte-identical to `0.3.0-rc.1` except for two comment lines. Verified on an isolated pinned tree: the host suite passes 42/43 (the remaining skip is the pinned v0.2 legacy blob) and the differential suite passes 6/6.
- v0.3.18 hardens runtime and UI edge cases: shares the `set -u`-safe Bash prompt hook between POSIX and Windows/WSL persistent terminals, keeps an unsaved rare shell draft visible when collapsing the settings list, makes `adoptJobKinds` release idempotent, guards `realpathSync` in POSIX environment inheritance, ignores non-zero exits and falls back to `stderr` during shell version probing, short-circuits `detectWsl` on `--quiet` timeout, consolidates Cordis proxy wrapping (`proxyWith`) and `createConfig`, and verifies DSH version range consistency across `package.json` and CI.
- v0.3.19 fixes four additional edge cases: falls back to the first available WSL distribution when a saved distribution was uninstalled so the settings page cannot deadlock, runs `preferInstallations` when `resolveSelection` discovers POSIX shells on demand, disposes the `jobs` adoption fiber if `tool-posix` registration throws synchronously, and deduplicates case-insensitive `MSYSTEM` / `CHERE_INVOKING` keys in non-WSL Windows Bash environments.
- v0.3.20 adds DSH `0.3.0-rc.3`. Its four rc.2→rc.3 upgrade-guide items cover the chat preset's restricted tools and optional working-directory context, the computer-use skill default, CUA enabled by default, and old CUA build cleanup; none touch the executor, terminal, persistent terminal or the four shell presets this bundle adapts. All 16 packages the bundle imports changed only their version (agent-preset also updates a bundled reference document); cordis 4.2.1, loader 1.2.1 and schemastery 3.20.1 remain inside the declared peer ranges. Verified on an isolated pinned tree: host 42/43 (the only skip is the pinned v0.2 legacy blob) and differential 6/6.
- v0.3.21 adds DSH `0.3.0-rc.4` (npm `next`). It ships no `v0.3.0-rc.3` upgrade-guide directory, so no listed migration item applies. Of the 16 packages this bundle imports, 12 change only their version; `dsh-tool-bash` is the only functional change (execution now accepts an omitted `description` while its model schema still requires `description` and `command`, and the adapter's definition spread preserves that `required` list); cordis 4.2.1, loader 1.2.1 and schemastery 3.20.1 are unchanged. The remaining substantive changes are in client UI, `dsh-exec-host` and `dsh-timeline`, which this bundle does not import. Verified on an isolated pinned tree: host 42/43 (the only skip is the pinned v0.2 legacy blob), differential 6/6, and the full unit suite 164/193 with 29 explicit skips.
- v0.3.22 adopts the first reference-plugin designs without changing runtime behavior: localized Plugin Manager metadata and an original icon, plus a packaged-file verifier (`npm run check`) that fails CI when `files` misses an export or a relative import. Live switching and a Windows private Bash tool remain design work, tracked in [`docs/reference-designs.md`](docs/reference-designs.md).
- v0.3.23 adds an opt-in POSIX live mode. Selecting `live` starts from the installed bash and keeps the `bash` tool name; Settings gains a live picker backed by `/api/dsh-shell/live`, so later one-shot commands use the newly selected bash-compatible shell without restarting DSH. The first move to live still requires a restart, persistent terminals keep the startup shell, and Windows keeps the existing modes. Verified on rc.3 and rc.4: host 42/43, differential 6/6, and unit 166/195 with 29 explicit skips; the live API has dedicated tests.
- v0.3.24 makes new terminals follow the live selection: the terminal backend re-reads `ShellSelection.current()` when a terminal spawns, recomputes login-environment inheritance for that shell, and leaves existing persistent terminals on their original shell. Verified on rc.3/rc.4: host 42/43, differential 6/6, and unit 166/195 with 29 skips.
- v0.4.0 merges the previous runtime shell switching into Auto and removes the extra dropdown option. Auto is now the default entry: Settings keeps a current-shell picker, one-shot commands and newly opened terminals follow it, and existing persistent terminals keep their shell. The selected executor is now a managed Loader entry (`dsh-shell/shell`) instead of a child mounted by the assembly. Preset rows still loaded dsh-shell modules at this point, so in-package version updates still reported HMR `unmanaged-plugin`; v0.5.0 removes that blocker. Default remains startup-only.
- v0.4.1 keeps runtime behavior unchanged and records the first hot-update validation for the Loader-managed executor path.
- v0.6.3 is a release-only bump used to verify the detail page's "Update now" path against GitHub main end to end.
- v0.6.5 is a release-only bump used to verify the detail page's "Update now" path on 0.6.4.
- v0.6.7 is a release-only bump used to verify the post-update state on 0.6.6.
- v0.6.9 is a release-only bump used to verify the single-executor update path on 0.6.8.
- v0.6.18 is a release-only bump: the package now ships the MITNC-1.1 license (`LicenseRef-MITNC-1.1`, source-available and not OSI open source). Runtime and API behavior are unchanged; the version bump lets installed bundles pick up the license change through the version-aware GitHub update check.
- v0.6.17 moves GitHub update controls to the top of the plugin detail page (`plugins.detail.actions` and `plugins.detail.badge`) matching DSH's native npm update style: shows an `Update available` tag beside the title, a primary `Upgrade to {version}` button and `Check for updates` button in the hero action bar, and uses DSH's native `Modal` for the version-transition confirmation, progress, and outcome dialog.
- v0.6.16 keeps runtime state across hot updates: (1) preserves the Auto (`auto-review`) permission preset — the official permission presets depend on the `shell` service, so hot-updating `dsh-shell` unloads `auto-review`, which rewrites every Auto session to `danger-full-access`; Auto sessions (including delegated subagent `approval: 'never'` overrides) are now snapshotted when `dsh-shell` or its `shell` provider goes down and restored once the new version is up and Auto is registered again (in-memory, scoped per Cordis root, 10-minute expiry; manually disabling `auto-review` or switching a session to another preset is not overridden); (2) preserves the Auto-mode runtime `liveSelection` (and terminal state file) across hot updates, and updates the terminal state file on `clearLive()`.
- v0.6.15 hardens backward and forward compatibility: widens Cordis/Loader/Schemastery peer ranges (`~4.2.0-alpha.1`, `~1.2.0-alpha.1`, `~3.20.0-alpha.1`) so `0.2.3-alpha.3` through `0.3.0-alpha.1` prereleases match; declares `@deepseek-ai/dsh-api-remotes` explicitly in `dsh.client.inject`; decouples `client.js` so `remote.pluginManager` is injected optionally (keeping the Shell settings page usable on hosts without `pluginManager`) and auto-selects `remote:pluginManager` on Cordis 4.2.2+ vs `remote.pluginManager` on older hosts; maps legacy `shell: 'live'` profiles from `v0.3.23`/`v0.3.24` to `auto`; and adds a real-Cordis `test/native-client.test.mjs` suite to the CI host matrix. Note: GitHub `spec` hot-updates require DSH `0.2.2-rc.2` or later (on `0.2.2-rc.1` version checks still work, while updating requires CLI/manual reinstall).
- v0.6.14 adds DSH `0.3.0-rc.5` (npm `next`) and `0.4.0-alpha.1` (npm `alpha`), and extends the Cordis, Loader and Schemastery peer ranges to cover `0.4.0-alpha.1`'s `~4.2.2-alpha.3` / `~1.2.2-alpha.3` / `~3.20.2-alpha.3` prereleases. `0.3.0-rc.5` mirrors `0.3.0-rc.4`'s omitted-description support in `dsh-tool-pwsh` (preserved by `tool-windows.mjs`); `0.4.0-alpha.1`'s `JobRegistry.detach()` / `attached` foreground jobs, parent-token sandbox escalation inheritance, multi-directory workspaces and two-column Plugin Manager slot contracts remain compatible without runtime changes (`client.js` keeps `remote.pluginManager` for `0.2.x`/`0.3.x` compatibility via Cordis P19).
- v0.6.13 redesigns the GitHub version card on the plugin detail page: adds a status badge and repository link in the header, a version transition view (`vX → vY`) with a clickable commit chip, timestamp and commit summary row, a dedicated inline confirmation drawer with primary/outline button hierarchy, semantic feedback banners (success, restart-required warning, and full error details), and `?force=1` cache bypass on manual update checks.
- v0.6.12 moves the action row outside the version panel, making it the bottom row of the card; messages stay to the right of the buttons.
- v0.6.11 folds the latest commit into the latest-version row (`0.6.11 (53db850)`), keeping two version rows and one final action row for buttons and messages.
- v0.6.10 unifies the GitHub version card action row: check, update now, confirm and cancel share the outline style, and every message (up to date, update available, confirmation, done, failure reason) appears to the right of the buttons instead of a separate hint line.
- v0.6.8 merges the two mutually exclusive `selected-shell` and `shell-executor` rows into a single assembly row that mounts the official executor or `dsh-shell/shell` by startup selection. This fixes duplicate `shell` service registration during plugin updates (service shell has been registered at <SandboxBashExecutor>).
- v0.6.6 reads the update outcome from `updateBundle`'s `result` instead of the top level, so a failed update is no longer reported as installed; a successful update hides "Update now" immediately.
- v0.6.4 fixes the client update call: both `remote` and `remote.pluginManager` are required injections; without the outer `remote` the host refuses access with cannot get property "remote" without inject.
- v0.6.2 shows the host's actual reason when an update fails, separating a rejected target, a network failure and a profile lock conflict.
- v0.6.1 shows "Already up to date" only briefly after a manual "Check for updates"; the automatic check on page open no longer keeps that line visible.
- v0.6.0 adds a "GitHub version" section to the bundle detail page: it reads the latest commit on GitHub main and that commit's `package.json`, showing the installed version, the latest version and the commit. The DSH plugin manager's `updateBundle` performs the update; the plugin never bypasses pnpm to rewrite the profile. The read-only route is `/api/dsh-shell/github-update`, with a same-origin check and a five-minute cache.
- v0.5.0 removes dsh-shell modules from preset rows and injects configuration into official rows instead. The terminal backend stays `@deepseek-ai/dsh-terminal-bash`; its `shellPath` points at a shipped POSIX launcher that reads the current shell from a state file the main plugin maintains. Bash installs the official prompt protocol through an rcfile, zsh installs the same `dsh> ` and OSC 133 completion protocol through `ZDOTDIR`, and the persistent tool stays official with only its shipped description rewritten. The preset tree is not part of the profile Loader tree, so any in-package module loaded by a preset row could never be replaced by HMR; now every loaded module belongs to the module graph of the `dsh-shell`, `selected-shell` or `shell-executor` top-level entry, so installing a new version no longer requires a restart. The first upgrade from 0.4.x still needs one restart because the running 0.4.x preset rows still name the old adapter modules. Cost: one-shot tools keep the official name `bash`; Windows still uses adapter modules, so in-package updates there still need a restart.
- v0.3.4 acceptance matrix (2026-11-19): the official-tree native suite was run against isolated, version-pinned fixtures (`DSH_OFFICIAL_ROOT` + `DSH_OFFICIAL_VERSION`) of every 0.2.2 release candidate, rc.1 through rc.5. Each release passes 39 of 42 cases; the 2 failures are the sandbox-denial and PTY cases, which cannot allocate `sandbox-exec` or pty devices from inside a nested DSH sandbox and must be re-run from a plain terminal against a complete official tree for final sign-off, and 1 case is the Windows-platform selector skip. No composition, registration or preset-adaptation regression appeared across rc.1–rc.5.
- Independent custom preset registrations are not auto-adapted. Auto/Manual one-shot tools keep the official name `bash`; the system prompt states the shell that actually runs. Custom presets can still opt into the adapter modules, and the official config editor persists authored raw configuration.
- Configuration saves do not live-switch the startup shell; in Auto use the current-shell picker for runtime changes. On POSIX, enabling, disabling or upgrading the bundle is handled by Loader hot updates without a restart. Windows adapters, startup-mode changes and official executor config edits still need a full restart. DSH rc.2 can keep the GUI running with a failed optional plugin; a failed assembly is reported, but this bundle does not force the entire application to exit. Resolve that error before running commands.
- The official PTY readiness protocol is verified with real terminals: bash uses an rcfile, zsh uses `ZDOTDIR` with the same `dsh> ` and OSC 133 completion markers, and other POSIX shells fall back to DSH's silence-based readiness (the first command may take about three seconds).
- Custom executor scopes (`isolate`/`intercept`/`inject` on the official or assembly row) and a native row moved into another loader group fail explicitly. Keep the official rows and `dsh-shell/assembly` in the same unmodified scope; moving them changes sandbox scope semantics.
- The official executor row stays disabled, so live profile edits of its raw config take effect on the next full restart, like a mode change. Auto/Manual keep their existing volatile-config behavior.
- Verified on macOS 15+ (arm64) with a complete extracted official tree. Windows / WSL, non-PowerShell confinement and the desktop GUI activation flow await Windows-host verification.
- Bash, Zsh, sh, dash, ksh, csh and tcsh are covered by isolated local tests. fish, mksh and ash startup tests are pending, and Windows / WSL has **no Windows-host acceptance run**.
- Two cases carry a `known:` skip on hosted CI (`CI=true`): the fish frame and sh's initialization handshake fail there while passing in a local macOS run. The skip reason is inline in the test; remove both once the PTY interaction is fixed.
- `npm test` requires Node.js 24, plus Python 3 for PTY tests only.

## Upgrade, disable and rollback

Back up your profile and retain the previous installation spec/commit before upgrading. Update the bundle through the same plugin manager or CLI installation path, restart DSH, and create a new session. `auto` remains the default; no existing selection or preset file is rewritten. Older profile copies that explicitly name `dsh-shell/shell` for the executor need the new `dsh-shell/assembly` composition before selecting Default; the old SelectedExecutor fails explicitly in Default. Review any stale `name` assertions reported by the Loader.

For rollback, first choose the previous Auto/manual selection, collect or cancel live jobs, close persistent terminals, then stop DSH. Reinstall the previous spec/commit (v0.2.0 does not understand `default`) or disable/remove the bundle through the plugin manager. Restart and create a new session. Bundle removal restores the base official composition; it cannot remove adapters that you explicitly put in custom profile/preset configuration. Retain those custom files and remove/update references deliberately, never overwrite the whole preset.

## Verification

CI runs the shell regression fixtures on macOS and Windows. The official-host matrix on Linux runs `npm run test:host` against DSH `0.2.2-rc.5`, `0.2.3-alpha.2` through `0.2.3-alpha.4`, `0.3.0-alpha.1`, `0.3.0-rc.1` through `0.3.0-rc.5`, and `0.4.0-alpha.1` through `0.4.0-rc.1` to verify linked installation, approval names, and assembly. To run the full suite with real process, sandbox and PTY checks, use:

```sh
DSH_OFFICIAL_ROOT=/absolute/path/to/isolated/dsh npm run test:native
```

For a release matrix, set `DSH_OFFICIAL_VERSION` to the expected DSH version as well as `DSH_OFFICIAL_ROOT`; a mismatched fixture fails explicitly. The tests read the installed official package versions rather than assuming the old rc.2 baseline. Registration regressions cover the legacy one-argument call and alpha `register(definition, { when })`, including Auto/Manual one-shot and manual persistent adapter paths. Default remains a bypass, not evidence that those proxies work.

Use a complete DSH directory containing its complete `node_modules`, including the matching native PTY bindings. No active profile is needed or modified. Tests compare actual official constructors, registrations, execution, environment predicates, timeout, sandbox denial and PTY behavior. They never dump ambient environment values. Native test skips are explicit; without the root, the native-only command fails rather than claiming acceptance.

## Release notes

- `v0.6.23` — hides the empty "Current shell" runtime picker in `client.js` (and restores the restart footnote) when the host reports no live-switchable POSIX shells (such as Auto mode on Windows).
- `v0.6.22` — updates the `shell:selected-runtime` system prompt section dynamically whenever Auto mode switches or resets the live POSIX shell (`setLive()` / `clearLive()`), and sets `interpolate: false` explicitly so model guidance always matches the active runtime shell.
- `v0.6.21` — adds DSH `0.4.0-alpha.3` (npm `alpha`) and `0.4.0-rc.1` (npm `next`), and extends the Cordis, Loader and Schemastery peer ranges to their stable `~4.3.0`, `~1.3.0` and `~3.21.0` lines. alpha.3 only moves the LLM `MessageSourceMap` declarations to `@deepseek-ai/dsh-llm/types` (its single upgrade-guide item) and re-stamps the bundle packages; rc.1 moves those dependencies to the stable Cordis 4.3.0 / Loader 1.3.0 / Schemastery 3.21.0 releases, whose code is identical to the `4.2.2-alpha.4` / `1.2.2-alpha.4` / `3.20.2-alpha.4` prereleases apart from `package.json`. No executor, terminal, persistent terminal, preset or client adapter change was needed. Verified on isolated pinned trees: host 44/45 on both (the only skip is the pinned v0.2 legacy blob) and differential 6/6 on rc.1.
- `v0.6.20` — adds DSH `0.4.0-alpha.2` (npm `alpha`) and extends the Cordis, Loader and Schemastery peer ranges to its `~4.2.2-alpha.4`, `~1.2.2-alpha.4` and `~3.20.2-alpha.4` lines. The bundle imports no package that alpha.2 adds (`dsh-client-commands`, `dsh-client-input-trigger`, `dsh-session-search`, `dsh-session-search-sqlite`, `dsh-util-text-detection`); the changed files in the imported packages are declaration formatting, minified client bundles and subprocess type surfaces, so the executor, terminal, persistent terminal and preset adapters need no runtime change. Verified on an isolated pinned tree: host 44/45 (the only skip is the pinned v0.2 legacy blob). Note that DSH `0.4.0-alpha.2` itself declares Node `^24.22.3 || >=26.13.1`.
- `v0.6.19` — Both READMEs now carry the DSH Plugin market listing statement and the `github:` install entry; `repository` points at the canonical `dsh-shell` repo.

## License

[MITNC-1.1](LICENSE) (`LicenseRef-MITNC-1.1`)
