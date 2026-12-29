# How GameBox connects the open-source tools

[Home](../README.md) · [简体中文](toolchain.zh-CN.md) · [Asset handoff](model-handoff.md)

## Default for pixel scenes

[Shared scene rehearsal](../examples/pixel-scene/ensemble.md) loads multiple actors into one Godot stack world. Keep per-actor timing, aligned slot layers and grip metadata. Validate equipment changes and independent one-shots, then inspect captures. The bundled pair reuses one atlas. Supply project assets for full integration.

[Scene QA](../examples/pixel-scene/quality.md) takes a scene and an independent style lock. Python and Pillow produce a hashed inventory and pose sheet. Run Godot separately for playback. The workflow adapts ideas from [awesome-gamedev-agent-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) with local checks for GameBox atlases and stack maps. No upstream skill installation is required.

Follow the [integration guide and CLI examples](../examples/pixel-scene/tools.md) from `examples/pixel-scene`. Each branch can be updated independently.

| Source | What GameBox receives | What to check |
| --- | --- | --- |
| Native 2D hero art | Eight aligned columns, foot pivot and authored clips | Preserve the hero's palette and silhouette. Redraw hidden views and remove equipment from the base. |
| [SpriteKiln](https://github.com/LucasJRamos/spritekiln) NPCs | YAML → PNG and JSON → `assemble.py --npc` | Pillow reorders full cells. Keep millisecond timings, auxiliary maps and direction-specific event/socket tracks. Review overhangs and QA. |
| [Spiffy](https://github.com/JaySpiffy/GameAssetStudio) equipment | Independent slot textures and a Godot live rig | Use `check_gear.gd` on two named loadouts. Rig transforms require explicit alignment to a different sprite atlas. |
| [PixelFX](https://github.com/patch-gg/pixelfx) | Node.js renders PNG and metadata → `assemble.py --fx` | Verify pivot, FPS, direction, trigger and notices. Preview timing cannot confirm a gameplay hit. |

The viewer tests one actor configuration at a time. The Spiffy rig is checked separately. The tested paths need no image generation weights. ComfyUI was used only for transparent nearest-neighbor scaling. The historical standalone model workflows below have their own inputs.

The [pixel scene kit](../examples/pixel-scene/README.md) runs in Godot 4.4.1. GameBox packs aligned scenery PNG layers into sparse tiles with grid coordinates. Godot draws horizontal quads with nearest sampling. The artist supplies eight aligned strips of character poses. A separate packer joins them into a sprite sheet. Camera yaw selects the column while clip time selects the row. Optional Node.js voxel recipes supply scenery layers. The sprite sheet preserves neither a rig nor continuous viewing angles. Check mirrored equipment, thin edges and occlusion.

## Talus-3 terrain

Use [the Talus-3 workflow](../examples/talus-terrain/README.md) to sample the official checkpoint with a local upstream environment, or import an existing 64 × 64 NumPy heightfield offline with Python 3.11+. Mountain, wetland and volcano samples include the real rasters and ready-to-pack horizontal RGBA slices. The importer produces a GameBox recipe and the matching placement heights. Percentile clipping and layer quantization discard absolute model elevation. Run the existing scenery packer for the Godot world and atlas.

## Standalone models

For the original Qingping swordsman, use the [GameBox voxel Skill and MCP](../skills/gamebox-voxel/SKILL.md). Node.js samples profiles and tubes, pngjs stores layers and colors, glTF Transform writes the animated GLB and gltf-validator checks it. The Blockbench export is a static part editor. Godot adds the ink outlines and sword trail to the Jade preset. Custom designs supply their own hierarchy and clips.

[Sprite stacking](../skills/gamebox-voxel/USAGE.md#sprite-stacking) uses the same voxel data. Godot samples the color atlas and lossless part IDs, then attaches horizontal sprites to animated GLB nodes. Keep the complete stack project for this effect. The GLB alone displays the surface mesh.

Start with the general pipeline for a new character. **GameBox defines part masks, depth profiles, joints, weights and motion timing.** Six upstream projects handle execution, image I/O, serialization, validation and playback. PNG, JSON and GLB files connect the stages.

## Pixel design and effects in the swordsman study

The original art workflow used ImageGen for 25 key poses. A local Node.js script used [@napi-rs/canvas 1.2.1](https://github.com/Brooooooklyn/canvas) to remove the green background, align each foot pivot, sample a 5×5 grid per pixel and map to three palettes. The [32, 64 and 128 px comparison](../examples/character-pipeline/pixel-tiers.png) uses 12, 21 and 36 distinct opaque colors. The general exporter preserves source colors and accepts replacement frames in `art/`.

PixelFx supplied two pre-rendered sheets. Canvas code added live ink droplets in the original demo. The [Godot preview](../examples/character-pipeline/attack-fx.gif) uses [two timed layers](../examples/character-pipeline/effects.example.json). At 30 FPS the slash starts at frame 3 and simulated contact at frame 12. The stage reads the validated events from the sprite index. In a game, trigger sparks on actual contact. Neither the art generator nor the sheet library is a required runtime dependency. See the [setup and credits](../examples/character-pipeline/three-forms.md#分开制作刀光命中与实时粒子).

## General character pipeline

```mermaid
flowchart TD
  I["Reference image"] --> F["FFmpeg + pngjs"]
  F --> S["front.png + character.json"]
  S --> G["GameBox: parts, volume, joints, weights, clips"]
  G --> T["glTF Transform"]
  T --> V["Khronos glTF Validator"]
  V --> B["character.glb + report.json"]
  B --> C["Godot: capture.gd"]
  C --> P["Views, motion frames, transparent frames"]
  P --> A["forms.mjs + pngjs"]
  A --> D["Sprite sheets + index.json"]
  D --> H["Godot: stage.gd"]
  G --> L["slices.png"]
  L --> H
  B -->|report.json| H
  H --> E["FFmpeg"]
  P --> E
  D --> E
  E --> O["Views, sprite GIFs, HD-2D previews, stack turntable"]
```

| Upstream project | Integration | Responsibility |
| --- | --- | --- |
| [Node.js] 22 | [cli.mjs](../examples/character-pipeline/cli.mjs) | Runs the JS modules and launches FFmpeg and Godot as child processes |
| [FFmpeg] 9.0.2 in this test | External executable | Pipes a scaled first frame to Node as RGBA PNG. Assembles views and GIFs. Its companion ffprobe checks duration and frame counts |
| [pngjs] 7.0.0 | npm library | Decodes source pixels and encodes masks, palette, slices and atlases |
| [glTF Transform] 4.5.1 | core and extensions packages | [model.mjs](../examples/character-pipeline/model.mjs) supplies geometry, joints, weights and tracks. Document organizes them, KHR_materials_unlit preserves palette colors and NodeIO serializes the GLB |
| Khronos [glTF Validator] 2.0.0-dev.3.10 | gltf-validator npm package | Checks bytes in memory. GameBox requires zero errors and warnings before writing this build’s GLB and report |
| [Godot] 4.4.1 | External engine | [capture.gd](../examples/character-pipeline/viewer/capture.gd) loads the exported GLB and seeks its animations. [stage.gd](../examples/character-pipeline/viewer/stage.gd) renders the sprite stage and slice turntable |

From the repository root, install the npm packages and run this sample. Have Node, FFmpeg and a graphical Godot installation available. Set `GODOT_BIN` to the executable if needed.

```sh
cd examples/character-pipeline
npm ci --ignore-scripts
node samples.mjs
node cli.mjs init local/biped.png biped local/guard 72
node cli.mjs all local/guard
```

- **init** writes `front.png` and `character.json` in a fresh folder. Adjust the silhouette, masks, pivots and poses before export.
- **build** takes those inputs plus optional layer, side and back guides. It writes part images, `slices.png`, `character.glb` and `report.json`. With inputs ready, this stage needs only Node and its npm dependencies.
- **preview** reads an existing GLB and matching report to render eight views and animation previews. Rebuild after changing the model.
- **all** builds and previews, adding transparent capture, three sprite resolutions, HD-2D playback and a turntable. Skip init when iterating on the same folder.

**Trace one action.** The GLB holds the attack animation. The report holds clip names, frame counts, rates and loop flags. Godot samples `attack` into `transparent/attack0000.png` and subsequent frames. [forms.mjs](../examples/character-pipeline/forms.mjs) prefers matching overrides in `art/`, produces three atlases including `sprites/attack-128.png`, and records pivots in `sprites/index.json`. The stage reads the highest tier and FFmpeg encodes `hd/attack.gif`. Frame overrides affect sprites and stage playback. Modify `character.json` to change the rigged animation.

The turntable uses `slices.png` and grid dimensions from the report to display static volume. Deliver the skinned GLB for free-angle animation. Check material extension support, scale, axes and joint motion in the target engine.

## Separate paths in the winged example

Run these commands inside [examples/winged-flight](../examples/winged-flight/README.md). The scripts expect the example’s part names and topology. Its static master comes from custom cross sections.

```mermaid
flowchart TD
  M["model.cjs + verify.cjs"] --> S["Charizard-Y.glb"]
  S --> R["rig.cjs + Three.js + keys.json"]
  R --> Y["Y.glb / Flight"]
  Y --> C["check.cjs + Khronos glTF Validator"]
  C --> G["godot/Y.glb"]
  S -->|copy| B["base.glb + fitted.pipe"]
  B --> X["Bob CLI"]
  X --> F["fitted.glb"]
  F --> U["restore.cjs"]
  B -->|base.glb| U
  U --> Z["fittedUV.glb / clip"]
  Z --> Q["check.cjs --bob"]
  S --> W["sculta.mjs / WASM"]
  W --> P["sculta.glb + sculta-report.json"]
```

- **Reference fit with [Three.js] 0.188.0.** Run `npm ci --ignore-scripts` and `npm run build`. [build.cjs](../examples/winged-flight/build.cjs) builds and verifies the volume. [rig.cjs](../examples/winged-flight/rig.cjs) combines keys.json with Three.js vector, quaternion and matrix math. GameBox writes the skin and animation itself. [check.cjs](../examples/winged-flight/check.cjs) verifies the file, joints and clips before the build copies the 92-joint Flight model to Godot.
- **Quick rig with [Bob] 1.3.1.** Install the CLI separately and follow the [rigging commands](../examples/winged-flight/README.md#快速绑定). The [pipe script](../examples/winged-flight/fitted.pipe) maps Y-up to Z-up and drives a bird rig. This export lost the palette. [restore.cjs](../examples/winged-flight/restore.cjs) matches parts and rest triangles to transfer rig data onto the original UV mesh. Run `npm test -- --bob` to check the 32-joint clip. Rebind after topology changes.
- **Static round trip with [Sculta] 0.5.1.** Installed with the flight packages. Only `node sculta.mjs` runs the [WASM session](../examples/winged-flight/sculta.mjs). The test retained 15 meshes and one image. Geometry validation returned `false`. Relaxed loading allowed inspection to continue. Keep this copy separate from the animated master.
- **Comparison only.** [Agent3D] 0.4.6 previously retained parts but lost the texture. Neither build calls it. The general pipeline also runs without Three.js, Bob or Sculta.

## Provenance and verification

The [general lockfile](../examples/character-pipeline/package-lock.json) records MIT for pngjs and glTF Transform and Apache-2.0 for the validator. Its indirect dependencies include property-graph and ktx-parse. The [flight lockfile](../examples/winged-flight/package-lock.json) records MIT for Three.js and GPL-3.0-or-later for sculta-3d. Check the relevant upstream notices for [Node.js](https://github.com/nodejs/node/blob/main/LICENSE), [FFmpeg builds](https://ffmpeg.org/legal.html), [Godot](https://godotengine.org/license/) and [Bob](https://github.com/Bndrwe/bob). [PixelFx](2d-particles.md) supplies optional effect sheets via effects.json. Track asset permissions separately.

A clean run with Node 22.23.1, FFmpeg 9.0.2 and Godot 4.4.1 produced six joints, six clips and eight views for the robot. ffprobe measured 80 frames over four seconds for its turntable. The fitted and Bob flight files passed the example checks. The Sculta geometry result above remains unresolved. These counts belong to the samples.

The installed sculta-3d 0.5.1 package names [wrong-nebula/sculta](https://github.com/wrong-nebula/sculta) in its repository field. The original shortlist also referenced [devutilities/sculta-3d](https://github.com/devutilities/sculta-3d). Use the locked npm release to reproduce the run.

[Node.js]: https://github.com/nodejs/node
[FFmpeg]: https://github.com/FFmpeg/FFmpeg
[pngjs]: https://github.com/pngjs/pngjs
[glTF Transform]: https://github.com/donmccurdy/glTF-Transform
[glTF Validator]: https://github.com/KhronosGroup/glTF-Validator
[Godot]: https://github.com/godotengine/godot
[Three.js]: https://github.com/mrdoob/three
[Bob]: https://github.com/Bndrwe/bob/releases/tag/v1.3.1
[Sculta]: https://www.npmjs.com/package/sculta-3d/v/0.5.1
[Agent3D]: https://github.com/Osaka-Research/agent3d/tree/724f21fc4a25279a36cd7b813d7aea7e1baa83f3
