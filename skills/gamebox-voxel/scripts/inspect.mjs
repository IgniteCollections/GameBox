import { NodeIO } from '@gltf-transform/core'
import { createHash } from 'node:crypto'

// Compare content independently of node order, byte offsets and container metadata.
export async function signature(file) {
  const root = (await new NodeIO().read(file)).getRoot()
  const hash = createHash('sha256')
  const add = (v) => hash.update(JSON.stringify(v))
  const sorted = (list) => list.sort((a, b) => a.getName().localeCompare(b.getName(), 'en'))
  for (const n of sorted(root.listNodes())) {
    add([n.getName(), n.getParentNode()?.getName(), n.getMatrix()])
    for (const p of n.getMesh()?.listPrimitives() ?? []) {
      for (const semantic of p.listSemantics().sort()) hash.update(p.getAttribute(semantic).getArray())
      hash.update(p.getIndices().getArray())
    }
  }
  for (const clip of sorted(root.listAnimations())) {
    add(clip.getName())
    for (const channel of clip.listChannels()) {
      const s = channel.getSampler()
      add([channel.getTargetNode().getName(), channel.getTargetPath(), s.getInterpolation()])
      hash.update(s.getInput().getArray())
      hash.update(s.getOutput().getArray())
    }
  }
  for (const tex of root.listTextures()) hash.update(tex.getImage())
  return hash.digest('hex')
}
