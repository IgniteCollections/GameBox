# 2D 粒子特效

[实测案例：用两张图集组合刀光和火花](../examples/character-pipeline/three-forms.md#分开制作刀光命中与实时粒子) · [可复制的时间轴配置](../examples/character-pipeline/effects.example.json)

**首选 [PixelFX 源码库](https://github.com/patch-gg/pixelfx)**。在仓库内用 `node tools/list.mjs slash` 查找刀光，`node tools/render.mjs melee/sword-slash --sheet` 导出独立特效，`node tools/check.mjs melee/sword-slash` 检查。按[接入示例](../examples/pixel-scene/tools.md)读取 PNG 和 JSON 的 `meta.pixelfx`，保留许可与声明。挥剑按时间触发，命中火花等碰撞确认后触发。

下文保留 [PixelFx 网页成品库](https://pixelfx.io/) 的历史取材流程。使用网页下载时以实际元数据为准。需要随风改变方向、逐颗碰撞或持续跟随的烟尘，再考虑实时粒子。

## 从一句需求找到素材

| 玩家看到的效果 | 在 PixelFx 搜索 | 挂载位置 |
| --- | --- | --- |
| 普攻打中时闪一下 | Hit spark | 碰撞点，单次播放 |
| 挥剑划出弧光 | Sword slash | 武器轨迹，跟随朝向 |
| 火球飞行后爆炸 | Fireball、Explosion | 飞行段跟随弹体，爆炸留在命中点 |

选型时先看动态预览，比较像素密度、轮廓、色板和持续时间。若只差颜色或方向，在素材页调整后成对导出 PNG 和 JSON。预览速度与模拟辉光不会自动写入图集。需要另一种爆炸画风时可比较 [Ansimuz 的 Explosion Animations Pack](https://ansimuz.itch.io/explosion-animations-pack)，区分基础包与额外奖励内容。

## 完整示例：普通攻击命中火花

1. **选成品**。打开 [Hit spark](https://pixelfx.io/effects/impacts/hit-spark/)，确认闪光只在攻击命中时出现。挥空时不触发。它是一段烘焙好的透明动画，无需重新搭建发射器。
2. **取得文件**。默认版本可直接取 [PNG 图集](https://pixelfx.io/assets/effects/impacts/hit-spark/sheet.png) 和 [JSON 元数据](https://pixelfx.io/assets/effects/impacts/hit-spark/sheet.json)。保存为 hit-spark.png 和 hit-spark.json，确保图片名与 meta.image 一致。自定义配色时改用页面同一次导出的两个文件。
3. **留存授权**。根据 [PixelFx 授权页](https://pixelfx.io/licenses/) 保存 MIT License 和 Notices，随分发保留适用的版权及许可声明。独立付费包需另看条款。
4. **切帧**。默认图集 544 × 320，4 列 4 行，每帧 136 × 80，共 16 帧。按 JSON 的 frames 顺序读取各帧矩形和 duration，使用最近邻采样。固定帧率播放器可用 30 FPS，关闭循环，总时长约 0.53 秒。下载后以实际元数据为准。
5. **对齐**。meta.pixelfx.pivot 为左上角起算的 (44, 64)。以命中点为父节点原点，图片左上角放在 (−44, −64)。若播放器默认居中，图片中心相对命中点放在 (24, −24)。反向攻击时镜像整个父节点，避免锚点跑偏。
6. **接入**。以 Godot 4 为例，创建 Node2D 和子节点 AnimatedSprite2D。在 SpriteFrames 中从图集添加帧，水平、垂直均设为 4，按顺序选中全部，设置上述速度及偏移。命中事件在世界特效层实例化场景，指定全局位置并播放，animation_finished 后释放或回收到对象池。不要把效果挂到会立刻销毁的敌人下面。
7. **验收**。分别测试左右攻击、连续命中、击杀和挥空。首帧亮点应贴合接触点，连击不应打断前一个实例，敌人消失后动画仍能播完。若对齐正确但反馈迟缓，先检查事件触发时机。

[返回资源索引](../README.md)
