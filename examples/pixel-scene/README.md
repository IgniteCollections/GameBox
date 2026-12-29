# 环境逐层堆叠，人物八向动画 · Pixel scenes

[风格锁定、清单、质检和分流测试 · Scene QA and routing](quality.md)

[裁切、脚底与持物修复 · 双人同场联调 · Shared scene tests](ensemble.md)

**[主角原生 2D · SpriteKiln NPC · Spiffy 换装 · PixelFX 特效](tools.md)** · [Tool integration and examples](tools.md)

GameBox 的默认像素场景由两套独立资产组成。环境用水平 PNG 切片构成体积，人物始终用面向镜头的 2D 像素图。转镜头改变人物方向列，动作时间继续推进。用户明确要求全 3D 或其他方案时按指定方案制作。

![栖霞阁合拢和拆层实机对照](preview.png)

**English.** Use transparent horizontal layers for each scenery object and an independent eight-column sprite atlas for each actor. Run the commands below from this directory with Godot 4.4.1. Drag to orbit, scroll to zoom, V to separate layers, F for a closer look, T to orbit automatically, Tab to change clips, R to replay, Space to pause, and left/right arrows to change facing. The validation scene exercises the assets in place. It has no game logic.

## 1. 启动与验收 · Run and verify

在本目录执行。示例自带可用图集，基础流程只需 Godot 4.4.1。最后两条命令需要图形设备。

```sh
godot --headless --path viewer --import
godot --headless --path viewer -- check
godot --headless --script actor.gd -- check
godot --path viewer -- capture
godot --path viewer
```

- `check` 检查动画引用的每一格、各方向中心、切换边界两侧、360° 环绕、循环和单次动作结束帧。人物打包自检单独比较图集拆分前后的 RGBA。
- `capture` 写入并覆盖 `local-shots/view0.png` 至 `view9.png`，依次是合拢、拆层、同一姿势八个方向。运行时用 V 拆层、F 近景、T 自动环视、拖动旋转、滚轮缩放、左右键转身、Tab 换动作、R 重播、空格暂停。
- 让相机转过正在奔跑和出剑的人物，检查脚底、扣图边缘、持物手、前景遮挡和过渡帧。切列不应重播动作或重复触发命中。若目标相机俯仰变化很大，需要为不同俯角另画图集。

## 2. 环境素材 · Scenery

先定世界比例、相机和地面线。把地台、房屋、桥梁、树木等分开，每件物品从低到高绘制透明 XZ 横截面，也可先将已有造型离线切片。以桥为例，从桥墩开始，逐层加入桥面和栏杆。每层保持相同画布和原点，透明区留空。只画外壳时要检查斜视露缝。水面、阴影与动态特效可单独制作。

用新目录执行下面的示例。第一条恢复栖霞阁 13 个物件的 776 张 PNG 和放置清单，修改后用第二条重新打包。输出目录若已存在，请换新路径。

```sh
godot --headless --script unpack.gd -- viewer/sample/world.json local/source
godot --headless --script pack.gd -- local/source/recipe.json viewer/local/rebuilt
```

清单示例见 [lantern.json](lantern.json)。每个 `folder` 相对清单定位，放置同尺寸的 `Y000.png`、`Y001.png` 等。空层可以跳号。第 n 层像素 (u,v) 的中心在世界坐标 `((origin.x+u)/S, (origin.y+n)/H, (origin.z+v)/S)`。origin 按 X、Y、Z 排列，S 和 H 分别表示水平每单位像素数、垂直每单位层数。所有物件使用统一比例。group_size 仅控制拆层演示的分组大小。

[pack.gd](pack.gd) 跳过全透明块，将 16 × 16 图块按行写入图集，用 world.json 保留每块的网格坐标。单物件上限为 16,384 个非空图块，超出时拆件。[stack.gd](viewer/stack.gd) 逐高度放置水平面片，以五次薄层采样减轻浅视角缝隙。环境使用最近邻和 0.5 透明度裁切，半透明材质另行处理。

## 3. 人物素材 · Actor

优先用已有像素原画。先对齐站立、抬脚、落脚、蓄力、出手和收势，再按相同时间点补画每个朝向。正面指面向观察者，右侧指人物朝屏幕右方。只在造型对称且允许换手时镜像。单张侧面图无法确定背面和遮挡处，交付时标注推测。

| 列 | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|---|
| 方向 | 正面 | 右前 | 右侧 | 右后 | 背面 | 左后 | 左侧 | 左前 |
| PNG 文件名（不含扩展名） | front | front_right | right | back_right | back | back_left | left | front_left |

每张竖条按相同行号排列姿势，保留脚底锚点和武器留白。已有八列图集可直接用。下例将八张竖条拼成图集，112 是单帧高度，输出父目录须已存在。

```sh
godot --headless --script actor.gd -- local/strips 112 viewer/local/eight.png
```

复制 [scene.json](viewer/sample/scene.json) 为 `viewer/local/my.json`，将 world 改为 `rebuilt/world.json`、actor.image 改为 `eight.png`。资源相对各自的 JSON 定位。编辑 cell（单格宽高）、pivot（左上角起算的脚底像素）、pixel_size（每像素世界长度）、position（脚底世界坐标）、heading（度）、camera 和 clips。frames 为从 0 起的姿势行号，可重复延长停留，duration 为整段秒数，loop 控制循环。换图后重新导入。

```sh
godot --headless --path viewer --import
godot --headless --path viewer -- check res://local/my.json
godot --path viewer -- play res://local/my.json
```

[actor.gd](viewer/actor.gd) 以 +Z 为零度。将人物朝向减去相机绕 Y 轴的角度，加 22.5° 后除以 45° 向下取整，再对 8 取非负余数。方向只决定列，时间只决定行。移动时更新 foot 和 heading，动作切换才调用 play。剑光与命中事件留给目标引擎，单独记录时间与挂点。

## 4. 替换验证 · Alternate fixture

可选用 [体素工具](../../skills/gamebox-voxel/SKILL.md) 生成灯笼横截面。这一步需要 Node.js 22+。空白项目也可直接使用美术绘制的 PNG。下例从本目录执行一次。

```sh
npm --prefix ../../skills/gamebox-voxel ci --ignore-scripts
node ../../skills/gamebox-voxel/scripts/cli.mjs ../../skills/gamebox-voxel/assets/lantern.json ../../skills/gamebox-voxel/local/SceneLamp
godot --headless --script pack.gd -- lantern.json viewer/local/lantern
godot --headless --path viewer --import
godot --headless --path viewer -- check res://lantern.json
godot --path viewer -- play res://lantern.json
```

**样例来源与边界。** 栖霞阁来自 GameBox 自制庭院的离线切片。青萍剑仙来自原 64 像素侧身图集，其他方向由参考图补画及镜像合成，非侧向复用六个关键姿势。当前播放帧采用右手挂点，按方向处理武器前后关系，钢剑来自 Spiffy，见[许可](Spiffy-license.txt)。单格 128 × 112，脚底 (64,96)。示例图集已合成钢剑，换装须用无武器底图。示例只验证待机、奔跑、挥剑和施法的图集播放。没有嵌入第三方特效、角色 GLB 或完整游戏。运行交付保留图集、两个 JSON 和查看器脚本，编辑交付另存切片、八向原画、动作与授权记录。样例没有附加新的素材授权。
