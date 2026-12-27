# GameBox

[English](README.md) · **简体中文**　|　[AI Skill](skills/gamebox/SKILL.md) · [角色流水线](examples/character-pipeline/README.md) · [割草游戏复盘](docs/arena/README.md)

**GameBox 是给美术、开发者和 AI 助手用的游戏开发工具箱。** 从一张角色图出发，导出像素动作图集和带骨骼的体素模型，再检查同一个角色在不同战斗视角下是否清晰、好操作。

![《青萍守阵》四种模式的实机截图，上排为横版和 HD-2D，下排为俯视和 3D](docs/arena/views.png)

**一局战斗，四种视角。** [《青萍守阵》实战](docs/arena/README.md)记录了横版如何约束走位、HD-2D 如何用前景制造纵深，以及怎样烘焙俯视帧才能看清机器人的面罩。仓库收录设计复盘和实机图，试玩包单独保留。

## 从需求出发

| 目标 | 入口 |
| --- | --- |
| 单图生成角色 | [命令行、体型模板与绑定参数](examples/character-pipeline/README.md) · [水墨剑仙制作流程](examples/character-pipeline/three-forms.md) |
| 找可直接用的成品 | [2D UI](docs/2d-ui.md) · [精灵与骨骼](docs/2d-characters.md) · [PixelFx](docs/2d-particles.md) · [3D](docs/3d.md) |
| 还原参考动画里的振翅 | [翼骨、拍翼节奏与翼膜翻面](examples/winged-flight/README.md) |
| 了解哪些素材经过实测 | [Godot 和 Ren’Py 接入记录](checks/README.md) · [2D 导航](docs/2d.md) |
| 优化操作与性能 | [输入缓冲、固定步长与对象池](#按问题查找) |

中英文首页均包含安装和使用步骤。详细案例与素材指南以中文为主。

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

> $gamebox 用同一个剑仙做横版和俯视战斗，切换时保留血量和冷却。测试敌人在正上方时能否正确出剑。

**没有技能机制的助手**可以读取 [SKILL.md 原文](https://raw.githubusercontent.com/IgniteCollections/GameBox/main/skills/gamebox/SKILL.md)，或直接接收这个文件作为附件。请它按当前任务读取对应指南。技能提供工作步骤，实际导出还需要下方仓库代码和工具。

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

## 按问题查找

| 遇到的问题 | 推荐方法 | 适用场景 |
| --- | --- | --- |
| 落地前按了跳跃，角色却没跳 | [输入缓冲](#输入缓冲) | 平台跳跃、动作连招 |
| 一帧卡顿后，物理模拟结果明显变化 | [固定时间步长](#固定时间步长) | 自定义物理、战斗模拟 |
| 子弹密集时，频繁创建和销毁对象造成卡顿 | [对象池](#对象池) | 弹幕、飘字、短时特效 |

## 输入缓冲

把跳跃请求保留一小段时间。角色落地时，如果请求仍然有效，就执行一次跳跃并立即清除请求。

```text
初始化：跳跃截止时间 = -∞

按下跳跃键时：
    跳跃截止时间 = 游戏时间 + 0.1 秒

每次更新地面状态后：
    如果 角色在地面 且 游戏时间 < 跳跃截止时间：
        跳跃截止时间 = -∞
        执行跳跃()
```

**验证手感**：分别在落地前 50 毫秒和 150 毫秒按键。按示例参数，前者应在落地时起跳，后者应过期。持续按住按键也只应触发一次，因此要监听按下事件，并忽略按键自动重复。

## 固定时间步长

渲染帧率会波动。自己管理模拟循环时，可以累积经过的时间，每凑够一个固定步长就推进一次模拟。如果引擎已经提供固定频率的物理回调，直接在回调里更新即可。

```text
初始化：步长 = 1/60 秒，累计时间 = 0

每个渲染帧：
    累计时间 += min(本帧耗时, 5 × 步长)
    当 累计时间 >= 步长：
        更新模拟(步长)
        累计时间 -= 步长
    绘制画面()
```

**验证结果**：让角色以每秒 6 米的速度匀速移动。在 30、60 和 120 FPS 下分别运行 60 个模拟步，角色都应前进约 6 米。

示例每帧最多补算 5 步，超出的时间会被丢弃。这样能限制卡顿后的计算量，但模拟时间可能落后于现实时间。需要严格同步的联机逻辑应单独处理积压的模拟步。

## 对象池

先用性能分析器确认开销来自对象创建或销毁。以子弹为例，将退场的子弹放回空闲列表，下次发射时优先复用。

```text
初始化：空闲列表 = []

发射(位置, 方向, 伤害)：
    子弹 = 空闲列表为空 ? 新建未激活子弹() : 空闲列表.pop()
    子弹.重置(位置, 方向, 伤害, 寿命, 已命中目标 = [])
    子弹.激活()

回收(子弹)：
    如果 子弹未激活：返回
    子弹.停用并关闭碰撞()
    子弹.取消计时器和事件订阅()
    空闲列表.push(子弹)
```

**验证复用**：让第一发子弹命中目标后回收，再从另一处向同一目标发射。确认复用的子弹能再次命中，且不会被上一次的寿命计时器提前回收。对同一颗子弹连续调用两次回收，空闲列表应只增加一项。

## 后续收录方向

| 分类 | 计划收录 |
| --- | --- |
| 角色与镜头 | 离地跳跃宽限、镜头跟随、屏幕震动 |
| 玩法系统 | 状态机、技能冷却、掉落权重 |
| 关卡与数据 | 地图生成、配置校验、存档迁移 |
| 开发工具 | 资源批处理、调试面板、性能采样 |

## 贡献指南

欢迎通过 [Issues](https://github.com/IgniteCollections/GameBox/issues) 提出开发中遇到的问题，或提交 Pull Request 补充方法与工具。

每个条目尽量解决一个具体问题，说明适用场景、最小用法、验证步骤和已知限制。涉及特定引擎或第三方依赖时，请标明已验证的版本。新增条目后，在对应索引中补上入口。


## 素材与许可

第三方素材按各自许可使用。发布前核对原作者、修改范围和再分发条件。仓库未指定统一的开源许可，公开访问本身不授予代码或素材的使用许可。
