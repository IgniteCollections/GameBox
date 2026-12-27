import fs from 'node:fs'
import { build, example } from './build.mjs'
const [input, out] = process.argv.slice(2)
if (!input || !out) {
  console.error('Usage: node scripts/cli.mjs <jade|lantern|design.json> <new-output-folder>')
  process.exitCode = 1
} else
  try {
    const source =
      input === 'jade'
        ? input
        : input === 'lantern'
          ? example
          : JSON.parse(fs.readFileSync(input, 'utf8'))
    console.log(JSON.stringify(await build(source, out), null, 2))
  } catch (e) {
    console.error(e.message)
    process.exitCode = 1
  }
