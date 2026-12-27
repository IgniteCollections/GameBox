import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import { build, example } from './build.mjs'
import { custom } from './design.mjs'
import { signature } from './inspect.mjs'

function scratch(t) {
  const base = fileURLToPath(new URL('../local/', import.meta.url))
  fs.mkdirSync(base, { recursive: true })
  const dir = fs.mkdtempSync(path.join(base, 'test-'))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  return dir
}
test('original Jade mesh, rig, clips and maps survive migration', async (t) => {
  const dest = path.join(scratch(t), 'jade')
  const result = await build('jade', dest)
  assert.deepEqual(result.validation, { errors: 0, warnings: 0 })
  assert.equal(result.triangles, 50424)
  assert.equal(result.voxels, 173092)
  assert.equal(result.layers, 152)
  assert.ok(fs.existsSync(result.stack))
  assert.ok(fs.existsSync(path.join(dest, 'stack/silk.gdshader')))
  assert.ok(fs.existsSync(path.join(dest, 'layers/Y151.png')))
  assert.deepEqual(result.clips, ['stand', 'run', 'slash', 'spell'])
  assert.equal(
    await signature(result.glb),
    '15229296aee6115947860fa6f4eacce9aa26cd663d7bcf682c142c5c8bb4e129',
  )
  assert.equal(
    createHash('sha256')
      .update(fs.readFileSync(path.join(dest, 'godot/flow.png')))
      .digest('hex'),
    '39420efd72254129cf807ad0751d36451466b9c512b1d9fc3c00cc13454fdf05',
  )
  assert.equal(JSON.parse(fs.readFileSync(result.blockbench)).elements.length, 11)
  await assert.rejects(build(example, dest), /new output/)
})
test('reject bad designs before export', () => {
  const bad = structuredClone(example)
  bad.parts[0].parent = 'Fringe'
  assert.throws(() => custom(bad), /parent/)
  assert.throws(() => custom({ ...example, name: '../unsafe' }))
  const invalid = structuredClone(example)
  invalid.clips[0].tracks[0].keys[1][0] = 0
  assert.throws(() => custom(invalid), /increase/)
})
test('MCP stdio lists and builds a custom animated asset', async (t) => {
  const root = scratch(t)
  const client = new Client({ name: 'gamebox-check', version: '1' })
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [fileURLToPath(new URL('mcp.mjs', import.meta.url)), root],
  })
  try {
    await client.connect(transport)
    assert.deepEqual((await client.listTools()).tools.map((x) => x.name).sort(), [
      'voxel_build',
      'voxel_example',
    ])
    const design = JSON.parse(
      (await client.callTool({ name: 'voxel_example', arguments: {} })).content[0].text,
    )
    const r = await client.callTool({ name: 'voxel_build', arguments: { preset: 'custom', design } })
    assert.ok(!r.isError, r.content[0].text)
    const info = JSON.parse(r.content[0].text)
    assert.equal(path.dirname(info.directory), root)
    assert.deepEqual(info.clips, ['sway'])
    assert.equal(info.parts, 2)
    assert.ok(fs.existsSync(info.glb))
    assert.ok(fs.existsSync(info.stack))
    assert.ok(info.layers > 0 && info.layers < 152)
    for (const file of ['zones.png', 'layers.png', 'parts.json'])
      assert.deepEqual(fs.readFileSync(path.join(info.directory, 'atlas', file)),
        fs.readFileSync(path.join(info.directory, 'stack', file)))
    const jade = await client.callTool({ name: 'voxel_build', arguments: { preset: 'jade' } })
    assert.ok(!jade.isError, jade.content[0].text)
    const second = JSON.parse(jade.content[0].text)
    assert.notEqual(second.directory, info.directory)
    assert.equal(second.triangles, 50424)
    assert.ok(fs.existsSync(path.join(second.directory, 'godot', 'project.godot')))
    assert.ok((await client.callTool({ name: 'voxel_build', arguments: { preset: 'custom' } })).isError)
  } finally {
    await client.close()
  }
})
