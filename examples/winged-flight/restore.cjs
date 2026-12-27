const fs = require('fs')
function file(f) {
  const b = fs.readFileSync(f + '.glb'),
    k = 20 + b.readUInt32LE(12),
    g = JSON.parse(b.subarray(20, k)),
    bin = b.subarray(k + 8)
  function read(id) {
    let a = g.accessors[id],
      v = g.bufferViews[a.bufferView],
      T = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5121: Uint8Array }[
        a.componentType
      ]
    return new T(
      bin.buffer,
      bin.byteOffset + (v.byteOffset || 0) + (a.byteOffset || 0),
      a.count * { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type],
    )
  }
  function mesh(name) {
    let p = g.meshes.find((x) => x.name === name).primitives[0]
    return {
      indices: read(p.indices),
      ...Object.fromEntries(Object.entries(p.attributes).map(([k, i]) => [k, read(i)])),
    }
  }
  return { g, bin, read, mesh }
}
let base = file('base'),
  tool = process.argv[2],
  other = file(tool)
let n = 0,
  matched = 0,
  blocks = [base.bin],
  size = base.bin.length,
  G = base.g
function append(bytes) {
  let i = G.bufferViews.push({ buffer: 0, byteOffset: size, byteLength: bytes.length }) - 1
  blocks.push(bytes)
  size += bytes.length
  if (size % 4) {
    blocks.push(Buffer.alloc(4 - (size % 4)))
    size += 4 - (size % 4)
  }
  return i
}
function acc(data, type, T) {
  return (
    G.accessors.push({
      bufferView: append(Buffer.from(new T(data).buffer)),
      componentType: T === Float32Array ? 5126 : 5123,
      type,
      count: data.length / 4,
    }) - 1
  )
}
for (let node of G.nodes) {
  let a = base.mesh(node.name),
    b = other.mesh(node.name)
  let map = new Map()
  const key = (m, i, t) =>
    [0, 1, 2].map((j) => Math.round((m.POSITION[3 * i + j] + (t?.[j] || 0)) * 1000)).join()
  function tri(m, i, t) {
    return [0, 1, 2]
      .map((j) => key(m, m.indices[i + j], t))
      .sort()
      .join('/')
  }
  for (let i = 0; i < b.indices.length; i += 3) map.set(tri(b, i), i)
  let J = [],
    W = []
  for (let i = 0; i < a.indices.length; i += 3) {
    let u = map.get(tri(a, i, node.translation))
    n++
    if (u == null) continue
    matched++
    for (let j = 0; j < 3; j++) {
      let v = a.indices[i + j],
        w = [b.indices[u], b.indices[u + 1], b.indices[u + 2]].find(
          (x) => key(b, x) === key(a, v, node.translation),
        )
      for (let l = 0; l < 3; l++)
        a.POSITION[v * 3 + l] = b.POSITION[3 * w + l] - node.translation[l]
      if (b.JOINTS_0)
        for (let l = 0; l < 4; l++) {
          J[4 * v + l] = b.JOINTS_0[4 * w + l]
          W[4 * v + l] = b.WEIGHTS_0[4 * w + l]
        }
    }
  }
  if (b.JOINTS_0) {
    let attrs = G.meshes[node.mesh].primitives[0].attributes
    attrs.JOINTS_0 = acc(J, 'VEC4', Uint16Array)
    attrs.WEIGHTS_0 = acc(W, 'VEC4', Float32Array)
    for (let v = 0; v < a.POSITION.length; v++) a.POSITION[v] += node.translation[v % 3]
    let o = G.accessors[attrs.POSITION]
    o.min = [Infinity, Infinity, Infinity]
    o.max = [-Infinity, -Infinity, -Infinity]
    a.POSITION.forEach((x, i) => {
      o.min[i % 3] = Math.min(o.min[i % 3], x)
      o.max[i % 3] = Math.max(o.max[i % 3], x)
    })
  }
}
console.log(tool, n, matched)
if (n !== matched) process.exit(1)
if (other.g.skins) {
  let O = other.g
  function copy(i) {
    let a = O.accessors[i],
      v = O.bufferViews[a.bufferView]
    return (
      G.accessors.push({
        ...a,
        bufferView: append(other.bin.subarray(v.byteOffset, v.byteOffset + v.byteLength)),
      }) - 1
    )
  }
  G.nodes = O.nodes
  G.scenes = O.scenes
  G.skins = O.skins
  G.animations = O.animations
  for (let node of G.nodes)
    if (node.mesh != null) node.mesh = G.meshes.findIndex((x) => x.name === node.name)
  for (let s of G.skins) s.inverseBindMatrices = copy(s.inverseBindMatrices)
  for (let s of G.animations[0].samplers) {
    s.input = copy(s.input)
    s.output = copy(s.output)
  }
}
G.buffers[0].byteLength = size
let json = JSON.stringify(G),
  jb = Buffer.from(json + ' '.repeat((4 - (Buffer.byteLength(json) % 4)) % 4)),
  uint = (...v) => Buffer.from(new Uint32Array(v).buffer)
fs.writeFileSync(
  tool + 'UV.glb',
  Buffer.concat([
    uint(0x46546c67, 2, 28 + jb.length + size, jb.length, 0x4e4f534a),
    jb,
    uint(size, 0x004e4942),
    ...blocks,
  ]),
)
