# Local CLI and MCP · 本地使用

Requires Node.js 22+ and npm. Run `npm ci --ignore-scripts` in this folder. Run `node scripts/cli.mjs jade local/Jade` for the original swordsman, or replace jade with [a design JSON](assets/lantern.json). Choose a fresh destination on each run. See [SKILL.md](SKILL.md) for shape and animation fields.

## Sprite stacking

From this skill directory, build into a new folder. Use Godot 4.4.1 for the viewer. Replace `jade` with `assets/lantern.json` and choose another output folder for the custom example.

```sh
npm ci --ignore-scripts
node scripts/cli.mjs jade local/Qixia
godot --headless --path local/Qixia/stack --import
godot --headless --path local/Qixia/stack -- check
godot --path local/Qixia/stack
```

The CLI and MCP return the same `stack` project path. Drag to orbit, press V to compare the mesh, G to separate groups of eight slices and [ or ] to change the height cutoff. In the Jade courtyard, enter inspection with T first. Outside inspection, use WASD to move and J/K for combat. In the custom viewer, Space cycles clips. Custom designs require explicit part shapes, pivots and motion tracks. A single image needs manual interpretation of hidden surfaces.

1. 从参考图确定正侧背轮廓和关节，按照灯笼 JSON 填写截面、曲线、轴心和动作。构建后对照 report.json。独立 PNG 在 layers/，Y000 从脚底起算，空层跳过，文件编号和透明留白要保留。
2. stack/ 是独立工程。layers.png 每行 13 格，每格 208 × 208。zones.png 红通道是部件编号，必须无损导入。parts.json 记录轴心和原点。切片按部件挂到 GLB 节点，同一层可跨多个关节。修改设计后重新构建，独立 PNG 仅供查看和外部使用。
3. 剑仙按 T 进入拆解，G 展开或收拢，Shift 加滚轮查看横截面。两种工程都能左键拖转、按 V 对比网格、用方括号调整截面。自定义工程按空格切换动作。检查平视细缝、袖口穿插和武器握点。沿厚度重复采样五次可以减轻露缝，仍需检查大角度转动。
4. 验收时对照日志的 occupied heights、pixels 和 joints 与报告的 layers、voxels 和 parts。剑仙应为 152 层、173092 像素、11 部件，灯笼应为 33 层、3229 像素、2 部件。导出时在 Godot 过滤器中包含 parts.json。发行 Godot 程序时随附引擎许可和第三方声明。

Jade only · 剑仙实机对照图和 9 秒动画，使用带图形设备的环境运行。输出在 local/Qixia/shots。

```sh
godot --path local/Qixia/stack -- slices
godot --path local/Qixia/stack -- demo
ffmpeg -framerate 24 -i local/Qixia/shots/demo%03d.png -c:v libx264 -pix_fmt yuv420p local/Qixia/Stack.mp4
```

## MCP over stdio

在客户端的 MCP 配置中合并以下条目。将两个路径替换为工具包入口和允许写入的输出根目录。服务无需端口或密钥。直接运行 Node，避免 npm 日志干扰标准输入输出。

```json
{
  "mcpServers": {
    "gamebox-voxel": {
      "command": "node",
      "args": ["E:/Repo/GameBox/skills/gamebox-voxel/scripts/mcp.mjs", "E:/Repo/GameBox/outputs/voxel"]
    }
  }
}
```

- `voxel_build` with `{"preset":"jade"}` builds the original character. The result includes paths, voxel count, triangle count, clip names and validation counts.
- `voxel_example` with `{}` returns a lantern. Edit the object and pass it as the design field of `voxel_build` with preset set to custom. Each build creates a unique folder. The service accepts no code or file paths in the design.
- 自定义限制为最多 64 个部件，750,000 个占用体素，250,000 个外露单元面和 1024² UV 图集。遇到预算或图集溢出时减小尺寸或拆成独立模型。

## 验收与交付

| 文件 | 用途 |
| --- | --- |
| atlas/layers.png、zones.png、parts.json | 从低到高按行排布的 156 层切片，每层 208²，13 列。zones 的红通道存部件编号，绿通道存色板索引 |
| *.bbmodel | Blockbench 4.10 格式的静态自由网格与内嵌颜色图，8 体素为一个编辑单位 |
| godot/*.glb | 带 UV、颜色图和局部刚性动画的模型，可独立导入 |
| godot/brocade.png、flow.png | 颜色图和物体空间法线图。flow 供配套着色器读取，不能直接当作切线空间法线 |
| report.json | 部件、占用体素、三角面、动作和 glTF 校验统计 |

原版预设可直接用 Godot 4.4.1 打开 local/Jade/godot/project.godot。1–4 切换动作，空格暂停，R 切换旋转，L 切换光照，B 切换台座。剑光、描边和脚底补偿属于展台。独立 GLB 只包含模型和动作。

```sh
godot --path local/Jade/godot --import
godot --path local/Jade/godot -- views
godot --path local/Jade/godot -- all
ffmpeg -framerate 24 -i local/Jade/renders/slash%03d.png local/Jade/slash.gif
```

## Source and reproducibility

The design, original motion tracks and Godot stage come from GameBox’s Qingping study. The earlier model.mjs and export.mjs were split into a reusable volume builder, the Jade recipe and the mesh exporter. scripts/extract-motion.mjs is only for migrating the original linear clips. No third-party model or checkpoint is required. Use `npm test` to compare the original geometry, node transforms, texture and clip samples against their reference digest and exercise a real MCP client.

Dependencies are pinned in package-lock.json. [pngjs](https://github.com/pngjs/pngjs) writes images, [glTF Transform](https://github.com/donmccurdy/glTF-Transform) builds the GLB, [glTF Validator](https://github.com/KhronosGroup/glTF-Validator) checks it, [Zod](https://github.com/colinhacks/zod) validates designs and the [MCP SDK](https://github.com/modelcontextprotocol/typescript-sdk) provides stdio. Godot and FFmpeg are optional preview tools.
