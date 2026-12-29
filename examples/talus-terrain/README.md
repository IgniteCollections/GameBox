# Talus-3 terrain · 地形导入

GameBox turns a normalized Talus-3 heightfield into a terrain object for Sprite Stacking. The bundled real model exports and their converted examples work offline with Python 3.11+ and its standard library. The existing GameBox packer uses Godot 4.4.1. See [provenance](PROVENANCE.md) for the model release, parameters and hashes.

GameBox 将 Talus-3 归一化高度图转换为可叠层的地形物件。随附模型原始输出与转换样例可离线使用，仅需 Python 3.11+ 标准库。现有 GameBox 打包器使用 Godot 4.4.1。模型版本、参数和散列见[来源记录](PROVENANCE.md)。

## Offline import · 离线导入

Run from the GameBox root. Use a fresh destination for each import. 已有预生成成品供直接打包，以下命令可从原始高度图重建。

```sh
mkdir -p local/talus
python3 examples/talus-terrain/talus.py import --preset mountain examples/talus-terrain/samples/raw/sample_794501_000.npy --out local/talus/mountain
python3 examples/talus-terrain/talus.py import --preset wetland examples/talus-terrain/samples/raw/sample_794201_000.npy --out local/talus/wetland
python3 examples/talus-terrain/talus.py import --preset volcano examples/talus-terrain/samples/raw/sample_794801_000.npy --out local/talus/volcano
godot --headless --script examples/pixel-scene/pack.gd -- local/talus/mountain/recipe.json local/talus/mountain-packed
```

For wetland and volcano, pass the corresponding recipe and a distinct destination. To use prebuilt slices, point the packer to `examples/talus-terrain/samples/<preset>/recipe.json`. The packer writes `world.json` and `object0.png`. To view the stack in GameBox, place the packed directory inside the existing pixel-scene viewer project and point the viewer scene's `world` to its `world.json`. See the [viewer workflow](../pixel-scene/README.md#3-人物素材--actor).

湿地和火山只需换成对应配方及各自的打包目录。预生成切片配方位于 `examples/talus-terrain/samples/<preset>/recipe.json`。打包输出 `world.json` 与 `object0.png`，可放入现有查看器工程并在场景配置引用 `world.json`。

## Sample a new raster · 采样新高度图

Use the [pinned upstream release](https://github.com/osfv/talus/releases/tag/v3.0.0), the official `talus-3.pt`, and a caller-managed Python environment containing its `nullscape` package and PyTorch. Use the same environment to run the following command. It verifies the checkpoint hash and calls the upstream CPU sampler with one PyTorch thread. The command writes a NumPy file plus the sampler's metadata, then prints the raster path. Keep the checkpoint and local metadata out of version control.

在自行准备的 Talus-3 v3.0.0 Python 环境运行以下命令。程序验证官方权重散列，以单线程 CPU 调用上游采样器，输出高度图及采样元数据，最后打印高度图路径。将权重和本地采样元数据留在版本库外。

```sh
python examples/talus-terrain/talus.py sample --preset mountain --seed 794501 --checkpoint ./talus-3.pt --out local/talus/mountain-raw
python examples/talus-terrain/talus.py import --preset mountain local/talus/mountain-raw/sample_794501_000.npy --out local/talus/mountain-new
```

Use `wetland --seed 794201` or `volcano --seed 794801` with its own input/output directories to follow the other archived recipes. Change the seed for a new field. A ridge field supplies the volcano example's relief. Design a caldera or lava boundaries separately if the target map needs them.

湿地可用 `--preset wetland --seed 794201`，火山可用 `--preset volcano --seed 794801`。为每次采样和转换选择独立目录。火山样例采用山脊高度图和火山配色，火口、熔岩边界及湿地水面按目标地图另行设计。

## Coordinate contract · 坐标与数据

- Input / 输入为 64 × 64 row-major float32/float64 NumPy v1/v2, normalized to [0, 1]. The importer rejects pickle, missing or extra payload bytes, nonfinite or out-of-range samples, and fields without relief after clipping.
- Processing / 先按预设以最近边界扩展做高斯平滑，再按 3–97 分位裁剪拉伸，四舍六入五成双到整数层。MVP 的 8 位中间高度、手工路网、出生缓坡和通行规则由目标项目管理。源米制高程和海平面会在归一化中丢失。
- Contract / 栅格以 X 为列、Z 为行。The center of column `x` and row `z` is `((origin.x+x)/S, (origin.z+z)/S)`. Read `top_layer[z*width+x]` to compute `worldY = (origin.y+top_layer[z*width+x])/H`. The same cell is opaque exactly on layers `Y000` through `Y<top_layer>`, inclusive. Each layer uses the same origin and canvas. `recipe.json` is the GameBox input and `heights.json` serves positioning, gameplay or collision consumers.
- Relocation / 移动、缩放时同时更新配方和高度数据的 `origin`、`S`、`H`。Use discrete cell heights to match the visible steps. Smoothing at runtime changes where objects contact the slices.

## Checks · 验证

```sh
python3 -B examples/talus-terrain/test_talus.py
python3 -B skills/gamebox/scripts/route.py --eval
```

Tests reimport the real three rasters, check every layer's opacity against its height grid, exercise malformed inputs and preservation of existing outputs, and substitute a sampler process to check its dispatch contract. For visual or collision acceptance, pack in Godot and check the target scene at the intended scale.

测试会重新导入三份真实高度图，逐像素核对切片与高度数据，验证输入错误及已有输出保护，并以替身核对上游采样调用。外观与碰撞依照目标场景比例验收。
