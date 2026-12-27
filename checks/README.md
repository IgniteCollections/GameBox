# 2D 实测清单

[资源导航](../docs/2d.md) · [UI](../docs/2d-ui.md) · [角色和动画](../docs/2d-characters.md) · [PixelFx](../docs/2d-particles.md)

实测环境为 Windows、PowerShell 7、Godot 4.4.1 Mono（GDScript、OpenGL Compatibility）和 Ren'Py 8.6.2。以下是资源接入测试。表中的通过范围限于对应操作，例如按钮触发不代表完整商店购买逻辑已测试。

## UI 验证范围

| 资源 | 本次实际运行的内容 |
| --- | --- |
| [Kenney](../docs/2d-ui.md#像素冒险) | 读取 Large tiles / Thick outline 下的 tile_0000.png，32 × 32，九宫格拉伸 |
| [UI Lite](../docs/2d-ui.md#像素叙事) | 导入 24 × 24 羊皮纸文本框，四边各取 8 像素，九宫格显示 |
| [Classic Dark Fantasy](../docs/2d-ui.md#高清奇幻与混合像素) | 保留资源根目录名称，实例化 demo_hud.tscn，渲染背包、血条、任务窗和技能栏 |
| [Themey](../docs/2d-ui.md#立体卡通) | 加载 Clashy 的 SuccessButton，换用五张纹理并模拟五次按下和释放，核对 pressed 次数 |
| [EXE](../docs/2d-ui.md#科幻终端) | 从 Normal Assets/buttons 导入 249 × 89 的 Color=Blue.png，显示为 TextureButton |
| [Tabler](../docs/2d-ui.md#现代线性图标) | Settings SVG 导入为 24 × 24，叠加在 EXE 按钮上 |
| [Game-icons](../docs/2d-ui.md#奇幻剪影图标) | Lorc 的 Heart bottle SVG 导入为 512 × 512，缩放到药剂按钮内 |
| [Simple GUI](../docs/2d-ui.md#简约视觉小说) | 原包插件不兼容，干净副本通过 lint，测试分别进入山地和海滩分支并等待对应台词 |
| [CraftPix](../docs/2d-ui.md#休闲卡通) | 免费下载弹出登录框，未获取文件、未运行 |

## 角色与特效验证范围

- 骑士用独立 PNG 播放待机 8 帧、跑动 9 帧和第一击 8 帧。按底边对齐，避免最后两帧变小导致脚底上跳。
- LPC 直接取固定版本的身体、腿甲、靴、胸甲、臂甲、头、头盔七层。每层 576 × 256，取第 3 行第 2 至 9 列，按 10 FPS 播放，隐藏再显示头盔后检查帧号同步。未测试网页版生成器的全部方向、武器和动作。
- Godot 官方 4.2-31d1c0c 版机器人样例在 4.4.1 运行。载入单张拆件图和 7 个已蒙皮的 Polygon2D，播放 run，检查左手新增挂点随骨骼移动。禁用样例的 4 倍 Camera2D，避免改变其他素材的取景。
- PixelFx 读取 PNG 和 JSON，逐帧检查矩形范围与时长，按元数据设置锚点。命中 16 帧、刀光 24 帧、爆炸 163 帧播完，火球 36 帧循环。见下方原始页面。
- 14/14 指 7 个 LPC 图层、3 组骑士动作和 4 个特效各收到一次结束或循环信号。骨架另测。
- 未执行 Piskel/Aseprite 手绘、Krita 从扁平插画拆件和重新绘制权重、PixelLab 在线补帧、Live2D 建模与导出。现成绑定和图集播放只能验证下游接入。

## 在 Windows 上复现

本地检查目录 local 和 vendor 由脚本管理，请勿把自己的项目放入其中。源码仓库不含第三方素材和引擎。执行前请阅读对应许可，尤其是非商业 Ren'Py 样例。不要将整个验证目录作为游戏发布。

1. 从上表链接获取以下原包，放到同一目录。默认读取当前用户 Downloads。已有本机缓存并且只想重跑时可跳过获取和解压。
2. 安装或使用现有 Godot 4.4.1，确保命令 godot 可用。用 Windows 自带 tar 解压 ZIP 和 7z。以仓库根目录为工作目录运行下列命令。

| 下载来源 | 脚本匹配的文件名 |
| --- | --- |
| Kenney | kenney_ui-pack-pixel-adventure.zip |
| UI Lite | UI_Lite_Free_Pixel_UI.zip |
| Classic Dark Fantasy | Classic Dark Fantasy RPG UI Kit.zip |
| EXE | EXE - Mini Scifi UI Pack.zip |
| [lotus_garden](https://lotus-garden.itch.io/pixel-knight-animated-character) | pixel knight.zip |
| Simple GUI | simple gui kit.7z |

~~~powershell
# 下载其余公开依赖，包括官方示例脚本和角色场景
./checks/get.ps1
./checks/extract.ps1 -Packages "$HOME/Downloads"
./checks/run.ps1
# 打开图形窗口并输出 checks/local/preview.png 和 fantasy.png
./checks/run.ps1 -Show
~~~

导入日志在 checks/vendor/import.log，运行日志在 checks/vendor/check.log。通过时末行显示 GameBox failures: 0。图形窗口自动关闭。若素材站更新了压缩包，先对照上表和脚本路径，检查当前文件名与目录结构。

3. 从 [Ren'Py 官网](https://www.renpy.org/latest.html)获取 SDK。将下方参数替换为实际 SDK 根目录。本机验证使用工作区内的便携版。

~~~powershell
./checks/renpy.ps1 -Sdk .work2d/renpy-8.6.2-sdk
~~~

原包中的 renpy-guiInspect.rpe 和 renpy-guiManipulatev0.6.0.rpe 随包存在，原始工程启动报错缺少 pygame_sdl2.rwobject。验证脚本复制界面、图片、音频目录、字体和 .rpy 到独立目录，排除两项开发插件、编译缓存和存档。检查末尾的 Test cases 为 2 passed 和 Status 为 PASSED。

## 依赖来源与许可记录

- [Hit spark](https://pixelfx.io/effects/impacts/hit-spark/)、[Sword slash](https://pixelfx.io/effects/melee/sword-slash/)、[Fireball](https://pixelfx.io/effects/fire/fireball/)、[Explosion](https://pixelfx.io/effects/explosions/small-explosion/) 使用 PixelFx 默认图集。分发前按[授权页](https://pixelfx.io/licenses/)保留许可及 Notices。
- [LPC 版本](https://github.com/LiberatedPixelCup/Universal-LPC-Spritesheet-Character-Generator/tree/505d947928f051c420a5e7edd495e7649c21855c)随检查下载 CREDITS.csv。正式使用时按部件核对许可和署名。
- [机器人场景](https://github.com/godotengine/godot-demo-projects/tree/4.2-31d1c0c/2d/skeleton)与 [Themey](https://github.com/wadlo/Themey/tree/678c5574b3a9274437c0c1e0ac15395056b5fc5f)按来源核对代码、贴图与字体许可。其余素材见各条目。截图仅在本机生成。
