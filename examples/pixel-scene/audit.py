"""Audit a GameBox pixel scene against a separate art brief. Python 3.10+, Pillow."""
import argparse
import hashlib
import math
import os
from pathlib import Path

from PIL import Image, ImageDraw

from assemble import DIRECTIONS, read, require, write


def audit(scene, style, out):
    config, lock = read(scene), read(style)
    actor = config["actor"]
    world_path = scene.parent / config["world"]
    world = read(world_path)
    files, warnings = [], []

    def record(path, role):
        path = path.resolve()
        credit = lock["credits"].get(role, {})
        require(all(credit.get(k) for k in ("source", "license", "edits")), f"Missing credits: {role}")
        entry = dict(role=role, path=Path(os.path.relpath(path, scene.parent)).as_posix(),
                     sha256=hashlib.sha256(path.read_bytes()).hexdigest())
        files.append(entry)
        if path.suffix.lower() == ".png":
            with Image.open(path) as src:
                entry["size"] = src.size
                return src.convert("RGBA")

    require(lock["id"] and lock["art"], "Missing art brief")
    for key in ("camera", "background"):
        require(config[key] == lock[key], f"Style mismatch: {key}")
    for group, actual, keys in (("actor", actor, ("cell", "pivot", "pixel_size")),
                                ("world", world, ("S", "H"))):
        for key in keys:
            require(actual[key] == lock[group][key], f"Style mismatch: {group}.{key}")
    record(scene, "scene")
    record(world_path, "world")
    tile = world["T"]
    require(world["maps"] and min(tile, world["S"], world["H"]) > 0, "Invalid stack scale")
    for part in world["maps"]:
        image = record(world_path.parent / part["image"], "world")
        require(image.width % tile == image.height % tile == 0 and
                0 < len(part["rects"]) <= image.width * image.height // tile**2 and image.getbbox(),
                f"Invalid stack: {part['image']}")

    atlas = record(scene.parent / actor["image"], "actor")
    w, h = actor["cell"]
    px, py = actor["pivot"]
    require(min(w, h, actor["pixel_size"]) > 0 and atlas.width == w*8 and atlas.height % h == 0
            and 0 <= px <= w and 0 <= py <= h, "Invalid atlas grid or pivot")
    require(atlas.getchannel("A").getextrema()[0] == 0, "No transparent background")
    for key in ("normal_map", "emissive_map"):
        if actor.get(key):
            require(record(scene.parent / actor[key], "actor").size == atlas.size, key)
    if (scene.parent / "tracks.json").is_file():
        record(scene.parent / "tracks.json", "actor")

    clips = actor["clips"]
    names = [c["name"] for c in clips]
    require(names and len(names) == len(set(names)) and set(lock["clips"]) <= set(names), "Check clips")
    rows = {}
    for clip in clips:
        name, duration = clip["name"], clip["duration"]
        require(clip["frames"] and duration > 0 and math.isfinite(duration), f"Invalid clip: {name}")
        if "durations_ms" in clip:
            times = clip["durations_ms"]
            require(len(times) == len(clip["frames"]) and min(times) > 0 and
                    math.isclose(sum(times), duration*1000), f"Timing mismatch: {name}")
        for row in clip["frames"]:
            require(isinstance(row, int) and 0 <= row < atlas.height // h, f"Invalid row: {row}")
            rows.setdefault(row, set()).add(name)
        for fx in clip.get("effects", []):
            sheet = record(scene.parent / fx["image"], "effects")
            fw, fh = fx["cell"]
            require(0 <= fx["start"] < duration and min(fw, fh, fx["fps"], fx["frames"]) > 0
                    and sheet.width % fw == sheet.height % fh == 0
                    and sheet.width * sheet.height >= fw * fh * fx["frames"], f"Invalid FX: {name}")

    require(set(lock["grounded_rows"]) <= rows.keys(), "Unknown grounded pose")
    label = 130
    preview = Image.new("RGB", (label + 8*w, 24 + len(rows)*(h+3)), "#27323e")
    draw = ImageDraw.Draw(preview)
    for d, facing in enumerate(DIRECTIONS):
        draw.text((label+d*w+w//2, 4), facing, anchor="mt")
    accents = {bytes.fromhex(color) + b"\xff" for color in lock["palette_accents"]}
    for index, (row, actions) in enumerate(rows.items()):
        y = 24 + index*(h+3)
        draw.text((4, y+4), f"{row} " + "/".join(sorted(actions)), font_size=12)
        seen = {}
        for d, facing in enumerate(DIRECTIONS):
            frame = atlas.crop((d*w, row*h, (d+1)*w, (row+1)*h))
            tag = f"row {row}/{facing}"
            box = frame.getbbox()
            require(box, f"Empty pose: {tag}")
            l, t, r, b = box
            edges = [edge for edge, gap in zip(("left", "top", "right", "bottom"),
                                               (l, t, w-r, h-b)) if gap == 0]
            if edges:
                warnings.append(f"{tag}: touches {','.join(edges)}")
            if row in lock["grounded_rows"] and abs(b-py) > lock["baseline_tolerance"]:
                warnings.append(f"{tag}: bottom {b} vs pivot {py}")
            # Ignore RGB garbage under fully transparent pixels.
            visible = Image.new("RGBA", frame.size)
            visible.alpha_composite(frame)
            signature = visible.tobytes()
            if signature in seen:
                warnings.append(f"{tag}: identical to {seen[signature]}")
            seen[signature] = facing
            if accents:
                accents.difference_update(bytes(c) for _, c in visible.getcolors(w*h))
            x = label+d*w
            draw.line((x, y+py, x+w-1, y+py), fill="#506575")
            preview.paste(frame, (x, y), frame)
    require(not accents, f"Missing locked opaque colors: {sorted(c.hex()[:6] for c in accents)}")
    out.mkdir(parents=True, exist_ok=True)
    preview.save(out / "poses.png")
    base = Path(os.path.relpath(scene.parent, out)).as_posix()
    write(out / "manifest.json", dict(version=1, base=base, style=lock, files=files, clips=names,
          poses=len(rows)*8, warnings=warnings, technical="passed", visual="pending", runtime="pending"))
    return len(rows)*8, warnings


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for arg in ("scene", "style", "out"):
        parser.add_argument(arg, type=Path)
    args = parser.parse_args()
    try:
        count, warnings = audit(args.scene, args.style, args.out)
    except (ValueError, OSError, KeyError, TypeError, IndexError) as exc:
        parser.error(str(exc))
    print(f"PASS poses={count} warnings={len(warnings)} {args.out}")
    for warning in warnings:
        print(warning)
