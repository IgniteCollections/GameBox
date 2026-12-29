"""Suggest GameBox recipes for a short, positive asset brief. Never executes tools."""
import argparse
import json
import re
from pathlib import Path

PIXEL = "examples/pixel-scene/"
TOOLS = PIXEL + "tools.md"
ROUTES = {
    "ensemble": (r"联调|同场景|同屏|一起放进|触边|裁切|换手|脚底|双武器|特效中断|shared scene|same scene|foot drift|clipped sprite|hand swap", PIXEL + "ensemble.md"),
    "talus": (r"\btalus(?:[ -]?3)?\b|(?:地形|地貌)高度图|高度图(?:导入|切片)|\bheight[ -]?fields?\b|\bheight[ -]?maps?\b", "examples/talus-terrain/README.md"),
    "stack": (r"庭院|阁楼|栖霞阁|场景|建筑|sprite stacking|courtyard|pavilion", PIXEL + "README.md"),
    "hero": (r"主角|剑仙|玩家角色|hero|swordsman", TOOLS),
    "npc": (r"守卫|居民|村民|路人|npc|spritekiln|guard|villager", TOOLS),
    "gear": (r"换装|换武器|换杖|替换武器|装备分层|武器槽|spiffy|swap weapons|equipment", TOOLS),
    "fx": (r"剑气|粒子|特效|pixelfx|particles|effects", TOOLS),
    "voxel": (r"手办|体素|voxel|figurine|blockbench", "skills/gamebox-voxel/SKILL.md"),
    "audit": (r"验收|质检|风格锁定|资产清单|audit|style lock|manifest", PIXEL + "quality.md"),
}


def suggest(brief):
    # Do not treat mentions in negative instructions as requests.
    if re.search(r"不要|别用|不用|无需|不做|不需要|只要|仅需|\b(no|without|except|only|not)\b", brief, re.I):
        return []
    routes = [key for key, (pattern, _) in ROUTES.items() if re.search(pattern, brief, re.I)]
    if "voxel" in routes and "hero" in routes and not re.search("原生|2d|native", brief, re.I):
        routes.remove("hero")
    return routes


def evaluate():
    root = Path(__file__).resolve().parents[3]
    cases = json.loads(Path(__file__).with_name("routes.json").read_text(encoding="utf-8"))
    for _, recipe in ROUTES.values():
        if not (root / recipe).is_file():
            raise SystemExit(f"Missing recipe: {recipe}")
    for prompt, expected in cases:
        actual = suggest(prompt)
        if set(actual) != set(expected):
            raise SystemExit(f"{prompt}: expected {expected}, got {actual}")
    print(f"PASS {len(cases)} routing cases")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--eval", action="store_true")
    group.add_argument("--brief")
    args = parser.parse_args()
    if args.eval:
        evaluate()
    else:
        routes = suggest(args.brief)
        print(json.dumps({key: ROUTES[key][1] for key in routes} or {"review": "Read SKILL.md"}, indent=2))
