import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { PNG } from 'pngjs'
import { sample } from './samples.mjs'
import { build } from './model.mjs'

mkdirSync('local', { recursive: true })
const dir = mkdtempSync('local/tests-')
function init(name, profile = name) {
  const file = join(dir, name + '.png')
  const out = join(dir, name)
  sample(profile === 'custom' ? 'biped' : name, file)
  execFileSync(process.execPath, ['cli.mjs', 'init', file, profile, out, '32'])
  return out
}
for (const [profile, joints] of [
  ['biped', 6],
  ['quadruped', 7],
  ['winged', 5],
]) {
  test(profile + ' has its own skeleton and movement', async () => {
    const dest = init(profile)
    const report = await build(dest)
    assert.equal(report.joints, joints)
    assert(report.clips.some((c) => c.name === (profile === 'winged' ? 'fly' : 'walk')))
    const front = PNG.sync.read(readFileSync(join(dest, 'front.png')))
    const covered = Object.values(report.counts).reduce((a, b) => a + b, 0)
    assert.equal(covered, front.data.filter((x, i) => i % 4 === 3 && x >= 128).length)
  })
}
test('custom part names, polygon, thickness, side guide, joint hierarchy and key times', async () => {
  const dest = init('probe', 'custom')
  const file = join(dest, 'character.json')
  const config = {
    fps: 15,
    parts: [
      {
        name: 'Base',
        pivot: [0.5, 0.6, 0],
        depth: 0.4,
        profile: [
          [0, 0.6],
          [0.6, 1],
          [1, 0.3],
        ],
      },
      { name: 'Axis', parent: 'Base', pivot: [0.5, 0.4, 0], jointOnly: true },
      {
        name: 'Dome',
        parent: 'Axis',
        pivot: [0.5, 0.32, 0],
        depth: 0.2,
        blend: 0.1,
        polygon: [
          [0, 0],
          [1, 0],
          [1, 0.32],
          [0, 0.32],
        ],
      },
    ],
    clips: {
      scan: {
        duration: 2,
        loop: true,
        times: [0, 0.3, 1],
        tracks: {
          Axis: {
            rotation: [
              [0, 0, 0],
              [0, 35, 0],
              [0, 0, 0],
            ],
          },
        },
      },
    },
  }
  writeFileSync(file, JSON.stringify(config))
  const a = await build(dest)
  assert.equal(a.clips[0].frames, 30)
  assert.deepEqual(Object.keys(a.counts), ['Base', 'Dome'])
  for (const folder of ['side', 'layers']) mkdirSync(join(dest, folder))
  const dome = readFileSync(join(dest, 'parts/Dome.png'))
  writeFileSync(join(dest, 'layers/Dome.png'), dome)
  writeFileSync(join(dest, 'side/Dome.png'), dome)
  writeFileSync(join(dest, 'back.png'), dome)
  const b = await build(dest)
  assert.deepEqual(a, b)
  config.clips.scan.tracks.Axis.rotation[2][2] = 10
  writeFileSync(file, JSON.stringify(config))
  await assert.rejects(build(dest), /Open loop/)
  config.parts[1].parent = 'Dome'
  writeFileSync(file, JSON.stringify(config))
  await assert.rejects(build(dest), /parents before children/)
})

import { pack } from './forms.mjs'
test('all tiers keep the same ground point, frame order and art overrides', () => {
  const out = join(dir, 'sprites-test')
  for (const sub of ['art', 'transparent']) mkdirSync(join(out, sub), { recursive: true })
  const image = new PNG({ width: 4, height: 4 })
  image.data.fill(255, 16)
  writeFileSync(join(out, 'transparent', 'run0000.png'), PNG.sync.write(image))
  image.data[16] = 0
  writeFileSync(join(out, 'art', 'run0001.png'), PNG.sync.write(image))
  const report = {
    slices: { count: 24, height: 144 },
    clips: [{ name: 'run', frames: 2, fps: 20 }],
  }
  pack(out, report)
  const { run } = JSON.parse(readFileSync(join(out, 'sprites/index.json')))
  assert.deepEqual(
    run.tiers.map((t) => t.size),
    [32, 64, 128],
  )
  for (const t of run.tiers) {
    assert.deepEqual(t.pivot, [t.size, 1.25 * t.size])
    const atlas = PNG.sync.read(readFileSync(join(out, 'sprites', t.file)))
    assert.equal(atlas.data[3], 0)
    assert.equal(atlas.data[atlas.width * t.cell], 255)
    assert.equal(atlas.data[atlas.width * t.cell + t.cell * 4], 0)
  }
  writeFileSync(join(out, 'effects.json'), '{"missing":[]}')
  assert.throws(() => pack(out, report), /Unknown effect/)
})
