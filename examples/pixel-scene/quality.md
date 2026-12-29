# 像素资产验收 · Pixel scene QA

[场景制作](README.md) · [工具分工](tools.md) · [GameBox Skill](../../skills/gamebox/SKILL.md)

**English.** Route a brief from the repository root. Compare a small sample at gameplay size before producing a batch. Copy the example lock per actor, keeping the shared world and camera. Run the audit from this directory with Python 3.10+ and Pillow 10+. Review the pose sheet, then check playback and capture with Godot 4.4.1. Technical success leaves art and runtime review pending. Repacking the original poses cleared all 18 top-edge warnings.

## 1. 先按交付物分流

从仓库根目录执行。Windows 可把 python 换成 py。

```sh
python skills/gamebox/scripts/route.py --brief "把青萍剑仙放进能转镜头的栖霞阁"
python skills/gamebox/scripts/route.py --eval
```

示例返回 stack 和 hero，分别制作水平切片和独立八方向图集。守卫走 npc，动态武器走 gear，剑气走 fx，独立体素手办走 voxel。只加载需要的配方。先读项目引擎版本，用户明确指定的工具、范围和例外优先。

[分流器](../../skills/gamebox/scripts/route.py)用关键词给出候选，遇到常见否定词或无匹配时回到 SKILL 判断。改规则时在[用例表](../../skills/gamebox/scripts/routes.json)加入正例和易混淆的反例。空数组表示需要人工或模型理解。测试比较完整候选集合和配方路径。另用真实助手检查其选择，例如“NPC 换装，不要特效”应选 NPC 和装备，不能启用 PixelFX。脚本不测模型触发率。

## 2. 在批量制作前锁定样片

复制 [qixia.style.json](qixia.style.json)，按项目设计填写。先用一个主角、一位守卫、一个建筑和一件装备在相同机位分别试摆。以实际游戏尺寸对照剪影、配色、持物手、光照和像素密度。保留基准截图。出现问题先改样片，避免从待检场景自动覆盖基准。

| 配置 | 如何填写 |
| --- | --- |
| id、art | 资产版本和人工检查的视觉特征，例如红发带能否从屋檐前辨认 |
| camera、background、world | 与 scene.json 的相机、背景以及 world.json 的水平密度 S、垂直密度 H 一致 |
| actor、clips | 每个角色独立设置格宽高、脚底坐标、每像素世界长度及必需动作名。NPC 可以有更宽的武器留白 |
| palette_accents | 在使用中的姿势中必须出现的不透明 RGB 色值，六位十六进制。空数组关闭。完整配色仍需目检 |
| grounded_rows、baseline_tolerance | 仅填确定站稳的图集行号，从零开始。比较可见像素底边和脚底锚点，容差单位为像素。拖地衣摆也可能触发提示 |
| credits | scene、actor、world 和用到的 effects 各填 source、license、edits。注明作者、来源、许可限制和修改。混合来源逐文件另附明细，未知许可标为待查并暂停分发 |

## 3. 生成清单并检查动作

以下命令在本目录执行。安装 Pillow 后即可检查仓库样例。每次选择单独的输出目录，避免误读旧结果。

```sh
python -m pip install "Pillow>=10"
python audit.py viewer/sample/scene.json qixia.style.json local/qa
python -m unittest discover -v
godot --headless --path viewer --import
godot --headless --path viewer -- check
godot --headless --script actor.gd -- check
godot --path viewer -- capture res://sample/scene.json cut 0.18
```

- [audit.py](audit.py) 读取场景、世界及关联的图集。镜头或规格漂移、缺少来源字段、空格、越界、时长不符、特效起点错误等会以非零码退出。只采信本次成功输出。
- `local/qa/manifest.json` 记录风格基准、文件角色、SHA-256、PNG 尺寸、动作及警告。文件定位为清单目录 / base / path。角色的贴图与同目录 tracks.json 一并登记。导出时另附可编辑源稿、许可文件和独立装备工程。
- `local/qa/poses.png` 每个引用行展示一次，按八方向排列。逐格看触边、重复方向、底线偏移。对称造型允许相同。透明背景检查仅验证存在透明像素。握点、双武器、实际脚滑、遮挡和特效命中仍需目检或实机测试。
- Godot 的 capture 会覆盖 local-shots 下的十张图。对比同一动作、时间和机位。另附引擎版本、命令、结果与未测项，保留清单中自动生成的 visual/runtime 初始状态。换装回切按 [tools.md](tools.md) 在独立工程验证。

## 4. 青萍剑仙与栖霞阁实测

单人通过后按[修复与同场景联调](ensemble.md)检查装备回切、人物遮挡与独立特效时钟。

![合拢、拆层与挥剑 0.18 秒的八向实机截图](qixia-review.png)

Godot 4.4.1 Mono，Windows，OpenGL Compatibility。上排为完整场景与拆层，下两排依次为正面、右前、右侧、右后、背面、左后、左侧、左前。截图拼版裁出近景中心区域。

| 检查 | 结果 |
| --- | --- |
| 仓库样例 | 16 个文件，13 件叠层物件。待机、跑步、挥剑、施法共引用 14 行 × 8 方向。方向切换、循环和收势通过。另测全图集 25 行 × 8 方向打包还原一致 |
| 画面复查 | 从原始大格重取第 8、9、24 行姿势，画布加高到 112，脚底下移 24 像素，18 个触边警告清零。播放帧的武器按右手挂点和方向遮挡合成，身体仍有镜像推测 |
| 本地扩展样例 | 主角 4 动作、3 个特效和 NPC 3 动作、1 个特效分别通过查看器检查。独立 Spiffy 武器槽 A → B → A 通过。扩展资产未随样例发布 |
| 未覆盖 | 实际碰撞命中和目标设备性能。仓库基础查看器只播放单人，另做的栖霞阁双人演示已验证 360 帧、钢剑 → 冰杖 → 钢剑及四组特效 |

方法参考 [create-game-assets](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/main/skills/disciplines/create-game-assets) 和 [触发评估](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/main/evals)。这里使用 GameBox 自有场景格式和本地检查脚本。
