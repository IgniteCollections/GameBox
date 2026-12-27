# 喷火龙 Y 从图片到飞行动画

新角色请从[通用角色流程](../character-pipeline/README.md)开始。本目录保留按单个角色手工拟合的模型和动作参数，便于复现和对照。

[返回 GameBox](../../README.md) · [3D 工作流](../../docs/3d.md) · [2D 角色](../../docs/2d-characters.md)

**想先看成品，直接运行下面的命令。** 想用自己的角色，先读[参考图与拆帧](#参考图与拆帧)。本例把人工观察得到的形状参数写在 [model.cjs](model.cjs)，把关键点写在 [keys.json](keys.json)。构建使用这两份数据，不会自动识别新图片。

## 从干净目录复跑

[工具链分支图](../../docs/toolchain.zh-CN.md)展示精修绑定、Bob 快速绑定和 Sculta 静态检查如何分别使用同一个母版。

准备 [Node.js 22](https://nodejs.org/)、[FFmpeg 和 ffprobe](https://ffmpeg.org/download.html)、[Godot 4.4.1](https://godotengine.org/download/archive/4.4.1-stable/)，确认能从终端运行。以下用 Windows PowerShell，从仓库根目录开始。运行游戏需要可用的图形环境。

```powershell
Set-Location examples/winged-flight
npm ci --ignore-scripts
npm run build
godot --path godot --rendering-driver opengl3 --import
godot --path godot
```

也可用 Godot 项目管理器打开 [project.godot](godot/project.godot)，按 F5。之后所有命令都从 `examples/winged-flight` 执行。可用 `npm test` 重新校验 GLB。

[构建脚本](build.cjs) 依次运行建模、体素检查、拟合绑定和 glTF 检查，最后把动画模型复制到 Godot 工程。输出保存在被 Git 忽略的 `local/` 和 `godot/` 下，重跑会覆盖同名生成文件。另存手动修改的成品。

| 想看什么 | 打开哪个本地文件 |
| --- | --- |
| 分件、主翼内外侧、全身多视图 | `local/proofs/parts.png`、`wing.png`、`test.png` |
| 头颈和尾焰 | `local/HeadNeck.png`、`local/views/tail.png` |
| 逐层像素和可编辑体素 | `local/layers.png`、`local/parts/*.vox`、`local/Charizard-Y.vox` |
| 保留部件原点和贴图的静态母版 | `local/Charizard-Y.glb` |
| 用动图拟合的 92 关节版 | `local/Y.glb`，动作 `Flight` |
| 可选的 Bob 32 关节版 | 按[快速绑定](#快速绑定)生成 `local/fittedUV.glb`，动作 `clip` |

## 参考图与拆帧

本例有两份输入。150 × 150 的异色透明站姿图决定灰紫色皮肤、红色翼膜、眼睛和站姿比例。201 × 166 的普通色飞行动图提供动作节奏与遮挡关系。两个版本颜色不同，跟踪时只看轮廓。没有动图时可以先跑 Bob 的通用振翅，无法据此确定原动作的节拍。

1. 把角色从场景中单独裁出，保留翼尖和尾焰。按同一比例画正、侧、背、顶四张草图，用肩、髋、翼根作对齐线。可用图像生成工具补草图，再用多张独立参考复核遮挡面。
2. 核对形态。[Pokémon Database 图鉴](https://pokemondb.net/sprites/charizard)用于对照异色 Y 的轮廓和配色，[Takara Tomy 背面照片](https://www.takaratomy.co.jp/english/products/pokemon/moncolle_ex/lineup/mega_charizard_y/images/img03.png)和[后斜角照片](https://pokevault.com/image/cache/catalog/202108/1733661001_pokemon-mega-charizard-y-takara-tomy-figure-new-2-500x500.jpg)用于判断翼根与尾巴走向。[形态说明](https://bulbapedia.bulbagarden.net/wiki/Mega_Charizard_Y)辅助核对头部三根角、腕翼和尾刺。草图有冲突时先改轮廓，再上色。
3. 将有权处理的动图复制到 `local/motion.png`。本例文件扩展名是 PNG，探测得到 APNG、95 帧、25 fps。先看缩略图找回到同一姿势的时刻，再导出一个周期。帧号从 0 开始。

```powershell
New-Item -ItemType Directory -Force local | Out-Null
ffprobe -v error -count_frames -show_entries stream=codec_name,width,height,r_frame_rate,nb_read_frames local/motion.png
ffmpeg -v error -y -i local/motion.png -vf "select='not(mod(n,3))',tile=4x4" -frames:v 1 local/poses.png
ffmpeg -v error -y -i local/motion.png -frames:v 48 -fps_mode passthrough -start_number 0 local/key%03d.png
```

第 0 至 47 帧覆盖一轮振翅，48 ÷ 25 = 1.92 秒。尾焰在第二轮略有变化。别把最后一帧当成首帧再播一次。处理其他动图先看帧时间，变帧率素材按时间标注。

## 体素建模

本例用 Node.js 自编截面脚本逐层填充体素。Bob 负责网格检查和快速绑定，Sculta 单独测试静态材料往返。直接从静态母版做精细绑定可以避免格式转换损失。

**先确定坐标和部件。** X 横向，Y 向上，Z 向前，左右以角色自身为准。使用 256 × 256 × 192 的公共空间，脚底为零高。部件在同一个坐标系中绘制，导出时保留肩、颈、髋等局部原点。每个体素边长对应 0.01 个 GLB 单位。

| 部件 | 在 [model.cjs](model.cjs) 中如何构建 | 验收 |
| --- | --- | --- |
| Head、Neck、Body | 用 `profile` 插值每层的横半径、深度半径、中心和腹部色界。头部在局部坐标画吻部、眼眉和角，`turn` 控制偏转 | 看 `HeadNeck.png`，下颌接喉部、浅色腹纹连贯，侧看颈部无台阶断口 |
| 左右 Arm、WristFin、Thigh、Foot | 用 `egg` 画体块、`branch` 沿带半径的曲线生成肢体和爪。以 X 镜像，腕翼独立 | 腕翼不并入主翼，足爪在侧视图可辨 |
| 左右 Wing | 先按 `plan` 插值翼膜，再以 `spar` 画前缘和弯钩。翼背灰紫，内侧红 | 比较 `views/wing0.png` 到 `wing3.png`，俯视有弧度，背面不漏红 |
| Tail、Flame | `path` 给出尾根到尾尖的位置与半径，单独画尾刺和火舌 | 尾根接骨盆，尾焰紧跟尾尖，不留漂浮体素 |

**翼膜举例。** `plan` 的一行 `[66,144,80,-24,27]` 表示距中线 66 格处，前缘高 144，后缘高 80，前缘深度 −24，向后扫 27 格。逐行调前后缘高度形成尖端与凹口，在两缘之间加入弧度和厚度。先看单翼的正反面，再装回肩背。动画用的控制骨无须画成贯穿膜面的翼指。

**导出。** `vox` 写分件和整模，`mesh` 合并同色相邻面并写入调色板 UV。`layers.png` 每格 256 × 256，14 列 13 行，从左到右、从下层到上层排入图集，最后一格空白。2D 引擎可逐层偏移绘制，任意角度旋转和蒙皮使用同源 GLB。只重建静态模型时运行以下命令。

```powershell
New-Item -ItemType Directory -Force local | Out-Null
Push-Location local
try {
    node ../model.cjs
    node ../verify.cjs
} finally { Pop-Location }
```

[verify.cjs](verify.cjs) 按顺序叠合 15 个部件，核对合并体素和每个占用位置的图集颜色，再检查视图边界。本例应输出 `417163 181` 和 `all views in frame`。改轮廓后数量会变，优先检查是否有孤立体素、翼根接缝和裁边。

## 静态检查与贴图

- **Bob**。从 [Bndrwe 的 v1.3.1 发布页](https://github.com/Bndrwe/bob/releases/tag/v1.3.1) 取适配本机的 CLI。本例使用 Windows x64 版，将其命名为 `bob.exe` 放进 `local/`。执行 `./local/bob.exe inspect local/Charizard-Y.glb`，按部件查看面数、包围盒、边界和非流形报告。体素角色的渲染网格有非流形项，不能据此作水密打印件。
- **Sculta**。构建后执行 `node sculta.mjs`。[脚本](sculta.mjs) 通过 `insertAsset` 传入内存中的 GLB，再用 `load_scene` 和 `exportSceneBytes` 写出 `local/sculta.glb`。检查 `local/sculta-report.json`。本例显式使用 `strict:false` 观察非水密模型，`geometry ok: false` 仍代表几何检查未通过。15 个网格和一张贴图保留，材质显示可能受光照影响。
- **保留母版**。这三款工具的静态重导出都不适合用来保存已绑好的动作。另存副本测试，比较网格、贴图、皮肤和动画数量。换工具后如果丢了关节或动作，回到绑定前的母版。

## 快速绑定

用于低开销预览。[fitted.pipe](fitted.pipe) 用 `skeleton("bird",2.5,...)` 对齐肩、颈、翼腕和足部。Bob 使用 Z 向上，原模型的 `(x,y,z)` 对应 `(x,-z,y)`。`cycle(rig,"flap",t/1.92)` 驱动 48 帧。左翼只允许 `wing_l`、`forewing_l`、`wingtip_l` 参与权重，右侧对称。双臂和腕翼暂随躯干。

```powershell
Copy-Item local/Charizard-Y.glb local/base.glb
Copy-Item fitted.pipe local/
Push-Location local
try {
    ./bob.exe eval --out fitted.glb fitted.pipe
    if ($LASTEXITCODE) { throw "Bob export failed" }
    node ../restore.cjs fitted
} finally { Pop-Location }
npm test -- --bob
```

Bob 的 `fitted.glb` 有动作但丢失了调色板。[restore.cjs](restore.cjs) 按部件名和静止姿态的三角形顶点坐标匹配，把关节、权重和动画转回带 UV 的网格。确认 `180488 180488` 后使用 `fittedUV.glb`。只适用于本例导出布局，做过减面、布尔或重拓扑时应重新绑定。此版振幅较小，抬翼和翻面仍与参考有差距。

## 飞行动画还原

追求原动图节奏时，从 `Charizard-Y.glb` 直接生成 `Y.glb`。此路线独立于 Bob。用 [Three.js](https://github.com/mrdoob/three) 做向量、四元数和矩阵计算，[rig.cjs](rig.cjs) 写入 glTF 蒙皮与动画。

1. **标关键点。** 在图像编辑器按原分辨率逐帧查看 `key000.png` 等文件。左上为原点，向右、向下为正。记录肩部高度，依次点击画面左翼腕、右翼腕、左翼尖、右翼尖。翼腕取前缘转折处，翼尖取最长端点。遮挡时对照相邻帧推断。每行前十项来自帧号和图像坐标，末三项是手调的翼弧高度、翼弦上下和前后分量。
2. **按动作快慢选帧。** [keys.json](keys.json) 共 26 行。首行 `[0,58,52,21,130,28,9,57,187,79,14,-22,-19]` 表示第 0 帧肩高 58，双腕在 (52,21)、(130,28)，双尖在 (9,57)、(187,79)。第 20 至 27 帧连续标注，检查翼腕先下压、翼尖后甩、翼背逐渐露出。其余平缓段可以隔帧标注。
3. **估算深度。** `solve` 假设左右对称，以成对点的横向距离估计半翼展，以中点偏离参考轴的距离估计前后位置。`94`、`0.51`、`1.72`、比例 `2.21` 都与本例机位有关。换图要重新标中心、转角和肩宽。单视图不能唯一确定深度，侧面和背面是推算结果。
4. **分配权重。** `rows` 在每侧布置 13 组前缘骨 Spar、后缘骨 Web 和翼钩辅助骨 Hook。两翼 78 根，加身体、头颈、四肢、尾部等共 92 根。`bind` 让顶点在相邻两组之间插值，每个顶点最多四项权重。先拆细静态合并的长方形面，保持原三角形绕序，避免翼面翻过去时漏点。
5. **驱动和闭环。** `row` 对不等间隔的关键帧做周期插值。`pose` 分开计算翼根到腕、腕到尖的弧线，用翼弦方向控制后缘翻转，头颈、足部、两段尾巴及尾焰带相位差跟随。输出每秒 50 个采样间隔，含闭合终点共 97 个采样。动作允许骨骼平移和伸缩，尾焰仅跟随摆动。

改完参数后执行 `npm run build`。只改关键点时可以在示例目录执行以下命令，避免重建体素。

```powershell
Push-Location local
try { node ../rig.cjs } finally { Pop-Location }
npm test
if ($LASTEXITCODE -eq 0) { Copy-Item local/Y.glb godot/Y.glb }
```

换角色时要同步调整 `model.cjs` 的部件名和原点、`rig.cjs` 的层级与翼截面、`keys.json` 和相机。改变周期时同时改 `row` 的循环边界、采样数量、Bob 片段时长、播放器取模、截图帧数和校验条件。脚本依赖本例的网格布局，不能直接接任意 GLB。

## Godot 验收与导出

[导入配置](import-template.txt) 关闭自动 LOD 和网格压缩，动画导入设为 50 fps。构建仅在首次缺少导入设置时写入模板。启动后按空格暂停，用逗号和句号以 25 fps 单步，B 看主骨架和翼膜控制线，R 环绕，F 回到参考机位。鼠标左键旋转、滚轮缩放。[播放器](godot/stage.gd) 手动循环 `Flight`，在其他引擎使用时自行开启循环。

```powershell
godot --path godot --rendering-driver opengl3 --import
godot --path godot --script res://shoot.gd -- ref front side back top high low rig orbit
ffmpeg -v error -y -framerate 25 -i local/frames/ref%03d.png -vf "split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=none" -loop 0 local/flight.gif
ffprobe -v error -show_entries stream=nb_frames,duration local/flight.gif
```

[截图脚本](godot/shoot.gd) 支持只传所需机位。全量输出 8 × 48 张固定视图及骨架图，再加 192 张环绕图，共 576 张。GIF 应为 48 帧、1.92 秒。对照原图时优先检查四个时刻。

| 帧 | 看哪里 | 出错时先改哪里 |
| --- | --- | --- |
| 0 展翼 | 正面看翼展，原机位看头颈 | 核对肩高、腕尖坐标和机位 |
| 12 上举 | 侧面看双翼是否后掠，顶面看厚度 | 校准 `solve` 和翼弦深度 |
| 24 下扫 | 背面看漏点，原机位看翼尖滞后 | 检查细分绕序、翼弧和后缘 |
| 30 回收及 47 → 0 | 看翼尖与腿、尾焰的遮挡和接缝 | 调整前后位置、尾段相位及首尾插值 |

[check.cjs](check.cjs) 用 [Khronos glTF Validator](https://github.com/KhronosGroup/glTF-Validator) 检查文件，再核对网格、贴图、关节数、片段时长和拟合轨道首尾。校验通过仍需看图。本例翼尖比参考厚，收翼时的遮挡和尾巴曲线有差异。

## 本地工具对比与来源

Windows x64，用同一个 15 部件静态 GLB 读入并重导出，新进程跑三次取中位数。峰值工作集含运行时，未计 Godot、补色和后续绑定。仅代表以下版本和调用方式。

| 工具 | 峰值工作集 | 耗时 | 实测用途 |
| --- | ---: | ---: | --- |
| [Bndrwe / Bob 1.3.1](https://github.com/Bndrwe/bob/releases/tag/v1.3.1) 原生 CLI | 46.2 MiB | 164 ms | 保留分件，丢失原贴图。可另外生成鸟类骨架 |
| [devutilities / Sculta 0.5.1](https://www.npmjs.com/package/sculta-3d/v/0.5.1) WASM | 163.9 MiB | 615 ms | 保留分件和贴图，适合静态往返 |
| [Osaka-Research / Agent3D 0.4.6](https://github.com/Osaka-Research/agent3d/tree/724f21fc4a25279a36cd7b813d7aea7e1baa83f3) WASM | 134.1 MiB | 678 ms | 保留分件，丢失原贴图，仅作对照 |

单独生成动作时，Bob 快速版约 95.3 MiB、665 ms，拟合脚本约 214 MiB、393 ms。两条路线的骨架和动作不同。两个 WASM 版本在本次接口中均不识别 `skeleton`，读精细动画版时超过 20 万面上限。改用面数较少的 Bob 补色版后能导入，但重导出均丢失皮肤和动画。

案例脚本和手工测量参数来自 GameBox 本次实测。原图、动图、外部参考图、第三方程序和预生成角色文件不随仓库分发。案例供技术学习，角色及参考素材权利归原权利人。工具许可与角色授权分别核对，发布游戏时使用已获授权的素材。依赖版本见 [package-lock.json](package-lock.json)，其中 Sculta npm 包标注 GPL-3.0-or-later，Three.js 为 MIT，glTF Validator 为 Apache-2.0。
