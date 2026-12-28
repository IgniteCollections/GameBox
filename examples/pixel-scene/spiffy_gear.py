"""Build a separate Spiffy Godot rig with two swappable PNG variants."""
import argparse
import base64
import shutil
from pathlib import Path

from PIL import Image
from studio_runtime import modular_character as studio
from studio_runtime import modular_character_exporters as exporters


def build(base, slot, variants, target, rig):
    target = target.resolve()
    target.mkdir(parents=True, exist_ok=False)
    parts, rigs = target / "parts", target / "rigs"
    character = studio.import_sprite_as_heuristic_layers(
        parts, rigs, char_name="Actor", sprite_im=Image.open(base).convert("RGBA"), rig_id=rig
    )
    cid = character["id"]
    for key, image in zip(("gear_a", "gear_b"), variants):
        # Spiffy writes slot_equip into the CURRENT loadout. Select a copy first.
        studio.update_modular_character(parts, char_id=cid, save_loadout_as=key)
        studio.add_slot_variant(parts, {}, char_id=cid, slot=slot, variant_id=key,
                                png_b64=base64.b64encode(image.read_bytes()).decode("ascii"),
                                equip_now=True)
    state = studio.update_modular_character(parts, char_id=cid, loadout="gear_a")
    for key in ("gear_a", "gear_b"):
        if state["loadouts"][key].get(slot) != key:
            raise ValueError(f"Failed to keep independent loadout {key}")
    packs = target / "packs"
    pack = exporters.export_modular_character_pack(parts, rigs, packs, cid, target_engine="godot4")
    root = pack["godot_res_root"].removeprefix("res://").strip("/")
    project = target / "project"
    shutil.copytree(packs / pack["pack_id"], project / root)
    (project / "project.godot").write_text(
        'config_version=5\n[application]\nconfig/name="GameBox gear check"\n', encoding="utf-8"
    )
    print("Rig:", f"res://{root}/scenes/modular_rig.tscn")
    print("Variants:", f"res://{root}/textures/parts/{slot}/gear_a.png", "and gear_b.png")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("base", type=Path)
    parser.add_argument("slot")
    parser.add_argument("variants", nargs=2, type=Path)
    parser.add_argument("target", type=Path)
    parser.add_argument("--rig", default="humanoid_standard")
    options = parser.parse_args()
    build(options.base, options.slot, options.variants, options.target, options.rig)
