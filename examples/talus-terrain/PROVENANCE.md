# Talus-3 sample provenance · 样例来源

These three rasters are the exact model exports recorded in PokeEvolution PER-794. GameBox PER-820 converts them into example slices and shared height data. They were sourced from the local QA archive. The fixed release of [osfv/talus](https://github.com/osfv/talus/releases/tag/v3.0.0) is v3.0.0 at commit `36fb0bff823d02f67a36de00ef024e443b9f025a`. The upstream code and official weights are distributed under [Apache-2.0](TALUS-LICENSE). The examples contain model-generated terrain and GameBox processing. The checkpoint and upstream source are external dependencies.

三份栅格是 PokeEvolution PER-794 的真实模型输出，来自本地 QA 归档。GameBox PER-820 对它们做平滑、裁剪、量化、配色和切片。随附上游 Apache-2.0 许可副本。上游模型和权重需另行准备。

| Example | Archetype | Seed | Conditioning | Gaussian sigma | Top layer cap |
| --- | --- | --- | --- | --- | --- |
| Mountain 山地 | mountains | 794501 | mean_elevation=0.35, relief=0.30 | 0.8 | 24 |
| Wetland 湿地 | islands | 794201 | water_fraction=0.35, relief=0.11 | 1.1 | 8 |
| Volcano 火山 | ridges | 794801 | mean_elevation=0.37, relief=0.29 | 0.85 | 20 |

Original sampling used the EMA checkpoint at step 12000, macOS ARM64 CPU, PyTorch 2.9.1, 50 DDIM steps, quadratic spacing, guidance 2.0 on interval [0, 1], eta 0, and one sample per seed. The output resolution is 64 × 64. The model metadata records extent 4096 m, 64 m cells and a maximum encoding height of 1200 m. GameBox scales and quantizes these fields for a miniature environment.

```text
13b4297bd57b2305cfc30cdf934d22fb21bb241703b0565eacd7a76062b6a6d9  talus-3.pt (external)
fe7889fb5734fb16ef434077097dca236e760e909d49e6c8032bbfc72de360a1  samples/raw/sample_794501_000.npy
67c62daf5f65f217aec32dc938e0c961f1b224d9fbea5705b966ab73b2b2a25d  samples/raw/sample_794201_000.npy
39674379d25e969a74f90a71c9f15c057870194ae7acc505eae7ced3ffc7efc3  samples/raw/sample_794801_000.npy
```
