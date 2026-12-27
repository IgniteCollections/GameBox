# GameBox

**English** · [简体中文](README.zh-CN.md)　|　[AI Skill](skills/gamebox/SKILL.md) · [Character pipeline](examples/character-pipeline/README.md) · [Arena case study](docs/arena/README.md)

**GameBox is a game development toolkit for artists, programmers and AI agents.** Start with one character image, export animated pixel sprites and a rigged voxel model, then check how the same character reads in different combat views.

![Arena screenshots, clockwise from top left: side-scrolling lane, HD-2D, 3D and top-down sprites](docs/arena/views.png)

**One encounter, four views.** The [arena write-up](docs/arena/README.md) shows how a side lane changes movement, how foreground objects create depth in HD-2D, and how to bake overhead frames that preserve a robot’s face. The repository includes the design notes and screenshots. The playable arena build is separate.

## Choose a starting point

| I want to | Start here |
| --- | --- |
| Turn an image into a character | [CLI, presets and rig settings](examples/character-pipeline/README.md) · [Ink swordsman workflow](examples/character-pipeline/three-forms.md) |
| Find a ready-made asset | [2D UI](docs/2d-ui.md) · [Sprites and rigs](docs/2d-characters.md) · [PixelFx](docs/2d-particles.md) · [3D](docs/3d.md) |
| Match a flight reference | [Wing joints, timing and membrane motion](examples/winged-flight/README.md) |
| Check what actually ran | [Godot and Ren’Py import tests](checks/README.md) · [2D index](docs/2d.md) |
| Improve game feel and performance | [Input buffering, fixed steps and pooling](#gameplay-patterns) |

Both READMEs cover setup and usage. The detailed case studies and asset guides are primarily in Chinese.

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

> $gamebox Build a side-view and a top-down encounter with the same hero. Keep health and cooldowns across switches. Test attacking an enemy directly above the hero.

**For other assistants**, share the [raw skill file](https://raw.githubusercontent.com/IgniteCollections/GameBox/main/skills/gamebox/SKILL.md) or attach it to the conversation. Ask the assistant to follow the relevant recipe. The skill supplies instructions. Running the exporters also requires the checkout and tools below.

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

## Gameplay patterns

| Symptom | Change | Test |
| --- | --- | --- |
| A jump pressed just before landing disappears | Buffer a press for 100 ms. Consume it once when grounded. Ignore key repeats. | Press 50 ms and 150 ms before landing. Only the first should jump. |
| Movement changes with frame rate | Use the engine's physics callback or accumulate time in 1/60 s steps. | At 6 m/s, 60 simulation steps should travel 6 m at 30, 60 and 120 render FPS. |
| Frequent projectile creation causes spikes | Profile first. Reuse inactive instances and reset timers, collisions and previous hits. | Reuse a projectile against the same target and recycle it twice. The pool should gain one entry. |

[See the full pseudocode in Chinese](README.zh-CN.md#按问题查找). A cap on catch-up steps limits work during a stall but can discard elapsed time. Account for that trade-off in synchronized simulations.

## Contributing and rights

Use [Issues](https://github.com/IgniteCollections/GameBox/issues) to describe a concrete problem. For a pull request include a minimal example, tested versions, verification steps and known limitations. Link the new material from both indexes.

Third-party assets have their own terms. Check attribution, modification and redistribution rights before publishing. No repository-wide open-source license has been selected. Public access alone does not grant a license to reuse code or assets.
