"""Assemble a local GameBox preview from native sprites or SpriteKiln and PixelFX."""

import argparse
import json
import math
import os
from pathlib import Path
from tempfile import TemporaryDirectory

from PIL import Image


DIRECTIONS = "s se e ne n nw w sw".split()


def read(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def write(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def require(condition, message):
    if not condition:
        raise ValueError(message)


def local_png(folder, filename):
    path = (folder / filename).resolve()
    require(path.parent == folder.resolve() and path.suffix.lower() == ".png",
            "Keep PNG and JSON in the same directory")
    return Image.open(path).convert("RGBA")


def import_npc(path, out):
    doc = read(path)
    spec = doc["spritekiln"]
    size = spec["frame_size"]
    require(size > 0 and not spec.get("mirrors"), "Render all eight directions with mirror: false")
    rows, clips = [], []
    for name, anim in spec["animations"].items():
        views = anim["directions"]
        require(all(d in views for d in DIRECTIONS), f"{name}: missing direction")
        durations = views["s"]["durations"]
        require(durations and all(ms > 0 for ms in durations), f"{name}: invalid timing")
        for d in DIRECTIONS:
            require(views[d]["durations"] == durations and len(views[d]["frames"]) == len(durations),
                    f"{name}/{d}: directions need the same timeline")
        clips.append(dict(name=name, duration=sum(durations) / 1000, durations_ms=durations,
                          frames=list(range(len(rows), len(rows) + len(durations))), loop=anim["loop"]))
        for i in range(len(durations)):
            line = []
            for d in DIRECTIONS:
                frame = doc["frames"][views[d]["frames"][i]]
                box = frame["frame"]
                require(not frame.get("rotated") and not frame.get("trimmed")
                        and box["w"] == box["h"] == size, f"{name}/{d}: expected full cells")
                line.append((box["x"], box["y"]))
            rows.append(line)
    require(rows, "No animations")
    actor = dict(cell=[size, size], pivot=[spec["pivot"]["x"], spec["pivot"]["y"]], clips=clips)
    for key, source in (("image", doc["meta"]["image"]), ("normal_map", spec.get("normal_map")),
                        ("emissive_map", spec.get("emissive_map"))):
        if not source:
            continue
        atlas = local_png(path.parent, source)
        result = Image.new("RGBA", (8 * size, len(rows) * size))
        for row, line in enumerate(rows):
            for col, (x, y) in enumerate(line):
                require(0 <= x <= atlas.width-size and 0 <= y <= atlas.height-size, "Frame outside atlas")
                tile = atlas.crop((x, y, x + size, y + size))
                if key == "image":
                    require(tile.getbbox(), f"Empty pose {row}/{col}")
                result.paste(tile, (col * size, row * size))
        actor[key] = key + ".png"
        result.save(out / actor[key])
    # Preserve per-direction events and sockets indexed by the original clip and pose.
    write(out / "tracks.json", {name: {d: {k: view.get(k, {}) for k in ("events", "sockets")}
                                     for d, view in anim["directions"].items()}
                               for name, anim in spec["animations"].items()})
    return actor


def add_fx(actor, path, clip_name, start, out, index):
    clip = next((c for c in actor["clips"] if c["name"] == clip_name), None)
    require(clip and math.isfinite(start) and 0 <= start < clip["duration"], "Check FX clip and start time")
    doc = read(path)
    meta = doc["meta"]
    fx = meta["pixelfx"]
    image = local_png(path.parent, meta["image"])
    w, h = fx["frameSize"]
    cols, count = fx["columns"], fx["frames"]
    require(min(w, h, cols, count, fx["fps"]) > 0 and len(doc["frames"]) == count
            and image.size == (cols*w, math.ceil(count/cols)*h), "Invalid PixelFX grid")
    filename = f"fx{index}.png"
    image.save(out / filename)
    clip.setdefault("effects", []).append(dict(image=filename, start=start, id=fx["id"],
        cell=[w, h], pivot=fx["pivot"], frames=count, fps=fx["fps"], loop=fx["loop"]))


def assemble(scene, target, npc=None, effects=()):
    config = read(scene)
    actor = config["actor"]
    require(not target.exists(), "Choose a new output directory")
    target.parent.mkdir(parents=True, exist_ok=True)

    def relative(name):
        return Path(os.path.relpath(scene.parent / name, target)).as_posix()

    config["world"] = relative(config["world"])
    with TemporaryDirectory(dir=target.parent) as tmp:
        out = Path(tmp) / "scene"
        out.mkdir()
        if npc:
            actor.update(import_npc(npc, out))
        else:
            for key in ("image", "normal_map", "emissive_map"):
                if key in actor:
                    actor[key] = relative(actor[key])
            for clip in actor["clips"]:
                for fx in clip.get("effects", []):
                    fx["image"] = relative(fx["image"])
        for i, (name, start, path) in enumerate(effects):
            add_fx(actor, Path(path), name, float(start), out, i)
        write(out / "scene.json", config)
        out.rename(target)


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("scene", type=Path)
    cli.add_argument("target", type=Path)
    cli.add_argument("--npc", type=Path)
    cli.add_argument("--fx", nargs=3, action="append", default=[], metavar=("CLIP", "SECONDS", "JSON"))
    args = cli.parse_args()
    assemble(args.scene, args.target, args.npc, args.fx)
