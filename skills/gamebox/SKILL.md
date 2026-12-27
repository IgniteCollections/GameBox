---
name: gamebox
description: "Use GameBox to turn character concepts and reference images into game-ready models. Plan views, build layered voxels, rig, animate, export sprites or GLB, and verify asset handoff in an engine. 适用于角色设计、多视图拆件、像素叠层建模、绑定、动画与引擎验收。"
---

# GameBox

Answer in the user's language. Keep their engine, art direction, platform and requested scope. For selection requests give concrete options. For production deliver and test the requested result.

## Define the asset

Start from the intended camera, silhouette, scale, facing, required clips, attachments, target engine and known runtime budget. Use the user's constraints. Mark missing dimensions or budgets as assumptions or pending checks. For a text brief, establish a silhouette and color design before modeling. For a reference, separate observed details from inferred depth and hidden surfaces.

Keep the work focused on the model and its editable sources. Use a minimal viewer or import scene for validation. Only add gameplay when requested.

## Find a recipe

Paths below start at the GameBox repository root. Use an existing checkout when available. If this skill was copied elsewhere, the instructions here work independently for design. For details append the recipe path to [the public source](https://github.com/IgniteCollections/GameBox/blob/main/). To run the tools, use a fresh checkout of https://github.com/IgniteCollections/GameBox.git if needed. Keep sample inputs separate from user projects. Read only the relevant recipe.

| Request | Recipe |
| --- | --- |
| Model brief and handoff | docs/model-handoff.md |
| Sprite stacking, individual PNG layers, Godot slice viewer, Qingping swordsman, profile/tube designs or local voxel MCP | skills/gamebox-voxel/SKILL.md |
| Open-source dependencies, file flow, optional rigging and validation | docs/toolchain.md or docs/toolchain.zh-CN.md |
| Sprite sheets, cutouts, rigging | docs/2d-characters.md |
| Pixel design, pose sheets, per-tier palettes and timed FX | examples/character-pipeline/three-forms.md and examples/character-pipeline/effects.example.json |
| Combat effects and timing | docs/2d-particles.md |
| 3D models, rigs or effects | docs/3d.md |
| Character from one image | examples/character-pipeline/README.md and examples/character-pipeline/three-forms.md |
| Wing and membrane motion | examples/winged-flight/README.md |
| Readability across side, HD-2D, overhead and 3D cameras | docs/arena/README.md |
| Existing import and playback tests | checks/README.md |

## Choose and adapt assets

For pixel design, test the smallest silhouette and widest pose first. Keep the same foot baseline, handedness and equipment across poses. Sample each tier from the source and protect signature colors. The general packer preserves source colors. Separate the character, baked slash, impact sheet and any runtime particles. A preview event can simulate contact, but actual hits need runtime confirmation.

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

## Validate and hand off

- Load the actual export in a clean target scene. Check measured height, axes, foot origin, materials, transparency, skeleton and clip names. Normalization uses the longest image edge, which may be a weapon or wingspan.
- Scrub joint extremes, planted feet, loops, attachments and root motion. Check silhouettes at the intended screen size. Tilt overhead sprite captures if vertical views hide unique features.
- Record engine version and actual results. Separate format validation, viewer playback, target-engine import and device performance. Leave missing tests explicit.
- Deliver editable source inputs, build instructions, runtime files, clip and scale notes, previews, rights and remaining work. Use the handoff checklist in docs/model-handoff.md.
