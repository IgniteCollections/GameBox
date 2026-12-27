const body = (depth) => ({ name: 'Body', pivot: [0.5, 0.53, 0], depth })
const member = (name, parent, box, pivot, depth) => ({ name, parent, box, pivot, depth })
const rot = (axis, ...angles) => ({
  rotation: angles.map((v) => [0, 1, 2].map((i) => (i === axis ? v : 0))),
})
const up = (...values) => ({ translation: values.map((v) => [0, v, 0]) })
const clip = (duration, tracks, loop = true) => ({ duration, loop, tracks })
function base() {
  return {
    fps: 20,
    parts: [body(0.43)],
    clips: {
      idle: clip(1.6, { Body: up(0, 0.012, 0.022, 0.012, 0) }),
      jump: clip(0.8, { Body: up(0, -0.03, 0.15, 0.23, 0.15, -0.03, 0) }, false),
      hit: clip(0.4, { Body: rot(2, 0, -16, 6, 0) }, false),
      attack: clip(0.6, { Body: rot(0, 0, -12, 28, 0) }, false),
    },
  }
}
function runFromWalk(walk) {
  const run = structuredClone(walk)
  run.duration = 0.55
  for (const track of Object.values(run.tracks)) {
    for (const keys of Object.values(track)) {
      for (const key of keys) for (let axis = 0; axis < 3; axis++) key[axis] *= 1.55
    }
  }
  return run
}
function biped() {
  const c = base()
  c.parts.push(member('Head', 'Body', [0, 0, 1, 0.36], [0.5, 0.36, 0], 0.37))
  for (const [s, x] of [
    ['A', 0],
    ['B', 1],
  ]) {
    const box = (w, y, b) => [x ? 1 - w : 0, y, x ? 1 : w, b]
    c.parts.push(
      member('Arm' + s, 'Body', box(0.25, 0.36, 0.69), [x ? 0.75 : 0.25, 0.4, 0], 0.15),
      member('Leg' + s, 'Body', box(0.5, 0.69, 1), [x ? 0.66 : 0.34, 0.69, 0], 0.2),
    )
  }
  c.clips.walk = clip(1, {
    LegA: rot(0, 32, 0, -32, 0, 32),
    LegB: rot(0, -32, 0, 32, 0, -32),
    ArmA: rot(0, -28, 0, 28, 0, -28),
    ArmB: rot(0, 28, 0, -28, 0, 28),
    Body: up(0, 0.025, 0, 0.025, 0),
  })
  c.clips.attack.tracks.ArmB = rot(2, 0, 90, -24, 0)
  c.clips.idle.tracks.Head = rot(2, 0, -4, 0, 4, 0)
  if (c.clips.walk) c.clips.run = runFromWalk(c.clips.walk)
  return c
}
function quadruped() {
  const c = base()
  c.parts.push(
    member('Head', 'Body', [0, 0, 0.34, 0.57], [0.31, 0.4, 0], 0.32),
    member('Tail', 'Body', [0.83, 0, 1, 0.65], [0.83, 0.42, 0], 0.1),
  )
  const tracks = { Body: up(0, 0.02, 0, 0.02, 0) }
  for (let i = 0; i < 4; i++) {
    const x = [0, 0.29, 0.51, 0.72, 1],
      s = [1, -1, -1, 1][i]
    const part = member(
      'Foot' + i,
      'Body',
      [x[i], 0.65, x[i + 1], 1],
      [(x[i] + x[i + 1]) / 2, 0.65, i % 2 ? 0.07 : -0.07],
      0.12,
    )
    c.parts.push(part)
    tracks[part.name] = rot(2, s * 24, 0, -s * 24, 0, s * 24)
  }
  c.clips.walk = clip(0.8, tracks)
  c.clips.idle.tracks.Tail = rot(1, 0, 32, 0, -32, 0)
  c.clips.attack.tracks.Head = rot(2, 0, -18, 25, 0)
  if (c.clips.walk) c.clips.run = runFromWalk(c.clips.walk)
  return c
}
function winged() {
  const c = base()
  const tracks = { Body: up(0, -0.055, 0, 0.055, 0) }
  for (const [s, sign] of [
    ['A', -1],
    ['B', 1],
  ]) {
    const x = (u) => 0.5 + sign * u
    const box = (a, b) => [Math.min(x(a), x(b)), 0, Math.max(x(a), x(b)), 1]
    c.parts.push(
      member('Wing' + s, 'Body', box(0.14, 0.32), [x(0.14), 0.44, 0], 0.085),
      member('Tip' + s, 'Wing' + s, box(0.32, 0.5), [x(0.32), 0.37, 0], 0.055),
    )
    for (const part of c.parts.slice(-2)) {
      part.blendAxis = 'x'
      part.blend = 0.1
    }
    const sweep = (...angles) => ({ rotation: angles.map((a) => [0, sign * a, sign * a * 0.28]) })
    tracks['Wing' + s] = sweep(0, 58, 0, -55, 0)
    tracks['Tip' + s] = sweep(-22, 0, 30, 0, -22)
  }
  c.clips.fly = clip(1.2, tracks)
  return c
}
export const profiles = { biped, quadruped, winged, custom: base }
