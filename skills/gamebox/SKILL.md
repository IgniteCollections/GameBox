---
name: gamebox
description: "Use GameBox for pixel characters, layered voxel rigs, HD-2D staging, game UI and VFX sourcing, or multi-view arena combat. 适用于单图角色、像素叠层、骨骼动画、游戏界面与粒子选型、横版和俯视割草游戏。"
---

# GameBox

Answer in the user's language. Keep their engine, art direction, platform and requested scope. For selection requests give concrete options. For production deliver and test the requested result.

## Find a recipe

Paths below start at the GameBox repository root. Use an existing checkout when available. If this skill was copied elsewhere, the instructions here work independently for design. For details append the recipe path to [the public source](https://github.com/IgniteCollections/GameBox/blob/main/). To run the tools, use a fresh checkout of https://github.com/IgniteCollections/GameBox.git if needed. Keep sample inputs separate from user projects. Read only the relevant recipe.

| Request | Recipe |
| --- | --- |
| Menus, icons, nine-slice panels | docs/2d-ui.md |
| Sprite sheets, cutouts, rigging | docs/2d-characters.md |
| Combat effects and timing | docs/2d-particles.md |
| 3D models, rigs or effects | docs/3d.md |
| Character from one image | examples/character-pipeline/README.md and examples/character-pipeline/three-forms.md |
| Wing and membrane motion | examples/winged-flight/README.md |
| Side view, HD-2D, overhead or 3D survivor games | docs/arena/README.md |
| Existing import and playback tests | checks/README.md |

## Choose and adapt assets

Prefer a compatible local asset or a finished pack with an author download, preview, format and compatible terms. Check PixelFx for pixel slashes or impacts. Record the author, license, edits and actual import or playback status. Trigger a slash on swing and an impact on confirmed contact. If no pack fits, identify the missing feature before customizing. Keep private inputs and generated builds local unless distribution is requested.

## Build a character

Isolate the subject. Identify silhouette, feet, moving parts and occlusions. Choose biped, quadruped, winged or custom from the pose. Use a new folder per character. For a smoke test run these commands from examples/character-pipeline with Node 22, FFmpeg and graphical Godot 4.4.1 available.

```sh
npm ci --ignore-scripts
node samples.mjs
node cli.mjs init local/biped.png biped local/guard 72
node cli.mjs all local/guard
```

For user art replace the input, preset and destination. Inspect front.png and edit character.json before export. Use layers/ for hidden surfaces, side/ for thickness and back.png for rear color. Derive pivots and timing from this character. Use art/ for replacement poses. Re-run all after edits. For just the model use build in place of all.

Unless the user narrows the output, compare sprites/index.json and the three atlas scales, hd/ action GIFs, stack/turn.gif, views.png and character.glb. The turntable displays static slices. The GLB carries animation. Inspect contacts, clipping, silhouette and loop seams. Mark inferred anatomy and missing views.

## Make camera changes playable

Determine whether world positions must stay fixed or combat rules should change. Preserve health, XP, kills, time and cooldowns across switches.

- Side lane. Constrain input, dash, spawns, collision and knockback to the same line. Convert ground warnings to readable intervals.
- HD-2D. Anchor upright sprites at the feet in perspective geometry. Walk past rails and lamps to check parallax and occlusion.
- Top-down. Use an orthographic map. Bake tilted overhead sprites when vertical views hide identifying features. Sample animation times separately from facing directions. Use one aim vector for pose, slash and hit test.
- 3D. Use animated meshes with independent skeletons. Check rear and side views in crowds.

When entering a lane, keep enemy identity and space enemies on each side. Explain any repositioning. Test a diagonal dash, a target above the player, switching during a warning, pause and restart. Show actual runtime images when possible. Report checks run and gaps. GameBox includes the arena case study and screenshots. A playable game requires implementing the loop in the target project.
