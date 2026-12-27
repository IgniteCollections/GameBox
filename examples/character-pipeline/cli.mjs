import { pack } from './forms.mjs'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { PNG } from 'pngjs'
import { build } from './model.mjs'
import { profiles } from './profiles.mjs'

const [action, ...args] = process.argv.slice(2)
const run = (...a) =>
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...a], { maxBuffer: 64 * 1024 * 1024 })
function init(input, profile, folder, limit = '72') {
  if (!Object.hasOwn(profiles, profile) || !folder)
    throw Error('init <image> <' + Object.keys(profiles).join('|') + '> <new folder> [resolution]')
  if (existsSync(folder)) throw Error('Choose a new folder to preserve existing edits')
  const n = Number(limit)
  if (!Number.isInteger(n) || n < 16 || n > 192) throw Error('Resolution must be 16..192')
  const png = run(
    '-i',
    input,
    '-frames:v',
    '1',
    '-vf',
    'scale=1024:1024:force_original_aspect_ratio=decrease:flags=neighbor,format=rgba',
    '-f',
    'image2pipe',
    '-c:v',
    'png',
    '-',
  )
  const { width: w, height: h, data } = PNG.sync.read(png)
  // On opaque images remove only a near-uniform background connected to the border.
  if (!data.some((x, i) => i % 4 === 3 && x < 128)) {
    const stack = []
    function visit(i) {
      const k = i * 4
      if (!data[k + 3] || [0, 1, 2].some((j) => Math.abs(data[k + j] - data[j]) > 20)) return
      data[k + 3] = 0
      stack.push(i)
    }
    for (let x = 0; x < w; x++) {
      visit(x)
      visit(x + (h - 1) * w)
    }
    for (let y = 0; y < h; y++) {
      visit(y * w)
      visit(y * w + w - 1)
    }
    while (stack.length) {
      const i = stack.pop()
      if (i % w) visit(i - 1)
      if (i % w < w - 1) visit(i + 1)
      if (i >= w) visit(i - w)
      if (i < w * (h - 1)) visit(i + w)
    }
  }
  let l = w,
    r = -1,
    t = h,
    b = -1
  for (let i = 0; i < w * h; i++)
    if (data[i * 4 + 3] >= 128) {
      const x = i % w,
        y = Math.floor(i / w)
      l = Math.min(l, x)
      r = Math.max(r, x)
      t = Math.min(t, y)
      b = Math.max(b, y)
    }
  if (r < 0) throw Error('Empty silhouette. Supply an isolated transparent PNG.')
  const scale = n / Math.max(r - l + 1, b - t + 1)
  const out = new PNG({
    width: Math.max(1, Math.round((r - l + 1) * scale)),
    height: Math.max(1, Math.round((b - t + 1) * scale)),
  })
  for (let y = 0; y < out.height; y++)
    for (let x = 0; x < out.width; x++) {
      const src =
        4 *
        (Math.min(b, t + Math.floor((y + 0.5) / scale)) * w +
          Math.min(r, l + Math.floor((x + 0.5) / scale)))
      data.copy(out.data, 4 * (y * out.width + x), src, src + 4)
    }
  mkdirSync(folder, { recursive: true })
  writeFileSync(join(folder, 'front.png'), PNG.sync.write(out))
  writeFileSync(join(folder, 'character.json'), JSON.stringify(profiles[profile](), null, 2) + '\n')
  console.log(
    folder,
    out.width,
    out.height,
    'Check front.png and edit character.json before final export.',
  )
}
if (action === 'init') init(...args)
else if (action === 'build' && args[0]) await build(resolve(args[0]))
else if (['preview', 'all'].includes(action) && args[0]) {
  const dir = resolve(args[0])
  if (action === 'all') await build(dir)
  const report = JSON.parse(readFileSync(join(dir, 'report.json')))
  const script = fileURLToPath(new URL('./viewer/', import.meta.url))
  execFileSync(
    process.env.GODOT_BIN || 'godot',
    [
      '--path',
      script,
      '--script',
      'res://capture.gd',
      '--',
      dir,
      ...(action === 'all' ? ['sprites'] : []),
    ],
    { stdio: 'inherit' },
  )
  const views = join(dir, 'views')
  run(
    ...report.views.flatMap((v) => ['-i', join(views, v + '.png')]),
    '-filter_complex',
    'xstack=inputs=8:layout=0_0|w0_0|w0+w0_0|w0+w0+w0_0|0_h0|w0_h0|w0+w0_h0|w0+w0+w0_h0',
    '-frames:v',
    '1',
    join(dir, 'views.png'),
  )
  for (const clip of report.clips) {
    run(
      '-framerate',
      String(clip.fps),
      '-i',
      join(dir, 'frames', clip.name + '%04d.png'),
      '-filter_complex',
      'trim=end_frame=' +
        clip.frames +
        ',split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=none',
      '-loop',
      clip.loop ? '0' : '-1',
      join(dir, clip.name + '.gif'),
    )
  }
  if (action === 'all') {
    pack(dir, report)
    for (const clip of report.clips) {
      const n = Math.ceil(Math.sqrt(clip.frames))
      const grid = n + 'x' + Math.ceil(clip.frames / n)
      run(
        '-framerate',
        String(clip.fps),
        '-i',
        join(dir, 'sprites', clip.name + '-128.png'),
        '-filter_complex',
        'untile=' +
          grid +
          ',trim=end_frame=' +
          clip.frames +
          ',settb=1/' +
          clip.fps +
          ',setpts=N,split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=none',
        '-r',
        String(clip.fps),
        '-loop',
        '0',
        join(dir, 'sprites', clip.name + '.gif'),
      )
    }
    execFileSync(
      process.env.GODOT_BIN || 'godot',
      ['--path', script, '--script', 'res://stage.gd', '--', dir],
      { stdio: 'inherit' },
    )
    for (const { name, frames, fps } of [...report.clips, { name: null, frames: 80, fps: 20 }]) {
      const base = name === null ? 'stack/turn' : 'hd/' + name
      run(
        '-framerate',
        String(fps),
        '-i',
        join(dir, base + '%04d.png'),
        '-filter_complex',
        'trim=end_frame=' + frames + ',split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=none',
        '-loop',
        '0',
        join(dir, base + '.gif'),
      )
    }
  }
} else
  throw Error(
    'Use init <image> <profile> <folder> [resolution], build <folder> preview or all <folder>',
  )
