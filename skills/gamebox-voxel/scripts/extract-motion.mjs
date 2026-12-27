// One-time migration of the original GameBox rigid clips. No mesh or image is copied.
import { NodeIO } from '@gltf-transform/core'
import fs from 'node:fs'
const doc = await new NodeIO().read(process.argv[2])
const clips = doc
  .getRoot()
  .listAnimations()
  .map((anim) => ({
    name: anim.getName(),
    tracks: anim.listChannels().map((channel) => {
      const sampler = channel.getSampler()
      if (sampler.getInterpolation() !== 'LINEAR') throw Error('Expected linear clips')
      return {
        part: channel.getTargetNode().getName(),
        channel: channel.getTargetPath(),
        times: Array.from(sampler.getInput().getArray()),
        values: Array.from(sampler.getOutput().getArray()),
      }
    }),
  }))
fs.writeFileSync(
  process.argv[3],
  JSON.stringify(clips, (_, v) => (Object.is(v, -0) ? JSON.rawJSON('-0') : v)),
  { flag: 'wx' },
)
