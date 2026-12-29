# GameBox 像素资产工具链 · Pixel asset pipeline

[环境与查看器](README.md) · [主技能](../../skills/gamebox/SKILL.md) · [English overview](../../docs/toolchain.md)

单独接入通过后，用[同场景联调脚本](ensemble.md)验证多角色、装备回切与独立特效时钟。Use the shared scene runner after checking each branch.

![左两格是原生像素主角与回旋斩，右两格是 SpriteKiln 角色与刀光](actors.png)

左两格保留青萍原画，右两格用同一设计验证 NPC 做法。两边都在栖霞阁切换朝向，特效来自 PixelFX。图中没有叠加 Spiffy 装备。

| 输入 | 工具与输出 | 接到哪里 |
| --- | --- | --- |
| 地形、树木、建筑横截面 | [Sprite Stacking](README.md) → world.json 和水平 PNG 图块 | 所有角色共用环境 |
| 主角原画 | 八向姿势竖条 → actor.gd → 八列透明图集 | 保留原画的像素、脚底和动作节奏 |
| NPC 设计稿 | SpriteKiln YAML → PNG、JSON、法线、自发光 | assemble.py 重排到相同八列布局，保留事件和挂点 |
| 需要更换的装备 | Spiffy → 独立槽位、套装、Godot 骨架 | 在独立骨架上回切，然后校准目标角色挂点 |
| 刀光、法阵、环境特效 | PixelFX → PNG 和 JSON | 按动作时间预览，游戏内按实际事件触发 |

**English.** Keep the hero's native pixels. Use SpriteKiln for NPCs, Spiffy for independently equipped parts and PixelFX for effects. Run the commands from this folder. The viewer loads one actor at a time. The Spiffy check runs in a separate project. For a flat atlas, align equipment to per-frame sockets in the target engine. Generated previews reference the original environment and hero assets, so keep their relative paths.

## 1. 准备与版本 · Setup

从本目录执行，输出用新目录。基础查看器只需 Godot 4.4.1。以下命令使用 Python 3.10+ 的独立虚拟环境。只装需要的分支。已有上游仓库可以直接替换下面的路径。

```sh
python -m pip install Pillow
python -m unittest -v test_assemble
```

| 实测版本 | 使用范围 |
| --- | --- |
| [SpriteKiln 0.4.0](https://github.com/LucasJRamos/spritekiln/tree/17ae0ea8d822b9bb543e539118516ae37d25b114) | NumPy 渲染、导出、QA。示例使用内置 humanoid 和装备组件 |
| [Spiffy Asset Studio 42da560](https://github.com/JaySpiffy/GameAssetStudio/tree/42da560e464d76bab8af8fc1b9a7a32476a441e0) | 直接调用 studio_runtime。内部接口可能随版本变化 |
| [PixelFX 5294518](https://github.com/patch-gg/pixelfx/tree/5294518ce7c72e48b6100a744596e0acf57f2826) | Node.js 18+，实测目录含 244 项，以下示例使用其中两项 |

无需下载神经网络权重。上次试验只用 ComfyUI 做透明图最近邻缩放，未验证其生成质量、Spiffy 完整 Docker 服务和 Wan 动画。OpenCV 可选，用于检查外接框或纯色底图，当前转换只依赖 Pillow。

## 2. 主角与特效 · Native hero and PixelFX

主角保留原始 2D 图集。按[主角图集规则](README.md)制作正面、右前、右侧、右后、背面、左后、左侧、左前八列。各列同一行必须是同一动作时刻。用透明画布留出最长武器的空间。换装角色要先交付无武器底图、握点、前后遮挡层。原图中不可见的部位需补画并标记。

```sh
git clone https://github.com/patch-gg/pixelfx.git local/pixelfx
git -C local/pixelfx checkout 5294518
node local/pixelfx/tools/list.mjs slash
node local/pixelfx/tools/render.mjs melee/spin-slash --sheet
node local/pixelfx/tools/render.mjs melee/sword-slash --sheet
node local/pixelfx/tools/check.mjs melee/spin-slash melee/sword-slash
python assemble.py viewer/sample/scene.json viewer/local/hero --fx cut 0.15 local/pixelfx/records/melee/spin-slash/spin-slash.json
```

`--fx 动作名 起始秒数 JSON` 可重复。用 render 导出不含演示人物的特效。读取同一批次 PNG 和 JSON，按 meta.pixelfx 的 frameSize、columns、pivot、fps、frames 和 loop 播放。支持在输出的 effects 中设置 pixel_size 和 mirror。默认跟随脚底并在左向镜像，非对称符文应设 mirror 为 false。切换动作会清除前一动作特效。角色循环时从头采样该周期的特效。持续天气和独立飞行物要在场景中另设生命周期。

图集预览展示出手时序。战斗逻辑应在跨过事件时间时触发一次，镜头切列不触发，命中火花还须等待碰撞确认。其他已实测条目为 arcane/magic-circle-cast 和 arcane/star-fall。保留[许可](PixelFX-LICENSE.txt)及[来源声明](PixelFX-NOTICE.md)，单独检查第三方素材和字体权利。

## 3. 批量 NPC · SpriteKiln

复制 [npc.yaml](npc.yaml)，按角色改名、身形、配色、组件、骨骼和招式。参考图指导 YAML 设计，不能从一张 PNG 自动还原背面。固定武器可用 kit。需要运行时换装时，移除烘进底图的装备，保留或重新定义手部挂点。示例移除了模板刀光，避免与 PixelFX 重叠。

```sh
python -m pip install spritekiln==0.4.0
python -m spritekiln validate npc.yaml
python -m spritekiln render npc.yaml -o local/npc
python assemble.py viewer/sample/scene.json viewer/local/guard --npc local/npc/qingping.json --fx attack 0.35 local/pixelfx/records/melee/sword-slash/sword-slash.json
```

先读 qa.json 并查看 preview 中八向接触表。青萍样例最初 80 像素画布的东西向剑尖被裁，改为 96 后 176 帧通过 QA。新角色按动作极值选尺寸。不要把固定画布或攻击延迟套用到别的角色。

[assemble.py](assemble.py) 使用 SpriteKiln JSON 的帧矩形，将每个方向一行的布局改成每个方向一列。要求完整八向、未裁切、未旋转，关闭 mirror，八向各帧时长相同。保留辅助贴图和各方向事件、挂点到 tracks.json。查看器只显示颜色图与特效，法线和自发光需要在目标引擎设置材质。

配置中的 clips.frames 是姿势行号，duration 用秒，durations_ms 是每个时间格的毫秒数。主角也能填写该字段，总和应等于整段时长。省略时均分。样例 attack 前三帧为 80、110、160 毫秒，因此 0.35 秒开始挥剑，第 5 帧 hit 在 0.40 秒。轨迹坐标相对脚底，x 向右、y 向下，depth 正值在身前。接入世界坐标时按角色 pixel_size 缩放，并反转屏幕 y 轴。

## 4. 分层换装 · Spiffy

准备一张无装备站姿和两个独立透明装备 PNG。以下为 PowerShell 示例。把三张自有素材放到 local 下。脚本在新目录建立不依赖庭院的 Godot 工程。

```powershell
git clone https://github.com/JaySpiffy/GameAssetStudio.git local/spiffy
git -C local/spiffy checkout 42da560
python -m pip install Pillow numpy scipy onnxruntime
$env:PYTHONPATH = (Resolve-Path local/spiffy).Path
python spiffy_gear.py local/base.png weapon local/blade.png local/staff.png local/gear
godot --headless --path local/gear/project --import
$script = (Resolve-Path check_gear.gd).Path
godot --headless --path local/gear/project --script $script -- res://assets/actor/scenes/modular_rig.tscn Slot_Weapon gear_a res://assets/actor/textures/parts/weapon/gear_a.png gear_b res://assets/actor/textures/parts/weapon/gear_b.png
```

[spiffy_gear.py](spiffy_gear.py) 调用 import_sprite_as_heuristic_layers 初切底图，先复制当前套装，再用 add_slot_variant 配置装备并导出 live rig。直接写 slot_equip 会修改当前套装。换槽位时同时替换 slot、检查节点和贴图路径，非人形可传 `--rig` 选择匹配的上游骨架。

[check_gear.gd](check_gear.gd) 验证 A → B → A 的套装名、可见性和实际贴图路径。继续打开 modular_rig.tscn 检查握点、武器遮挡、衣袖和后视图。实测含剑原图换装会出现两把武器，自动分层导出的八个方向文件也可能出现重复画面。

目标工程可直接用 Spiffy 骨架控制槽位，或将独立装备贴图映射到原生角色手绘挂点、NPC 的 tracks.json。后者要逐帧匹配动作、朝向、缩放和前后层。两种骨架不会自动对齐。模板的 sword_tip 是剑尖，不能当握点。没有握点时先补专用手部 socket。装备预览与八向切列分别验收，另测最终组合。

## 5. 在同一环境复测 · Verify

```sh
godot --headless --path viewer --import
godot --headless --path viewer -- check res://local/hero/scene.json
godot --headless --path viewer -- check res://local/guard/scene.json
godot --path viewer -- capture res://local/guard/scene.json attack 0.48
godot --path viewer -- play res://local/hero/scene.json
```

选做对应分支即可。查看器一次读取一个角色，Tab 换动作、R 重播、F 近景、T 环视、V 拆环境。capture 输出覆盖 local-shots 同名文件。保持输出相对路径，scene.json 会引用原始环境和主角图集。交付时附原始图层、NPC YAML、图集元数据、换装源文件、特效来源、验证截图和未测项。生成目录默认不提交。
