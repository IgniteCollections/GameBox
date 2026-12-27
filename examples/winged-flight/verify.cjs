const fs = require('fs'),
  cp = require('child_process'),
  assert = require('assert')
function read(f) {
  const b = fs.readFileSync(f + '.vox'),
    m = new Map()
  assert.equal(b.toString('ascii', 0, 4), 'VOX ')
  for (let i = 0; i < b.readUInt32LE(56); i++) {
    let j = 60 + 4 * i
    m.set(b[j] + (255 - b[j + 1]) * 256 + b[j + 2] * 65536, b[j + 3])
  }
  return m
}
let map = new Map()
for (let name of [
  'Head',
  'Body',
  'Neck',
  'Thigh_R',
  'Foot_R',
  'Arm_R',
  'WristFin_R',
  'Wing_R',
  'Thigh_L',
  'Foot_L',
  'Arm_L',
  'WristFin_L',
  'Wing_L',
  'Tail',
  'Flame',
]) {
  for (let [k, c] of read('parts/' + name)) map.set(k, c)
}
let result = read('Charizard-Y')
assert.equal(map.size, result.size)
let atlas = cp.execFileSync(
  'ffmpeg',
  ['-v', 'error', '-i', 'layers.png', '-pix_fmt', 'rgba', '-f', 'rawvideo', '-'],
  { maxBuffer: 52000000 },
)
const vox = fs.readFileSync('Charizard-Y.vox')
let heights = new Set()
for (let [i, c] of result) {
  assert.equal(map.get(i), c)
  let y = i >> 16
  heights.add(y)
  let x = (i & 255) + (y % 14) * 256,
    z = ((i >> 8) & 255) + Math.floor(y / 14) * 256
  assert.equal(
    atlas.readUInt32BE(4 * (x + z * 3584)),
    vox.readUInt32BE(60 + result.size * 4 + 12 + 4 * (c - 1)),
  )
}
console.log(map.size, heights.size)
for (let f of fs.readdirSync('views')) {
  const b = cp.execFileSync('ffmpeg', [
    '-v',
    'error',
    '-i',
    'views/' + f,
    '-f',
    'rawvideo',
    '-pix_fmt',
    'rgba',
    '-',
  ])
  const w = fs.readFileSync('views/' + f).readUInt32BE(16)
  for (let i = 0; i < b.length / 4; i++)
    if (b[i * 4 + 3]) assert(i >= w && i < b.length / 4 - w && i % w > 0 && i % w < w - 1, f)
}
console.log('all views in frame')
