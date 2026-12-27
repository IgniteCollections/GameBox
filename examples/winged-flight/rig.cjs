const fs = require('fs'),
  { Vector3: V, Quaternion: Q, Euler, Matrix4 } = require('three'),
  keys = require('./keys.json')
const { sin, cos, PI, max, min, abs } = Math,
  cl = (x) => max(0, min(1, x)),
  mix = (a, b, t) => a + (b - a) * t
const src = fs.readFileSync(process.argv[2] || 'Charizard-Y.glb'),
  end = 20 + src.readUInt32LE(12)
const g = JSON.parse(src.subarray(20, end)),
  raw = src.subarray(end + 8),
  chunks = [raw]
let len = raw.length
function acc(a, type, T = Float32Array, bounds = false) {
  let n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[type],
    b = Buffer.from(new T(a).buffer)
  let o = {
    type,
    count: a.length / n,
    componentType: T === Float32Array ? 5126 : T === Uint32Array ? 5125 : 5123,
    bufferView: g.bufferViews.length,
  }
  if (bounds) {
    o.min = Array(n).fill(Infinity)
    o.max = Array(n).fill(-Infinity)
    a.forEach((v, i) => {
      o.min[i % n] = min(v, o.min[i % n])
      o.max[i % n] = max(v, o.max[i % n])
    })
  }
  g.bufferViews.push({ buffer: 0, byteOffset: len, byteLength: b.length })
  chunks.push(b)
  len += b.length
  return g.accessors.push(o) - 1
}
let parts = g.nodes,
  bones = [],
  ids = {}
g.nodes = []
g.scenes[0].nodes = []
const vec = (x, y, z) => new V(x, y, z),
  rot = (...a) => new Q().setFromEuler(new Euler(...a))
function bone(name, parent, pos) {
  let id = bones.length
  ids[name] = id
  let local = pos.clone()
  if (parent != null) {
    local.sub(bones[parent].pos)
    ;(g.nodes[parent].children ??= []).push(id)
  } else g.scenes[0].nodes.push(id)
  bones.push({ pos, parent, local })
  g.nodes.push({ name, translation: local.clone().multiplyScalar(0.01).toArray() })
  return id
}
for (let name of [
  'Body',
  'Neck',
  'Head',
  'Tail',
  'Flame',
  'Arm_R',
  'Arm_L',
  'WristFin_R',
  'WristFin_L',
  'Thigh_L',
  'Thigh_R',
  'Foot_L',
  'Foot_R',
]) {
  let par = {
    Body: null,
    Head: 'Neck',
    Flame: 'Tail',
    Foot: 'Thigh' + name.slice(-2),
    WristFin: 'Arm' + name.slice(-2),
  }[name.split('_')[0]]
  bone(
    name,
    ids[par === undefined ? 'Body' : par],
    new V(...parts.find((n) => n.name === name).translation).multiplyScalar(100),
  )
}
// Span stations, leading and trailing heights, depth, sweep, flight span, chord
const rows = [
  [12, 91, 82, -10, 5, 0, 10],
  [27, 98, 78, -15, 15, 0.115, 45],
  [34, 102, 71, -16, 19, 0.17, 78],
  [46, 111, 85, -17, 22, 0.26, 61],
  [56, 126, 84, -19, 24, 0.33, 78],
  [62, 138, 79, -21, 26, 0.37, 103],
  [67, 144, 81, -23, 27, 0.41, 94],
  [77, 134, 94, -24, 31, 0.49, 69],
  [91, 120, 87, -23, 34, 0.62, 79],
  [101, 108, 69, -29, 29, 0.73, 95],
  [112, 90, 31, -30, 14, 0.825, 46],
  [119, 73, 39, -34, 11, 0.91, 21],
  [123, 52, 41, -33, 1, 1, 3],
]
const tail2 = bone('TailBend', ids.Tail, vec(-11, 26, -89))
g.nodes[ids.Tail].children = [tail2]
g.nodes[tail2].children = [ids.Flame]
bones[ids.Flame].local = bones[ids.Flame].pos.clone().sub(bones[tail2].pos)
g.nodes[ids.Flame].translation = bones[ids.Flame].local.clone().multiplyScalar(0.01).toArray()
const wings = []
for (let s of [-1, 1]) {
  let side = s > 0 ? 'L' : 'R',
    prev = 0
  let grid = rows.map(([x, h, l, z, d, t], i) => {
    let joint = bone('Spar' + i + '_' + side, prev, vec(s * x, h, z))
    prev = joint
    return [
      joint,
      bone('Web' + i + '_' + side, joint, vec(s * x, l, z - d)),
      bone('Hook' + i + '_' + side, joint, vec(s * x, h + 44, z + 7)),
    ]
  })
  wings.push({ s, grid })
}
function bind(x, y, s, J, W) {
  x = mix(x, 67 + (x - 63) * 0.19, cl((y - 144) / 20))
  if (x > 103 && y < 75) x = mix(x, 119 + (x - 119) * 0.52, cl((75 - y) / 21) * cl((x - 103) / 8))
  let grid = wings[+(s > 0)].grid,
    i = min(
      rows.length - 2,
      max(
        0,
        rows.findLastIndex((r) => r[0] <= x),
      ),
    ),
    t = cl((x - rows[i][0]) / (rows[i + 1][0] - rows[i][0]))
  let h = mix(rows[i][1], rows[i + 1][1], t),
    l = mix(rows[i][2], rows[i + 1][2], t),
    k = y > h ? 2 : 1,
    u = cl(k === 2 ? (y - h) / 44 : (h - y) / (h - l))
  if (k === 1) u = u ** 1.28
  let weights = [(1 - t) * (1 - u), (1 - t) * u, t * (1 - u), t * u],
    js = [grid[i][0], grid[i][k], grid[i + 1][0], grid[i + 1][k]]
  weights.forEach((w, j) => {
    J.push(w ? js[j] : 0)
    W.push(w)
  })
}
for (let { name, translation, mesh } of parts) {
  let prim = g.meshes[mesh].primitives[0],
    a = prim.attributes
  function read(id) {
    let v = g.bufferViews[g.accessors[id].bufferView]
    return new Float32Array(raw.buffer, raw.byteOffset + v.byteOffset, v.byteLength / 4)
  }
  let p = read(a.POSITION),
    j = [],
    w = [],
    wing = name.startsWith('Wing')
  for (let i = 0; i < p.length; i++) p[i] += translation[i % 3]
  if (wing) {
    // Split greedy rectangles before skinning to keep voxel seams closed
    let N = read(a.NORMAL),
      UV = read(a.TEXCOORD_0),
      P = [],
      ns = [],
      uv = [],
      ix = []
    for (let i = 0; i < p.length; i += 12) {
      let o = new V().fromArray(p, i),
        u = new V().fromArray(p, i + 3).sub(o),
        v = new V().fromArray(p, i + 9).sub(o)
      let nx = Math.round(u.length() * 100),
        ny = Math.round(v.length() * 100),
        offset = P.length / 3
      for (let y = 0; y <= ny; y++)
        for (let x = 0; x <= nx; x++) {
          let b = P.length / 3,
            c = b - nx - 1
          P.push(
            ...o
              .clone()
              .addScaledVector(u, x / nx)
              .addScaledVector(v, y / ny)
              .toArray(),
          )
          ns.push(...N.slice(i, i + 3))
          uv.push(UV[(i / 3) * 2], UV[(i / 3) * 2 + 1])
          if (x * y) {
            if (u.clone().cross(v).dot(new V().fromArray(N, i)) > 0)
              ix.push(c - 1, c, b, c - 1, b, b - 1)
            else ix.push(c - 1, b, c, c - 1, b - 1, b)
          }
        }
    }
    p = P
    a.NORMAL = acc(ns, 'VEC3')
    a.TEXCOORD_0 = acc(uv, 'VEC2')
    prim.indices = acc(ix, 'SCALAR', Uint32Array)
  }
  for (let i = 0; i < p.length; i += 3) {
    if (wing) bind(abs(p[i] * 100), p[i + 1] * 100, Math.sign(p[i]), j, w)
    else if (name === 'Tail') {
      let u = cl((p[i] * 100 - 5 - p[i + 2] * 100 - 46) / 55)
      j.push(u === 1 ? 0 : ids.Tail, u ? tail2 : 0, 0, 0)
      w.push(1 - u, u, 0, 0)
    } else {
      j.push(ids[name], 0, 0, 0)
      w.push(1, 0, 0, 0)
    }
  }
  a.POSITION = acc(p, 'VEC3', Float32Array, true)
  a.JOINTS_0 = acc(j, 'VEC4', Uint16Array)
  a.WEIGHTS_0 = acc(w, 'VEC4')
  g.scenes[0].nodes.push(g.nodes.push({ name: name + 'Skin', mesh, skin: 0 }) - 1)
}
g.skins = [
  {
    joints: bones.map((_, i) => i),
    skeleton: 0,
    inverseBindMatrices: acc(
      bones.flatMap((b) =>
        new Matrix4().makeTranslation(b.pos.clone().multiplyScalar(-0.01)).toArray(),
      ),
      'MAT4',
    ),
  },
]
function row(f) {
  let i = keys.findLastIndex((k) => k[0] <= f),
    at = (j) => keys[(j + keys.length) % keys.length],
    time = (j) => at(j)[0] + 48 * Math.floor(j / keys.length)
  let d = time(i + 1) - time(i),
    t = (f - time(i)) / d
  return at(i).map(
    (v, k) =>
      mix(v, at(i + 1)[k], t * t * (3 - 2 * t)) +
      t *
        (1 - t) *
        d *
        (((1 - t) * (at(i + 1)[k] - at(i - 1)[k])) / (time(i + 1) - time(i - 1)) -
          (t * (at(i + 2)[k] - at(i)[k])) / (time(i + 2) - time(i))),
  )
}
function pose(f) {
  let [, base, a, b, c, d, e, h, k, l, bow, cy, cz] = row(f),
    p = (f * PI) / 24
  let out = bones.map((b) => ({ q: new Q(), v: b.local.clone() }))
  out[0].v.y += 2.12 * (66 - base)
  function turn(name, ...a) {
    out[ids[name]].q = rot(...a)
  }
  turn('Neck', 0.22 + 0.085 * sin(p - 1), 0.05 * cos(p), 0)
  turn('Head', -0.12 - 0.07 * sin(p - 1.7), 0.08 * sin(p), 0.045 * cos(p))
  turn('Tail', -0.37 + 0.09 * sin(p - 2), 0.43 + 0.09 * sin(p - 1), -0.18 + 0.07 * cos(p))
  turn('TailBend', 0.16, 0.62 + 0.13 * cos(p - 1.7), 0.22 + 0.12 * sin(p - 2))
  turn('Flame', 0.25 + 0.12 * sin(3 * p), 0, 0.14 * sin(4 * p))
  for (let { s, grid } of wings) {
    let side = s > 0 ? '_L' : '_R'
    turn('Arm' + side, 0.14 + 0.16 * sin(p - 0.9), s * 0.05, s * (0.36 + 0.17 * cos(p)))
    turn('WristFin' + side, 0.09 * cos(p), 0, s * 0.07 * sin(p))
    turn('Thigh' + side, 0.43 + 0.14 * sin(p - 1.2 + s * 0.32), s * 0.13, -s * 0.08)
    turn('Foot' + side, 0.5 + 0.14 * sin(p - 1.7), 0, 0)
    function solve(x, y, X, Y) {
      let z = (94 - (x + X) / 2) / 0.51
      return vec((s * (X - x)) / 1.72, base - (y + Y) / 2 + 0.09 * z, z)
        .multiplyScalar(2.21)
        .add(vec(0, 90, 0))
    }
    let root = vec(13 * s, 90, -10),
      wrist = solve(a, b, c, d),
      tip = solve(e, h, k, l)
    const lead = (t) =>
      t < 0.41
        ? root
            .clone()
            .lerp(wrist, t / 0.41)
            .addScaledVector(vec(s * 5, -10, -6), sin((PI * t) / 0.41))
        : wrist
            .clone()
            .lerp(tip, (t - 0.41) / 0.59)
            .addScaledVector(vec(s * 8, bow * 2.4, -7), sin((PI * (t - 0.41)) / 0.59))
    const chord = vec(s * 0.06, cy / 39, cz / 36)
    let world = []
    for (let i = 0; i < rows.length; i++) {
      let [x, H, L, z, D, t, r] = rows[i],
        o = lead(t),
        axis = lead(t + 0.005)
          .sub(lead(t - 0.005))
          .normalize()
      let normal = chord.clone().cross(axis).multiplyScalar(s).normalize()
      let q = new Q().setFromUnitVectors(vec(0, 0, 1), normal)
      let hook = vec(-s * 5, 38, -4).addScaledVector(tip.clone().sub(wrist).normalize(), -12)
      let targets = [o, o.clone().addScaledVector(chord, r), o.clone().add(hook)]
      grid[i].forEach((id, m) => {
        let parent = bones[id].parent,
          inv = world[parent]?.q.clone().invert() || new Q()
        out[id] = {
          v: targets[m]
            .clone()
            .sub(world[parent]?.v || bones[0].pos)
            .applyQuaternion(inv),
          q: inv.clone().multiply(q),
        }
        world[id] = { v: targets[m], q }
      })
    }
  }
  return out
}
let frames = Array.from({ length: 97 }, (_, i) => pose((i * 0.5) % 48)),
  anim = { name: 'Flight', channels: [], samplers: [] },
  input = acc(
    frames.map((_, i) => i / 50),
    'SCALAR',
    Float32Array,
    true,
  )
g.animations = [anim]
bones.forEach((b, node) => {
  for (let path of ['translation', 'rotation']) {
    if ((path === 'translation' && node && node < 13) || (path === 'rotation' && !node)) continue
    let a = [],
      prev
    for (let f of frames) {
      let { q, v } = f[node]
      if (prev && prev.dot(q) < 0) q = new Q(...q.toArray().map((x) => -x))
      prev = q
      a.push(...(path === 'rotation' ? q : v.clone().multiplyScalar(0.01)).toArray())
    }
    anim.channels.push({ sampler: anim.samplers.length, target: { node, path } })
    anim.samplers.push({ input, output: acc(a, path === 'rotation' ? 'VEC4' : 'VEC3') })
  }
})
// Repack only the buffers still referenced after subdivision.
const old = Buffer.concat(chunks),
  views = g.bufferViews,
  access = g.accessors
chunks.length = 0
len = 0
g.bufferViews = []
g.accessors = []
function keep(v, target) {
  let { byteOffset = 0, byteLength } = views[v]
  let id = g.bufferViews.push({ buffer: 0, byteOffset: len, byteLength, target }) - 1
  chunks.push(old.subarray(byteOffset, byteOffset + byteLength))
  len += byteLength
  if (len % 4) {
    chunks.push(Buffer.alloc(4 - (len % 4)))
    len += 4 - (len % 4)
  }
  return id
}
const used = new Map()
function take(id, target) {
  if (!used.has(id))
    used.set(
      id,
      g.accessors.push({ ...access[id], bufferView: keep(access[id].bufferView, target) }) - 1,
    )
  return used.get(id)
}
for (let m of g.meshes)
  for (let p of m.primitives) {
    for (let k in p.attributes) p.attributes[k] = take(p.attributes[k], 34962)
    p.indices = take(p.indices, 34963)
  }
for (let s of g.skins) s.inverseBindMatrices = take(s.inverseBindMatrices)
for (let s of anim.samplers) {
  s.input = take(s.input)
  s.output = take(s.output)
}
for (let im of g.images) im.bufferView = keep(im.bufferView)
g.buffers[0].byteLength = len
let json = JSON.stringify(g),
  jb = Buffer.from(json + ' '.repeat((4 - (Buffer.byteLength(json) % 4)) % 4)),
  uint = (...v) => Buffer.from(new Uint32Array(v).buffer)
fs.writeFileSync(
  'Y.glb',
  Buffer.concat([
    uint(0x46546c67, 2, 28 + jb.length + len, jb.length, 0x4e4f534a),
    jb,
    uint(len, 0x004e4942),
    ...chunks,
  ]),
)
console.log(len, bones.length)
