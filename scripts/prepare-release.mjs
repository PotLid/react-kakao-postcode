import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'

const bump = process.argv[2]
if (!['patch', 'minor', 'major'].includes(bump)) {
  throw new Error('Run npm run release:prepare -- patch, minor or major')
}

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()
if (git('status', '--porcelain')) throw new Error('Commit your changes before preparing a release')

const previous = 'v' + JSON.parse(readFileSync('package.json')).version
const changes = git('log', '--no-merges', '--format=- %s', previous + '..HEAD')
if (!changes) throw new Error('No changes since ' + previous)

const file = 'CHANGELOG.md'
const history = existsSync(file) ? readFileSync(file, 'utf8').replace(/^# Changelog\s*/, '') : ''
execFileSync(process.execPath, [process.env.npm_execpath, 'version', bump, '--no-git-tag-version', '--ignore-scripts'])
const version = JSON.parse(readFileSync('package.json')).version
const date = new Date().toISOString().slice(0, 10)
writeFileSync(file, `# Changelog\n\n## ${version} (${date})\n\n${changes}\n\n${history}`.trimEnd() + '\n')
console.log(`Prepared ${version}. Review the changelog and commit the manifest, lockfile and changelog.`)
