"""Build a recipe overlay from two real server snapshots and the stock DataExport."""
import argparse
from collections import Counter
import gzip
import json
from pathlib import Path
import re
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[3]
SOURCE = ROOT / "pack/overrides/kubejs/server_scripts"
POT_PREFIX = "zero_shift:vanilla_workshop/decorated_pot_side_"
DERIVED_RECYCLING = ("gtceu:arc_furnace/arc_", "gtceu:macerator/macerate_")
PNC_RELOAD_VARIATION = {"pneumaticcraft:speed_upgrade", "pneumaticcraft:speed_upgrade_from_glycerol"}


def read(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def recycling_policy(recipe_ids):
    # These are the only five recipe scripts changing GTCEu's material metadata.
    # Their recipes alone cannot prevent GTCEu from generating recycling in a later phase.
    suppressed = {"minecraft:basalt", "minecraft:wheat", "minecraft:end_stone", "gtceu:sterilizing_filter_casing"}
    balance = (SOURCE / "gt_manufacturing_balance.js").read_text(encoding="utf-8")
    start = balance.index("const obsoleteCompositions = [")
    end = balance.index("]", start)
    suppressed.update("gtceu:" + name for name in re.findall(r"'([a-z0-9_]+)'", balance[start:end]))
    research = (SOURCE / "luv_research.js").read_text(encoding="utf-8")
    names = re.findall(r"\bmake\('([a-z0-9_]+)'", research)
    suppressed.update("gtceu:" + name for name in names if name != "data_orb")
    suppressed.update("gtceu:computation_" + side + "_hatch" for side in ("receiver", "transmitter"))
    uv = (SOURCE / "uv_machines.js").read_text(encoding="utf-8")
    namespace, prefix = re.search(r"const prefix\s*=\s*'([^']+)'", uv).group(1).split(":", 1)
    # GregTech puts the machine type before the requested recipe path.
    marker = "/" + prefix
    uv_ids = {key.partition(marker)[2] for key in recipe_ids if key.startswith(namespace + ":") and marker in key}
    assert len(uv_ids) >= 70 and "machine_hull" in uv_ids, sorted(uv_ids)
    suppressed.update("gtceu:uv_" + name for name in uv_ids)
    return sorted(suppressed)


def signature(record):
    if "native" in record:
        return record["type"], record["native"]
    return record["type"], record["packet"]


def stable_signature(record):
    if "native" in record:
        return signature(record)
    return record["type"], record.get("stable_packet", record["packet"])


def compare_record(left, right):
    compare = stable_signature if "stable_packet" in left and "stable_packet" in right else signature
    return compare(left) == compare(right)


def convert(baseline, control, export, destination):
    base_data = read(baseline)
    ctrl_data = read(control)
    base = base_data["recipes"]
    ctrl = ctrl_data["recipes"]
    rejected = {}
    for data in (base_data, ctrl_data):
        if data["errors"]:
            rejected[data is base_data] = data["errors"][:12]
    if rejected:
        print("Some recipes could not be serialized", rejected, file=sys.stderr)
        raise SystemExit(1)

    # The KubeJS JSON path has the recipe namespace as its first directory.
    exported_paths = read(export / "index.json")
    exported_removals = {
        name.removeprefix("removed_recipes/").removesuffix(".json")
        for name in exported_paths
        if name.startswith("removed_recipes/") and name.endswith(".json")
    }
    # Retain suppressed but invalid original recipes too. They never appear in the
    # control recipe manager, but leaving them in the resources causes parse errors.
    remove = sorted((ctrl.keys() | exported_removals) - base.keys())
    new = sorted(base.keys() - ctrl.keys())
    changed = sorted(
        key for key in base.keys() & ctrl.keys()
        if not key.startswith(DERIVED_RECYCLING)
        and key not in PNC_RELOAD_VARIATION
        and not compare_record(base[key], ctrl[key])
    )
    result = {}
    missing = []
    for key in sorted(new + changed):
        if "native" in base[key]:
            value = base[key]["native"]
        else:
            namespace, local = key.split(":", 1)
            path = export / "recipes" / namespace / (local + ".json")
            if not path.is_file():
                missing.append(key)
                continue
            value = read(path)
        if key.startswith(POT_PREFIX):
            assert value.pop("kubejs:modify_result") is True
            assert value.pop("kubejs:mirror") is False
            value["type"] = "gtibd_core:decorated_pot_side"
        elif value.get("kubejs:modify_result"):
            raise ValueError("Unexpected scripted result at " + key)
        if "type" not in value:
            raise ValueError("Missing serializer/recipe type for " + key)
        result[key] = value
    if missing:
        print(f"Active scripted recipes without an encoding ({len(missing)}): {missing[:50]}", file=sys.stderr)
        raise SystemExit(1)
    data = {
        "add": result,
        "remove": remove,
        "suppress_recycling": recycling_policy(result),
        "legacy_source_sha256": json.loads(subprocess.check_output(
            ["node", Path(__file__).with_name("strip-recipe-callbacks.cjs"), SOURCE],
            encoding="utf-8",
        ))["source_sha256"],
    }
    destination.write_bytes(gzip.compress(json.dumps(data, ensure_ascii=False, separators=(",", ":")).encode("utf8"), mtime=0))
    print(f"Added {len(new)} | changed {len(changed)} | removed {len(remove)} | material policy {len(data['suppress_recycling'])}")
    print(Counter(recipe["type"] for recipe in result.values()).most_common(15))


def compare(baseline, current):
    a, b = read(baseline), read(current)
    base, candidate = a["recipes"], b["recipes"]
    missing = sorted(base.keys() - candidate.keys())
    extra = sorted(candidate.keys() - base.keys())
    common = {key for key in base.keys() & candidate.keys() if not key.startswith(POT_PREFIX)}
    raw_changes = sorted(
        key for key in common if signature(base[key]) != signature(candidate[key])
    )
    changed = [key for key in sorted(common) if not compare_record(base[key], candidate[key])]
    derived_changes = [key for key in changed if key.startswith(DERIVED_RECYCLING)]
    pnc_variations = [key for key in changed if key in PNC_RELOAD_VARIATION]
    substantive = sorted(set(changed) - set(derived_changes) - set(pnc_variations))
    machine_changes = [key for key in changed if "native" in base[key]]
    matches = {}
    if "crafting_matches" in a and "crafting_matches" in b:
        matches = {
            key: (a["crafting_matches"].get(key), b["crafting_matches"].get(key))
            for key in sorted(a["crafting_matches"].keys() | b["crafting_matches"].keys())
            if a["crafting_matches"].get(key) != b["crafting_matches"].get(key)
        }
        order = sum(old != new for old, new in zip(a["crafting_order"], b["crafting_order"], strict=True))
        print(f"{order} crafting recipe positions differ in the manager of {len(a['crafting_order'])}")
        print(f"{len(matches)} crafting winner or output changes among "
              f"{len(a['crafting_matches'])} matched sample grids: {list(matches.items())[:10]}")
    print(f"{len(base)} baseline, {len(candidate)} candidate")
    for key, values in (
        ("errors", a["errors"] + b["errors"]), ("missing", missing), ("extra", extra), ("changed", changed)
    ):
        print(f"{len(values)} {key} recipes: {values[:30]}")
    print(f"{len(machine_changes)} changed GregTech machine recipes: {machine_changes[:20]}")
    print(f"{len(derived_changes)} GregTech recycling differences and {len(pnc_variations)} expected PneumaticCraft differences")
    print(f"{len(substantive)} differences outside upstream derivation: {substantive[:20]}")
    print(f"{len(set(raw_changes) - set(changed))} packets differ only in numeric registry IDs or the order of ingredient alternatives")
    return bool(a["errors"] or b["errors"] or missing or extra or substantive or matches)


if __name__ == "__main__":
    cli = argparse.ArgumentParser()
    commands = cli.add_subparsers(dest="command", required=True)
    gen = commands.add_parser("convert")
    test = commands.add_parser("compare")
    for command in (gen, test):
        command.add_argument("baseline", type=Path)
        command.add_argument("current", type=Path)
    gen.add_argument("export", type=Path)
    gen.add_argument("destination", type=Path)
    args = cli.parse_args()
    if args.command == "convert":
        convert(args.baseline, args.current, args.export, args.destination)
    else:
        raise SystemExit(compare(args.baseline, args.current))
