import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

// Packaging check inspired by tianxingdao/dsh-shell-switch (MIT).
// A whitelist can omit a module that another shipped module imports, so
// resolve the declared exports and relative imports against the same list
// npm uses for the package.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))
const patterns = Array.isArray(manifest.files) ? manifest.files.map(String) : []
const problems = []

function normalize(value) {
  const normalized = String(value).split(path.sep).join('/')
  return normalized.startsWith('./') ? normalized.slice(2) : normalized
}

function globMatch(rule, file) {
  const normalizedRule = normalize(rule)
  if (!normalizedRule.includes('*')) return file === normalizedRule
  const [head, tail] = normalizedRule.split('*')
  if (!file.startsWith(head) || !file.endsWith(tail)) return false
  const middle = file.slice(head.length, file.length - tail.length)
  return middle.length > 0 && !middle.includes('/')
}

function shipped(file) {
  const normalized = normalize(file)
  if (normalized === 'package.json') return true
  return patterns.some(pattern => {
    const rule = normalize(pattern)
    if (rule.endsWith('/')) return normalized.startsWith(rule)
    return globMatch(rule, normalized)
  })
}

function isFile(file) {
  try { return fs.statSync(path.join(root, normalize(file))).isFile() } catch { return false }
}

function matchesFor(rule) {
  const normalized = normalize(rule)
  if (!normalized.includes('*')) return isFile(normalized) || fs.existsSync(path.join(root, normalized)) ? [normalized] : []
  const slash = normalized.lastIndexOf('/')
  const dir = slash < 0 ? '' : normalized.slice(0, slash)
  const base = normalized.slice(slash + 1)
  const directory = path.join(root, dir)
  if (!fs.existsSync(directory)) return []
  return fs.readdirSync(directory)
    .filter(name => globMatch(base, name))
    .map(name => normalize(path.join(dir, name)))
}

for (const pattern of patterns) {
  if (matchesFor(pattern).length === 0) problems.push('files entry ' + JSON.stringify(pattern) + ' matches nothing')
}

for (const [subpath, target] of Object.entries(manifest.exports ?? {})) {
  const values = typeof target === 'string' ? [target] : Object.values(target ?? {})
  for (const value of values) {
    if (typeof value !== 'string') continue
    const relative = normalize(value)
    const matched = matchesFor(relative)
    if (matched.length === 0) problems.push('exports ' + subpath + ' points at missing ' + relative)
    for (const file of matched) if (!shipped(file)) problems.push('exports ' + subpath + ' points at ' + file + ' which files does not ship')
  }
}

const patch = manifest.dsh?.bundle?.patch
if (typeof patch !== 'string' || !isFile(patch) || !shipped(patch)) problems.push('dsh.bundle.patch must be a shipped file')
if (typeof manifest.icon !== 'string' || !isFile(manifest.icon) || !shipped(manifest.icon)) problems.push('icon must be a shipped file')

const localeDir = path.join(root, 'locale')
const localeFiles = fs.existsSync(localeDir) ? fs.readdirSync(localeDir).filter(name => name.endsWith('.json')).sort() : []
if (localeFiles.length === 0) problems.push('locale/ must contain metadata JSON')
for (const name of localeFiles) {
  const relative = normalize(path.join('locale', name))
  if (!shipped(relative)) problems.push(relative + ' is not shipped')
  try {
    const meta = JSON.parse(fs.readFileSync(path.join(localeDir, name), 'utf8')).meta
    if (typeof meta?.title !== 'string' || meta.title.trim() === '') problems.push(relative + ' meta.title must be a non-empty string')
    if (typeof meta?.description !== 'string' || meta.description.trim() === '') problems.push(relative + ' meta.description must be a non-empty string')
    if (typeof meta?.detail === 'string') {
      const detail = normalize(meta.detail)
      if (!isFile(detail)) problems.push(relative + ' meta.detail points at missing ' + detail)
      else if (!shipped(detail)) problems.push(relative + ' meta.detail points at ' + detail + ' which files does not ship')
    }
  } catch (error) {
    problems.push(relative + ' is not valid JSON: ' + String(error.message ?? error))
  }
}

const extensions = ['.mjs', '.js', '.cjs']
const modules = new Set()
for (const pattern of patterns) {
  for (const file of matchesFor(pattern)) {
    if (extensions.some(extension => file.endsWith(extension)) && shipped(file)) modules.add(file)
  }
}

function relativeImports(source) {
  const specs = new Set()
  for (const line of source.split(String.fromCharCode(10))) {
    for (const token of [' from ', 'import(', 'require(']) {
      for (const code of [39, 34]) {
        const quote = String.fromCharCode(code)
        const marker = token + quote
        const at = line.indexOf(marker)
        if (at < 0) continue
        const start = at + marker.length
        const end = line.indexOf(quote, start)
        if (end <= start) continue
        const spec = line.slice(start, end)
        if (spec.startsWith('.')) specs.add(spec)
      }
    }
  }
  return [...specs]
}

function resolveImport(file, specifier) {
  const base = path.posix.normalize(path.posix.join(path.posix.dirname(file), normalize(specifier)))
  const candidates = [base]
  if (path.posix.extname(base) === '') {
    for (const extension of extensions) candidates.push(base + extension)
    for (const extension of extensions) candidates.push(base + '/index' + extension)
  }
  return candidates.find(candidate => isFile(candidate))
}

for (const file of modules) {
  for (const specifier of relativeImports(fs.readFileSync(path.join(root, file), 'utf8'))) {
    const target = resolveImport(file, specifier)
    if (target === undefined) problems.push(file + ' imports missing ' + specifier)
    else if (!shipped(target)) problems.push(file + ' imports ' + specifier + ' which files does not ship')
  }
}

if (problems.length > 0) {
  console.error('package files check failed:')
  for (const problem of problems) console.error('  - ' + problem)
  process.exitCode = 1
} else {
  console.log('package files check ok (' + patterns.length + ' patterns, ' + modules.size + ' modules)')
}
