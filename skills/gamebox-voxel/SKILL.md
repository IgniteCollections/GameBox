---
name: gamebox-voxel
description: "Use for GameBox parametric voxel models, the original Jade/Qingping swordsman, custom profile and tube assets, rigid part animation, and local voxel MCP builds. 复现最早版青萍剑仙，按曲线和截面制作分层体素、静态 Blockbench 工程和带动作的 GLB。"
---

# GameBox 体素建模

像素场景先按[角色与特效分工](../../examples/pixel-scene/tools.md)选择原生 2D 主角、SpriteKiln NPC、Spiffy 装备和 PixelFX 特效。本技能主要提供环境切片或用户指定的独立体素模型。

在本技能目录工作。只在首次安装或锁文件变化时安装依赖。使用 Node.js 22+。输出目录必须尚不存在。对外提供成品时，选择用户项目内的新目录并保留原始设计。

## 直接构建

```sh
npm ci --ignore-scripts
node scripts/cli.mjs jade local/Jade
node scripts/cli.mjs assets/lantern.json local/Lantern
npm test
godot --headless --path local/Jade/stack --import
godot --headless --path local/Jade/stack -- check
godot --path local/Jade/stack
```

- 复刻早期剑仙选 `jade`。含 11 个刚性部件和 stand、run、slash、spell 四段原动作。动作来自 GameBox 原始资产，已单独存为 assets/motion.json。脚本不依赖旧项目或原 GLB。
- 新资产从 [灯笼示例](assets/lantern.json) 复制 JSON。CLI 的第一个参数接受 JSON 路径。按参考图识别轮廓和活动关节，推测面须说明，不会自动读取图片重建角色。新配置使用自己的部件、颜色和动作。剑仙的刺绣和头发着色保留在 scripts/jade.mjs。
- [命令行与 MCP 配置](USAGE.md) 记录本地连接和验收步骤。已连接 MCP 时可先读 voxel_example，再用 voxel_build。MCP 只收结构化数据，输出到配置根目录下的全新子目录。
- 制作像素场景时，优先按[核心流程](../../examples/pixel-scene/README.md)将环境物件的 layers/ 接入场景，人物单独制作八方向 2D 像素图集。不要把 jade 的体素人物当成默认场景角色。
- 单独制作体素模型时，打开返回的 stack 工程，按[叠层验收流程](USAGE.md#sprite-stacking)检查。交付 layers、atlas 和完整 stack，保留单独的 GLB。新设计使用通用查看器，只有 jade 使用庭院。不要把网格转台当成叠层预览。

## 设计约定

1. name 使用字母开头的 ASCII 标识。palette 是十六进制颜色数组，color 从 0 开始。scale 是每体素的世界长度。Y 向上，原版正面朝 +Z。含半径的占用范围为 X −104…103、Y 0…155、Z −103…104。
2. parts 先写父后写子。每个部件用绝对体素坐标给 pivot 和 shapes。先确定关节，再排体积。后绘制的体素覆盖前面的归属。避免把一个部件全部盖住。需要空转轴时改用有体积的父件。
3. profile 用严格升序的 rows，每行为 [y,中心x,中心z,半径x,半径z]。tube 用 points，每点为 [x,y,z,半径]。前者适合衣袍和躯干，后者适合发束、角和飘带。用多个窄截面做色带。
4. clips[].tracks 以 part 和 channel 定位。keys 每行 [秒,x,y,z]，时间递增。rotation 使用局部欧拉角度，转换顺序为 Rz·Ry·Rx；translation 为相对于父转轴的完整局部位移，单位为体素。循环时对齐首尾，旋转跨度大时加中间帧。引擎中另设循环标记。
5. 先检查 report.json 和 atlas/parts.json，再在目标引擎核对比例、动作、握点、穿插。静态 BBModel 不含动作，GLB 用节点刚性绑定。只有 Jade 预设附带专用 Godot 展台。不得把自定义导出称为已通过引擎验收，除非实际测试过。
