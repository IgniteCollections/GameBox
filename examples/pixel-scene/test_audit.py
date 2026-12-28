import tempfile
import unittest
from pathlib import Path

from PIL import Image

from assemble import read, write
from audit import audit


class TestAudit(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.scene = self.root / "scene.json"
        self.style = self.root / "style.json"
        self.out = self.root / "out"
        self.image = Image.new("RGBA", (32, 5))
        for col in range(8):
            self.image.putpixel((4*col+1, 3), (20, 30, 40, 255))
        self.image.save(self.root / "actor.png")
        self.image.save(self.root / "tile.png")
        write(self.root / "world.json", dict(T=1, S=1, H=1, maps=[
            dict(image="tile.png", rects=[[0, 0, 0]])]))
        actor = dict(cell=[4, 5], pivot=[2, 4], pixel_size=1)
        credit = dict(source="test", license="test", edits="test")
        write(self.style, dict(id="test", art="test", actor=actor, camera={}, background="ffffff",
              world=dict(S=1, H=1), credits=dict(scene=credit, actor=credit, world=credit),
              clips=["idle"], grounded_rows=[0], baseline_tolerance=0, palette_accents=["141e28"]))
        actor.update(image="actor.png", clips=[dict(name="idle", duration=1, frames=[0])])
        write(self.scene, dict(actor=actor, world="world.json", camera={}, background="ffffff"))

    def test_report(self):
        self.image.putpixel((0, 4), (255, 255, 255, 255))
        self.image.save(self.root / "actor.png")
        count, warnings = audit(self.scene, self.style, self.out)
        self.assertEqual(count, 8)
        self.assertEqual(len(warnings), 8)  # six duplicates, baseline, edge
        report = read(self.out / "manifest.json")
        self.assertEqual(len(report["files"]), 4)
        self.assertEqual(report["runtime"], "pending")
        self.assertTrue((self.out / "poses.png").exists())

    def test_empty_pose(self):
        self.image.putpixel((1, 3), (0, 0, 0, 0))
        self.image.save(self.root / "actor.png")
        with self.assertRaisesRegex(ValueError, "Empty pose"):
            audit(self.scene, self.style, self.out)

    def test_locked_style(self):
        for key, value, error in [("camera", {"size": 3}, "Style mismatch"),
                                  ("palette_accents", ["ff0000"], "Missing locked"),
                                  ("credits", {}, "Missing credits")]:
            with self.subTest(key=key), self.assertRaisesRegex(ValueError, error):
                lock = read(self.style)
                write(self.root / "bad.json", {**lock, key: value})
                audit(self.scene, self.root / "bad.json", self.out)

    def test_bad_timing(self):
        config = read(self.scene)
        config["actor"]["clips"][0]["durations_ms"] = [700]
        write(self.scene, config)
        with self.assertRaisesRegex(ValueError, "Timing"):
            audit(self.scene, self.style, self.out)
