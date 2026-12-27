import { volume } from './volume.mjs'
import { readFileSync } from 'node:fs'
const { round: R, abs: A, sin: S, cos: C, PI, sqrt, min, max, floor } = Math
export function jade() {
  const colors =
    '0d1223 181e33 293552 415478 677da0 77606a 8e2032 c32932 ff412a ff9566 714337 a25c47 d78b61 ebb183 f9cd98 ffe2b2 374452 556071 7a929a a9bebd d7d9c6 f6edcf fff6dc fffff0 092435 093946 095763 12827c 32d5ab a1ffda 985224 e59b3d ffee96 428d99 86dbd1 dbffff'
      .split(' ')
      .map((s) => parseInt(s, 16))
  const grid = volume(colors)
  const { profile, tube, put } = grid
  const part = (name, pivot, parent = 'Core') => grid.part(name, pivot, parent)
  const silk = (a, y) => {
    const f = S(a * 11 + y * 0.055) + 0.55 * S(a * 19 - y * 0.06) + C(a - 1) * 0.8
    return f < -1.1 ? 18 : f < -0.55 ? 19 : f < 0.2 ? 20 : f < 1 ? 21 : 22
  }
  const hair = (a, b, c) => (b > 0.58 ? 3 : a < -0.6 ? 0 : c > 0.3 ? 2 : 1)
  const black = (x, y, z, u, v, a) => (S(a * 11 + y * 0.04) > 0.4 ? 2 : u > 0.35 ? 1 : 0)
  for (const s of [-1, 1]) {
    const side = s < 0 ? 'R' : 'L',
      x = 11 * s,
      z = s * 4
    part('Leg' + side, [s * 8, 57, 0])
    profile(
      [
        [0, x, z + 4, 6, 11],
        [2, x, z + 4, 7, 12],
        [6, x, z + 4, 7, 12],
        [9, x, z, 5, 7],
        [16, x, z, 5, 6],
        [21, x, z, 6, 7],
        [26, x, z, 10, 10],
        [39, x, z, 11, 12],
        [57, s * 8, 0, 9, 10],
      ],
      (x, y, z, u, v, a) =>
        y < 2
          ? 0
          : y === 2
            ? 17
            : y < 10 && v > 0.61
              ? 3
              : y < 20
                ? [13, 16, 19].includes(y)
                  ? 3
                  : 1
                : y < 23
                  ? 26
                  : 24 + max(0, R((silk(a, y) - 18) * 0.68)),
    )
  }
  part('Robe', [0, 70, 0])
  profile(
    [
      [9, 4, -14, 24, 19],
      [17, 4, -10, 26, 24],
      [34, 3, -7, 24, 23],
      [53, 1, -3, 20, 17],
      [70, 0, 0, 14, 11],
    ],
    (x, y, z, u, v, a) => {
      const edge = y - 10 - 5 * S(3 * a + 0.7) - 3 * S(7 * a) - max(0, v) * 10
      if (edge < 0 || (z > 0 && A(x) < (70 - y) * 0.21 + 1) || (v > 0.45 && y < 40)) return
      if (edge < 2) return 2
      if (edge < 4) return 26
      if (edge < 5) return 31
      if (y < 32 && S(7 * a + 0.3 * y) > 0.88 && S(y * 0.73 + 3 * a) > 0.4) return 18
      return v < -0.3 ? min(21, silk(a, y)) : silk(a, y)
    },
  )
  part('Core', [0, 62, 0], null)
  profile(
    [
      [21, 0, 4, 12, 11],
      [33, 0, 4, 16, 12],
      [48, 0, 2, 17, 13],
      [62, 0, 1, 15, 12],
      [69, 0, 0, 14, 11],
    ],
    (x, y, z, u, v, a) => (A(x) < 2 ? 24 : A(x) < 4 ? 27 : 24 + R((silk(a, y) - 18) * 0.62)),
  )
  profile(
    [
      [65, 0, 0, 14, 11],
      [78, 0, 0, 14, 12],
      [90, 0, 0, 18, 13],
      [95, 0, 0, 18, 12],
      [101, 0, 0, 10, 9],
      [104, 0, 0, 7, 7],
    ],
    (x, y, z, u, v, a) => {
      let d = x - (y - 90) * 0.77
      if (z > 2 && A(d) < 3) return A(d) < 1 ? 27 : 1
      if (z > 3 && y > 89 && A(x) < (y - 89) * 0.75 + 2.6)
        return A(x) > (y - 89) * 0.75 - 1 ? 1 : y > 97 ? 13 : 26
      if (y > 90 && z > 2 && A(x + (y - 90) * 0.77) < 3) return 2
      if (y > 97 && z < 2) return 2
      return silk(a, y)
    },
  )
  profile(
    [
      [63, 0, 0, 16, 13],
      [67, 0, 0, 16, 14],
      [73, 0, 0, 15, 13],
    ],
    (x, y, z) => (y === 63 || y === 73 ? 31 : y === 66 ? 27 : 24),
  )
  tube(
    [
      [0, 102, 0, 6],
      [0, 111, 0, 6],
    ],
    13,
  )
  for (let i = 0; i < 3; i++)
    tube(
      [
        [-5 + i * 4, 69, 14, 1.6],
        [-5 + i * 4, 69, 15, 1.6],
      ],
      31,
    )
  tube(
    [
      [0, 69, 15, 3.9],
      [0, 69, 16, 3.6],
    ],
    28,
  )
  put(0, 70, 20, 32)
  for (let s of [-1, 1]) {
    profile(
      [
        [16 + (s > 0 ? 5 : 0), s * 18, 7, 2, 2],
        [27, s * 16, 9, 4, 4],
        [42, s * 14, 12, 6, 4],
        [54, s * 12, 12, 6, 4],
        [63, s * 11, 10, 5, 3],
      ],
      (x, y, z, u, v, a) => (s * u < -0.62 ? 25 : s * u < -0.48 ? 31 : y < 25 ? 20 : silk(a, y)),
    )
  }
  // Knotted silk sash with two embroidered hanging panels.
  for (let s of [-1, 1]) {
    tube(
      [
        [s * 2, 69, 15, 1.3],
        [s * 10, 67, 13, 1.4],
        [s * 16, 71, 6, 1],
        [s * 15, 73, -2, 0.9],
      ],
      31,
    )
    for (let k = -3; k <= 3; k++) {
      const col = A(k) === 3 ? 30 : A(k) === 2 ? 32 : k === 0 ? 27 : 25
      tube(
        [
          [s * 11 + k, 62, 12, 0.8],
          [s * 13 + k, 50, 16, 0.7],
          [s * 14 + k, 39, 16, 0.7],
          [s * 17 + k, 30, 14, 0.7],
          [s * 19 + k, 24 + A(k), 13, 0.65],
        ],
        col,
      )
    }
    tube(
      [
        [s * 15, 40, 17, 1.5],
        [s * 15, 39, 17, 1.5],
      ],
      31,
    )
    put(s * 15, 40, 19, 29)
  }
  part('Tassel', [2, 64, 15])
  tube(
    [
      [2, 65, 15, 1],
      [4, 56, 17, 1.5],
      [4, 49, 18, 1],
    ],
    31,
  )
  tube(
    [
      [4, 53, 18, 3],
      [4, 53, 19, 3],
    ],
    27,
  )
  tube(
    [
      [4, 53, 21, 1.6],
      [4, 53, 22, 1],
    ],
    29,
  )
  tube(
    [
      [4, 49, 18, 1],
      [6, 38, 19, 2.3],
      [6, 34, 20, 1.7],
    ],
    (a, b, c) => (a > 0.1 ? 8 : 7),
  )
  for (const s of [-1, 1]) {
    part(s < 0 ? 'SleeveR' : 'SleeveL', [s * 15, 92, 0])
    profile(
      [
        [45, 25 * s, -8, 3, 5],
        [50, 25 * s, -5, 7, 12],
        [61, 24 * s, 1, 10, 15],
        [72, 23 * s, 3, 10, 12],
        [85, 20 * s, 0, 8, 9],
        [92, 16 * s, -1, 7, 8],
        [96, 15 * s, 0, 4, 5],
      ],
      (x, y, z, u, v, a) => {
        const b = y - 47 - (z + 8) * 0.55 + u * s * 3
        if (b < 0) return
        if (b < 3) return 1
        if (b < 4) return 28
        if (b < 7) return 25
        const m = A(y - 77 + u * s * 6)
        if ((m < 1 && s * u > 0.5) || (s * u > 0.55 && A(S(y * 0.6 + z * 0.4)) < 0.26 && m < 6))
          return 17
        return silk(a, y)
      },
    )
    tube(
      [
        [s * 23, 77, 4, 6],
        [s * 23, 66, 15, 5.4],
      ],
      25,
    )
    tube(
      [
        [s * 23, 68, 14, 4.7],
        [s * 23, 67, 15, 4.5],
      ],
      31,
    )
    tube(
      [
        [s * 23, 67, 15, 4],
        [s * 23, 62, 19, 4.3],
      ],
      (a, b, c) => (b > 0.3 ? 15 : a < -0.4 ? 12 : 14),
    )
  }
  part('Jian', [-23, 62, 19], 'SleeveR')
  const sword = (l, v = 0, d = 0) => [
    -23 - 0.48 * l + 0.85 * v,
    62 - 0.48 * l - 0.27 * v + d,
    19 + 0.73 * l + 0.45 * v,
  ]
  function bar(a, b, r, c) {
    tube(
      [
        [...a, r],
        [...b, r],
      ],
      c,
    )
  }
  bar(sword(-14), sword(11), 1.7, 24)
  bar(sword(-15), sword(-14), 2.5, 31)
  for (const t of [-10, -6, 2, 6]) bar(sword(t), sword(t + 0.7), 1.9, 30)
  bar(sword(9, -8), sword(9, 8), 1.6, 30)
  bar(sword(8, -7), sword(8, 7), 1.25, 32)
  bar(sword(10), sword(13), 2.5, 26)
  for (let t = 13; t < 95; t += 0.35)
    for (let v = -2.3; v < 2.4; v += 0.55) {
      if (A(v) > (95 - t) * 0.28) continue
      for (let d of [-0.45, 0.4])
        put(...sword(t, v, d), v < -1.5 ? 33 : v < -0.2 ? 34 : v < 0.45 ? 23 : v < 1.65 ? 35 : 22)
    }
  for (let u of [-1, 1]) {
    bar(sword(9, u * 6), sword(6, u * 9), 1.25, 31)
    bar(sword(6, u * 9), sword(4, u * 10), 0.7, 32)
  }
  bar(sword(8, 0, 2), sword(10, 0, 2), 1.7, 28)
  for (let t = 14; t < 94; t += 0.45)
    bar(sword(t, 0, 0.85), sword(t + 0.42, 0, 0.85), 0.54, t % 13 < 2 ? 23 : 28)
  part('Head', [0, 104, 0])
  profile(
    [
      [104, 0, 6, 4, 6],
      [107, 0, 4, 8, 9],
      [113, 0, 2, 12, 12],
      [122, 0, 0, 13, 14],
      [130, 0, -1, 10, 11],
      [134, 0, -2, 5, 6],
    ],
    (x, y, z, u, v) => (z < -2 ? 1 : y < 108 || u < -0.66 ? 12 : u < -0.4 ? 13 : 14),
  )
  for (let s of [-1, 1]) {
    tube(
      [
        [s * 12, 113, 1, 2],
        [s * 13, 116, 2, 2.5],
      ],
      13,
    )
    for (let i = 0; i < 7; i++) {
      let x = s * (3 + i),
        z = R(2 + 12 * sqrt(1 - (x / 12) ** 2)),
        y = 114 + floor(i / 3)
      put(x, y + 3, z + 1, 1)
      put(x, y + 2, z + 1, 13)
      put(x, y, z + 1, 0)
      put(x, y - 1, z + 1, i < 2 || i > 4 ? 23 : 1)
      if (i >= 2 && i < 5) put(x, y - 2, z + 1, 25)
      if (i === 3) put(x, y - 1, z + 2, 33)
    }
  }
  tube(
    [
      [0, 114, 14, 1],
      [0, 112, 15, 1],
    ],
    13,
  )
  bar([-2, 109, 14], [1, 109, 14], 0.65, 11)
  profile(
    [
      [96, 0, -8, 11, 6],
      [109, 0, -5, 15, 12],
      [122, 0, -1, 15, 16],
      [129, 0, -2, 14, 15],
      [135, 0, -3, 10, 11],
      [138, 0, -4, 4, 5],
    ],
    (x, y, z, u, v, a) => {
      if (y < 124 + S(x * 0.42) * 2 && z > -2 + max(0, y - 105) * 0.7 && A(x) < 12) return
      if (y < 115 && z > 0) return
      return S(a * 16 + y * 0.09) > 0.75 && y > 122 ? 3 : sinHair(a, y)
    },
  )
  function sinHair(a, y) {
    return S(a * 16 + y * 0.09) > 0.24 ? 2 : 1
  }
  for (const s of [-1, 1]) {
    tube(
      [
        [3 * s, 131, 9, 3],
        [s * 8, 123, 13, 2.7],
        [s * 11, 116, 10, 1.9],
        [s * 13, 102, 11, 1.2],
        [s * 12, 96, 12, 0.45],
      ],
      hair,
    )
    tube(
      [
        [s * 12, 124, 5, 2.7],
        [s * 14, 105, 6, 1.8],
        [s * 16, 91, 5, 0.6],
      ],
      1,
    )
  }
  tube(
    [
      [-6, 129, 11, 3.1],
      [-4, 122, 15, 2],
      [0, 116, 16, 0.55],
    ],
    1,
  )
  tube(
    [
      [0, 133, -6, 6],
      [1, 139, -8, 6.2],
    ],
    7,
  )
  tube(
    [
      [0, 140, -8, 6],
      [1, 143, -10, 7],
      [0, 147, -10, 4],
    ],
    hair,
  )
  bar([-12, 138, -8], [11, 139, -8], 0.9, 31)
  bar([9, 139, -8], [11, 139, -8], 2, 28)
  // Gold hair comb, kingfisher inlay, carved pin and hanging jade.
  for (let s of [-1, 1]) {
    for (let k = 0; k < 4; k++)
      tube(
        [
          [s * (4 + k), 138, -9, 1],
          [s * (6 + k), 144 + k, -9, 1],
          [s * (6 + k), 146 + k, -10, 0.65],
        ],
        k % 2 ? 31 : 32,
      )
    tube(
      [
        [0, 137, 1, 1.1],
        [s * 6, 138, -4, 1.25],
        [s * 8, 140, -10, 1.4],
        [s * 6, 138, -14, 1.2],
        [0, 137, -16, 1],
      ],
      31,
    )
    tube(
      [
        [s * 13, 111, 5, 0.8],
        [s * 14, 106, 6, 0.7],
      ],
      31,
    )
    tube(
      [
        [s * 14, 105, 6, 1.2],
        [s * 14, 103, 6, 1],
      ],
      28,
    )
  }
  tube(
    [
      [0, 137, 1, 2.3],
      [0, 139, 0, 2],
    ],
    32,
  )
  tube(
    [
      [0, 137, 3, 1.35],
      [0, 139, 2, 1],
    ],
    28,
  )
  bar([-16, 139, -9], [16, 141, -9], 1, 32)
  tube(
    [
      [14, 141, -9, 2],
      [17, 142, -9, 1.2],
    ],
    28,
  )
  tube(
    [
      [16, 141, -9, 0.75],
      [18, 133, -9, 0.65],
    ],
    31,
  )
  tube(
    [
      [18, 133, -9, 1.2],
      [18, 129, -9, 1],
    ],
    28,
  )
  put(0, 116, 15, 7)
  part('Ponytail', [0, 140, -10], 'Head')
  for (let i = -3; i <= 3; i++) {
    tube(
      [
        [i, 142, -10, 3.5],
        [i * 1.5, 141, -21, 4.1],
        [i * 1.8 + 2, 126 + i, -29, 4.1],
        [i * 1.6 + 1, 107, -32, 3.8],
        [i * 2 + 9, 86 + i, -41, 3.6],
        [i * 1.6 + 22, 74 + i * 2, -53, 2.5],
        [i * 2 + 27, 56 + i * 4, -61, 0.55],
      ],
      i % 3 ? hair : 1,
    )
  }
  part('Ribbon', [0, 139, -9], 'Head')
  for (let q of [-1, 1])
    for (let i = -2; i <= 2; i++)
      tube(
        [
          [0, 139 + i, -8, 0.9],
          [11 * q, 132 + i, -29, 0.9],
          [20 * q, 121 + i, -46, 0.9],
          [17 * q, 117 + i, -63, 0.9],
          [q * 23 + 5, 105 + i, -80, 0.8],
          [q * 26 + 10, 99 + q * 7 + i * 0.45, -90, 0.45],
        ],
        i === 2 ? 9 : i === -2 ? 6 : 8,
      )

  const clips = JSON.parse(readFileSync(new URL('../assets/motion.json', import.meta.url)))
  return { grid, clips, scale: 0.014, name: 'Jade', decorate }
}
function decorate(name, ci, x, y, z, col) {
  const { sin, cos, abs, atan2 } = Math
  const angle = atan2(x, z + 6)
  const wave = (v, h) => Math.hypot((((v % 12) + 12) % 12) - 6, h)
  if (name === 'Robe' && ci >= 17 && ci <= 22) {
    const edge = y - 10 - 5 * sin(3 * angle + 0.7) - 3 * sin(7 * angle) - max(0, z / 27) * 10
    let t = angle * 23
    if (edge < 20) {
      let d = min(abs(wave(t, edge - 5) - 5), abs(wave(t + 6, edge - 9) - 5))
      if (edge < 7) col = 0x104854
      else if (d < 0.7) col = edge < 12 ? 0xbe8539 : 0x439692
      else if (edge < 13) col = 0x1c686c
    }
    if (edge > 19 && edge < 22 && cos(t * 1.16) > 0.4) col = 0xd9b064
  }
  if (name.startsWith('Sleeve') && ci >= 17 && ci <= 22) {
    let u = abs(x) - 23,
      v = y - 47 - (z + 8) * 0.55 + u * 0.28
    if (v < 12) col = v < 7 ? 0xeab757 : v < 10 ? 0x0d4950 : 0x147879
    if (v >= 12 && v < 13.3) col = 0xda9b47
    if (u > 4 && y > 65 && y < 86) {
      const X = z - 2,
        Y = y - 76,
        d = Math.hypot(X, Y)
      if (abs(d - 7) < 0.8 || abs(d - 5) < 0.55) col = 0xbf8843
      if (abs(X) + abs(Y) < 4.9) col = abs(X) + abs(Y) > 3 ? 0x157972 : 0x29b9a9
    }
  }
  if (
    name === 'Core' &&
    y > 73 &&
    y < 98 &&
    z > 3 &&
    ci >= 17 &&
    ci <= 22 &&
    abs(x - (y - 90) * 0.77) < 4.5
  )
    col = 0xd39344
  if (name === 'Ribbon' && ci === 9) col = 0xffb55e
  if (name === 'Ponytail' && ci === 3 && sin(x * 0.3 + y * 0.24) > 0.5) col = 0x4e6288

  return col
}
