import fs from 'node:fs'
import { loadSculta } from 'sculta-3d'
const session = (await loadSculta()).createSession()
try {
  session.insertAsset('base.glb', fs.readFileSync('local/Charizard-Y.glb'))
  // 允许显示用途的非水密体素面，保留诊断供人工检查。
  const report = session.eval('load_scene("base.glb")', { strict: false })
  fs.writeFileSync('local/sculta-report.json', JSON.stringify(report, null, 2))
  if (Object.keys(report.parts).length !== 15) throw Error('Expected 15 parts')
  const bytes = session.exportSceneBytes('glb')
  const g = JSON.parse(Buffer.from(bytes).subarray(20, 20 + Buffer.from(bytes).readUInt32LE(12)))
  if (g.meshes.length !== 15 || !g.images?.length) throw Error('Lost meshes or palette')
  fs.writeFileSync('local/sculta.glb', bytes)
  console.log(
    'Sculta',
    g.meshes.length,
    'meshes',
    g.images.length,
    'images',
    'geometry ok:',
    report.ok,
  )
} finally {
  session.free()
}
