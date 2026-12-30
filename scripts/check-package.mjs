import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const require = createRequire(import.meta.url)
const { packageManager, devDependencies } = require('../package.json')
const { dependencies } = require('../apps/web/package.json')
const archive = 'multiverse-ui-react.tgz'
const cwd = mkdtempSync(join(tmpdir(), 'multiverse-check-'))
const run = (command, args) => execFileSync(command, args, { cwd, stdio: 'inherit' })

try {
  copyFileSync(join('artifacts', archive), join(cwd, archive))
  const manifest = {
    private: true,
    type: 'module',
    packageManager,
    dependencies: {
      '@multiverse-ui/react': 'file:' + archive,
      react: dependencies.react,
      'react-dom': dependencies['react-dom'],
      '@types/react': devDependencies['@types/react'],
      '@types/react-dom': devDependencies['@types/react-dom'],
    },
  }
  writeFileSync(join(cwd, 'package.json'), JSON.stringify(manifest))
  run(process.execPath, [process.env.npm_execpath, 'install', '--prefer-offline', '--ignore-scripts'])

  const pkg = join(cwd, 'node_modules/@multiverse-ui/react')
  assert.deepEqual(readdirSync(pkg).sort(), ['LICENSE', 'README.md', 'dist', 'package.json'])
  for (const name of readdirSync(join(pkg, 'dist'))) {
    assert.match(name, /^(?:[\w-]+\.(?:js|d\.ts)|styles\.css)$/, 'Unexpected release file: ' + name)
    const contents = readFileSync(join(pkg, 'dist', name), 'utf8')
    assert(!/sourceMappingURL|sourcesContent/.test(contents), 'Source map in ' + name)
  }
  assert(readFileSync('LICENSE').equals(readFileSync(join(pkg, 'LICENSE'))), 'Package license')

  for (const [i, file] of ['README.md', join(pkg, 'README.md')].entries()) {
    const example = readFileSync(file, 'utf8').match(/```tsx\r?\n([\s\S]*?)```/)
    assert(example, 'Missing TSX example in ' + file)
    writeFileSync(join(cwd, 'readme-' + i + '.tsx'), example[1])
  }

  // Resolve the fixture's imports from the installed tarball, outside the workspace.
  const fixture = join(cwd, 'consumer.mjs')
  copyFileSync('tests/package/consumer.mjs', fixture)
  const { verify } = await import(pathToFileURL(fixture))
  verify(await import('../apps/web/app/state.ts'))
  run(process.execPath, [
    require.resolve('typescript/bin/tsc'),
    '--strict',
    '--noEmit',
    '--jsx',
    'react-jsx',
    '--module',
    'esnext',
    '--moduleResolution',
    'bundler',
    '--target',
    'es2022',
    ...readdirSync(cwd).filter((name) => name.endsWith('.tsx')),
  ])
  console.log('Package contents, license, exports, CSS, examples and server rendering passed.')
} finally {
  rmSync(cwd, { recursive: true, force: true })
}
