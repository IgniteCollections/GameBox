# 2D UI 成品库

[2D 导航](2d.md) · [角色与动画](2d-characters.md) · [3D 场景 UI](3d.md#ui)

先看要交付的界面，再选一套主素材。整套皮肤负责窗口、按钮和状态，图标库只补缺少的操作符号。先在真实游戏截图上试一个最复杂的窗口，再批量替换。

| 视觉方向 | 先看哪个成品 | 可以直接拿到什么 | 使用条件摘要 |
| --- | --- | --- | --- |
| 像素冒险 | [Kenney](#像素冒险) | 面板、按钮、滑条 | CC0 |
| 像素叙事 | [Kestrelwick](#像素叙事) | 九宫格、四态选项、动画条 | 免费样包 CC0 |
| HD-2D、暗黑奇幻 | [Classic Dark Fantasy](#高清奇幻与混合像素) | PNG、SVG、切片数据、Godot 主题 | 图形 CC0，字体另计 |
| 休闲卡通 | [CraftPix](#休闲卡通) | 丛林风弹窗与按钮 | 按站点免费素材许可 |
| 立体糖果风 | [Themey](#立体卡通) | Godot 4 可加载主题 | 分文件许可 |
| 科幻终端 | [EXE](#科幻终端) | Figma 源稿、PNG | CC BY 4.0 |
| 简约视觉小说 | [Simple GUI](#简约视觉小说) | Ren'Py 界面与演示 | 仅非商业，BY-NC-SA 4.0 |
| 现代极简 | [Tabler](#现代线性图标) | 设置等线性 SVG 图标 | MIT |
| 桌游剪影 | [Game-icons](#奇幻剪影图标) | 技能、道具 SVG 和 PNG | 按单图作者和许可 |

这里的 HD-2D 指像素角色与有景深、光照或高清背景的组合。它没有固定的 UI 分辨率。想保留复古观感就选像素面板，想呈现细金边和清晰中文就选高清皮肤。两种方式都让界面独立于场景的后处理。

## 像素冒险

**例子：带音量设置的暂停菜单。** [Kenney · UI Pack – Pixel Adventure](https://kenney.nl/assets/ui-pack-pixel-adventure) 标为 CC0，页面列出 500 件素材。

1. 点该包的 Download。捐赠弹窗可选 Continue without donating。解压后按同一种描边和色板挑一块面板、一套按钮与滑条，保留许可文件。
2. 在原始像素尺寸下找出边角和可重复的直边。按下文的九宫格方法制作面板。花纹边用平铺，避免把一个铆钉拉成长条。
3. 在面板内纵向排列继续、音量、退出。按钮文本独立渲染，滑条分轨道和拖动柄。把滑条值绑定到项目音量设置，重新打开时读取保存值。
4. 以整数倍放大并用最近邻采样。键盘打开菜单后焦点应落在继续，方向键可调音量，关闭后焦点回到游戏。检查按钮高亮时文字不跳动。

## 像素叙事

**例子：带头像和选项的 NPC 对话。** [Kestrelwick · UI Lite](https://kestrelwick.itch.io/ui-lite-free-pixel-art-ui-kit-dialogue-box-sampler-buttons-bars-text-box) 免费包包含完整 Parchment 对话主题。其他主题在另外的产品中。

1. 在 Download 区取 UI_Lite_Free_Pixel_UI.zip。选 Parchment 文本框、姓名牌、头像框、四态选择按钮和翻页箭头条。
2. 文本框按四角切片，姓名牌叠在上沿。头像裁入独立容器，正文区域预留头像宽度和内边距。换行由文字控件处理。
3. 对照图像把四个状态映射到选项控件。按箭头条的单帧宽度切帧，最后一个字出现后再循环播放。按确认键时先补全文字，下次才翻页。
4. 用无头像、超长姓名、三行中文和三个选项测试。隐藏头像时收回占位。分支出现后暂停翻页，避免一次输入跨过两个节点。

## 高清奇幻与混合像素

**例子：像素队员配高清装备窗。** [Amompharetus · Classic Dark Fantasy RPG UI Kit](https://amompharetus.itch.io/classic-dark-fantasy-rpg-ui-kit) 包含 114 张 PNG、98 份 SVG 和 Godot 4 主题。图形、切片元数据与主题标为 CC0，字体为 OFL 1.1。

1. 下载 Classic Dark Fantasy RPG UI Kit.zip。先检查 README.txt 和 nine_slice_margins.json。用暗铁面板做装备窗，内凹石板做物品格，羊皮纸做说明。
2. Godot 4 项目先在副本中打开 demo_hud.tscn，核对依赖后将 classic_rpg_theme.tres 赋给装备窗根控件。其他引擎按 JSON 的每张图边距配置九宫格，避免所有控件套同一数值。
3. 以 1920 × 1080 为示例，世界层可用 640 × 360 放大三倍，UI 层保留输出分辨率。32 × 32 的角色头像以最近邻显示为 96 × 96。面板、图标和中文字体独立选清晰度，中文使用有授权且覆盖所需字形的字体。
4. 物品格绑定装备数据，选中时更新右侧名称、属性和角色预览。让场景景深、辉光只影响世界层。分别在亮雪地和暗地牢打开背包，检查金边、文字和角色像素是否清晰。
5. 在 1366 × 768 等非整数比例窗口复查。像素层可用整数倍加留边，布局层按可用区域重新排版。若整体过于精细，保留布局并改试上面的像素冒险皮肤。

## 休闲卡通

**例子：丛林闯关结算窗。** [CraftPix · Free Jungle Cartoon 2D Game UI](https://craftpix.net/freebies/free-jungle-cartoon-2d-game-ui/) 提供矢量源素材及 139 张 PNG。按[免费素材许可](https://craftpix.net/file-licenses/)使用，避免把原文件作为素材包再次分发。

1. 走页面的免费下载流程，实测需要登录，本轮未取得源包。先用 PNG 核对弹窗与按钮，只有需要改比例或拆除内嵌文字时才编辑矢量源稿。
2. 将装饰叶片和木牌主体分开处理。叶片固定在角上，木牌中部伸缩。分数、关卡名和奖励数量改成动态文本。
3. 按钮分配给重试与下一关，结算完成前禁用下一关。点击后锁定输入，场景切换只执行一次。
4. 测试零分、六位分数、最后一关和窄屏。最后一关把下一关切换为返回地图，检查装饰没有遮挡触摸区域。

## 立体卡通

**例子：商店购买确认窗。** [Wadlo · Themey 的 Clashy](https://github.com/wadlo/Themey/tree/678c5574b3a9274437c0c1e0ac15395056b5fc5f/src/addons/Themey/themes/clashy) 是带高光与厚边的平面 UI。适合希望直接套用 Godot 4 主题的项目。

1. 从[固定版本源码包](https://github.com/wadlo/Themey/archive/678c5574b3a9274437c0c1e0ac15395056b5fc5f.zip)取 src/addons/Themey/themes/clashy 整个目录。核对仓库 LICENSE 和 IMAGES_LICENSE。非图片文件按 MIT，普通图形按 CC0，另用 Material 图标时查 Apache 2.0，字体另查随附许可。
2. 放到 res://addons/Themey/themes/clashy/。该版本的 [clashy.tres](https://github.com/wadlo/Themey/blob/678c5574b3a9274437c0c1e0ac15395056b5fc5f/src/addons/Themey/themes/clashy/clashy.tres) 按此路径引用 graphics 和 panels。单独复制主题文件会缺依赖。
3. 给确认窗根 Control 设置 Theme。标题的 Theme Type Variation 选 Label_Title，购买按钮选 SuccessButton，取消用普通 Button，危险操作可用 DangerButton。为中文设置字体回退。
4. 用余额不足、足够和连续点击验证禁用态、悬停态与按下态。重新打开项目检查依赖；若主题失效，先查路径大小写及子目录完整性。

## 科幻终端

**例子：驾驶舱导航切页。** [cjlaserna · EXE Mini SciFi UI Pack](https://cjlaserna.itch.io/exe) 提供 Figma 和 PNG，按 CC BY 4.0 署名。

1. 通过 Download Now 获取 EXE - Mini Scifi UI Pack.zip。需要改线条或配色时用作者链接的 Figma 文件，直接接入时使用 PNG。
2. 取同尺寸的白、黑、蓝按钮。按项目定义区分未选、选中和禁用，同时加入下划线或指示点，让状态不只靠颜色区分。
3. 将导航、雷达、通讯绑定到同一个单选组，切换时只显示对应面板，手柄焦点与当前页分开表达。
4. 在明暗场景中检查细线和焦点。署名示例为「EXE Mini SciFi UI Pack · cjlaserna · https://cjlaserna.itch.io/exe · https://creativecommons.org/licenses/by/4.0/ · 已调整配色」。按实际改动填写。

## 简约视觉小说

**例子：非商业短篇的对话、存档和设置界面。** [lenlen403 · Simple GUI Kit for Ren'Py](https://lenlen403.itch.io/simple-gui-kit-for-renpy) 提供 1920 × 1080 工程。CC BY-NC-SA 4.0 仅适用于符合非商业条件的使用。计划销售时优先换用上方 CC0 皮肤。

1. 实测下载名为 simple gui kit.7z。解压到独立目录。原包的两个开发用 .rpe 插件在 Ren'Py 8.6.2 下触发 pygame_sdl2.rwobject 导入错误。保留原包，在干净项目的 game 目录仅复制 gui、images、audio、.rpy、.ttf 和 .otf。不要复制插件、旧 .rpyc、存档和缓存。按[验证步骤](../checks/README.md)运行分支测试。
2. 新项目可基于副本替换剧情。已有项目逐项比较 gui.rpy、screens.rpy 和资源路径，合并所需界面，保留自己的剧情、存档标识和自定义屏幕。
3. 配置中文字体和换行，分别打开对话、选择、历史和存读档界面。验证旧存档可读、长文本不遮住快捷按钮。
4. 署名 lenlen403 并链接作品页，附[许可](https://creativecommons.org/licenses/by-nc-sa/4.0/)、注明改动。分发改编界面时遵循相同许可，另核对字体条款。

## 现代线性图标

**例子：极简设置入口。** [Tabler Icons](https://tabler.io/icons) 的 [Settings 原始 SVG](https://raw.githubusercontent.com/tabler/tabler-icons/main/icons/outline/settings.svg) 可直接获取。保留[项目 MIT 声明](https://github.com/tabler/tabler-icons/blob/main/LICENSE)。

1. 搜索 settings，挑 Outline 系列，保存 SVG。返回、关闭等操作也选同系列，统一描边粗细。
2. 如引擎不解析 currentColor，先指定实际填充或描边颜色。按目标尺寸导入，或导出透明 PNG。不要将 SVG 源码当位图导入。
3. 将图标放在比图形更大的按钮中，设置「设置」提示和可访问名称，按钮连接设置弹窗。关闭弹窗后焦点返回入口。
4. 在 100% 和 150% 缩放下检查线条与点击区域，测试鼠标、手柄和深色背景。

## 奇幻剪影图标

**例子：快捷栏生命药剂。** [Game-icons · Heart bottle](https://game-icons.net/1x1/lorc/heart-bottle.html) 作者 Lorc，CC BY 3.0。[站点说明](https://game-icons.net/faq.html)要求按所选图标核对作者。

1. 进入单图页，设置前景色、透明背景和留白，下载 SVG 或 PNG。保留作者、链接与许可。
2. 放入主皮肤的道具槽，数量、快捷键和冷却遮罩各用独立层。数量为零时禁用操作，仍保留说明。
3. 用数量 0、1、99 和冷却中的状态测试。缩到目标尺寸检查瓶内爱心是否仍能识别，必要时加大剪影占比。
4. 在鸣谢中写明「Heart bottle · Lorc · [原作](https://game-icons.net/1x1/lorc/heart-bottle.html) · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)」，按实际情况注明改色或裁切。

## 九宫格与交付检查

以假设的 40 × 32 面板为例，左右角各宽 6，上下角各高 5。先切出四角，再让中间的 28 × 22 区域伸缩。横边只沿 X 伸缩，竖边只沿 Y 伸缩。内容内边距可大于切片边距，让文字避开装饰。Godot 的 [StyleBoxTexture](https://docs.godotengine.org/en/4.4/classes/class_styleboxtexture.html) 可用于按钮和面板主题。用包内实际边距替换示例数字。

交付时保留资源页、作者、下载版本、许可与修改记录。用目标游戏的最短和最长文字检查正常、聚焦、按下、禁用四态。核对原始素材是否允许进入共享仓库。以上是选型和接入步骤，资源页列出的内容与工程实测应分开记录。
