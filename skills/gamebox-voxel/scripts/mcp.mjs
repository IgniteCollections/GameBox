import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { z } from 'zod'
import { build, example } from './build.mjs'
import { design } from './design.mjs'

const root = process.argv[2]
if (!root || !path.isAbsolute(root)) throw Error('Supply an absolute output directory after mcp.mjs')
const server = new McpServer({ name: 'gamebox-voxel', version: '1.0.0' })
const reply = (value) => ({ content: [{ type: 'text', text: JSON.stringify(value) }] })
server.registerTool(
  'voxel_example',
  {
    description:
      'Return a small, editable lantern design with a swinging fringe. Use as the design argument for voxel_build.',
    inputSchema: {},
    annotations: { readOnlyHint: true },
  },
  async () => reply(example),
)

let busy = false
server.registerTool(
  'voxel_build',
  {
    description:
      'Build a new folder with a rigid animated GLB, static Blockbench mesh, individual PNG layers, Godot sprite stack, layer atlas, color and object-space normals. Choose jade for the original swordsman or custom with a design. X/Z -100..100, Y 0..155. Profile rows [y,x,z,rx,rz], tube points [x,y,z,r]. Color is a zero-based palette index. Parents first. Clip keys [seconds,x,y,z] are local translations or XYZ degrees.',
    inputSchema: { preset: z.enum(['jade', 'custom']), design: design.optional() },
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false,
    },
  },
  async ({ preset, design: input }) => {
    if (busy) return { ...reply({ error: 'Wait for the active build to finish' }), isError: true }
    busy = true
    try {
      if ((preset === 'custom') !== Boolean(input))
        throw Error('Only custom builds require and accept design')
      return reply(await build(input ?? 'jade', path.join(root, randomUUID())))
    } catch (error) {
      return { ...reply({ error: error.message }), isError: true }
    } finally {
      busy = false
    }
  },
)
await server.connect(new StdioServerTransport())
