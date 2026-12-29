# GameBox 怎样把开源工具接成模型制作流程

[中文首页](../README.zh-CN.md) · [English](toolchain.md) · [模型交付清单](model-handoff.md)

## 像素场景默认路线

[同场景联调](../examples/pixel-scene/ensemble.md)让多个演员共用一个 Godot 叠层世界。保留各自动作时间轴、对齐的装备层和挂点，验证回切和独立播放的单次特效，再看截图。自带双人样例复用一张图集，完整联调用项目自己的资产。

[场景质检](../examples/pixel-scene/quality.md)读取场景和独立风格配置，用 Python 和 Pillow 输出带文件摘要的资产清单及姿势总图。播放另用 Godot 验证。流程借鉴 [awesome-gamedev-agent-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) 的方法，由本仓库针对八向图集和叠层地图实现，无需安装上游技能。

从 `examples/pixel-scene` 运行[接入示例](../examples/pixel-scene/tools.md)。四条制作路线可独立更新。

| 来源 | 交给 GameBox 的数据 | 验收重点 |
| --- | --- | --- |
| 主角原生 2D 像素图 | 八列对齐图集、脚底锚点、原始动作 | 保留色板和轮廓，补画遮挡面，移除底图上的可换装备 |
| [SpriteKiln](https://github.com/LucasJRamos/spritekiln) NPC | YAML → PNG 和 JSON → `assemble.py --npc` | Pillow 逐格重排，保留毫秒时长、辅助贴图和各方向事件挂点，检查出界与 QA |
| [Spiffy](https://github.com/JaySpiffy/GameAssetStudio) 装备 | 独立槽位贴图和 Godot 可操作骨架 | 用 `check_gear.gd` 回切两套装备，跨图集需另外对齐挂点 |
| [PixelFX](https://github.com/patch-gg/pixelfx) | Node.js 生成 PNG 和元数据 → `assemble.py --fx` | 检查锚点、帧率、方向、触发时机与许可，实机命中需碰撞确认 |

查看器每次验证一个角色配置，Spiffy 骨架单独验收。已验证的路线无需生成模型权重，ComfyUI 只验证了透明图最近邻缩放。下文保留独立模型的制作方法。

[像素场景工具](../examples/pixel-scene/README.md)使用 Godot 4.4.1。GameBox 将环境的水平透明切片打包成带网格坐标的非空图块，Godot 用最近邻采样逐层绘制。人物由美术提供八列对齐的姿势，独立打包成 2D 像素图集。相机相对角选择列，动作时间选择行。可选用 Node.js 体素工具生成环境切片。图集不携带可编辑骨架，方向按 45° 切换，需检查镜像持物、薄边和遮挡。

## Talus-3 地形

用 [Talus-3 流程](../examples/talus-terrain/README.md)在本地上游环境调用官方权重采样，或用 Python 3.11+ 离线导入 64 × 64 NumPy 高度图。山地、湿地和火山各附真实栅格及可打包的水平 RGBA 切片。导入生成 GameBox 配方和与切片一致的放置高度。分位裁剪与层量化会丢失模型绝对高程。使用现有环境打包器生成 Godot 世界与图集。

## 单独制作模型

复现最早的青萍剑仙可用 [GameBox 体素 Skill 和 MCP](../skills/gamebox-voxel/SKILL.md)。Node.js 采样截面与变径曲线，pngjs 保存分层图和贴图，glTF Transform 写入带动作的 GLB，gltf-validator 检查格式。Blockbench 工程用于静态拆件编辑。剑仙预设由 Godot 追加水墨描边和剑光。自定义模型可独立指定层级和动作。

[逐层像素堆叠](../skills/gamebox-voxel/USAGE.md#sprite-stacking)复用同一份体素数据。Godot 读取颜色图集和无损部件编号，将水平切片挂到 GLB 动画节点。交付叠层效果要保留完整 stack 工程，单独打开 GLB 只显示表面网格。

**做新角色，从通用流程开始。** 六个开源项目分别承担脚本运行、图像处理、模型写入、文件校验和引擎预览。GameBox 负责决定像素属于哪个部件、每层有多厚、关节如何连接、动作如何采样。工具之间传递 PNG、JSON 和 GLB，换角色主要改输入和配置。

## 剑仙案例的像素设计与粒子特效

通用导出器之外，剑仙原例还有两条美术制作流程。ImageGen 是生成式绘图工具，PixelFx 是素材来源，两者都无需随通用脚本安装。

- **设计稿 → 像素图集。** ImageGen 生成 25 个姿势，本地 Node.js 脚本通过 [@napi-rs/canvas 1.2.1](https://github.com/Brooooooklyn/canvas) 读像素、去绿底、统一脚底锚点、按三套色板量化。查看[三档实图和设计要求](../examples/character-pipeline/three-forms.md#从设计稿到像素关键帧)。通用脚本用 pngjs 保留源色，精修帧可放入 `art/`。
- **素材与实时粒子 → 动作预览。** PixelFx 刀光、火花图集重新着色，剑仙演示用 Canvas 脚本额外绘制墨滴与水波。通用 [forms.mjs](../examples/character-pipeline/forms.mjs) 检查特效配置和 PNG 网格并写入图集索引，[stage.gd](../examples/character-pipeline/viewer/stage.gd) 按动作时间播放。参见[双特效预览与接入步骤](../examples/character-pipeline/three-forms.md#分开制作刀光命中与实时粒子)。

## 1. 通用角色流程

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

| 上游项目与版本 | 接入方式 | 如何配合 GameBox |
| --- | --- | --- |
| [Node.js] 22 | 运行 [cli.mjs](../examples/character-pipeline/cli.mjs) | 在进程内调用 npm 库，用 `execFileSync` 调用 FFmpeg 和 Godot，按角色目录组织中间文件 |
| [FFmpeg]，本次实测 9.0.2 | 外部命令 | 输入端读取首帧、缩放并通过管道输出 RGBA PNG。输出端拼八视图、拆图集、按帧率合成 GIF。同项目的 ffprobe 可核对帧数和时长 |
| [pngjs] 7.0.0 | npm 库 | 解码 PNG 像素供脚本分区，写出部件遮罩、调色板、切片和透明动作图集 |
| [glTF Transform] 4.5.1 | `@gltf-transform/core` 与 `extensions` | [model.mjs](../examples/character-pipeline/model.mjs) 生成顶点、权重和动作。Document 组织网格、骨架与片段，KHR_materials_unlit 保留像素配色，NodeIO 写出 GLB 字节 |
| Khronos [glTF Validator] 2.0.0-dev.3.10 | npm 包 `gltf-validator` | 在内存里调用 `validateBytes`。脚本要求错误和警告均为零，才写入本次的 `character.glb` 与 `report.json` |
| [Godot] 4.4.1 | 外部引擎与两段 GDScript | [capture.gd](../examples/character-pipeline/viewer/capture.gd) 用 GLTFDocument 加载实际导出文件并逐帧播放。[stage.gd](../examples/character-pipeline/viewer/stage.gd) 读取图集与切片，分别渲染 HD-2D 舞台和叠层转台 |

### 如何选择命令

从仓库根目录开始。先装 Node.js、FFmpeg 和有图形环境的 Godot。若终端找不到 Godot，将 `GODOT_BIN` 指向实际可执行文件。

```sh
cd examples/character-pipeline
npm ci --ignore-scripts
node samples.mjs
node cli.mjs init local/biped.png biped local/guard 72
node cli.mjs all local/guard
```

| 命令 | 读取 | 产出与下一步 |
| --- | --- | --- |
| `init` | 图片、体型、最长边像素数 | 新目录中的 `front.png` 和 `character.json`。先检查轮廓、部件分区、关节与动作，再构建 |
| `build` | 上述两份输入，可选分层、侧面和背面参考 | 输出分件、`slices.png`、GLB 与报告。已有输入时这一步只需 Node.js 与 npm 依赖 |
| `preview` | 上次构建的 GLB 和报告 | Godot 渲染视图和模型动作，FFmpeg 输出 `views.png` 与动作 GIF。修改模型配置后先重新构建 |
| `all` | 已初始化的角色目录 | 重做构建与预览，增加透明采样、三档精灵图集、HD-2D 动作与切片转台。重复运行时复用原目录，跳过初始化 |

**同一动作怎样复用？** 以 `attack` 为例，GLB 存关节动画，报告存帧数、帧率和循环标记。Godot 按名称取出片段，采样为 `transparent/attack0000.png` 等帧。[forms.mjs](../examples/character-pipeline/forms.mjs) 优先采用 `art/` 中同名手绘替换帧，写出 `sprites/attack-128.png` 等三档图集和 `sprites/index.json`。舞台读取最高档及脚底锚点，输出供 FFmpeg 合成 `hd/attack.gif` 的帧。改手绘帧会影响 2D 和 HD-2D，改三维动作需要回到 `character.json`。

转台另读 `slices.png` 与报告里的格子尺寸、层数。它只展示静态体积。需要从任意角度播放动作时，向引擎交付带蒙皮的 GLB。目标引擎还需检查材质扩展、尺寸、朝向、动作和挂点。

## 2. 飞行精修案例的并行路线

以下命令在 [examples/winged-flight](../examples/winged-flight/README.md) 内运行。该目录有独立依赖和角色专用参数。这里的静态母版来自手写截面脚本，不能把通用角色的 GLB 直接改名替换。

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

- **精修主线 · [Three.js] 0.188.0。** 执行 `npm ci --ignore-scripts` 和 `npm run build`。[build.cjs](../examples/winged-flight/build.cjs) 调用建模和体素检查，再由 [rig.cjs](../examples/winged-flight/rig.cjs) 读取 `keys.json`，借助 Three.js 做向量、四元数、矩阵运算。GameBox 自己写入蒙皮和动画。[check.cjs](../examples/winged-flight/check.cjs) 检查格式、关节数及片段，再复制到 Godot 项目。精修结果是 92 关节的 `Flight`。
- **快速预览 · [Bob] 1.3.1。** 另装 CLI，按[快速绑定步骤](../examples/winged-flight/README.md#快速绑定)复制母版为 `base.glb`。[fitted.pipe](../examples/winged-flight/fitted.pipe) 将 Y 向上坐标换为 Bob 的 Z 向上坐标并驱动鸟形骨架。本例输出丢失调色板，[restore.cjs](../examples/winged-flight/restore.cjs) 按部件名和静止三角形匹配，把权重和动作转回原 UV 网格。运行 `npm test -- --bob` 检查 32 关节的 `clip`。改拓扑后须重新绑定。
- **静态副本检查 · [Sculta] 0.5.1。** npm 包随飞行示例安装，只有单独运行 `node sculta.mjs` 才启动 WASM。[脚本](../examples/winged-flight/sculta.mjs) 经 `insertAsset → load_scene → exportSceneBytes` 写出副本与检查报告。复测保留 15 个网格和 1 张贴图，但 `geometry ok: false` 表明几何检查未通过。`strict:false` 只让诊断继续。保留原始母版，不用此副本覆盖动画文件。
- **仅做对照 · [Agent3D] 0.4.6。** [早期实测](../examples/winged-flight/README.md)中保留了分件，丢失原贴图。两个构建入口均未调用。通用角色流程也无需安装 Three.js、Bob 或 Sculta。

## 3. 如何核对来源和结果

- [通用锁文件](../examples/character-pipeline/package-lock.json)记录 pngjs 和 glTF Transform 的 MIT 许可、Validator 的 Apache-2.0 许可。property-graph 和 ktx-parse 是间接依赖。
- [飞行锁文件](../examples/winged-flight/package-lock.json)记录 Three.js 为 MIT、sculta-3d 为 GPL-3.0-or-later。Sculta 以锁定的 npm 包为准。外部程序分别查看 [Node.js](https://github.com/nodejs/node/blob/main/LICENSE)、[FFmpeg 构建说明](https://ffmpeg.org/legal.html)、[Godot](https://godotengine.org/license/) 和 [Bob](https://github.com/Bndrwe/bob) 的上游信息。
- [PixelFx](2d-particles.md) 是可选特效素材来源。刀光等图集通过 `effects.json` 接入舞台，不参与建模。工具、图集和角色参考分别记录来源与使用条件。
- 干净目录复测使用 Node.js 22.23.1、FFmpeg 9.0.2 和 Godot 4.4.1。机器人生成 6 个关节、6 段动作、8 个视图，ffprobe 读到转台 80 帧、4 秒。飞行案例的精修与 Bob 版均通过文件校验，Sculta 的几何问题如上。以上数值只用于对应样例回归。

Sculta 的来源可按两处核对。已安装的 sculta-3d 0.5.1 的 repository 字段指向 [wrong-nebula/sculta](https://github.com/wrong-nebula/sculta)，前期选型参考过 [devutilities/sculta-3d](https://github.com/devutilities/sculta-3d)。复现请按锁文件安装发布包。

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
