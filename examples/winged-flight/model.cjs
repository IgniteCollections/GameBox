const fs = require('fs'),
  { execFileSync } = require('child_process')
const { abs, round, max, min, sin, cos, PI, sqrt } = Math
const size = 112,
  N = 96,
  C = [
    '182238',
    '211a32',
    '403550',
    '594a6b',
    '716387',
    '8d80a6',
    'aa9bbd',
    'c6b7d5',
    'f7efff',
    'fff5bd',
    'dfc88a',
    'ba153d',
    'ff3152',
    '87234a',
    'fffef1',
    'ad9878',
    'eed89e',
  ].map((s) => Buffer.from(s, 'hex'))
function interp(t, rows) {
  let i = 1
  while (i < rows.length - 1 && rows[i][0] < t) i++
  let a = rows[i - 1],
    b = rows[i],
    s = min(1, max(0, (t - a[0]) / (b[0] - a[0])))
  return a.slice(1).map((v, j) => v + (b[j + 1] - v) * s)
}
C.push(
  ...[
    '590d32',
    '85002e',
    'ab0039',
    'ce1248',
    'ed2953',
    'c12617',
    'f34310',
    'ff7216',
    'ffab13',
    'ffda20',
    'fff77b',
    'dbcae5',
    '8f774e',
    'fffed1',
    'e4d997',
    'b69cca',
    '312642',
  ].map((c) => Buffer.from(c, 'hex')),
)
const { ceil, floor, hypot } = Math
const clamp = (x) => max(0, min(1, x))
const groups = {},
  idx = (x, y, z) => x + 128 + ((z + 161) << 8) + (y << 16)
let active
function part(name) {
  active = groups[name] = new Map()
}
function put(x, y, z, c) {
  x = round(x)
  y = round(y)
  z = round(z)
  if (x < -128 || x > 127 || z < -161 || z > 94 || y < 0 || y > 255) throw Error([x, y, z])
  active.set(idx(x, y, z), c)
}
function xyz(i) {
  return [(i & 255) - 128, i >> 16, ((i >> 8) & 255) - 161]
}
function egg([cx, cy, cz], [rx, ry, rz], color) {
  for (let y = ceil(cy - ry); y <= cy + ry; y++)
    for (let z = ceil(cz - rz); z <= cz + rz; z++) {
      let b = (y - cy) / ry,
        d = (z - cz) / rz,
        u = 1 - d * d - b * b
      if (u < 0) continue
      let w = rx * sqrt(u)
      for (let x = ceil(cx - w); x <= cx + w; x++)
        put(x, y, z, typeof color === 'function' ? color((x - cx) / rx, b, d, x, y, z) : color)
    }
}
function curve(points, t) {
  let q = clamp(t) * (points.length - 1),
    i = min(floor(q), points.length - 2),
    f = q - i
  return points[i].map((v, j) => {
    let a = points[max(0, i - 1)][j],
      c = points[i + 1][j],
      d = points[min(points.length - 1, i + 2)][j]
    return v + 0.5 * f * (c - a + f * (2 * a - 5 * v + 4 * c - d + f * (3 * (v - c) + d - a)))
  })
}
function branch(p, col) {
  let n = ceil(
    p.reduce((v, q, i) => (i ? v + hypot(...q.slice(0, 3).map((x, j) => x - p[i - 1][j])) : 0), 0) *
      1.45,
  )
  for (let i = 0; i <= n; i++) {
    let [x, y, z, r] = curve(p, i / n)
    egg([x, y, z], [r, r, r], col)
  }
}
const skin = (a, b, d) => (b > 0.66 ? 6 : b > 0.26 ? 5 : b < -0.67 ? 3 : 4)
const nail = (a, b, d) => (b < -0.25 ? 7 : b < 0.36 ? 8 : 14)
part('Head')
// Sample in local coordinates to keep the jaw and eyes continuous as the head turns.
const turn = -0.19,
  sn = sin(turn),
  cs = cos(turn)
for (let Y = 112; Y < 178; Y++)
  for (let Z = -15; Z <= 82; Z++)
    for (let X = -45; X <= 45; X++) {
      let z = (Z - 37) * cs + (X + 2) * sn,
        x = (X + 2) * cs - (Z - 37) * sn,
        a = abs(x),
        y = Y - 125 + z * 0.105,
        c = 0
      // A long central horn and two lower swept-back horns.
      for (let side of [false, true]) {
        const t = (y - (side ? 6 : 10)) / (side ? 16 : 28)
        if (t < 0 || t > 1) continue
        let px = side ? 11 + 11 * t : 0,
          pz = side ? -3 - 27 * t : -5 - 40 * t
        let r = (side ? 6.6 : 9.3) * (1 - t) ** 0.83 + 0.56
        let u = (a - px) / r,
          v = (z - pz) / (r * 1.52)
        if (u * u + v * v <= 1) c = v < -0.5 ? 3 : v < -0.08 ? 4 : v > 0.65 ? 6 : 5
      }
      if (z >= -18 && z <= 33) {
        let [w, bottom, top] = interp(z, [
          [-18, 2, 4, 10],
          [-14, 11, -4, 16],
          [-7, 15, -8, 19],
          [2, 16, -10, 18],
          [9, 14, -10, 14],
          [16, 11, -9, 9],
          [21, 9, -8, 6],
          [27, 8, -7, 6],
          [31, 6, -6, 5],
          [33, 3, -4, 3],
        ])
        let h = (y - bottom) / (top - bottom),
          width = w * Math.pow(max(0, 4 * h * (1 - h)), 0.36)
        if (h >= 0 && h <= 1 && a <= width) {
          c = h < 0.19 ? 3 : h < 0.52 ? 4 : h < 0.87 ? 5 : 6
          if (h > 0.89 && z < 9 && a < width * 0.36) c = 7
          let lip = -1.9 + 0.045 * (z - 22) + max(0, 15 - z) * 0.57
          if (z > -10 && y < lip && z > 1.45 * y - 3 + 0.54 * a)
            c = h < 0.085 ? 10 : h < 0.21 ? 16 : 9
          if (z > 10 && z < 32.7 && y >= lip && y < lip + 1.05) c = 2
          if (z > 25 && z < 29 && y >= 4 && a >= 3.8 && a < 5.6) c = 2
          if (z > 1 && z < 18 && a > 7) {
            let brow = 14.1 - 0.54 * z,
              base = 2.55 + 0.009 * (z - 11) ** 2
            if (y >= base && y <= brow) {
              c = 1
              if (y > base + 0.85 && y < brow - 1 && z > 3) c = 8
              if (z > 8 && z < 14 && y > base + 0.7 && y < brow - 0.85) c = y < 5.6 ? 12 : 11
              if (z > 10.2 && z < 11.9 && y > base + 0.6 && y < brow) c = 1
              if (z > 11.8 && z < 13.4 && y > 5.9 && y < 7.4) c = 14
            }
          }
        }
      }
      if (z >= -2 && z <= 17) {
        let q = 14.4 - 0.55 * z,
          d = 15.3 - 0.36 * z
        if (abs(y - q) < 1.45 && a > d - 4 && a < d + 0.1)
          c = y < q - 0.67 ? 2 : y < q + 0.65 ? 5 : 6
      }
      if (
        z > 17 &&
        z < 21 &&
        y < -1 &&
        y > -7.8 &&
        abs(z - 19) < 1.75 + (y + 2) * 0.28 &&
        abs(a - (10.3 + 0.19 * (y + 2))) < 1.55
      )
        c = 14
      if (c) put(X, Y, Z, c)
    }

// Vertical profiles of the neck, pelvis and chest. Last value is cream bib depth.
function profile(stations) {
  for (let y = stations[0][0]; y <= stations.at(-1)[0]; y++) {
    let [w, r, z0, cream] = interp(y, stations)
    for (let x = -floor(w); x <= w; x++) {
      let limit = r * sqrt(1 - (x / w) ** 2)
      for (let z = ceil(z0 - limit); z <= z0 + limit; z++) {
        let f = (z - z0) / r
        let c =
          f > cream
            ? f < cream + 0.09
              ? 10
              : f < cream + 0.2
                ? 16
                : y < 38
                  ? 16
                  : y > 59 && f > 0.82
                    ? 30
                    : 9
            : abs(x / w) > 0.86
              ? 3
              : f < -0.55
                ? 4
                : 5
        if (f <= cream && abs(x / w) > 0.54 && abs(x / w) < 0.72 && y > 91) c = 6
        put(x, y, z, c)
      }
    }
  }
}
part('Body')
profile([
  [24, 5, 7, 0, 0.2],
  [27, 15, 19, 0, 0.18],
  [33, 23, 25, 0, 0.22],
  [43, 29, 30, 0, 0.34],
  [56, 30, 32, 0, 0.45],
  [67, 26, 29, 1, 0.52],
  [78, 21, 23, 2, 0.56],
  [89, 18, 19, 3, 0.54],
  [96, 15, 16, 5, 0.51],
  [101, 9, 10, 7, 0.51],
])
part('Neck')
// Smooth cross-sections between shoulder, throat and skull.
for (let y = 88; y <= 128; y++) {
  let t = (y - 88) / 40
  let [w, r, z0] = curve(
    [
      [17.4, 18.5, 3],
      [15.7, 17, 6],
      [13.4, 14.8, 9],
      [11.5, 13.1, 14],
      [11.4, 14, 24],
      [13, 15, 34],
    ],
    t,
  )
  let x0 = -2 * t * t
  for (let x = ceil(x0 - w); x <= x0 + w; x++) {
    let u = (x - x0) / w,
      limit = r * sqrt(max(0, 1 - u * u))
    for (let z = ceil(z0 - limit); z <= z0 + limit; z++) {
      let v = (z - z0) / r,
        f = v - u * 0.25 * t,
        cream = 0.54 - 0.64 * t * t
      let c =
        f > cream
          ? f < cream + 0.1
            ? 10
            : f < cream + 0.22
              ? 16
              : f > 0.83
                ? 30
                : 9
          : abs(u) > 0.87
            ? 3
            : v < -0.48
              ? 4
              : 5
      if (f <= cream && v > -0.38 && v < 0.1 && abs(u) > 0.7) c = 4
      if (y >= 117 && f > cream && y >= 121 - 1.5 * u) c = 16
      put(x, y, z, c)
    }
  }
}

for (let side of [-1, 1]) {
  let L = side < 0 ? 'R' : 'L',
    s = side
  part('Thigh_' + L)
  egg([s * 29, 39, 4], [18, 22, 18], (a, b, d) =>
    b < -0.65 ? 3 : b > 0.56 && d > 0.06 ? 6 : d > 0.25 ? 5 : 4,
  )
  branch(
    [
      [s * 31, 32, 6, 13],
      [s * 35, 22, 0, 11],
      [s * 38, 12, -5, 8],
    ],
    skin,
  )
  part('Foot_' + L)
  egg([s * 39, 8, 2], [12, 8, 17], skin)
  egg([s * 38, 12, -4], [9, 8, 9], skin)
  for (let j = -1; j <= 1; j++) {
    let x = s * (39 + 8 * j)
    egg([x, 6, 12 - abs(j) * 3], [5, 6, 9], skin)
    branch(
      [
        [x, 6, 17 - abs(j) * 3, 3.7],
        [x + j * s, 5, 22 - abs(j) * 3, 2.9],
        [x + j * s * 2, 1, 28 - abs(j) * 4, 0.65],
      ],
      nail,
    )
  }
  part('Arm_' + L)
  branch(
    [
      [s * 15, 89, 4, 7],
      [s * 23, 81, 6, 6.1],
      [s * 34, 69, 9, 5.3],
      [s * 31, 64, 21, 5.7],
      [s * 23, 59, 34, 4],
    ],
    skin,
  )
  egg([s * 23, 58, 35], [5, 4, 6], skin)
  for (let j = -1; j <= 1; j++) {
    let x = s * (23 + j * 3)
    branch(
      [
        [x, 58, 36, 2],
        [x + s * j * 0.6, 56, 39 - abs(j), 1.8],
      ],
      skin,
    )
    branch(
      [
        [x + s * j * 0.6, 56, 39 - abs(j), 1.7],
        [x + s * j * 1.2, 55, 42 - abs(j), 1.2],
        [x + s * j * 1.5, 52, 44 - abs(j), 0.45],
      ],
      nail,
    )
  }
  part('WristFin_' + L)
  // Hooked miniature wing rising from each wrist.
  for (let y = 60; y <= 101; y++) {
    let [a, b, z] = interp(y, [
      [60, 26, 29, 28],
      [67, 30, 38, 19],
      [72, 33, 47, 12],
      [78, 36, 44, 9],
      [83, 37, 48, 6],
      [92, 41, 45, 3],
      [101, 45, 45, 1],
    ])
    for (let x = ceil(a); x <= b; x++)
      for (let d = -2; d <= 2; d++)
        put(s * x, y, z + d - (x - a) * 0.34, x - a < 2 ? 6 : d === 2 ? 5 : 3)
  }
  branch(
    [
      [s * 26, 60, 28, 3],
      [s * 34, 72, 13, 3.4],
      [s * 39, 87, 6, 2.3],
      [s * 45, 101, 1, 0.6],
    ],
    skin,
  )
  part('Wing_' + L)
  // x, top, trailing notch, depth at leading edge, sweep at trailing edge
  const plan = [
    [11, 92, 83, -9, 4],
    [19, 96, 79, -13, 9],
    [27, 99, 78, -17, 15],
    [33, 101, 71, -19, 19],
    [38, 104, 80, -20, 20],
    [43, 108, 84, -21, 21],
    [50, 115, 86, -22, 22],
    [56, 126, 84, -23, 24],
    [62, 138, 79, -24, 26],
    [66, 144, 80, -24, 27],
    [71, 140, 91, -23, 29],
    [77, 134, 94, -21, 31],
    [83, 128, 93, -19, 33],
    [90, 121, 88, -16, 34],
    [98, 112, 76, -12, 31],
    [104, 103, 61, -8, 25],
    [108, 97, 48, -5, 20],
    [110, 93, 35, -3, 16],
    [112, 89, 31, -2, 12],
    [114, 85, 38, -1, 9],
    [116, 81, 47, 0, 6],
    [118, 76, 58, 0, 4],
    [119, 72, 66, 0, 1],
  ]
  for (let x = 11; x <= 119; x++) {
    let [hi, lo, lead, sweep] = interp(x, plan)
    for (let y = ceil(lo); y <= hi; y++) {
      let t = (hi - y) / (hi - lo),
        z = lead - sweep * t - 6 * sin(t * PI)
      let thick = round(1.45 + 0.85 * sin(t * PI) + max(0, 1 - (hi - y) / 10) * 3.6)
      for (let j = -thick; j <= thick; j++) {
        let d = hi - y,
          edge = y - lo
        let c =
          d < 5 || x > 107 || x < 15
            ? 4
            : edge < 1.2
              ? 2
              : j < 0
                ? t > 0.81
                  ? 3
                  : t < 0.32
                    ? 5
                    : 4
                : d < 12
                  ? 17
                  : edge < 3
                    ? 17
                    : t > 0.72
                      ? 18
                      : 19
        if (d < 1.4) c = 6
        if (j > 0 && d > 5 && d < 8) c = 3
        if (j > 0 && d > 10 && d < 16 && t < 0.52 && x < 102) c = 18
        put(s * x, y, z + j, c)
      }
    }
  }
  let spar = [
    [12, 89, -10, 6.8],
    [27, 96, -17, 5],
    [46, 108, -21, 5.1],
    [60, 131, -24, 6.2],
    [67, 143, -24, 5.8],
    [79, 131, -20, 5.3],
    [100, 107, -11, 5.1],
    [115, 84, -2, 4.3],
    [122, 63, 1, 2.6],
    [125, 52, 2, 0.7],
  ]
  branch(
    spar.map(([x, y, z, r]) => [s * x, y, z, r]),
    skin,
  )
  branch(
    [
      [s * 65, 136, -24, 7],
      [s * 66, 158, -22, 5.6],
      [s * 62, 172, -17, 3.1],
      [s * 56, 180, -14, 0.68],
    ],
    skin,
  )
  branch(
    [
      [s * 113, 86, -8, 6],
      [s * 114, 61, -13, 3.4],
      [s * 112, 42, -14, 2],
      [s * 111, 31, -14, 0.65],
    ],
    skin,
  )
}
part('Tail')
for (let g of ['Wing_L', 'Wing_R']) {
  const m = new Map()
  for (const [i, c] of groups[g]) {
    let [x, y, z] = xyz(i)
    let zz =
      z -
      round(35 * clamp((abs(x) - 48) / 72) ** 2) +
      round(4 * sin(PI * clamp((abs(x) - 12) / 98)))
    m.set(idx(x, y, zz), c)
  }
  for (let [i, c] of Array.from(m)) {
    if (c >= 17 && c <= 20 && m.has(i + 768)) m.set(i, 4)
  }
  for (let [i, c] of Array.from(m)) {
    const side = i + (g.endsWith('L') ? 1 : -1)
    if (
      !m.has(side) &&
      m.has(side - 512) &&
      m.has(i + 256) &&
      !m.has(i - 256) &&
      !m.has(side - 256)
    )
      m.set(side - 256, c)
  }
  groups[g] = m
}
let path = [
  [0, 45, -18, 20],
  [-7, 40, -38, 16],
  [-17, 33, -62, 13],
  [-11, 26, -89, 10.5],
  [22, 23, -111, 8],
  [64, 29, -118, 5.7],
  [94, 37, -119, 4],
]
branch(path, (a, b, d) => (b < -0.62 ? 9 : b < -0.4 ? 10 : b > 0.62 ? 5 : 4))
branch(
  [
    [-7, 53, -37, 7],
    [-8, 65, -43, 4.5],
    [-9, 74, -50, 0.65],
  ],
  skin,
)
for (let k = 0; k < 3; k++) {
  let [x, y, z, r] = curve(path, 0.74 + 0.07 * k)
  branch(
    [
      [x, y + r - 1, z, 3.3],
      [x + 4, y + r + 6 - k, z - 1, 0.6],
    ],
    skin,
  )
}
part('Flame')
for (let j = 0; j < 5; j++) {
  let h = [69, 33, 29, 38, 46][j],
    dx = [1, -1, 1, 0, 0][j],
    dz = [-0.28, 0, 0.3, 1, -1][j]
  for (let y = 0; y <= h; y++) {
    let t = y / h,
      r = (j ? 5.4 : 11.7) * (1 - t) ** 0.78 * (0.6 + sin(PI * t) * 0.69) + 0.62
    let cx = 94 + dx * (j ? 17 : 14) * t + 4.5 * sin(t * 7 + j) * t,
      cz = -119 + dz * 16 * t + sin(6 * t + j) * 2
    for (let x = ceil(cx - r); x <= cx + r; x++)
      for (let z = ceil(cz - r); z <= cz + r; z++) {
        let a = (x - cx) / r,
          b = (z - cz) / r
        if (a * a + b * b > 1) continue
        let f =
          t + 0.13 * sin(Math.atan2(a, b) * 4 + 4 * t) + 0.09 * sin(Math.atan2(a, b) * 6 - 4 * t)
        put(
          x,
          y + 36,
          z,
          f < 0.11 ? 26 : f < 0.29 ? 25 : f < 0.47 ? 24 : f < 0.7 ? 23 : f < 0.89 ? 22 : 21,
        )
      }
  }
}
// Retain only the main six-connected flame. Remove isolated single-cell embers.
let fire = groups.Flame,
  core = new Set([idx(94, 36, -119)])
for (let i of core)
  for (let d of [1, -1, 256, -256, 65536, -65536]) if (fire.has(i + d)) core.add(i + d)
for (let i of fire.keys()) if (!core.has(i)) fire.delete(i)
for (let [name, g] of Object.entries(groups)) {
  let q = new Set([g.keys().next().value])
  for (let i of q) for (let d of [1, -1, 256, -256, 65536, -65536]) if (g.has(i + d)) q.add(i + d)
  if (q.size > g.size * 0.995) for (let i of g.keys()) if (!q.has(i)) g.delete(i)
}
const all = new Map()
for (let group of Object.values(groups)) for (let [i, c] of group) all.set(i, c)
const surface = (g) =>
  Array.from(g.keys())
    .filter(
      (i) =>
        !g.has(i + 1) ||
        !g.has(i - 1) ||
        !g.has(i + 256) ||
        !g.has(i - 256) ||
        !g.has(i + 65536) ||
        !g.has(i - 65536),
    )
    .map((i) => [...xyz(i), g.get(i)])
const shell = surface(all)
console.log(Object.keys(groups), all.size, shell.length)
const tmp = 'proofs/'
for (let path of ['proofs', 'views', 'parts']) fs.mkdirSync(path, { recursive: true })
function pic(pts, ang, tilt, width, height, zoom = 1, filename = 'test', transparent = false) {
  let co = cos(ang),
    si = sin(ang),
    ct = cos(tilt),
    st = sin(tilt)
  let xs = [],
    ys = [],
    bounds = [999, -999, 999, -999]
  for (let [x, y, z] of pts) {
    let u = x * co + z * si,
      v = y * ct - (z * co - x * si) * st
    xs.push(u)
    ys.push(v)
    bounds[0] = min(bounds[0], u)
    bounds[1] = max(bounds[1], u)
    bounds[2] = min(bounds[2], v)
    bounds[3] = max(bounds[3], v)
  }
  let scale =
    zoom || min((width - 18) / (bounds[1] - bounds[0]), (height - 18) / (bounds[3] - bounds[2]))
  let mx = (bounds[0] + bounds[1]) / 2,
    my = (bounds[2] + bounds[3]) / 2
  let dep = new Float32Array(width * height).fill(-999),
    px = Buffer.alloc(width * height),
    out = Buffer.alloc(width * height * 4)
  let rad = scale * 0.75
  pts.forEach(([x, y, z, c], j) => {
    let u = (xs[j] - mx) * scale + width * 0.5,
      v = (my - ys[j]) * scale + height * 0.5,
      d = (z * co - x * si) * ct + y * st
    for (let a = ceil(u - rad); a <= u + rad; a++)
      for (let b = ceil(v - rad); b <= v + rad; b++) {
        let i = a + width * b
        let score = d - (0.68 * ((a - u) ** 2 + (b - v) ** 2)) / (scale * scale)
        if (dep[i] < score) {
          dep[i] = score
          px[i] = c
        }
      }
  })
  for (let i = 0; i < px.length; i++) {
    let c = px[i],
      n = [i - 1, i + 1, i - width, i + width]
    if (!c && n.some((j) => px[j])) c = 1
    if (c > 1 && n.some((j) => dep[j] > dep[i] + 6)) c = 1
    if (c > 2 && c < 8 && dep[i - width] < dep[i] - 5) c = min(7, c + 1)
    if (c > 3 && c < 8 && dep[i + width] < dep[i] - 5) c -= 1
    C[c].copy(out, i * 4)
    out[i * 4 + 3] = !c && transparent ? 0 : 255
  }
  if (filename) png(filename, out, width, height)
  return [out, bounds]
}
function png(f, data, w, h) {
  execFileSync(
    'ffmpeg',
    [
      '-v',
      'error',
      '-y',
      '-f',
      'rawvideo',
      '-pix_fmt',
      'rgba',
      '-s',
      w + 'x' + h,
      '-i',
      '-',
      '-frames:v',
      '1',
      f + '.png',
    ],
    { input: data },
  )
}
let cameras = [
  [-0.75, 0.14],
  [0, 0],
  [0.75, 0.14],
  [-PI / 2, 0],
  [0, PI / 2],
  [PI / 2, 0],
  [-2.35, 0.1],
  [PI, 0],
  [2.35, 0.1],
  [0, -PI / 2],
  [0.48, 0.58],
  [-1.03, 0.06],
]
let names = [
  'front_left',
  'front',
  'front_right',
  'left',
  'top',
  'right',
  'rear_left',
  'back',
  'rear_right',
  'bottom',
  'high',
  'portrait',
]
cameras.forEach(([a, b], i) => pic(shell, a, b, 300, 270, 1, 'views/' + names[i], true))
function grid(samples, n, width, height, path) {
  let result = Buffer.alloc(width * height * samples.length * 4)
  samples.forEach(([p, a, b], i) => {
    let [out] = pic(p, a, b, width, height, 0, null)
    for (let y = 0; y < height; y++)
      out.copy(
        result,
        4 * (width * n * (floor(i / n) * height + y) + (i % n) * width),
        y * width * 4,
        (y + 1) * width * 4,
      )
  })
  png(path, result, width * n, (height * samples.length) / n)
}
grid(
  cameras.map(([a, b]) => [shell, a, b]),
  3,
  298,
  244,
  tmp + 'test',
)
let one = surface(groups.Wing_L)
grid(
  [
    [one, 0, 0],
    [one, PI, 0],
    [one, -0.6, 0.35],
    [one, -0.4, 1.15],
  ],
  2,
  265,
  266,
  tmp + 'wing',
)
grid(
  Object.values(groups)
    .map((g, i) => [surface(g), i === 0 ? -0.92 : -0.66, 0.15])
    .concat([[shell, -0.55, 0.16]]),
  4,
  172,
  172,
  tmp + 'parts',
)
function connected(g) {
  let copy = new Set(g.keys()),
    counts = []
  for (let k of g.keys()) {
    if (!copy.delete(k)) continue
    let queue = [k]
    for (let i = 0; i < queue.length; i++)
      for (let n of [-1, 1, -256, 256, -65536, 65536]) {
        const p = queue[i] + n
        if (copy.delete(p)) queue.push(p)
      }
    counts.push(queue.length)
  }
  return counts.sort((a, b) => b - a)
}
for (let [name, g] of Object.entries({ ...groups, all })) {
  let list = connected(g)
  console.log(name, list.length, list.slice(0, 6))
}
grid(
  [-0.32, -0.45, -0.56, -0.62, -0.83, -0.92].map((a) => [shell, a, 0.055]),
  3,
  330,
  265,
  tmp + 'focus',
)

const word = (n) => {
  let b = Buffer.alloc(4)
  b.writeUInt32LE(n)
  return b
}
const chunk = (tag, data, child = Buffer.alloc(0)) =>
  Buffer.concat([Buffer.from(tag), word(data.length), word(child.length), data, child])
let palette = Buffer.alloc(1024)
C.slice(1).forEach((c, i) => {
  c.copy(palette, i * 4)
  palette[i * 4 + 3] = 255
})
function vox(g, file) {
  const data = Buffer.alloc(g.size * 4)
  let k = 0
  for (let [i, c] of g) {
    data[k++] = i & 255
    data[k++] = 255 - ((i >> 8) & 255)
    data[k++] = i >> 16
    data[k++] = c
  }
  let children = Buffer.concat([
    chunk('SIZE', Buffer.concat([word(256), word(256), word(192)])),
    chunk('XYZI', Buffer.concat([word(g.size), data])),
    chunk('RGBA', palette),
  ])
  fs.writeFileSync(
    file + '.vox',
    Buffer.concat([Buffer.from('VOX '), word(150), chunk('MAIN', Buffer.alloc(0), children)]),
  )
}
const G = {
  asset: { version: '2.0', generator: 'StaticY' },
  scene: 0,
  scenes: [{ nodes: [] }],
  nodes: [],
  buffers: [{}],
  bufferViews: [],
  accessors: [],
  meshes: [],
  extensionsUsed: ['KHR_materials_unlit'],
  materials: [
    {
      pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: 1 },
      extensions: { KHR_materials_unlit: {} },
    },
  ],
}
let bin = [],
  len = 0
function acc(arr, type, ctor = Float32Array, bounds = false) {
  const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[type],
    count = arr.length / n
  const bytes = Buffer.from(new ctor(arr).buffer)
  const a = {
    bufferView: G.bufferViews.length,
    count,
    type,
    componentType: ctor === Float32Array ? 5126 : 5125,
  }
  if (bounds) {
    a.min = Array(n).fill(Infinity)
    a.max = Array(n).fill(-Infinity)
    arr.forEach((x, i) => {
      a.min[i % n] = min(a.min[i % n], x)
      a.max[i % n] = max(a.max[i % n], x)
    })
  }
  G.bufferViews.push({
    buffer: 0,
    byteOffset: len,
    byteLength: bytes.length,
    target: type === 'SCALAR' ? 34963 : 34962,
  })
  bin.push(bytes)
  len += bytes.length
  return G.accessors.push(a) - 1
}
const dirs = [1, 65536, 256]
function mesh(name, g) {
  let pos = [],
    nor = [],
    col = [],
    indices = []
  const visible = Array.from(g.keys())
  let center = xyz(visible[0])
  const pivots = {
    Head: [-2, 128, 37],
    Neck: [0, 90, 5],
    Body: [0, 50, 0],
    Tail: [0, 46, -20],
    Flame: [94, 37, -119],
    Foot: [38, 12, -4],
    Thigh: [24, 41, 0],
    Wing: [13, 90, -10],
    Arm: [14, 89, 4],
    WristFin: [27, 60, 28],
  }
  center = [...pivots[name.split('_')[0]]]
  if (name.endsWith('_R')) center[0] *= -1
  for (let k = 0; k < 3; k++)
    for (let sign of [-1, 1]) {
      let a = (k + 1) % 3,
        b = (k + 2) % 3,
        d = sign * dirs[k],
        u = dirs[a],
        v = dirs[b]
      let plane = new Map()
      for (let i of visible) if (!g.has(i + d)) plane.set(i, g.get(i))
      for (let [i, c] of plane) {
        let width = 1,
          height = 1
        while (plane.get(i + width * u) === c) width++
        outer: while (true) {
          for (let x = 0; x < width; x++) if (plane.get(i + height * v + x * u) !== c) break outer
          height++
        }
        for (let y = 0; y < height; y++)
          for (let x = 0; x < width; x++) plane.delete(i + y * v + x * u)
        const p = xyz(i),
          base = pos.length / 3
        const rgb = Array.from(
          C[c],
          (x) =>
            Math.pow((x / 255 + 0.055) / 1.055, 2.4) *
            (k === 1 ? (sign === 1 ? 1 : 0.68) : k === 0 ? 0.86 : 0.97),
        )
        for (let [x, y] of [
          [0, 0],
          [width, 0],
          [width, height],
          [0, height],
        ]) {
          let q = p.slice(),
            n = [0, 0, 0]
          q[a] += x - 0.5
          q[b] += y - 0.5
          q[k] += 0.5 * sign
          n[k] = sign
          pos.push(...q.map((val, j) => (val - center[j]) * 0.01))
          nor.push(...n)
          col.push(((c % 8) + 0.5) / 8, (floor(c / 8) + 0.5) / 8)
        }
        indices.push(...(sign > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]).map((j) => base + j))
      }
    }
  G.scenes[0].nodes.push(G.nodes.length)
  G.nodes.push({ name, translation: center.map((x) => x * 0.01), mesh: G.meshes.length })
  G.meshes.push({
    name,
    primitives: [
      {
        attributes: {
          POSITION: acc(pos, 'VEC3', Float32Array, true),
          NORMAL: acc(nor, 'VEC3'),
          TEXCOORD_0: acc(col, 'VEC2'),
        },
        indices: acc(indices, 'SCALAR', Uint32Array),
        material: 0,
      },
    ],
  })
}
for (let [name, g] of Object.entries(groups)) {
  vox(g, 'parts/' + name)
  mesh(name, g)
  let ang = name.startsWith('Wing')
    ? 0
    : name.includes('Fin')
      ? name.endsWith('_R')
        ? 0.9
        : -0.9
      : name === 'Head'
        ? -0.96
        : name === 'Tail'
          ? -0.22
          : -0.72
  pic(surface(g), ang, 0.105, 220, 210, 0, 'parts/' + name, true)
}
vox(all, 'Charizard-Y')
const ramp = Buffer.alloc(512 * 512 * 4)
for (let y = 0; y < 512; y++)
  for (let x = 0; x < 512; x++) {
    let i = floor(x / 64) + 8 * floor(y / 64)
    ramp.writeUInt32BE((C[i] || C[0]).readUIntBE(0, 3) * 256 + 255, 4 * (x + 512 * y))
  }
png('palette', ramp, 512, 512)
let src = fs.readFileSync('palette.png'),
  pieces = [src.subarray(0, 8)]
for (let i = 8; i < src.length; ) {
  const end = i + src.readUInt32BE(i) + 12
  if (['IHDR', 'IDAT', 'IEND'].includes(src.toString('ascii', i + 4, i + 8)))
    pieces.push(src.subarray(i, end))
  i = end
}
const texture = Buffer.concat(pieces)
fs.writeFileSync('palette.png', texture)
G.images = [{ bufferView: G.bufferViews.length, mimeType: 'image/png' }]
G.bufferViews.push({ buffer: 0, byteOffset: len, byteLength: texture.length })
const pad = Buffer.alloc((4 - (texture.length % 4)) % 4)
bin.push(texture, pad)
len += texture.length + pad.length
G.samplers = [{ magFilter: 9728, minFilter: 9728, wrapS: 33071, wrapT: 33071 }]
G.textures = [{ sampler: 0, source: 0 }]
G.materials[0].pbrMetallicRoughness.baseColorTexture = { index: 0 }
G.buffers[0].byteLength = len
let json = Buffer.from(JSON.stringify(G))
json = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 32)])
fs.writeFileSync(
  'Charizard-Y.glb',
  Buffer.concat([
    Buffer.from('glTF'),
    word(2),
    word(28 + json.length + len),
    word(json.length),
    Buffer.from('JSON'),
    json,
    word(len),
    Buffer.from('BIN\0'),
    ...bin,
  ]),
)
for (let [i, [a, b]] of [
  [0, 0],
  [PI, 0],
  [-0.63, 0.36],
  [0.15, 1.31],
].entries())
  pic(one, a, b, 300, 292, 0, 'views/wing' + i, true)
pic(shell, -0.51, 0.06, 408, 320, 0, 'views/main', true)
pic(surface(groups.Head), -0.92, 0.13, 220, 180, 0, 'views/face', true)
pic(surface(groups.Tail).concat(surface(groups.Flame)), -0.5, 0.17, 268, 150, 0, 'views/tail', true)
const slices = Buffer.alloc(181 * 256 * 256 * 4)
for (let [i, c] of all) {
  C[c].copy(slices, i * 4)
  slices[i * 4 + 3] = 255
}
execFileSync(
  'ffmpeg',
  [
    '-v',
    'error',
    '-y',
    '-f',
    'rawvideo',
    '-s',
    '256x256',
    '-pix_fmt',
    'rgba',
    '-i',
    '-',
    '-vf',
    'tile=14x13',
    '-frames:v',
    '1',
    'layers.png',
  ],
  { input: slices },
)

const facade = surface(groups.Head).concat(surface(groups.Neck))
function bustSheet(data, file) {
  let shots = [-0.67, -1.57, 0, 1.09]
  grid(
    shots.map((a) => [data, a, 0.06]),
    2,
    300,
    272,
    file,
  )
}
bustSheet(facade, 'HeadNeck')
