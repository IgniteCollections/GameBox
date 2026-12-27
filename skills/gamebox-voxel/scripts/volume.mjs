import { PNG } from 'pngjs'
import fs from 'node:fs'
import path from 'node:path'
const { round: R, sqrt, max, floor } = Math

// One tile per Y layer. RG of zones encodes one-based part ID and palette index.
// Signed X/Z stay inside the 8-bit packed grid with room for the normal kernel.
export function volume(colors) {
  const tile = 208,
    H = 156,
    cols = 13,
    w = cols * tile,
    h = tile * 12,
    ox = 104,
    oz = 104
  const map = new PNG({ width: w, height: h }),
    zones = new PNG({ width: w, height: h }),
    parts = []
  let id
  function part(name, pivot, parent = null) {
    id = parts.length + 1
    parts.push({ name, pivot, parent, id })
  }
  function put(x, y, z, c) {
    x = R(x)
    y = R(y)
    z = R(z)
    if (y < 0 || y >= H || x + ox < 0 || x + ox >= tile || oz - z < 0 || oz - z >= tile)
      throw Error(parts.at(-1).name + ' exceeds volume at ' + [x, y, z])
    if (!(c in colors)) throw Error('Unknown palette index ' + c)
    const j = ((floor(y / cols) * tile + oz - z) * w + (y % cols) * tile + x + ox) * 4
    map.data.writeUInt32BE(colors[c] * 256 + 255, j)
    zones.data.writeUInt32BE(id * 16777216 + c * 65536 + 255, j)
  }
  function profile(rows, paint) {
    for (let i = 1; i < rows.length; i++) {
      let a = rows[i - 1],
        b = rows[i]
      for (let y = a[0]; y <= b[0]; y++) {
        const [, cx, cz, rx, rz] = a.map((v, k) => v + ((b[k] - v) * (y - a[0])) / (b[0] - a[0]))
        for (let x = Math.ceil(cx - rx); x <= cx + rx; x++) {
          let u = (x - cx) / rx,
            d = rz * sqrt(max(0, 1 - u * u))
          for (let z = Math.ceil(cz - d); z <= cz + d; z++) {
            const v = (z - cz) / rz
            let c = typeof paint === 'number' ? paint : paint(x, y, z, u, v, Math.atan2(u, v))
            if (c != null) put(x, y, z, c)
          }
        }
      }
    }
  }
  function tube(points, color) {
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i],
        n = Math.ceil(Math.hypot(...a.slice(0, 3).map((v, j) => v - b[j])) * 2) + 1
      for (let k = 0; k <= n; k++) {
        const [x, y, z, r] = a.map((v, j) => v + ((b[j] - v) * k) / n)
        for (let u = Math.ceil(x - r); u <= x + r; u++)
          for (let v = Math.ceil(y - r); v <= y + r; v++)
            for (let t = Math.ceil(z - r); t <= z + r; t++)
              if ((u - x) ** 2 + (v - y) ** 2 + (t - z) ** 2 <= r * r + 0.13)
                put(
                  u,
                  v,
                  t,
                  typeof color === 'number' ? color : color((u - x) / r, (v - y) / r, (t - z) / r),
                )
      }
    }
  }

  function save(dir) {
    const atlas = path.join(dir, 'atlas')
    fs.mkdirSync(atlas)
    const layers = path.join(dir, 'layers')
    fs.mkdirSync(layers)
    for (let y = 0; y < H; y++) {
      const slice = new PNG({ width: tile, height: tile })
      PNG.bitblt(map, slice, (y % cols) * tile, floor(y / cols) * tile, tile, tile, 0, 0)
      if (slice.data.some((byte, i) => i % 4 === 3 && byte))
        fs.writeFileSync(path.join(layers, 'Y' + String(y).padStart(3, '0') + '.png'), PNG.sync.write(slice))
    }
    for (const [name, png] of Object.entries({ layers: map, zones }))
      fs.writeFileSync(path.join(atlas, name + '.png'), PNG.sync.write(png))
    fs.writeFileSync(
      path.join(atlas, 'parts.json'),
      JSON.stringify({ parts, tile, cols, H, ox, oz }, null, 2),
    )
  }
  return {
    part,
    profile,
    put,
    tube,
    save,
    parts,
    tile,
    cols,
    H,
    ox,
    oz,
    zones: zones.data,
    colors: map.data,
  }
}
