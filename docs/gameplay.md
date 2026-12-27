# Gameplay notes · 玩法附录

[GameBox](../README.md) · [中文首页](../README.zh-CN.md)

## Gameplay patterns

| Symptom | Change | Test |
| --- | --- | --- |
| A jump pressed just before landing disappears | Buffer a press for 100 ms. Consume it once when grounded. Ignore key repeats. | Press 50 ms and 150 ms before landing. Only the first should jump. |
| Movement changes with frame rate | Use the engine's physics callback or accumulate time in 1/60 s steps. | At 6 m/s, 60 simulation steps should travel 6 m at 30, 60 and 120 render FPS. |
| Frequent projectile creation causes spikes | Profile first. Reuse inactive instances and reset timers, collisions and previous hits. | Reuse a projectile against the same target and recycle it twice. The pool should gain one entry. |

[See the full pseudocode in Chinese](#按问题查找). A cap on catch-up steps limits work during a stall but can discard elapsed time. Account for that trade-off in synchronized simulations.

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
