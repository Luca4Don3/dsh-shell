import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { test } from 'node:test'
import { pathToFileURL } from 'node:url'

const officialRoot = process.env.DSH_OFFICIAL_ROOT

test('DSH resolves all runtime exports of an externally linked dsh-shell checkout', {
  skip: !officialRoot && 'Set DSH_OFFICIAL_ROOT to an official dsh runtime directory',
}, async () => {
  const installAnchor = resolve(officialRoot, 'node_modules/@deepseek-ai/dsh/package.json')
  const hostRequire = createRequire(pathToFileURL(installAnchor))
  const official = name => import(pathToFileURL(hostRequire.resolve(name)).href)
  const { Context } = await official('@deepseek-ai/cordis')
  const { PluginPackages, createRuntimeResolution, getDshRuntimeVersion } =
    await official('@deepseek-ai/dsh-app-boot')
  if (process.env.DSH_OFFICIAL_VERSION) assert.equal(getDshRuntimeVersion(), process.env.DSH_OFFICIAL_VERSION)

  const checkout = resolve(import.meta.dirname, '..')
  const manifest = JSON.parse(await readFile(join(checkout, 'package.json'), 'utf8'))
  const temp = join(checkout, '.temp')
  await mkdir(temp, { recursive: true })
  const home = await mkdtemp(join(temp, 'native-resolution-'))
  try {
    const dir = join(home, 'profiles', 'web')
    const modules = join(dir, 'node_modules')
    await mkdir(modules, { recursive: true })
    await symlink(checkout, join(modules, manifest.name), process.platform === 'win32' ? 'junction' : 'dir')
    const entry = join(dir, 'import-plugin.mjs')
    await writeFile(entry, 'export const load = name => import(name)')
    const profile = { name: 'web', dir, layers: [], patches: [], skippedBundles: [],
      patchPath: join(dir, 'cordis.patch.yml') }
    const resolution = await createRuntimeResolution({ installAnchor, home, profile })
    assert.ok(resolution.linkedRoots.some(link => link.name === manifest.name))
    const ctx = new Context()
    try {
      await ctx.plugin(PluginPackages, { resolution })
      const { load } = await import(pathToFileURL(entry))
      for (const subpath of Object.keys(manifest.exports)) {
        // Resource exports serve the Plugin Manager; Node must not import them.
        if (subpath === './client' || subpath === './package.json' || subpath === './icon' || subpath === './locale/*.json') continue
        const name = subpath === '.' ? manifest.name : manifest.name + subpath.slice(1)
        assert.ok(await load(name), name)
      }
    } finally {
      await ctx.fiber.dispose()
    }
  } finally {
    await rm(home, { recursive: true, force: true })
  }
})
