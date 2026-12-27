import fs from 'node:fs'
import path from 'node:path'
import { custom } from './design.mjs'
import { jade } from './jade.mjs'
import { exportModel } from './export.mjs'

export const example = JSON.parse(fs.readFileSync(new URL('../assets/lantern.json', import.meta.url)))
export async function build(input, destination) {
  const target = path.resolve(destination)
  if (fs.existsSync(target)) throw Error('Choose a new output directory: ' + target)
  const model = input === 'jade' ? jade() : custom(input)
  fs.mkdirSync(path.dirname(target), { recursive: true })
  const tmp = fs.mkdtempSync(path.join(path.dirname(target), '.voxel-'))
  try {
    const report = await exportModel(tmp, model)
    const project = path.join(tmp, 'stack')
    fs.cpSync(new URL('../assets/stack/', import.meta.url), project, { recursive: true })
    fs.cpSync(path.join(tmp, 'atlas'), project, { recursive: true })
    const copy = (from, to = from) =>
      fs.copyFileSync(path.join(tmp, 'godot', from), path.join(project, to))
    if (input === 'jade') {
      fs.cpSync(new URL('../assets/garden/', import.meta.url), project, { recursive: true })
      fs.cpSync(new URL('../assets/jade/', import.meta.url), path.join(tmp, 'godot'), {
        recursive: true,
      })
      for (const file of ['Jade.glb', 'flow.png', 'brocade.png', 'silk.gdshader']) copy(file)
      fs.mkdirSync(path.join(tmp, 'renders'))
    } else {
      copy(model.name + '.glb', 'Model.glb')
      fs.copyFileSync(new URL('../assets/viewer.gd', import.meta.url), path.join(project, 'garden.gd'))
      fs.writeFileSync(path.join(tmp, 'design.json'), JSON.stringify(input, null, 2))
    }
    report.layers = fs.readdirSync(path.join(tmp, 'layers')).length
    fs.writeFileSync(path.join(tmp, 'report.json'), JSON.stringify(report, null, 2))
    fs.renameSync(tmp, target)
    return {
      ...report,
      directory: target,
      stack: path.join(target, 'stack', 'project.godot'),
      glb: path.join(target, 'godot', model.name + '.glb'),
      blockbench: path.join(target, model.name + '.bbmodel'),
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true })
  }
}
