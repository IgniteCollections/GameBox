import { z } from 'zod'
import { volume } from './volume.mjs'
const id = z
  .string()
  .regex(/^[A-Za-z][A-Za-z0-9_-]{0,47}$/)
  .refine((s) => !/^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(s), 'Reserved device name')
const coord = z.number().finite().min(-104).max(155)
const point = z.tuple([coord, coord, coord])
const radius = z.number().min(0.25).max(48)
const color = z.number().int().min(0).max(255)
const shape = z.discriminatedUnion('type', [
  z
    .object({
      type: z.literal('profile'),
      color,
      rows: z
        .array(z.tuple([coord.int(), coord, coord, radius, radius]))
        .min(2)
        .max(64),
    })
    .strict(),
  z
    .object({
      type: z.literal('tube'),
      color,
      points: z
        .array(z.tuple([coord, coord, coord, radius]))
        .min(2)
        .max(64),
    })
    .strict(),
])
const part = z
  .object({ name: id, parent: id.optional(), pivot: point, shapes: z.array(shape).min(1).max(128) })
  .strict()
const track = z
  .object({
    part: id,
    channel: z.enum(['rotation', 'translation']),
    keys: z
      .array(z.tuple([z.number().min(0).max(600), numeric(), numeric(), numeric()]))
      .min(2)
      .max(240),
  })
  .strict()
function numeric() {
  return z.number().min(-3600).max(3600)
}
export const design = z
  .object({
    name: id,
    scale: z.number().min(0.0001).max(10).default(0.014),
    palette: z
      .array(z.string().regex(/^#[0-9a-fA-F]{6}$/))
      .min(1)
      .max(256),
    parts: z.array(part).min(1).max(64),
    clips: z
      .array(z.object({ name: id, tracks: z.array(track).min(1).max(128) }).strict())
      .max(32)
      .default([]),
  })
  .strict()

function quaternion(x, y, z) {
  const [a, b, c] = [x, y, z].map((v) => (v * Math.PI) / 360)
  const [i, j, k] = [a, b, c].map(Math.sin),
    [u, v, w] = [a, b, c].map(Math.cos)
  return [i * v * w - u * j * k, u * j * w + i * v * k, u * v * k - i * j * w, u * v * w + i * j * k]
}

export function custom(input) {
  const { name, scale, palette, parts, clips } = design.parse(input)
  const seen = new Set()
  let budget = 15000000
  for (const p of parts) {
    if (seen.has(p.name) || p.name === 'Figure' || p.name.endsWith('Surface'))
      throw Error('Duplicate or reserved part: ' + p.name)
    if (p.parent && !seen.has(p.parent)) throw Error('Define parent before ' + p.name)
    seen.add(p.name)
    for (const s of p.shapes) {
      if (s.color >= palette.length) throw Error('Palette index out of range on ' + p.name)
      if (s.type === 'profile') {
        for (let i = 1; i < s.rows.length; i++) {
          const a = s.rows[i - 1],
            b = s.rows[i]
          if (b[0] <= a[0]) throw Error('Profile heights must increase on ' + p.name)
          budget -= (b[0] - a[0] + 1) * (2 * Math.max(a[3], b[3]) + 1) * (2 * Math.max(a[4], b[4]) + 1)
        }
      } else
        for (let i = 1; i < s.points.length; i++) {
          const a = s.points[i - 1],
            b = s.points[i]
          budget -=
            (Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * 2) + 2) *
            (2 * Math.max(a[3], b[3]) + 1) ** 3
        }
      if (budget < 0) throw Error('Reduce shape radii or split this design into smaller builds')
    }
  }
  if (new Set(clips.map((c) => c.name)).size !== clips.length) throw Error('Duplicate clip')
  const motion = clips.map((clip) => {
    const channels = new Set()
    return {
      name: clip.name,
      tracks: clip.tracks.map(({ part, channel, keys }) => {
        if (!seen.has(part)) throw Error('Unknown animation part: ' + part)
        const key = part + ':' + channel
        if (channels.has(key)) throw Error('Duplicate track: ' + key)
        channels.add(key)
        const times = keys.map((k) => Math.fround(k[0]))
        if (times.some((t, i) => i && t <= times[i - 1]))
          throw Error('Key times must increase on ' + key)
        const values = keys.flatMap(([, x, y, z]) =>
          channel === 'rotation' ? quaternion(x, y, z) : [x, y, z],
        )
        return { part, channel, times, values }
      }),
    }
  })
  const grid = volume(palette.map((c) => parseInt(c.slice(1), 16)))
  for (const p of parts) {
    grid.part(p.name, p.pivot, p.parent)
    for (const s of p.shapes) grid[s.type](s.rows ?? s.points, s.color)
  }
  return { grid, name, scale, clips: motion }
}
