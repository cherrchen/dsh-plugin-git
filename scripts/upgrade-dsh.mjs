/**
 * Point every DSH development dependency at one exact upstream release,
 * with the vendor runtime floors that host publishes.
 *
 * The script edits package.json and the vendor runtime overrides in
 * pnpm-workspace.yaml. The caller installs afterwards. It does
 * not change SUPPORTED_DSH_RELEASES or peer ranges: a green matrix lane is
 * evidence, not a support promise.
 *
 * Cordis and schemastery are pinned to the caret or tilde floor declared by
 * that DSH release (`@deepseek-ai/dsh` and `@deepseek-ai/dsh-settings`). Leaving the
 * baseline 4.0.2 / 3.18.2 pins in a 0.1.7 tree, or floating a newer copy into
 * a 0.1.5 tree, makes the lane pass against a runtime the host does not ship.
 *
 * Some upstream bundles import DSH packages that exist only on later releases
 * and are not declared as runtime dependencies. Those names are lane packages:
 * the script adds them when `npm view` sees the target version, and removes
 * them otherwise. They stay out of the committed peer OR range.
 */
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'

const { hostRuntimePins, isHostRuntimePackage } = createRequire(import.meta.url)('./dsh-release-wave.cjs')

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const manifestPath = join(root, 'package.json')
const workspacePath = join(root, 'pnpm-workspace.yaml')

const version = process.argv[2]
if (!version || !/^\d+\.\d+\.\d+-(?:alpha|beta|rc)\.\d+$/u.test(version)) {
  console.error('Usage: node scripts/upgrade-dsh.mjs <prerelease-version>')
  process.exit(2)
}

const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))

function view(spec) {
  const raw = execFileSync('npm', ['view', spec, '--json'], { encoding: 'utf8' })
  return JSON.parse(raw)
}

function caretFloor(range, label) {
  const match = typeof range === 'string' ? /^[~^]?(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)$/u.exec(range) : null
  if (match === null) {
    throw new Error(`[upgrade] ${label} is ${JSON.stringify(range)}, which is not a single caret, tilde, or exact range this script can pin`)
  }
  return match[1]
}

const dshView = view(`@deepseek-ai/dsh@${version}`)
const cordisVersion = caretFloor(
  dshView?.dependencies?.['@deepseek-ai/cordis'],
  `@deepseek-ai/dsh@${version} cordis`,
)
const settingsView = view(`@deepseek-ai/dsh-settings@${version}`)
const schemasteryVersion = caretFloor(
  settingsView?.['peerDependencies.@deepseek-ai/schemastery']
    ?? settingsView?.peerDependencies?.['@deepseek-ai/schemastery'],
  `@deepseek-ai/dsh-settings@${version} schemastery`,
)
const runtimePins = hostRuntimePins([
  view(`@deepseek-ai/cordis@${cordisVersion}`),
  view(`@deepseek-ai/dsh-app-boot@${version}`),
  settingsView,
  dshView,
])

/** Packages retired before newer supported releases; absent from both peer and dev lists. */
const retiredPackages = ['@deepseek-ai/dsh-client-ui-settings-plugins']

/** Published only on some supported releases; never part of the peer OR range. */
const laneOnlyPackages = [
  '@deepseek-ai/dsh-util-code-language',
  '@deepseek-ai/dsh-client-shortcuts',
  '@deepseek-ai/dsh-credentials',
]

const compatibilitySource = readFileSync(join(root, 'src/compat/dsh-version.ts'), 'utf8')
const supportedReleases = [...compatibilitySource.match(/export const SUPPORTED_DSH_RELEASES = \[([^\]]*)\]/u)[1].matchAll(/'([^']+)'/gu)].map(item => item[1])
const credentialReleases = [...compatibilitySource.match(/export const CREDENTIALS_SEAM_DSH_RELEASES = \[([^\]]*)\]/u)[1].matchAll(/'([^']+)'/gu)].map(item => item[1])

function publishedAt(name) {
  // Supported pre-seam lanes intentionally prove a complete install/build/load with no optional package.
  if (name === '@deepseek-ai/dsh-credentials' && supportedReleases.includes(version) && !credentialReleases.includes(version)) return false
  try {
    execFileSync('npm', ['view', `${name}@${version}`, 'version'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    return true
  } catch {
    return false
  }
}

const packages = Object.keys(manifest.devDependencies ?? {})
  .filter(name => name.startsWith('@deepseek-ai/dsh-') && !laneOnlyPackages.includes(name) && !retiredPackages.includes(name))
for (const name of retiredPackages) {
  if (!Object.hasOwn(manifest.devDependencies ?? {}, name)) continue
  delete manifest.devDependencies[name]
  console.log(`[upgrade] retired package removed from development dependencies: ${name}`)
}
if (packages.length === 0) throw new Error('No DSH development dependencies found')

let changed = 0
for (const name of packages) {
  if (manifest.devDependencies[name] === version) continue
  manifest.devDependencies[name] = version
  changed += 1
}
if (manifest.devDependencies['@deepseek-ai/cordis'] !== cordisVersion) {
  manifest.devDependencies['@deepseek-ai/cordis'] = cordisVersion
  changed += 1
}

for (const name of laneOnlyPackages) {
  if (publishedAt(name)) {
    if (manifest.devDependencies[name] !== version) {
      manifest.devDependencies[name] = version
      changed += 1
    }
    console.log(`[upgrade] lane package: ${name}@${version}`)
  } else if (Object.hasOwn(manifest.devDependencies, name)) {
    delete manifest.devDependencies[name]
    changed += 1
    console.log(`[upgrade] lane package removed: ${name}`)
  }
}

writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`)
const workspace = readFileSync(workspacePath, 'utf8')
const overrideLine = /^(\s*'@deepseek-ai\/schemastery': )\S+$/m
if (!overrideLine.test(workspace)) {
  throw new Error('[upgrade] pnpm-workspace.yaml has no @deepseek-ai/schemastery override to repoint')
}
// Replace previous lane vendor overrides without retaining its Cordis companions.
const withoutRuntimePins = workspace.split('\n').filter(line => {
  const match = /^  '([^']+)': /u.exec(line)
  return match === null || !isHostRuntimePackage(match[1])
}).join('\n')
writeFileSync(workspacePath, withoutRuntimePins.replace(/^overrides:[ \t]*$/m,
  `overrides:\n${Object.entries(runtimePins).map(([name, pin]) => `  '${name}': ${pin}`).join('\n')}`,
).replace(/^autoInstallPeers:.*\n?/m, ''))
console.log(`[upgrade] DSH packages set to ${version} (${changed} manifest entries changed)`)
console.log(`[upgrade] cordis pin: ${cordisVersion}`)
console.log(`[upgrade] schemastery pin: ${schemasteryVersion}`)
console.log(`[upgrade] host runtime pins: ${JSON.stringify(runtimePins)}`)
console.log('[upgrade] next: pnpm install --no-frozen-lockfile')
