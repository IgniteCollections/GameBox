"""Sample Talus-3 or import a heightfield as a GameBox scenery object."""

import argparse
import ast
import hashlib
import json
import math
from pathlib import Path
import shutil
import struct
import subprocess
import sys
import zlib


# Display palette, vertical relief in layers, and upstream sampling conditions.
PRESETS = {
    "mountain": (0.8, 24, (63, 69, 75), (196, 201, 193), "mountains",
                 ("mean_elevation=0.35", "relief=0.30")),
    "wetland": (1.1, 8, (35, 75, 76), (143, 163, 96), "islands",
                ("water_fraction=0.35", "relief=0.11")),
    "volcano": (0.85, 20, (48, 39, 48), (200, 106, 69), "ridges",
                ("mean_elevation=0.37", "relief=0.29")),
}
CHECKPOINT_SHA256 = "13b4297bd57b2305cfc30cdf934d22fb21bb241703b0565eacd7a76062b6a6d9"
# Match the archived upstream CPU runner and cap PyTorch's worker pools.
RUN_SAMPLER = (
    "import torch; torch.set_num_threads(1); torch.set_num_interop_threads(1); "
    "from nullscape.cli import main; raise SystemExit(main())"
)
SIZE = 64
SCALE = 8
ORIGIN = [-32, 0, -32]


def read_npy(path):
    """Read the 64 × 64 float rasters used by this pipeline, with no pickle support."""
    with path.open("rb") as file:
        prefix = file.read(8)
        if prefix[:6] != b"\x93NUMPY" or prefix[6:] not in (b"\x01\x00", b"\x02\x00"):
            raise ValueError("expected a NumPy v1 or v2 raster")
        length_size = 2 if prefix[6] == 1 else 4
        header_length = int.from_bytes(file.read(length_size), "little")
        if not 0 < header_length <= 1024:
            raise ValueError("invalid NumPy header length")
        header = file.read(header_length)
        if len(header) != header_length or not header.endswith(b"\n"):
            raise ValueError("truncated NumPy header")
        metadata = ast.literal_eval(header.decode("ascii").strip())
        formats = {"<f4": "<f", ">f4": ">f", "<f8": "<d", ">f8": ">d"}
        if (not isinstance(metadata, dict) or set(metadata) != {"descr", "fortran_order", "shape"}
                or metadata["shape"] != (SIZE, SIZE) or metadata["fortran_order"] is not False
                or not isinstance(metadata["descr"], str) or metadata["descr"] not in formats):
            raise ValueError("expected a row-major 64 × 64 float32 or float64 raster")
        item = struct.Struct(formats[metadata["descr"]])
        expected_bytes = SIZE * SIZE * item.size
        payload = file.read(expected_bytes + 1)
        if len(payload) != expected_bytes:
            raise ValueError("invalid NumPy payload length")
    samples = [value for (value,) in item.iter_unpack(payload)]
    if not all(math.isfinite(value) and 0 <= value <= 1 for value in samples):
        raise ValueError("expected finite normalized heights in [0, 1]")
    digest = hashlib.sha256(prefix + header_length.to_bytes(length_size, "little") + header + payload)
    return samples, digest.hexdigest()


def layer_grid(samples, sigma, relief):
    radius = round(4 * sigma)
    taps = range(-radius, radius + 1)
    weights = [math.exp(-0.5 * (delta / sigma) ** 2) for delta in taps]
    total = sum(weights)
    # Separable Gaussian with nearest-edge extension, followed by the MVP's 3–97% stretch.
    for stride in (SIZE, 1):
        filtered = []
        for index in range(SIZE * SIZE):
            coordinate = index // SIZE if stride == SIZE else index % SIZE
            origin = index - stride * coordinate
            filtered.append(sum(
                samples[origin + stride * min(SIZE - 1, max(0, coordinate + delta))] * weight
                for delta, weight in zip(taps, weights)
            ) / total)
        samples = filtered
    ordered = sorted(samples)

    def quantile(fraction):
        position = (len(ordered) - 1) * fraction
        left = int(position)
        return ordered[left] + (ordered[left + 1] - ordered[left]) * (position - left)

    low, high = quantile(0.03), quantile(0.97)
    if high - low <= 1e-12:
        raise ValueError("raster has no relief between the 3rd and 97th percentiles")
    return [round(relief * min(1, max(0, (value - low) / (high - low)))) for value in samples], low, high


def rgba_png(rows):
    def chunk(kind, data):
        return (struct.pack(">I", len(data)) + kind + data
                + struct.pack(">I", zlib.crc32(kind + data)))

    header = struct.pack(">IIBBBBB", SIZE, SIZE, 8, 6, 0, 0, 0)
    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header)
            + chunk(b"IDAT", zlib.compress(b"".join(b"\0" + row for row in rows)))
            + chunk(b"IEND", b""))


def write_json(path, value):
    path.write_text(json.dumps(value, indent=2) + "\n", encoding="utf-8")


def import_raster(source, output, preset):
    sigma, relief, dark, light, _, _ = PRESETS[preset]
    samples, source_hash = read_npy(source)
    layers, low, high = layer_grid(samples, sigma, relief)
    colors = [
        bytes([round(a + (b - a) * level / relief) for a, b in zip(dark, light)] + [255])
        for level in range(relief + 1)
    ]
    origin = ORIGIN.copy()
    output.mkdir()
    try:
        folder = output / "layers"
        folder.mkdir()
        for y in range(max(layers) + 1):
            pixels = [colors[y] if top >= y else b"\0\0\0\0" for top in layers]
            rows = (b"".join(pixels[i:i + SIZE]) for i in range(0, len(pixels), SIZE))
            (folder / f"Y{y:03}.png").write_bytes(rgba_png(rows))
        write_json(output / "heights.json", {
            "schema": "gamebox.heightfield.v1", "preset": preset,
            "source": source.name, "source_sha256": source_hash,
            "width": SIZE, "depth": SIZE, "origin": origin, "S": SCALE, "H": SCALE,
            "sigma": sigma, "p03": low, "p97": high, "top_layer": layers,
        })
        write_json(output / "recipe.json", {
            "S": SCALE, "H": SCALE, "group_size": 4,
            "objects": [{"folder": "layers", "origin": origin}],
        })
    except (Exception, KeyboardInterrupt):
        shutil.rmtree(output)
        raise


def sampler_command(checkpoint, output, preset, seed):
    _, _, _, _, archetype, properties = PRESETS[preset]
    command = [
        sys.executable, "-c", RUN_SAMPLER, "sample", "--checkpoint", str(checkpoint),
        "--device", "cpu", "--archetype", archetype, "--n", "1", "--seeds", str(seed),
        "--formats", "npy", "--no-previews", "--out", str(output),
    ]
    for prop in properties:
        command.extend(("--prop", prop))
    return command


def sample(checkpoint, output, preset, seed):
    if not 0 <= seed < 2**32:
        raise ValueError("expected a seed between 0 and 4294967295")
    if output.exists() or output.is_symlink():
        raise FileExistsError(f"choose a fresh output directory: {output}")
    with checkpoint.open("rb") as file:
        if hashlib.file_digest(file, "sha256").hexdigest() != CHECKPOINT_SHA256:
            raise ValueError("checkpoint does not match the official Talus-3 v3.0.0 release")
    output.mkdir()
    try:
        subprocess.run(sampler_command(checkpoint, output, preset, seed), check=True)
        rasters = list(output.glob("*.npy"))
        if len(rasters) != 1:
            raise ValueError("Talus did not produce exactly one .npy raster")
        read_npy(rasters[0])
    except (Exception, KeyboardInterrupt):
        shutil.rmtree(output)
        raise
    print(rasters[0])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="action", required=True)
    for name in ("sample", "import"):
        action = sub.add_parser(name)
        action.add_argument("--preset", required=True, choices=PRESETS)
        action.add_argument("--out", required=True, type=Path, help="new directory with an existing parent")
        if name == "sample":
            action.add_argument("--checkpoint", required=True, type=Path)
            action.add_argument("--seed", required=True, type=int)
        else:
            action.add_argument("raster", type=Path)
    args = parser.parse_args()
    try:
        if args.action == "sample":
            sample(args.checkpoint, args.out, args.preset, args.seed)
        else:
            import_raster(args.raster, args.out, args.preset)
    except (OSError, ValueError, SyntaxError, RecursionError, subprocess.CalledProcessError) as error:
        parser.exit(1, f"talus: {error}\n")


if __name__ == "__main__":
    main()
