# 从单人质检到同场景联调 · Shared scene rehearsal

[制作路线](README.md) · [素材接入](tools.md) · [风格与质检](quality.md) · [联调脚本](viewer/ensemble.gd)

**English.** Audit each actor with its own style lock. Mount both in one stack world under a shared camera. Drive independent clips, frame-aligned equipment and one-shot effects from a shared clock. Use the commands below from this folder. The bundled pair reuses one actor twice. The full example requires your own unarmed base, gear layers, grip metadata, NPC and effect sheets. Check captures for occlusion and hand placement. A scheduled effect cannot prove collision timing.

## 1. 有异常先回到对应源文件

| 现象 | 修复步骤 | 复查 |
| --- | --- | --- |
| 举手、长武器或翅膀触边 | 回到裁切前的原稿，取八向动作极值的联合范围，按相同地面线重排全部格。向左、向上增加留白时将同一偏移加到格内锚点。同步修改所有引用和风格配置 | 按原像素密度重跑 audit，比较源图和边缘。给已裁掉的图补透明边无法恢复缺失像素 |
| NPC 落地不齐 | 选站稳的帧，量鞋底下边缘，排除衣摆、武器和投影。对每个方向用多帧中位数求偏移，将同一个平移应用于该方向所有姿势和颜色、法线、自发光图 | 限制在单格内复制，边界不足时先扩格。保留跳跃和跑步起伏，禁止逐帧贴底 |
| 转向换手、双武器 | 先看空手底图，去掉旧武器并补回遮挡的袖口。固定角色自身的持物手，逐向、逐姿势标出握点和朝前向量。远手在身体后方，近手保留手掌遮挡 | 分别查看无装备、A、B 和切回 A 的同帧。检查镜像时的前后关系及惯用手。脚本只核对手别标签和图层范围 |
| 收招时特效消失 | 将单次特效从动作播放器移到场景时间轴，按动作开始时间加触发延迟生成实例。播完再释放。斩击跟随施放者，落点类指定目标 | 对照出手前、出手、收势和特效末帧。检查跨动作后仍然播放。循环天气和实际碰撞另接事件 |
| 灯、树或技能挡脸 | 固定镜头比较全景、近景与遮挡最严重的帧，依次试站位、持物角度、相机俯仰及特效尺寸 | 保留深度测试。转镜头再看脚底、手、武器端点和 NPC 轮廓，检查截图实际内容 |

**挂点换算。** 左上角为原点，向下为正。格内点加图像平移量。以旧脚底为原点的挂点要改为 `旧相对点 + 旧锚点 + 图像平移量 - 新锚点`。不改深度、帧时长和事件索引。例如原脚底 75.22，整列下移 1，新脚底 80，挂点的相对 Y 减 3.78。方向偏移由当前原稿测得。

## 2. 用仓库自带资产验证同屏播放

在本目录使用 Godot 4.4.1。先运行 [单人检查](quality.md)。最后一条命令需要图形设备。

```sh
godot --headless --path viewer --import
godot --headless --path viewer --script res://ensemble.gd -- check res://pair.json
godot --path viewer --script res://ensemble.gd -- capture res://pair.json
```

[pair.json](viewer/pair.json) 使用同一张已持剑图集创建两个独立实例，24 fps × 3 秒。检查两个动作时间轴和共享环境。输出中 slots 与 one-shots 均为 0，只能证明双人播放。截图按帧号覆盖 `local-shots/ensemble/` 中的同名文件。检查本轮 shots 中的每个文件。

## 3. 换成项目自己的主角、NPC、装备和特效

复制 [ensemble.example.json](ensemble.example.json) 到 `viewer/local/ensemble/plan.json`。联调计划、角色配置和世界配置分别按各自文件所在目录解析路径。完整演示用的第三方图集未打包进仓库。

1. 用 [assemble.py](assemble.py) 分别生成 hero 和 npc 目录。主角使用无武器图集，NPC 保留 SpriteKiln 的逐帧时长和 tracks。用 `--fx` 在各自片段中登记 PixelFX 图集、起点、帧率和锚点。两个 scene.json 的 world 必须指向同一个文件。示例角色目录内为 `../../../sample/world.json`。
2. 先用 [check_gear.gd](check_gear.gd) 验证 Spiffy 独立槽。再将每件装备按角色格宽高、帧行及八方向对齐，导出透明图层。将握点与武器柄对齐，按朝向旋转，预先扣除身体和手掌遮挡区。槽层在身体上方绘制。不要直接拿单张武器图贴满角色格。
3. 填写 slot.items 和 slot.grips。grips 是按 `行号 × 8 + 方向列` 索引的 JSON 数组，每项例如 `{"hand":"right","x":53,"y":68,"dx":-8,"dy":23,"behind":false}`。保留未使用行的索引。播放器使用已对齐图层，运行时不再旋转。需要收起武器或整帧完全遮挡时另设验收方案，当前槽检查要求每个引用格非空且留边。
4. 每个演员填写 foot 世界坐标、heading 角度、actions。每条为 `[场景秒数, 动作名, 本次特效跟随的演员 ID]`，从 0 秒递增。第一次触发后特效独立播放。重复施法需另写动作起点。只支持单次特效。同动作的特效共用一个跟随目标。slot.changes 从 0 秒指定初始装备，中途切换再回到初始装备。时长要覆盖最后一组特效，采样率要足以观察每次切换。
5. 按项目设置相机、fps、duration 和 shots，帧号从 0 起。每次修改素材或 JSON 后重新导入。对同一计划分别执行无头检查和图形截图。

```sh
godot --headless --path viewer --import
godot --headless --path viewer --script res://ensemble.gd -- check res://local/ensemble/plan.json
godot --path viewer --script res://ensemble.gd -- capture res://local/ensemble/plan.json
```

## 4. 如何判定通过

- 对照计划核实演员数、采样帧数、实际装备切换序列、特效触发次数和截图。脚本不判断画面美感、持物是否精确贴手、贴图是否含旧武器或实际命中。动作边界与环绕由单人查看器另验。
- 保留源稿、每个角色的风格配置和清单、独立装备图层与挂点、联调计划、第三方许可及截图。记录预设镜头与手动环视的覆盖范围。换用户资产时重新测量锚点和遮挡。
- 栖霞阁复测使用 13 件叠层物件，主角 112 格、守卫 176 格。原先 18 格触顶和 8 格基线警告清零。通用计划固定机位采样 360 帧，钢剑 → 冰杖 → 钢剑，四种特效共触发五次，输出九张图。重新指定错误手别、取消回切或提前结束特效时均返回失败。此计划与原动态运镜演示分开验证。
