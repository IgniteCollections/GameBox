# GameBox

**English** · [简体中文](README.zh-CN.md)　|　[Character pipeline](examples/character-pipeline/README.md) · [Asset handoff](docs/model-handoff.md) · [AI Skill](skills/gamebox/SKILL.md)

**GameBox takes a character from a design brief or reference image to a model you can import, animate and test in a game engine.** The current tools focus on pixel art, layered voxel models and rigged GLB exports. The guides cover the decisions that still need an artist’s eye.

## Core pixel scene workflow

[Repair sprites and test multiple actors together](examples/pixel-scene/ensemble.md) · Check grip, foot placement, equipment swaps and effect timing in Godot.

[Route a brief, lock the art direction and audit a scene](examples/pixel-scene/quality.md) · Includes a manifest, pose sheet and Qingping validation run.

**[Native 2D heroes · SpriteKiln NPCs · Spiffy equipment · PixelFX effects](examples/pixel-scene/tools.md)**. Keep the hero's original pixels. Render NPCs in eight directions, verify swappable gear in a live rig and time separate effects against each action.

[Stack the scenery and animate the character in eight directions](examples/pixel-scene/README.md). Horizontal PNG slices give buildings, trees and terrain depth. The actor uses a separate 2D pixel sheet. Turning the camera changes the direction column while the action keeps playing.

![Qixia scene assembled and separated into horizontal layers](examples/pixel-scene/preview.png)

## Standalone character models

![Ink swordsman from the front, sides, back and above, with an exploded layer view](examples/character-pipeline/swordsman-views.png)

[The ink swordsman](examples/character-pipeline/three-forms.md) is a hand-refined example. Compare the sword grip, hair and robe from different angles. The final panel separates the horizontal slices. The command below builds a simpler robot to demonstrate the repeatable steps.

## From design to delivery

| Stage | What to produce | Guide |
| --- | --- | --- |
| 1. Define the design | Intended camera, on-screen size, silhouette, material colors and required poses | [Design brief](docs/model-handoff.md) |
| 2. Resolve the shape | Aligned front, side and rear references. Mark inferred details and hidden surfaces | [Views and part masks](examples/character-pipeline/README.md) |
| 3. Build the model | Part volumes, horizontal slices, palette and visible mesh surfaces | [Layered modeling](examples/character-pipeline/three-forms.md) |
| 4. Rig and animate | Joint hierarchy, pivots, weights, attachment points and action clips | [Wing motion study](examples/winged-flight/README.md) |
| 5. Export and verify | Editable inputs, animated GLB, sprite atlases and an engine check at the intended scale | [Handoff checklist](docs/model-handoff.md) |

## How the open-source tools fit together

**[Integration diagrams, upstream links and tested versions](docs/toolchain.md)** · [中文工具链说明](docs/toolchain.zh-CN.md)

**[Build an animated sprite stack](skills/gamebox-voxel/USAGE.md#sprite-stacking)** · Rebuild the swordsman or supply your own design via CLI or MCP. Inspect individual PNG slices, animated parts and the original mesh in Godot.

![Assembled swordsman, separated layers and side view](skills/gamebox-voxel/assets/stack-preview.png)

| Workflow | What each project contributes |
| --- | --- |
| [Pixel design](examples/character-pipeline/three-forms.md#从设计稿到像素关键帧) | The swordsman study used ImageGen for poses and Node.js with @napi-rs/canvas for background removal, foot alignment and separate palettes at 32, 64 and 128 px. |
| New character | Node.js runs GameBox. FFmpeg and pngjs prepare pixels. GameBox builds the volume, joints and motion. glTF Transform writes the GLB and Khronos glTF Validator checks it. |
| Playback and sprites | Godot samples the exported animation. pngjs packs transparent frames into atlases. Godot renders the HD-2D stage and FFmpeg encodes the previews. |
| [Effects and particles](examples/character-pipeline/three-forms.md#分开制作刀光命中与实时粒子) | PixelFx supplied slash and impact sheets. The original demo added scripted ink droplets. The [Godot example](examples/character-pipeline/effects.example.json) schedules two independent sheets. |
| Wing motion study | Three.js supplies rig math. Bob offers a separate quick rig. Sculta checks a static copy. Agent3D was evaluated only. |

## Run the character sample

Tested with Node.js 22, FFmpeg on PATH and Godot 4.4.1 with a graphical display. Set `GODOT_BIN` to the executable if `godot` is unavailable or points to a Windows wrapper. Skip the first line if already cloned.

```sh
git clone https://github.com/IgniteCollections/GameBox.git
cd GameBox/examples/character-pipeline
npm ci --ignore-scripts
node samples.mjs
node cli.mjs init local/biped.png biped local/guard 72
node cli.mjs all local/guard
npm test
```

Open the following files under `local/guard/`.

| Output | What to inspect |
| --- | --- |
| `sprites/index.json` · `sprites/attack.gif` | 32, 64 and 128 pixels per world unit, pivots and frame timing |
| `hd/attack.gif` | Pixel sprite on a 3D stage with moving camera |
| `stack/turn.gif` · `views.png` | Static horizontal slices and eight model views |
| `character.glb` | Skinned model with animation clips |

For your own art, replace the image, choose `biped`, `quadruped`, `winged` or `custom`, and initialize a new directory. Check `front.png` and adjust `character.json` before rerunning `all`. A single image leaves depth, hidden anatomy and back colors uncertain. Model-only export uses `node cli.mjs build local/guard` and skips Godot.

## Give an AI agent the workflow

**With a skills directory**, copy the entire [skills/gamebox](skills/gamebox) folder into it. Keep the path ending in `gamebox/SKILL.md`. For example, from a clone on PowerShell, use the following command for a new Codex installation.

```powershell
$root = if ($env:CODEX_HOME) { $env:CODEX_HOME } else { Join-Path $HOME '.codex' }
$skills = Join-Path $root 'skills'
New-Item -ItemType Directory -Force -Path $skills | Out-Null
$dest = Join-Path $skills 'gamebox'
if (Test-Path $dest) { throw 'gamebox already exists' }
Copy-Item -LiteralPath ./skills/gamebox -Destination $dest -Recurse
```

Try this prompt in a new session.

> $gamebox Turn this concept into a rigged voxel character for Godot. Check the side and back views, animate idle and walk, then deliver the editable inputs, GLB and playback evidence. Flag assumptions about hidden geometry.

**For other assistants**, share the [raw skill file](https://raw.githubusercontent.com/IgniteCollections/GameBox/main/skills/gamebox/SKILL.md) or attach it to the conversation. Ask the assistant to follow the relevant recipe. The skill supplies instructions. Running the exporters also requires the checkout and tools listed above.

## Supporting references

- [Character assets](docs/2d-characters.md) · [3D tools](docs/3d.md) · [HD-2D and overhead readability](docs/arena/README.md)
- [2D resources](docs/2d.md) · [Interface kits](docs/2d-ui.md) · [Effects](docs/2d-particles.md) · [Integration checks](checks/README.md) · [Gameplay appendix](docs/gameplay.md)

Both READMEs cover setup and usage. Detailed production notes are primarily in Chinese.

## Contributing and rights

Use [Issues](https://github.com/IgniteCollections/GameBox/issues) to describe a concrete problem. For a pull request include a minimal example, tested versions, verification steps and known limitations. Link the new material from both indexes.

Third-party assets have their own terms. Check attribution, modification and redistribution rights before publishing. No repository-wide open-source license has been selected. Public access alone does not grant a license to reuse code or assets.
