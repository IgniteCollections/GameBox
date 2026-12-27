const fs = require('node:fs')
const { execFileSync } = require('node:child_process')
process.chdir(__dirname)
fs.mkdirSync('local', { recursive: true })
for (const step of ['model', 'verify', 'rig']) {
  execFileSync(process.execPath, ['../' + step + '.cjs'], { cwd: 'local', stdio: 'inherit' })
}
execFileSync(process.execPath, ['check.cjs'], { stdio: 'inherit' })
fs.copyFileSync('local/Y.glb', 'godot/Y.glb')

if (!fs.existsSync('godot/Y.glb.import'))
  fs.copyFileSync('import-template.txt', 'godot/Y.glb.import', fs.constants.COPYFILE_EXCL)
