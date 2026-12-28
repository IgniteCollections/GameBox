"""Small synthetic inputs for the two atlas formats. No upstream checkout needed."""
import tempfile
import unittest
from pathlib import Path

from PIL import Image

from assemble import DIRECTIONS, assemble, read, write


class TestAssembly(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.target = self.root / "preview"
        self.scene = Path(__file__).parent / "viewer/sample/scene.json"
        self.npc = self.root / "unit.json"
        self.fx = self.root / "spark.json"
        image = Image.new("RGBA", (4, 16))
        views, frames = {}, {}
        for d, direction in enumerate(reversed(DIRECTIONS)):
            keys = []
            for i in range(2):
                key = f"{direction}_{i}"
                keys.append(key)
                image.putpixel((i*2, d*2), (d, i, 42, 255))
                frames[key] = {"frame": dict(x=i*2, y=d*2, w=2, h=2)}
            views[direction] = dict(frames=keys, durations=[80, 170], events={"1": ["hit"]},
                                    sockets={"tip": [[d, 1, 1], [d, 2, -1]]})
        image.save(self.root / "unit.png")
        spec = dict(frame_size=2, pivot=dict(x=1, y=1.75),
                    animations={"strike": dict(loop=False, directions=views)})
        write(self.npc, dict(meta={"image":"unit.png"}, frames=frames, spritekiln=spec))
        fx = dict(id="test", fps=30, frames=1, columns=1, frameSize=[4,16], pivot=[2,12], loop=False)
        write(self.fx, dict(meta=dict(pixelfx=fx, image="unit.png"), frames=[{}]))

    def test_reorder_timing_and_tracks(self):
        assemble(self.scene, self.target, self.npc, [("strike", ".08", self.fx)])
        actor = read(self.target / "scene.json")["actor"]
        self.assertEqual(actor["pivot"], [1, 1.75])
        clip = actor["clips"][0]
        self.assertEqual(clip["durations_ms"], [80, 170])
        self.assertEqual(clip["duration"], .25)
        self.assertEqual(clip["effects"][0]["pivot"], [2, 12])
        with Image.open(self.target / actor["image"]) as out:
            for i in range(2):
                for d in range(8):
                    self.assertEqual(out.getpixel((2*d, 2*i)), (7-d, i, 42, 255))
        self.assertEqual(read(self.target / "tracks.json")["strike"]["s"]["sockets"]["tip"][1], [7,2,-1])

    def test_native_art_and_no_overwrite(self):
        assemble(self.scene, self.target, effects=[("cut", "0", self.fx)])
        actor = read(self.target / "scene.json")["actor"]
        self.assertEqual((self.target / actor["image"]).resolve(), self.scene.with_name("eight.png").resolve())
        with self.assertRaises(ValueError):
            assemble(self.scene, self.target)

    def test_reject_direction_timing_drift_and_bad_fx(self):
        doc = read(self.npc)
        doc["spritekiln"]["animations"]["strike"]["directions"]["e"]["durations"] = [100, 150]
        write(self.npc, doc)
        with self.assertRaisesRegex(ValueError, "timeline"):
            assemble(self.scene, self.target, self.npc)
        with self.assertRaisesRegex(ValueError, "FX clip"):
            assemble(self.scene, self.target, effects=[("missing", "0", self.fx)])
        self.assertFalse(self.target.exists())
