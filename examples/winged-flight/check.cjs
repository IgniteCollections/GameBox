const fs = require('node:fs')
const assert = require('node:assert/strict')
const validator = require('gltf-validator')
const keys = require('./keys.json')
assert.equal(keys[0][0], 0)
keys.forEach((row, i) => {
  assert.equal(row.length, 13)
  assert(row.every(Number.isFinite))
  assert(row[0] < 48 && (!i || row[0] > keys[i - 1][0]))
})
async function check(file, joints, clip) {
  const buf = fs.readFileSync(file)
  const result = await validator.validateBytes(buf, { maxIssues: 0 })
  const { numErrors, numWarnings, messages } = result.issues
  assert.equal(numErrors + numWarnings, 0, JSON.stringify(messages.slice(0, 4)))
  const end = 20 + buf.readUInt32LE(12)
  const g = JSON.parse(buf.subarray(20, end))
  assert.equal(g.meshes.length, 15)
  assert(g.images?.length)
  assert.equal(g.skins?.[0]?.joints.length ?? 0, joints)
  if (clip) {
    const anim = g.animations.find((a) => a.name === clip)
    assert(anim)
    for (const sampler of anim.samplers) {
      const input = g.accessors[sampler.input]
      assert(Math.abs(input.max[0] - 1.92) < 1e-5)
      if (clip !== 'Flight') continue
      assert.equal(input.count, 97)
      const a = g.accessors[sampler.output]
      const start = end + 8 + (g.bufferViews[a.bufferView].byteOffset ?? 0) + (a.byteOffset ?? 0)
      const n = a.type === 'VEC4' ? 4 : 3
      const first = [],
        last = []
      for (let k = 0; k < n; k++) {
        first.push(buf.readFloatLE(start + 4 * k))
        last.push(buf.readFloatLE(start + 4 * (n * (a.count - 1) + k)))
      }
      // q 和 -q 对应同一个旋转。
      assert(
        first.every((v, k) => Math.abs(v - last[k]) < 1e-5) ||
          (n === 4 && first.every((v, k) => Math.abs(v + last[k]) < 1e-5)),
      )
    }
  }
  console.log(file, 'OK', joints, 'joints', clip ?? 'static')
}
async function main() {
  await check('local/Charizard-Y.glb', 0)
  await check('local/Y.glb', 92, 'Flight')
  if (process.argv.includes('--bob')) await check('local/fittedUV.glb', 32, 'clip')
}
main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
