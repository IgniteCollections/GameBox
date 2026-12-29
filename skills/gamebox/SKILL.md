---
name: gamebox
description: "GameBox builds Talus-3 heightfields into sprite stacking terrain and makes scenery, native 2D pixel heroes, SpriteKiln NPCs, Spiffy equipment and PixelFX effects. Use for style locks, asset manifests, sprite fixes and shared scene tests. 像素场景、八方向动画、分层换装、特效、角色建模、风格锁定、资产清单、脚底校准、同场景联调和引擎验收。"
---

# GameBox

Answer in the user's language. Keep their engine, art direction, platform and requested scope. For selection requests give concrete options. For production deliver and test the requested result.

## Route and verify · 分流与验收

1. Identify the requested deliverables and project engine/version first. For a short positive brief, run `python skills/gamebox/scripts/route.py --brief "…"` from the checkout for candidate recipes. Interpret negation, exclusions, explicit tool choices and ambiguous requests yourself. Use the table below for missing routes. A rotating courtyard calls for stack + hero. A standalone voxel figurine calls for gamebox-voxel. Combine branches for mixed requests.
2. For pixel scene production follow [quality.md](../../examples/pixel-scene/quality.md). Before scaling up, set a project-specific style lock and compare representative assets at play size. Keep separate actor profiles with a shared camera and world scale. Preserve source, license and edits per role.
3. Run `audit.py` against each scene and its lock. Stop on errors. Review warnings on poses.png, run the Godot checks and inspect captures. Deliver manifest.json and record visual, runtime and untested cases separately. Never infer licensing or visual approval from technical success.
4. When routing changes, run `python skills/gamebox/scripts/route.py --eval` and review the prompts in `routes.json` against the skill instructions independently. The CLI tests deterministic hints only.

## Core pixel scene workflow · 核心像素场景制作方法

For pixel scenes, miniature worlds and orbiting pixel cameras, default to **Sprite Stacking for scenery and independent eight-direction 2D pixel animation for actors**. Follow `examples/pixel-scene/README.md`. Respect explicit alternatives. The standalone character and GLB recipes below apply to separate asset requests.

### Default asset routing · 主角、NPC、装备与特效

Read `examples/pixel-scene/tools.md` for the requested branches. Use only the dependencies they need. The four responsibilities can run in parallel as separate asset streams.

| Asset | Default production and handoff |
| --- | --- |
| 主角 · Hero | Preserve native 2D pixels and authored timing. Align eight directional strips by foot pivot. Keep a weapon-free base for swappable items. Never silently replace the hero with an NPC render. |
| NPC | Use SpriteKiln YAML, explicit eight directions and per-frame sockets. Validate, render, inspect QA and import the atlas JSON via `assemble.py --npc`. Keep timings, events, normal and emissive maps. A reference image guides the spec. It cannot supply unseen poses by itself. |
| 装备 · Equipment | Use Spiffy Asset Studio slots for heroes or NPCs. Keep independent transparent parts, pivots and facing-specific draw order. Export the live rig and verify A → B → A with `check_gear.gd`. Baking two SpriteKiln kits produces two renders. Runtime swapping needs a live slot or an engine attachment using the correct sockets. |
| 特效 · Effects | Search patch-gg/pixelfx, render the effect alone with `--sheet`, run its check, keep PNG, JSON and notices. Bind by clip, time and pivot using `assemble.py --fx`. Use actual collision events for impacts. |

Inspect a close-up of each branch in the same stacked environment. Record repeated directions, clipping, duplicate weapons, inferred art and untested runtime behavior. Keep the Spiffy rig test separate from atlas playback. Neural generation and ComfyUI are optional.

1. Build terrain, architecture, bridges and vegetation as transparent horizontal PNG slices per object. Keep a shared X/Z origin, signed heights, scale and empty gaps. Pack and render real layers. Verify with an exploded view. A pixel filter over an intact mesh cannot demonstrate stacking.
2. Reuse supplied pixel art first. Draw missing poses in the same palette and proportions. Keep the character independent of the environment mesh. Every action uses the same eight columns in screen order **正面、右前、右侧、右后、背面、左后、左侧、左前** (front through right to back, then through left). Preserve foot pivots and equipment handedness. Disclose inferred or mirrored poses.
3. Animate one timeline per clip. Use actor heading minus camera yaw to select the nearest 45° column. Change only the column when turning. Keep pose, event timing and world position. Keep the sprite facing the camera with depth testing and nearest sampling.
4. Run the viewer check and capture. Test 22.5° boundaries and wraparound, compare all eight views of the same pose, then orbit during movement and attacks. Check ground contact, occlusion and single-shot endings. Deliver the slices or packed tiles with origins, sprite atlas, clip metadata, editable sources and previews. Report untested cases.

### Repair and rehearse · 修复与同场景联调

For edge clipping, drifting feet, hand swaps, interrupted FX or multiple actors together, use [ensemble.md](../../examples/pixel-scene/ensemble.md).

- Recover clipped poses from uncropped art. Measure contact on grounded frames. Apply one offset per direction across all maps and adjust relative sockets for the pivot delta. Recheck every actor against its own lock.
- Keep equipment off the base. Preserve anatomical handedness and bake hand/body occlusion into each aligned slot layer. Verify A → B → A in the shared scene after checking the independent rig.
- Run `viewer/ensemble.gd` with the project's plan. Use one world and camera, independent action clocks and complete one-shot lifetimes. Inspect actual captures for grip, contact, foreground and FX occlusion. Record expected and observed actors, slots, transitions, effect triggers and shots. The bundled pair tests two instances only. Never treat that as verification of project NPCs, gear, effects or collision.

## Define the asset

Start from the intended camera, silhouette, scale, facing, required clips, attachments, target engine and known runtime budget. Use the user's constraints. Mark missing dimensions or budgets as assumptions or pending checks. For a text brief, establish a silhouette and color design before modeling. For a reference, separate observed details from inferred depth and hidden surfaces.

Keep the work focused on the model and its editable sources. Use a minimal viewer or import scene for validation. Only add gameplay when requested.

## Find a recipe

Paths below start at the GameBox repository root. Use an existing checkout when available. If this skill was copied elsewhere, the instructions here work independently for design. For details append the recipe path to [the public source](https://github.com/IgniteCollections/GameBox/blob/main/). To run the tools, use a fresh checkout of https://github.com/IgniteCollections/GameBox.git if needed. Keep sample inputs separate from user projects. Read only the relevant recipe.

| Request | Recipe |
| --- | --- |
| Model brief and handoff | docs/model-handoff.md |
| Talus-3 sampling, offline heightfield import and terrain slices · Talus3 地形高度图 | examples/talus-terrain/README.md |
| Pixel scenes, sprite stacking environments, eight-way 2D actors | examples/pixel-scene/README.md |
| Native hero, SpriteKiln NPC, Spiffy slots, PixelFX integration | examples/pixel-scene/tools.md |
| Sprite repair, multi-actor rehearsal and shared scene checks | examples/pixel-scene/ensemble.md |
| Standalone voxel assets, individual PNG layers, original volumetric Qingping swordsman or local voxel MCP | skills/gamebox-voxel/SKILL.md |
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

Prefer a compatible local asset or a finished pack with an author download, preview, format and compatible terms. Check [PixelFX](https://github.com/patch-gg/pixelfx) for pixel slashes or impacts. Record the author, license, edits and actual import or playback status. Trigger a slash on swing and an impact on confirmed contact. If no pack fits, identify the missing feature before customizing. Keep private inputs and generated builds local unless distribution is requested.

## Build a standalone character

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
