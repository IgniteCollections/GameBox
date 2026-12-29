# GameBox

[English](README.md) · **简体中文**　|　[角色流水线](examples/character-pipeline/README.md) · [模型交付清单](docs/model-handoff.md) · [AI Skill](skills/gamebox/SKILL.md)

**GameBox 记录一个游戏模型从设计到成品的制作过程。** 从一句角色设定或一张参考图出发，逐步确定外形、拆件建模、绑定骨骼、制作动作，最后把资产导入目标引擎，检查能否在实际镜头下使用。现有工具主要支持像素角色、叠层体素模型和带动画的 GLB。

## 像素场景的核心制作方法

[像素角色修复与同场景联调](examples/pixel-scene/ensemble.md) · 在 Godot 中复查脚底、持物手、装备回切和特效时序。

[从需求分流、风格锁定到资产清单与自动质检](examples/pixel-scene/quality.md) · 附青萍剑仙与栖霞阁实测记录。

**[主角用原生 2D 像素图，NPC 用 SpriteKiln，装备分层用 Spiffy，特效用 PixelFX](examples/pixel-scene/tools.md)**。主角和 NPC 共用八方向播放规则，装备单独验证换装，特效随动作时间播放。

**[环境用 Sprite Stacking，人物用八方向 2D 像素动画](examples/pixel-scene/README.md)**。建筑、植被和地形由透明 PNG 水平切片堆叠。人物独立使用 2D 图集，转动镜头只切换方向列，动作继续播放。

![栖霞阁实机合拢和水平拆层对照](examples/pixel-scene/preview.png)

## 单独制作角色模型

![水墨剑仙的正面、侧面、背面、俯视与水平切片分解](examples/character-pipeline/swordsman-views.png)

[水墨剑仙](examples/character-pipeline/three-forms.md)是手工精修案例。对照各个角度，检查握剑的位置、发束的厚度和衣摆的轮廓。最后一格展示水平切片如何组成模型。下方命令用一个更简单的机器人演示可复现的步骤。

## 从设计到交付

| 阶段 | 这一阶段要做出什么 | 参考 |
| --- | --- | --- |
| 1. 角色设计 | 目标镜头、屏幕尺寸、轮廓、配色、关键姿势 | [设计任务单](docs/model-handoff.md) |
| 2. 多视图与拆件 | 对齐正侧背参考，标出遮挡区、推测部分和活动边界 | [视图与分件遮罩](examples/character-pipeline/README.md) |
| 3. 建模与材质 | 部件体积、水平切片、调色板和外露面网格 | [逐层建模案例](examples/character-pipeline/three-forms.md) |
| 4. 骨骼与动作 | 关节层级、转轴、蒙皮权重、挂点和动作片段 | [飞行动作精修](examples/winged-flight/README.md) |
| 5. 导出与验收 | 可编辑源文件、带动作的 GLB、像素图集和目标引擎实测记录 | [交付清单](docs/model-handoff.md) |

## 用了哪些开源项目，怎样配合

**[查看工具链流程图、上游项目和实测版本](docs/toolchain.zh-CN.md)** · [English](docs/toolchain.md)

**[制作可动像素叠层模型](skills/gamebox-voxel/USAGE.md#sprite-stacking)** · 通过 CLI 或 MCP 复现剑仙，或换用自定义设计。在 Godot 中逐层查看 PNG、播放部件动画并对照原网格。

![剑仙合拢、分层和侧面实机对比](skills/gamebox-voxel/assets/stack-preview.png)

| 制作任务 | 工具分工 |
| --- | --- |
| [像素设计稿](examples/character-pipeline/three-forms.md#从设计稿到像素关键帧) | 剑仙案例用 ImageGen 画姿势稿，Node.js 与 @napi-rs/canvas 去底、对齐脚底，分别为 32、64、128 像素三档限色。 |
| 新角色建模与绑定 | Node.js 运行 GameBox，FFmpeg 和 pngjs 准备像素。GameBox 计算体积、关节和动作，glTF Transform 写出 GLB，Khronos glTF Validator 校验文件。 |
| 播放与导出图集 | Godot 从导出的模型采样，pngjs 把透明帧打成图集。Godot 再用图集搭建 HD-2D 舞台，FFmpeg 合成预览。 |
| [刀光、命中与粒子](examples/character-pipeline/three-forms.md#分开制作刀光命中与实时粒子) | PixelFx 提供刀光和火花序列帧，原演示另用脚本生成墨滴。仓库提供 [Godot 双图集配置](examples/character-pipeline/effects.example.json)。 |
| 飞行精修案例 | Three.js 提供骨骼计算。Bob 可另做快速绑定，Sculta 检查静态副本。Agent3D 只做过对照测试。 |

## 运行角色样例

实测使用 Node.js 22、可在命令行调用的 FFmpeg 和带图形环境的 Godot 4.4.1。找不到 `godot` 或命令指向 Windows 包装脚本时，将 `GODOT_BIN` 设为实际可执行文件路径。已有仓库可直接进入示例目录。

```sh
git clone https://github.com/IgniteCollections/GameBox.git
cd GameBox/examples/character-pipeline
npm ci --ignore-scripts
node samples.mjs
node cli.mjs init local/biped.png biped local/guard 72
node cli.mjs all local/guard
npm test
```

在 `local/guard/` 下查看结果。

| 文件 | 检查内容 |
| --- | --- |
| `sprites/index.json` · `sprites/attack.gif` | 每世界单位 32、64、128 像素三档图集、脚底锚点和动画时序 |
| `hd/attack.gif` | 立体舞台中的像素角色和移动镜头 |
| `stack/turn.gif` · `views.png` | 静态水平切片转台和模型八视图 |
| `character.glb` | 带蒙皮和动作片段的模型 |

使用自己的图片时，选择 `biped`、`quadruped`、`winged` 或 `custom`，初始化新目录。检查 `front.png`、调整 `character.json` 后重跑 `all`。单图无法确定厚度、遮挡部位和背面配色，需要按角色校对。只需模型可用 `node cli.mjs build local/guard`，无需启动 Godot。

## 让其他 AI 调用

**支持技能目录的助手**可以直接复制 [skills/gamebox](skills/gamebox) 整个目录，保持路径以 `gamebox/SKILL.md` 结尾。以 Codex 为例，首次安装时在仓库根目录运行以下 PowerShell 命令。

```powershell
$root = if ($env:CODEX_HOME) { $env:CODEX_HOME } else { Join-Path $HOME '.codex' }
$skills = Join-Path $root 'skills'
New-Item -ItemType Directory -Force -Path $skills | Out-Null
$dest = Join-Path $skills 'gamebox'
if (Test-Path $dest) { throw 'gamebox already exists' }
Copy-Item -LiteralPath ./skills/gamebox -Destination $dest -Recurse
```

在新会话中试试下面的指令。

> $gamebox 根据这张设定图做一个能导入 Godot 的体素角色。先检查侧面和背面，再绑定骨骼，制作待机和行走。交付可编辑源文件、GLB 和播放预览，标明哪些结构是推测的。

**没有技能机制的助手**可以读取 [SKILL.md 原文](https://raw.githubusercontent.com/IgniteCollections/GameBox/main/skills/gamebox/SKILL.md)，或直接接收这个文件作为附件。请它按当前任务读取对应指南。技能提供工作步骤，实际导出还需要上文的仓库代码和工具。

## 配套资料

- [角色素材](docs/2d-characters.md) · [3D 工具](docs/3d.md) · [实机案例：检查 HD-2D 和俯视镜头下的角色辨识度](docs/arena/README.md)
- [2D 导航](docs/2d.md) · [界面资源](docs/2d-ui.md) · [特效](docs/2d-particles.md) · [接入实测](checks/README.md) · [玩法附录](docs/gameplay.md)

## 贡献指南

欢迎通过 [Issues](https://github.com/IgniteCollections/GameBox/issues) 提出开发中遇到的问题，或提交 Pull Request 补充方法与工具。

每个条目尽量解决一个具体问题，说明适用场景、最小用法、验证步骤和已知限制。涉及特定引擎或第三方依赖时，请标明已验证的版本。新增条目后，在对应索引中补上入口。


## 素材与许可

第三方素材按各自许可使用。发布前核对原作者、修改范围和再分发条件。仓库未指定统一的开源许可，公开访问本身不授予代码或素材的使用许可。
