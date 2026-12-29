"""Exercise the offline entry point and the upstream dispatch contract."""

import hashlib
import json
from pathlib import Path
import struct
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch
import zlib

import talus


HERE = Path(__file__).resolve().parent
SAMPLES = HERE / "samples"
FIXTURES = {
    "mountain": ("sample_794501_000.npy", 24, "fe7889fb5734fb16ef434077097dca236e760e909d49e6c8032bbfc72de360a1"),
    "wetland": ("sample_794201_000.npy", 8, "67c62daf5f65f217aec32dc938e0c961f1b224d9fbea5705b966ab73b2b2a25d"),
    "volcano": ("sample_794801_000.npy", 20, "39674379d25e969a74f90a71c9f15c057870194ae7acc505eae7ced3ffc7efc3"),
}


def cli(*args):
    return subprocess.run(
        [sys.executable, "-B", str(HERE / "talus.py"), *map(str, args)],
        capture_output=True, text=True, check=False,
    )


def png_alpha(path):
    data = path.read_bytes()
    if data[:8] != b"\x89PNG\r\n\x1a\n":
        raise ValueError("not a PNG")
    blocks = {}
    pos = 8
    while pos < len(data):
        size, kind = struct.unpack_from(">I4s", data, pos)
        payload = data[pos + 8:pos + 8 + size]
        checksum = struct.unpack_from(">I", data, pos + 8 + size)[0]
        if zlib.crc32(kind + payload) != checksum:
            raise ValueError("bad PNG checksum")
        blocks[kind] = payload
        pos += 12 + size
    if (struct.unpack(">IIBBBBB", blocks[b"IHDR"]) != (64, 64, 8, 6, 0, 0, 0)
            or pos != len(data) or blocks[b"IEND"] != b""):
        raise ValueError("invalid slice format")
    data = zlib.decompress(blocks[b"IDAT"])
    if len(data) != 64 * 257 or any(data[::257]):
        raise ValueError("invalid PNG scanlines")
    return [data[z * 257 + x * 4 + 4] for z in range(64) for x in range(64)]


class TerrainTest(unittest.TestCase):
    def test_real_rasters_and_slice_occupancy(self):
        with TemporaryDirectory() as tmp:
            for name, (filename, relief, digest) in FIXTURES.items():
                with self.subTest(name=name):
                    output = Path(tmp) / name
                    result = cli("import", "--preset", name, SAMPLES / "raw" / filename, "--out", output)
                    self.assertEqual(result.returncode, 0, result.stderr)
                    recipe = json.loads((output / "recipe.json").read_text())
                    heights = json.loads((output / "heights.json").read_text())
                    self.assertEqual(heights["source_sha256"], digest)
                    for key in ("S", "H"):
                        self.assertEqual(heights[key], recipe[key])
                    self.assertEqual(heights["origin"], recipe["objects"][0]["origin"])
                    self.assertEqual((heights["width"], heights["depth"]), (64, 64))
                    tops = heights["top_layer"]
                    self.assertEqual(len(tops), 4096)
                    self.assertEqual((min(tops), max(tops)), (0, relief))
                    folder = output / recipe["objects"][0]["folder"]
                    self.assertEqual(sorted(p.name for p in folder.iterdir()),
                                     [f"Y{y:03}.png" for y in range(relief + 1)])
                    for y in range(relief + 1):
                        self.assertEqual(png_alpha(folder / f"Y{y:03}.png"),
                                         [255 if y <= top else 0 for top in tops])
                    for file in output.rglob("*"):
                        if file.is_file():
                            published = SAMPLES / name / file.relative_to(output)
                            if file.suffix == ".png":
                                self.assertEqual(png_alpha(published), png_alpha(file))
                            else:
                                actual = json.loads(file.read_text())
                                expected = json.loads(published.read_text())
                                for key in ("p03", "p97"):
                                    if key in actual:
                                        self.assertAlmostEqual(actual.pop(key), expected.pop(key), places=12)
                                self.assertEqual(actual, expected)

    def test_bad_inputs_and_no_clobber(self):
        fixture = SAMPLES / "raw" / FIXTURES["mountain"][0]
        raster = fixture.read_bytes()
        offset = len(raster) - 64 * 64 * 4
        with TemporaryDirectory() as tmp:
            path = Path(tmp)
            output = path / "output"
            bad = path / "bad.npy"
            for data in (
                b"not a raster", raster[:-1], raster + b"x",
                raster[:offset] + b"\0" * (64 * 64 * 4),
                raster[:offset] + struct.pack("<f", float("nan")) + raster[offset + 4:],
                raster[:offset] + struct.pack("<f", 2) + raster[offset + 4:],
                raster[:offset].replace(b"(64, 64)", b"(32, 64)") + raster[offset:],
                raster[:offset].replace(b"<f4", b"|O8") + raster[offset:],
                raster[:offset].replace(b"False", b"True ") + raster[offset:],
            ):
                bad.write_bytes(data)
                result = cli("import", "--preset", "mountain", bad, "--out", output)
                self.assertEqual(result.returncode, 1, result.stderr)
                self.assertTrue(result.stderr.startswith("talus:"), result.stderr)
                self.assertFalse(output.exists())
            output.mkdir()
            sentinel = output / "keep"
            sentinel.write_text("keep")
            self.assertNotEqual(cli("import", "--preset", "mountain", fixture, "--out", output).returncode, 0)
            self.assertEqual(sentinel.read_text(), "keep")
            self.assertEqual(list(output.iterdir()), [sentinel])

    def test_sampler_dispatch_and_cleanup(self):
        with TemporaryDirectory() as tmp:
            folder = Path(tmp)
            out = folder / "sample"
            checkpoint = folder / "test.pt"
            checkpoint.write_bytes(b"stub")
            args = ("sample", "--preset", "wetland", "--seed", "794201", "--checkpoint", checkpoint, "--out", out)
            rejected = cli(*args)
            self.assertEqual(rejected.returncode, 1)
            self.assertIn("official Talus-3", rejected.stderr)
            self.assertFalse(out.exists())
            fixture = SAMPLES / "raw" / FIXTURES["wetland"][0]

            def write_sample(command, *, check):
                self.assertTrue(check)
                self.assertIn("from nullscape.cli import main", command[2])
                self.assertEqual(command[3:], [
                    "sample", "--checkpoint", str(checkpoint), "--device", "cpu",
                    "--archetype", "islands", "--n", "1", "--seeds", "794201",
                    "--formats", "npy", "--no-previews", "--out", str(out),
                    "--prop", "water_fraction=0.35", "--prop", "relief=0.11",
                ])
                (out / fixture.name).write_bytes(fixture.read_bytes())

            with patch.object(talus, "CHECKPOINT_SHA256", hashlib.sha256(b"stub").hexdigest()):
                with patch.object(talus.subprocess, "run", side_effect=subprocess.CalledProcessError(2, "stub")):
                    with self.assertRaises(subprocess.CalledProcessError):
                        talus.sample(checkpoint, out, "wetland", 794201)
                    self.assertFalse(out.exists())
                with patch.object(talus.subprocess, "run", side_effect=write_sample):
                    talus.sample(checkpoint, out, "wetland", 794201)
                self.assertEqual((out / fixture.name).read_bytes(), fixture.read_bytes())


if __name__ == "__main__":
    unittest.main(verbosity=2)
