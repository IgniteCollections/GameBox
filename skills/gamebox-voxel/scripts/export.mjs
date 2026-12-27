import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { PNG } from 'pngjs'
import { Document, NodeIO } from '@gltf-transform/core'
import validator from 'gltf-validator'

function uid(key) {
  const h = createHash('sha256').update(key).digest('hex')
  return [
    h.slice(0, 8),
    h.slice(8, 12),
    '4' + h.slice(13, 16),
    '8' + h.slice(17, 20),
    h.slice(20, 32),
  ].join('-')
}

export async function exportModel(dir, { grid, name, scale, clips, decorate }) {
  const { parts, tile, cols, H, ox, oz, zones, colors } = grid
  const { min, max, round, floor } = Math
  const output = path.join(dir, 'godot')
  fs.mkdirSync(output)
  grid.save(dir)
  const vox = new Map(),
    steps = [1, 65536, 256],
    groups = new Map(),
    rects = []
  for (let y = 0; y < H; y++)
    for (let z = oz - tile + 1; z <= oz; z++)
      for (let x = -ox; x < tile - ox; x++) {
        const i = ((floor(y / cols) * tile + oz - z) * cols * tile + (y % cols) * tile + x + ox) * 4
        if (zones[i]) vox.set(x + z * 256 + y * 65536, i)
      }
  if (vox.size > 750000) throw Error('Reduce the design to at most 750000 occupied voxels')
  const id = (k) => zones[vox.get(k)]
  let surfaceCells = 0
  for (const [k, i] of vox) {
    const x = ((k + 128) & 255) - 128,
      y = (k + 32768) >> 16,
      z = (k - x - y * 65536) / 256
    const p = [x, y, z]
    for (let a = 0; a < 3; a++)
      for (let sign of [-1, 1]) {
        if (id(k + steps[a] * sign) === zones[i]) continue
        if (++surfaceCells > 250000)
          throw Error('Too many exposed faces. Reduce dimensions or simplify the design.')
        let b = (a + 1) % 3,
          c = (a + 2) % 3
        const key = [zones[i], a, sign, p[a]].join('_')
        if (!groups.has(key)) groups.set(key, { a, b, c, sign, j: zones[i] - 1, grid: new Map() })
        groups.get(key).grid.set(p[b] + p[c] * 512, { p, k, i })
      }
  }
  for (const { a, b, c, sign, j, grid } of groups.values()) {
    for (let start of [...grid.keys()].sort((a, b) => a - b)) {
      if (!grid.has(start)) continue
      let w = 1,
        h = 1
      while (grid.has(start + w)) w++
      outer: while (true) {
        for (let x = 0; x < w; x++) if (!grid.has(start + x + h * 512)) break outer
        h++
      }
      const cells = []
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          let k = start + x + y * 512
          cells.push(grid.get(k))
          grid.delete(k)
        }
      rects.push({ a, b, c, sign, j, w, h, cells })
    }
  }
  let size = 1024,
    cursor = 1,
    top = 1,
    row = 0
  for (const r of rects.sort((a, b) => b.h - a.h)) {
    if (cursor + r.w >= size) {
      top += row + 2
      row = 0
      cursor = 1
    }
    r.u = cursor
    r.v = top
    cursor += r.w + 2
    row = max(row, r.h)
  }
  if (top + row >= size) throw Error('atlas overflow ' + (top + row))
  const tex = new PNG({ width: size, height: size })
  const normalTex = new PNG({ width: size, height: size })
  const normals = new Map()

  const io = new NodeIO()
  const doc = new Document(),
    buf = doc.createBuffer()
  const scene = doc.createScene(name)
  doc.getRoot().setDefaultScene(scene)
  const figure = doc.createNode('Figure').setScale([scale, scale, scale])
  scene.addChild(figure)
  const nodes = new Map(parts.map((p) => [p.name, doc.createNode(p.name)]))
  const texture = doc.createTexture('Brocade').setMimeType('image/png')
  const mat = doc
    .createMaterial('Surface')
    .setMetallicFactor(0)
    .setBaseColorTexture(texture)
    .setRoughnessFactor(0.78)
  mat.getBaseColorTextureInfo().setMagFilter(9728).setMinFilter(9728)
  const elems = parts.map((p) => ({
    type: 'mesh',
    name: p.name,
    uuid: uid('mesh:' + p.name),
    origin: p.pivot.map((x) => x / 8),
    vertices: {},
    faces: {},
  }))
  const data = parts.map(() => ({ pos: [], norm: [], uv: [], idx: [], vs: new Map() }))
  function smooth(k) {
    if (normals.has(k)) return normals.get(k)
    const n = [0, 0, 0],
      part = id(k)
    for (let x = -3; x <= 3; x++)
      for (let y = -3; y <= 3; y++)
        for (let z = -3; z <= 3; z++) {
          const rr = x * x + y * y + z * z
          if (rr > 12 || id(k + x + y * 65536 + z * 256) !== part) continue
          const m = 1 / (1 + rr)
          n[0] -= x * m
          n[1] -= y * m
          n[2] -= z * m
        }
    const length = Math.hypot(...n) || 1
    const v = n.map((q) => q / length)
    normals.set(k, v)
    return v
  }
  function paint({ p: [x, y, z], k, i }, r) {
    const name = parts[r.j].name,
      ci = zones[i + 1]
    let col = colors.readUInt32BE(i) >>> 8

    if (decorate) col = decorate(name, ci, x, y, z, col)
    let occ = 0
    for (let q of [r.b, r.c])
      for (let s of [-1, 1]) if (id(k + steps[r.a] * r.sign + steps[q] * s)) occ++
    const shade = 1 - 0.025 * occ
    return [16, 8, 0].map((n) => round(((col >> n) & 255) * shade))
  }
  let counter = 0
  for (const r of rects) {
    const { a, b, c, j, sign, w, h, u, v, cells } = r,
      d = data[j],
      elem = elems[j]
    for (let y = -1; y <= h; y++)
      for (let x = -1; x <= w; x++) {
        const o = 4 * ((v + y) * size + u + x)
        const cell = cells[max(0, min(h - 1, y)) * w + max(0, min(w - 1, x))]
        tex.data.set([...paint(cell, r), 255], o)
        const n = smooth(cell.k).map((v, i) => v + (i === a ? 0.095 * sign : 0))
        let l = Math.hypot(...n)
        normalTex.data.set([...n.map((q) => round(127.5 + (127 * q) / l)), 255], o)
      }
    const base = d.pos.length / 3,
      face = { vertices: [], uv: {}, texture: 0 }
    const order =
      sign > 0
        ? [
            [0, 0],
            [w, 0],
            [w, h],
            [0, h],
          ]
        : [
            [0, 0],
            [0, h],
            [w, h],
            [w, 0],
          ]
    for (let [x, y] of order) {
      let pt = cells[0].p.map((n, t) => n - parts[j].pivot[t])
      pt[a] += sign * 0.5
      pt[b] += x - 0.5
      pt[c] += y - 0.5
      d.pos.push(...pt)
      d.uv.push((u + x) / size, (v + y) / size)
      const n = [0, 0, 0]
      n[a] = sign
      d.norm.push(...n)
      const key = pt.join(',')
      if (!d.vs.has(key)) {
        let vid = d.vs.size.toString(36)
        d.vs.set(key, vid)
        elem.vertices[vid] = pt.map((x) => x / 8)
      }
      const vid = d.vs.get(key)
      face.vertices.push(vid)
      face.uv[vid] = [u + x, v + y]
    }
    elem.faces[(counter++).toString(36)] = face
    d.idx.push(base, base + 1, base + 2, base, base + 2, base + 3)
  }
  const png = PNG.sync.write(tex)
  texture.setImage(png)

  fs.writeFileSync(path.join(output, 'brocade.png'), png)
  fs.writeFileSync(path.join(output, 'flow.png'), PNG.sync.write(normalTex))
  const access = (array, type) => doc.createAccessor().setBuffer(buf).setType(type).setArray(array)
  for (const [j, p] of parts.entries()) {
    const d = data[j],
      node = nodes.get(p.name)
    if (!d.idx.length) throw Error('Part has no exposed voxels: ' + p.name)
    const parent = parts.find((q) => q.name === p.parent)
    node.setTranslation(p.pivot.map((v, i) => v - (parent?.pivot[i] ?? 0)))
    ;(parent ? nodes.get(parent.name) : figure).addChild(node)
    const primitive = doc.createPrimitive().setMaterial(mat)
    node.addChild(
      doc.createNode(p.name + 'Surface').setMesh(doc.createMesh(p.name).addPrimitive(primitive)),
    )
    for (const [attr, k, type] of [
      ['POSITION', 'pos', 'VEC3'],
      ['NORMAL', 'norm', 'VEC3'],
      ['TEXCOORD_0', 'uv', 'VEC2'],
    ])
      primitive.setAttribute(attr, access(new Float32Array(d[k]), type))
    const I = d.pos.length / 3 < 65535 ? Uint16Array : Uint32Array
    primitive.setIndices(access(new I(d.idx), 'SCALAR'))
  }

  for (const clip of clips) {
    const anim = doc.createAnimation(clip.name)
    for (const { part, channel, times, values } of clip.tracks) {
      const sampler = doc
        .createAnimationSampler()
        .setInterpolation('LINEAR')
        .setInput(access(new Float32Array(times), 'SCALAR'))
        .setOutput(access(new Float32Array(values), channel === 'rotation' ? 'VEC4' : 'VEC3'))
      anim
        .addSampler(sampler)
        .addChannel(
          doc
            .createAnimationChannel()
            .setTargetNode(nodes.get(part))
            .setTargetPath(channel)
            .setSampler(sampler),
        )
    }
  }
  const bin = await io.writeBinary(doc),
    result = await validator.validateBytes(bin)
  if (result.issues.numErrors) throw Error(JSON.stringify(result.issues.messages.slice(0, 3)))
  fs.writeFileSync(path.join(output, name + '.glb'), bin)
  const hierarchy = (parent) =>
    parts.flatMap((p, i) =>
      p.parent === parent
        ? [
            {
              name: p.name,
              uuid: uid('part:' + p.name),
              origin: elems[i].origin,
              children: [elems[i].uuid, ...hierarchy(p.name)],
            },
          ]
        : [],
    )
  fs.writeFileSync(
    path.join(dir, name + '.bbmodel'),
    JSON.stringify({
      meta: { format_version: '4.10', model_format: 'free', box_uv: false },
      name,
      resolution: { width: size, height: size },
      elements: elems,
      outliner: hierarchy(null),
      textures: [
        {
          name: 'brocade.png',
          uuid: uid('texture:' + name),
          id: '0',
          width: size,
          height: size,
          uv_width: size,
          uv_height: size,
          mode: 'bitmap',
          source: 'data:image/png;base64,' + png.toString('base64'),
        },
      ],
    }),
  )

  return {
    name,
    parts: parts.length,
    voxels: vox.size,
    triangles: rects.length * 2,
    textureSize: size,
    clips: clips.map((c) => c.name),
    validation: { errors: result.issues.numErrors, warnings: result.issues.numWarnings },
  }
}
