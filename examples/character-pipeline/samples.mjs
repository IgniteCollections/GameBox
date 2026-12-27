import { PNG } from 'pngjs'
import { writeFileSync, mkdirSync } from 'node:fs'
// Original low-resolution fixtures. Each character is one input pixel.
const sprites = {
  winged: [
    'dd.........d...d.........dd',
    'dwdd........d.d........ddwd',
    'dcwwdd.....ddddd.....ddwwcd',
    '.dccwwdd...dyyyd...ddwwccd.',
    '.dmccmwwdd.dywyd.ddwwmccmd.',
    '..dmcmccwwddoyoddwwccmcmd..',
    '..dmmmdcccmdoyodmcccdmmmd..',
    '...dmcddcccdoyodcccddcmd...',
    '....dmdwdddmoyomdddwdmd....',
    '.....dmcccmdooodmcccmd.....',
    '....dmcwcmdoyyyodmcwcmd....',
    '...dmcccmd.doyod.dmcccmd...',
    '...dccmmd..doyod..dmmccd...',
    '...dmmd.....dod.....dmmd...',
    '....dd.......d.......dd....',
  ],
  biped: [
    '......dd....dd......',
    '.....dood..dood.....',
    '.....dyyyyyyyyd.....',
    '....doyyyyyyyyod....',
    '....doddmmmmddod....',
    '....dodcmmmmcdod....',
    '....dodcmmmmcdod....',
    '....dooddddddoob....',
    '.....doooooooob.....',
    '......dyyyyyyd......',
    '..ddd..dwwwwd..ddd..',
    '.dyyyddooooooddyyyd.',
    '.dyyydoyyyyyyodyyyd.',
    '.dooddoydwwdyoddood.',
    '..db.doodccdoob.bd..',
    '..dd.doodccdoob.dd..',
    '.dooddbboooobbddood.',
    '.dyyyddddddddddyyyd.',
    '.dood.dmmmmmd..dood.',
    '..dd..dbbddbbd..dd..',
    '......dooddood......',
    '......dooddood......',
    '......dbbddbbd......',
    '.....dyyyddyyyd.....',
    '....dyyooddooyyd....',
    '....dddddddddddd....',
  ],
  quadruped: [
    '....d...d...........................',
    '...dod.dod..........................',
    '...dyyyyyd......................ddd.',
    '..dyyyyyyod....................dwwd.',
    '..dyydyyoodddddddddddddd......dwwwd.',
    '.dyyydyyooooooooooooooood....dyywod.',
    'dwwyyyyyoyyyyyyyyyyyyyyyod..dyyyood.',
    'ddwwwwyyoyyyyyyyyyyyyyyyydddyyyood..',
    '.ddddwwyyyyyyyyyyyyyyyyyyoyyyyood...',
    '.....dwwwyyyyyyyyyyyyyyyoooodddd....',
    '......dwwwwwwwwwwwwwwwwwoood........',
    '......dooddddddddddodddddood........',
    '......dood..dod....dod..dood........',
    '......dood..dod....dod..dood........',
    '......dood..dod....dod..dood........',
    '.....dbbbd.dbbd...dbbd.dbbbd........',
    '.....ddddd.dddd...dddd.ddddd........',
  ],
}
export function sample(kind, filename) {
  const rows = sprites[kind]
  const image = new PNG({ width: Math.max(...rows.map((r) => r.length)), height: rows.length })
  const colors = {
    d: '353049',
    o: 'db6843',
    y: 'ffb94e',
    w: 'fff2ca',
    b: '824050',
    m: '256274',
    c: '7fffe2',
  }
  rows.forEach((row, y) =>
    Array.from(row).forEach((letter, x) => {
      if (colors[letter])
        image.data.writeUInt32BE(parseInt(colors[letter] + 'ff', 16), (y * image.width + x) * 4)
    }),
  )
  writeFileSync(filename, PNG.sync.write(image))
}
if (process.argv[1]?.endsWith('samples.mjs')) {
  mkdirSync('local', { recursive: true })
  for (const name of Object.keys(sprites)) sample(name, 'local/' + name + '.png')
}
