import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { PNG } from 'pngjs'

export function pack(dir, report) {
  const out = join(dir, 'sprites')
  mkdirSync(out, { recursive: true })
  const manifest = {}
  const config = join(dir, 'effects.json')
  const events = existsSync(config) ? JSON.parse(readFileSync(config)) : {}
  for (const [name, list] of Object.entries(events)) {
    if (!report.clips.some((c) => c.name === name) || !Array.isArray(list))
      throw Error('Unknown effect track ' + name)
    for (const e of list) {
      if (
        !/^fx\/[a-zA-Z0-9_-]+\.png$/.test(e.file) ||
        ![e.rows, e.columns, e.count].every((v) => Number.isInteger(v) && v > 0) ||
        e.count > e.rows * e.columns ||
        ![e.fps, e.ppu].every((v) => Number.isFinite(v) && v > 0) ||
        !Number.isFinite(e.start) ||
        !Array.isArray(e.at) ||
        e.at.length !== 3 ||
        !e.at.every(Number.isFinite)
      )
        throw Error('Invalid effect for ' + name)
      const image = PNG.sync.read(readFileSync(join(dir, e.file)))
      if (image.width % e.columns || image.height % e.rows) throw Error('Invalid grid ' + e.file)
    }
  }
  for (const clip of report.clips) {
    const columns = Math.ceil(Math.sqrt(clip.frames))
    const rows = Math.ceil(clip.frames / columns)
    const tiers = []
    for (const size of [32, 64, 128]) {
      const cell = size * 2
      if (cell * Math.max(columns, rows) > 4096)
        throw Error('Split long action into clips of at most 256 frames')
      const atlas = new PNG({ width: cell * columns, height: cell * rows })
      for (let i = 0; i < clip.frames; i++) {
        const file = clip.name + String(i).padStart(4, '0') + '.png'
        const art = join(dir, 'art', file)
        const src = PNG.sync.read(
          readFileSync(existsSync(art) ? art : join(dir, 'transparent', file)),
        )
        if (src.width !== src.height) throw Error('Use square frames: ' + file)
        const sample = (x) => Math.floor(((x + 0.5) * src.width) / cell)
        let visible = false
        for (let y = 0; y < cell; y++)
          for (let x = 0; x < cell; x++) {
            const a = 4 * (sample(y) * src.width + sample(x))
            if (src.data[a + 3] < 128) continue
            visible = true
            const b =
              4 * ((Math.floor(i / columns) * cell + y) * atlas.width + (i % columns) * cell + x)
            src.data.copy(atlas.data, b, a, a + 3)
            atlas.data[b + 3] = 255
          }
        if (!visible) throw Error('Empty sprite: ' + file + ' @ ' + size)
      }
      const file = clip.name + '-' + size + '.png'
      writeFileSync(join(out, file), PNG.sync.write(atlas))
      tiers.push({
        size,
        cell,
        columns,
        rows,
        file,
        pivot: [size, size + (size * report.slices.count * 1.5) / report.slices.height],
      })
    }
    manifest[clip.name] = {
      ...clip,
      tiers,
      effects: Object.hasOwn(events, clip.name) ? events[clip.name] : [],
    }
  }
  writeFileSync(join(out, 'index.json'), JSON.stringify(manifest, null, 2))
}
