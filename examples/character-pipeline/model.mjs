import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { PNG } from 'pngjs'
import { Document, NodeIO } from '@gltf-transform/core'
import { KHRMaterialsUnlit } from '@gltf-transform/extensions'
import validator from 'gltf-validator'
import assert from 'node:assert/strict'

const vector = (v, n) => Array.isArray(v) && v.length === n && v.every(Number.isFinite)
const id = (s) => typeof s === 'string' && /^[A-Za-z][A-Za-z0-9_-]*$/.test(s)
function inside(part, x, y) {
  if (part.jointOnly) return false
  if (part.polygon) {
    let hit = false
    const points = part.polygon
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const [a, b] = points[i],
        [c, d] = points[j]
      if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) hit = !hit
    }
    return hit
  }
  if (!part.box) return false
  const [l, t, r, b] = part.box
  return x >= l && x < r && y >= t && y < b
}
function quat(degrees) {
  const radians = degrees.map((v) => (v * Math.PI) / 360)
  const [a, b, c] = radians.map(Math.cos),
    [x, y, z] = radians.map(Math.sin)
  return [
    x * b * c + a * y * z,
    a * y * c - x * b * z,
    a * b * z + x * y * c,
    a * b * c - x * y * z,
  ]
}
export async function build(dir) {
  const load = (name) => readFileSync(join(dir, name))
  const emit = (name, data) => writeFileSync(join(dir, name), data)
  const { parts, clips, fps } = JSON.parse(load('character.json'))
  assert(Array.isArray(parts) && parts.length > 0 && parts.length <= 256, 'Expected 1..256 joints')
  assert(Number.isInteger(fps) && fps > 0 && fps <= 60, 'fps must be 1..60')
  const front = PNG.sync.read(load('front.png')),
    { width: w, height: h } = front,
    scale = Math.max(w, h)
  assert(scale <= 192, 'Use init to scale the image')
  const back = existsSync(join(dir, 'back.png')) ? PNG.sync.read(load('back.png')) : null
  assert(!back || (back.width === w && back.height === h), 'Align back.png with front.png')
  const coord = (x, y, z) => [(x - w / 2) / scale, (h - y) / scale, z / scale]
  const doc = new Document(),
    scene = doc.createScene(),
    buffer = doc.createBuffer()
  doc.getRoot().setDefaultScene(scene)
  const acc = (type, data) => doc.createAccessor().setBuffer(buffer).setType(type).setArray(data)
  const mat = doc
    .createMaterial()
    .setExtension(
      'KHR_materials_unlit',
      doc.createExtension(KHRMaterialsUnlit).setRequired(true).createUnlit(),
    )
  const atlas = new PNG({ width: 512, height: 512 }),
    colors = new Map()
  function uv(rgb, shade) {
    const key = Array.from(rgb, (v) => Math.round(v * shade)).reduce((n, c) => 256 * n + c, 0)
    if (!colors.has(key)) {
      const index = colors.size
      assert(index < atlas.width * atlas.height, 'Too many colors')
      atlas.data.writeUInt32BE(key * 256 + 255, index * 4)
      colors.set(key, [((index % 512) + 0.5) / 512, (Math.floor(index / 512) + 0.5) / 512])
    }
    return colors.get(key)
  }
  const skin = doc.createSkin(),
    nodes = new Map(),
    ibm = []
  const names = new Set()
  parts.forEach((p, i) => {
    assert(id(p.name) && !names.has(p.name.toLowerCase()), 'Invalid or duplicate joint ' + p.name)
    names.add(p.name.toLowerCase())
    assert(vector(p.pivot, 3) && Math.abs(p.pivot[2]) <= 0.75, 'Invalid pivot ' + p.name)
    assert(
      p.jointOnly || (p.depth > 0 && p.depth <= 1 && Number.isFinite(p.depth)),
      'Invalid depth ' + p.name,
    )
    if (p.profile)
      assert(
        p.profile[0]?.[0] === 0 &&
          p.profile.at(-1)[0] === 1 &&
          p.profile.every(
            (k, j) => vector(k, 2) && k[1] > 0 && k[1] <= 1 && (!j || k[0] > p.profile[j - 1][0]),
          ),
        'Invalid thickness profile',
      )
    assert(!p.box || vector(p.box, 4), 'Invalid box')
    assert(
      !p.polygon || (p.polygon.length >= 3 && p.polygon.every((v) => vector(v, 2))),
      'Invalid polygon',
    )
    assert(
      p.blend === undefined || (Number.isFinite(p.blend) && p.blend >= 0 && p.blend <= 1),
      'Invalid blend',
    )
    assert(!p.backColor || /^#[0-9a-f]{6}$/i.test(p.backColor), 'backColor must be #rrggbb')
    const parent = nodes.get(p.parent)
    assert(i ? parent : !p.parent, 'Put the root first and parents before children: ' + p.name)
    const [x, y, z] = coord(p.pivot[0] * w, p.pivot[1] * h, p.pivot[2] * scale)
    const offset = [x, y, z].map((v, j) => v - (parent?.pos[j] ?? 0))
    const node = doc.createNode(p.name).setTranslation(offset)
    if (parent) parent.node.addChild(node)
    else {
      scene.addChild(node)
      skin.setSkeleton(node)
    }
    nodes.set(p.name, { node, pos: [x, y, z], offset, index: i })
    skin.addJoint(node)
    ibm.push(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -x, -y, -z, 1)
  })
  skin.setInverseBindMatrices(acc('MAT4', new Float32Array(ibm)))
  const owner = new Int16Array(w * h).fill(-1)
  for (let i = 0; i < w * h; i++) {
    if (front.data[i * 4 + 3] < 128) continue
    owner[i] = Math.max(
      0,
      parts.findIndex((p) => inside(p, ((i % w) + 0.5) / w, (Math.floor(i / w) + 0.5) / h)),
    )
  }
  mkdirSync(join(dir, 'parts'), { recursive: true })
  const counts = {},
    layers = new Map()
  for (const [index, part] of parts.entries()) {
    const layer = 'layers/' + part.name + '.png'
    const custom = existsSync(join(dir, layer))
    const mask = custom ? PNG.sync.read(load(layer)) : new PNG({ width: w, height: h })
    assert(mask.width === w && mask.height === h, 'Wrong layer dimensions: ' + layer)
    const palette = new Map()
    const visible = (i) => (custom ? mask.data[i * 4 + 3] >= 128 : owner[i] === index)
    const lower = new Int16Array(w * h),
      upper = new Int16Array(w * h)
    const sideFile = 'side/' + part.name + '.png'
    const side = existsSync(join(dir, sideFile)) ? PNG.sync.read(load(sideFile)) : null
    const extents = []
    if (side) {
      assert(
        side.height === h && side.width <= 2 * scale,
        'Side image height must match front.png, width <= 2*resolution',
      )
      for (let y = 0; y < h; y++) {
        // Camera at +X, the muzzle points left. Keep the outer envelope per row.
        const row = side.data.subarray(4 * y * side.width, 4 * (y + 1) * side.width)
        let l = 0,
          r = side.width
        while (l < r && row[l * 4 + 3] < 128) l++
        while (l < r && row[(r - 1) * 4 + 3] < 128) r--
        const center = Math.floor(side.width / 2)
        extents.push([center - r, center - l])
      }
    }
    const same = (x, y) => x >= 0 && x < w && y >= 0 && y < h && visible(x + y * w)
    // Each occupied pixel forms a column. Round the edges using distance to the silhouette.
    let count = 0
    for (let i = 0; i < w * h; i++)
      if (visible(i)) {
        count++
        const x = i % w,
          y = Math.floor(i / w)
        if (!custom) front.data.copy(mask.data, i * 4, i * 4, i * 4 + 4)
        const swatch = mask.data.readUIntBE(i * 4, 3)
        palette.set(
          swatch,
          (palette.get(swatch) ?? 0) +
            0.08 +
            Math.pow(Math.max(...mask.data.subarray(i * 4, i * 4 + 3)) / 255, 2),
        )
        if (side) {
          const [lo, hi] = extents[y]
          assert(hi > lo, sideFile + ' missing silhouette at row ' + y)
          let left = 0,
            right = 0
          while (same(x - left - 1, y)) left++
          while (same(x + right + 1, y)) right++
          const t = (left - right) / Math.max(1, left + right)
          const trim = Math.floor((hi - lo - 1) * 0.5 * (1 - Math.sqrt(1 - t * t)))
          lower[i] = lo + trim
          upper[i] = hi - trim
          continue
        }
        let r = (part.depth * scale) / 2
        if (part.profile) {
          // Pairs of normalized image height and thickness multiplier.
          const v = (y + 0.5) / h
          const j = part.profile.findIndex(([at]) => at >= v)
          const [a, ra] = part.profile[j - 1],
            [b, rb] = part.profile[j]
          r *= ra + ((rb - ra) * (v - a)) / (b - a)
        }
        let d = 1
        while (d < r && same(x - d, y) && same(x + d, y) && same(x, y - d) && same(x, y + d)) d++
        const radius = Math.max(1, Math.round(Math.sqrt(r * r - Math.max(0, r - d + 0.5) ** 2)))
        const center = Math.round(part.pivot[2] * scale)
        lower[i] = center - radius
        upper[i] = center + radius
      }
    if (!count && part.jointOnly) continue
    assert(
      count && !part.jointOnly,
      'Empty part or unassigned pixels: ' + part.name + '; adjust masks or use jointOnly',
    )
    counts[part.name] = count
    emit('parts/' + part.name + '.png', PNG.sync.write(mask))
    const pos = [],
      color = [],
      normal = [],
      indices = [],
      weights = [],
      joints = []
    const { pos: pivot } = nodes.get(part.name)
    assert([undefined, 'x', 'y'].includes(part.blendAxis), 'Invalid blendAxis')
    const axis = part.blendAxis === 'x' ? 0 : 1
    const parent = nodes.get(part.parent)?.index ?? 0

    const dominant = Array.from(palette).sort((a, b) => b[1] - a[1])[0][0]
    const backColor = part.backColor
      ? Buffer.from(part.backColor.slice(1), 'hex')
      : Buffer.from([dominant >> 16, (dominant >> 8) & 255, dominant & 255])
    function face(origin, u, v, rgb, shade) {
      const base = pos.length / 3
      const n = [0, 1, 2].map((_, i) =>
        Math.sign(u[(i + 1) % 3] * v[(i + 2) % 3] - u[(i + 2) % 3] * v[(i + 1) % 3]),
      )
      const tint = uv(rgb, shade)
      for (const [a, b] of [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ]) {
        const point = origin.map((x, i) => x + (u[i] * a + v[i] * b) / scale)
        pos.push(...point)
        normal.push(...n)
        color.push(...tint)
        // Linear hinges bind the whole seam to the parent, including the thin trailing edge.
        const distance = part.blendAxis
          ? Math.max(0, Math.abs(point[axis] - pivot[axis]) - 0.51 / scale)
          : Math.hypot(point[0] - pivot[0], point[1] - pivot[1])
        const blend = index && part.blend ? Math.max(0, 1 - distance / part.blend) : 0
        joints.push(blend === 1 ? 0 : index, blend ? parent : 0, 0, 0)
        weights.push(1 - blend, blend, 0, 0)
      }
      indices.push(base, base + 1, base + 2, base, base + 2, base + 3)
    }
    for (let i = 0; i < w * h; i++)
      if (upper[i] > lower[i]) {
        const x = i % w,
          y = Math.floor(i / w),
          near = upper[i],
          far = lower[i]
        const rgb = mask.data.subarray(i * 4, i * 4 + 3)
        const edge = !same(x - 1, y) || !same(x + 1, y) || !same(x, y - 1) || !same(x, y + 1)
        const rear =
          back?.data[i * 4 + 3] >= 128
            ? back.data.subarray(i * 4, i * 4 + 3)
            : edge
              ? rgb
              : backColor
        // Stack horizontal slices from the feet upwards, centered on Z = 0.
        const level = h - 1 - y
        if (!layers.has(level)) layers.set(level, new PNG({ width: w, height: scale * 3 }))
        const row = layers.get(level)
        for (let k = far; k < near; k++) {
          const j = 4 * ((Math.floor(scale * 1.5) - 1 - k) * w + x)
          const tint = k === near - 1 ? rgb : k === far ? rear : backColor
          row.data.set(tint, j)
          row.data[j + 3] = 255
        }
        face(coord(x, y + 1, near), [1, 0, 0], [0, 1, 0], rgb, 1)
        face(coord(x, y + 1, far), [0, 1, 0], [1, 0, 0], rear, 0.84)
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const next = i + dx + dy * w
          const inner = same(x + dx, y + dy)
          // Subtract the neighboring interval, including asymmetric side silhouettes.
          const spans = inner
            ? [
                [far, Math.min(near, lower[next])],
                [Math.max(far, upper[next]), near],
              ]
            : [[far, near]]
          for (const [lo, hi] of spans) {
            if (hi <= lo) continue
            const along = [dy, dx, 0]
            const start = coord(
              x + (dx === 1 || dy === -1 ? 1 : 0),
              y + (dy === 1 || dx === 1 ? 1 : 0),
              lo,
            )
            const sideTint = inner && hi === near ? rgb : backColor
            face(start, along, [0, 0, hi - lo], sideTint, dy < 0 ? 0.96 : dy > 0 ? 0.62 : 0.8)
          }
        }
      }
    const primitive = doc
      .createPrimitive()
      .setMaterial(mat)
      .setIndices(acc('SCALAR', new Uint32Array(indices)))
    for (const [key, type, data] of [
      ['POSITION', 'VEC3', pos],
      ['NORMAL', 'VEC3', normal],
      ['TEXCOORD_0', 'VEC2', color],
      ['WEIGHTS_0', 'VEC4', weights],
    ]) {
      primitive.setAttribute(key, acc(type, new Float32Array(data)))
    }
    primitive.setAttribute('JOINTS_0', acc('VEC4', new Uint16Array(joints)))
    const mesh = doc.createMesh(part.name).addPrimitive(primitive)
    scene.addChild(
      doc
        .createNode('Mesh_' + part.name)
        .setMesh(mesh)
        .setSkin(skin),
    )
  }
  const columns = Math.ceil(Math.sqrt(h))
  const sheet = new PNG({ width: w * columns, height: scale * 3 * Math.ceil(h / columns) })
  for (const [level, row] of layers)
    PNG.bitblt(
      row,
      sheet,
      0,
      0,
      w,
      scale * 3,
      (level % columns) * w,
      Math.floor(level / columns) * scale * 3,
    )
  emit('slices.png', PNG.sync.write(sheet))
  const report = {
    slices: { columns, width: w, height: scale * 3, count: h },
    views: ['front', 'threeQuarter', 'side', 'rearQuarter', 'back', 'left', 'top', 'bottom'],
    joints: parts.length,
    counts,
    clips: [],
  }
  assert(Object.keys(clips).length, 'Add at least one animation')
  const clipNames = new Set()
  for (const [name, clip] of Object.entries(clips)) {
    assert(
      id(name) && Number.isFinite(clip.duration) && clip.duration > 0 && clip.duration <= 60,
      'Invalid clip ' + name,
    )
    assert(!clipNames.has(name.toLowerCase()), 'Duplicate clip ' + name)
    clipNames.add(name.toLowerCase())
    const frames = Math.round(clip.duration * fps)
    assert(frames >= 2, 'Clip too short')
    const animation = doc.createAnimation(name)
    for (const [target, tracks] of Object.entries(clip.tracks)) {
      const joint = nodes.get(target)
      assert(joint, 'Unknown joint ' + target)
      for (const [path, keys] of Object.entries(tracks)) {
        assert(
          ['rotation', 'translation', 'scale'].includes(path) &&
            keys.length >= 2 &&
            keys.every((k) => vector(k, 3)),
          'Invalid track ' + target,
        )
        const times = clip.times ?? keys.map((_, i) => i / (keys.length - 1))
        assert(
          times.length === keys.length &&
            times[0] === 0 &&
            times.at(-1) === 1 &&
            times.every((v, i) => Number.isFinite(v) && (!i || v > times[i - 1])),
          'Invalid times for ' + name,
        )
        if (clip.loop) assert.deepEqual(keys[0], keys.at(-1), 'Open loop ' + name + ' ' + target)
        const values = keys.flatMap((k) =>
          path === 'rotation'
            ? quat(k)
            : path === 'translation'
              ? k.map((v, i) => v + joint.offset[i])
              : k,
        )
        const sampler = doc
          .createAnimationSampler()
          .setInput(acc('SCALAR', new Float32Array(times.map((v) => v * clip.duration))))
          .setOutput(acc(path === 'rotation' ? 'VEC4' : 'VEC3', new Float32Array(values)))
        animation
          .addSampler(sampler)
          .addChannel(
            doc
              .createAnimationChannel()
              .setSampler(sampler)
              .setTargetNode(joint.node)
              .setTargetPath(path),
          )
      }
    }
    assert(animation.listChannels().length, 'No tracks in ' + name)
    report.clips.push({ name, frames, fps, duration: clip.duration, loop: !!clip.loop })
  }
  mat.setBaseColorTexture(
    doc.createTexture('Palette').setImage(PNG.sync.write(atlas)).setMimeType('image/png'),
  )
  mat.getBaseColorTextureInfo().setMagFilter(9728).setMinFilter(9728)
  const io = new NodeIO().registerExtensions([KHRMaterialsUnlit])
  const bytes = await io.writeBinary(doc)
  const { issues } = await validator.validateBytes(bytes)
  assert(!issues.numErrors && !issues.numWarnings, JSON.stringify(issues.messages.slice(0, 4)))
  emit('character.glb', bytes)
  emit('report.json', JSON.stringify(report, null, 2))
  console.log(
    'Validated',
    parts.length,
    'joints',
    Object.keys(counts).length,
    'parts',
    report.clips.map((c) => c.name),
  )
  return report
}
