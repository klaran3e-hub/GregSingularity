"""Prepare a shareable preview save and verify its ZIP for Minecraft 1.20.1."""

import argparse
import gzip
import hashlib
import json
from pathlib import Path
import shutil
import struct
from zipfile import ZIP_DEFLATED, ZipFile


PRIVATE_ENTRIES = {"advancements", "betterquesting", "ftbquests", "ftbteams",
                   "level.dat_old", "playerdata", "session.lock", "stats"}
TAG_BYTE, TAG_INT, TAG_FLOAT, TAG_STRING, TAG_COMPOUND = 1, 3, 5, 8, 10
FIXED_TAG_SIZE = {1: 1, 2: 2, 3: 4, 4: 8, 5: 4, 6: 8}


def string_end(data, start):
    return start + 2 + struct.unpack_from(">H", data, start)[0]


def payload_end(data, kind, start):
    if kind in FIXED_TAG_SIZE:
        return start + FIXED_TAG_SIZE[kind]
    if kind in (7, 11, 12):
        length = struct.unpack_from(">i", data, start)[0]
        if length < 0:
            raise ValueError("Invalid NBT array length")
        return start + 4 + length * {7: 1, 11: 4, 12: 8}[kind]
    if kind == TAG_STRING:
        return string_end(data, start)
    if kind == 9:
        item_kind, length = struct.unpack_from(">Bi", data, start)
        if length < 0:
            raise ValueError("Invalid NBT list length")
        end = start + 5
        for _ in range(length):
            end = payload_end(data, item_kind, end)
        return end
    if kind == TAG_COMPOUND:
        end = start
        for _, _, _, end in compound_records(data, start):
            pass
        return end + 1
    raise ValueError(f"Unsupported NBT tag type {kind}")


def compound_records(data, start):
    while (kind := data[start]) != 0:
        payload = string_end(data, start + 1)
        end = payload_end(data, kind, payload)
        if end >= len(data):
            raise ValueError("Truncated NBT record")
        name = data[start + 3:payload].decode("utf-8")
        yield name, kind, payload, end
        start = end


def nbt_string(value):
    encoded = value.encode("utf-8")
    return struct.pack(">H", len(encoded)) + encoded


def revise_compound(data, start, replacements, omitted):
    records = []
    offset = start
    for name, kind, payload, end in compound_records(data, start):
        replacement = replacements.pop(name, None)
        if replacement is not None:
            new_kind, value = replacement
            if kind != new_kind:
                raise ValueError(f"Wrong NBT tag type for {name}")
            records.extend((data[offset:payload], value))
        elif name not in omitted:
            records.append(data[offset:end])
        offset = end
    for name, (kind, value) in replacements.items():
        records.extend((bytes([kind]), nbt_string(name), value))
    return b"".join(records) + b"\x00", offset + 1


def level_metadata(raw):
    if raw[0] != TAG_COMPOUND:
        raise ValueError("level.dat root must be a compound")
    root = string_end(raw, 1)
    for name, kind, start, end in compound_records(raw, root):
        if name == "Data" and kind == TAG_COMPOUND:
            return start, end
    raise ValueError("level.dat is missing Data")


def safe_level(filename, world_name):
    """Reset the showcase visitor and spawn while preserving the modded world data."""
    raw = gzip.decompress(filename.read_bytes())
    start, end = level_metadata(raw)
    fields = {
        "LevelName": (TAG_STRING, nbt_string(world_name)),
        "GameType": (TAG_INT, struct.pack(">i", 1)),
        "SpawnX": (TAG_INT, struct.pack(">i", 0)),
        "SpawnY": (TAG_INT, struct.pack(">i", -58)),
        "SpawnZ": (TAG_INT, struct.pack(">i", 40)),
        "SpawnAngle": (TAG_FLOAT, struct.pack(">f", 180.0)),
        "allowCommands": (TAG_BYTE, b"\x01"),
    }
    revised, actual_end = revise_compound(raw, start, fields, {"Player"})
    if actual_end != end:
        raise ValueError("Mistaken level.dat compound boundary")
    return gzip.compress(raw[:start] + revised + raw[end:], mtime=0)


def copy_world(source, destination, world_name):
    if destination.exists() or source.resolve() == destination.resolve():
        raise FileExistsError(destination)
    level = safe_level(source / "level.dat", world_name)
    destination.mkdir(parents=True)
    for entry in source.iterdir():
        if entry.name in PRIVATE_ENTRIES or entry.name == "level.dat":
            continue
        output = destination / entry.name
        if entry.is_dir():
            shutil.copytree(entry, output)
        else:
            shutil.copy2(entry, output)
    (destination / "level.dat").write_bytes(level)


def export_world(source, destination, world_name):
    level = safe_level(source / "level.dat", world_name)
    destination.parent.mkdir(parents=True, exist_ok=True)
    partial = destination.with_suffix(".zip.partial")
    entries = []
    with ZipFile(partial, "w", ZIP_DEFLATED, compresslevel=5) as archive:
        archive.writestr(f"{world_name}/level.dat", level)
        for entry in sorted(source.rglob("*")):
            relative = entry.relative_to(source)
            if entry.is_file() and relative.parts[0] not in PRIVATE_ENTRIES and relative.as_posix() != "level.dat":
                entries.append(relative.as_posix())
                archive.write(entry, f"{world_name}/{relative.as_posix()}")
    with ZipFile(partial) as archive:
        if (bad := archive.testzip()) is not None:
            raise ValueError(f"Invalid ZIP entry: {bad}")
        if len(archive.namelist()) != len(entries) + 1:
            raise ValueError("Unexpected world ZIP entry count")
        if not any(entry.startswith("region/") and entry.endswith(".mca") for entry in entries):
            raise ValueError("World ZIP has no saved Overworld regions")
        if "datapacks/gs-flight-sites/pack.mcmeta" not in entries:
            raise ValueError("World ZIP is missing the showcase flight destinations")
        meta = gzip.decompress(archive.read(f"{world_name}/level.dat"))
        start, _ = level_metadata(meta)
        if any(name == "Player" for name, _, _, _ in compound_records(meta, start)):
            raise ValueError("World ZIP contains a previous preview visitor")
    partial.replace(destination)
    with destination.open("rb") as handle:
        print(json.dumps({"archive": str(destination), "files": len(entries) + 1,
                          "bytes": destination.stat().st_size,
                          "sha256": hashlib.file_digest(handle, "sha256").hexdigest()}, ensure_ascii=False))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=("copy", "export"))
    parser.add_argument("source", type=Path)
    parser.add_argument("destination", type=Path)
    parser.add_argument("--name", default="GregSingularity 0.3.0 Preview")
    args = parser.parse_args()
    if args.name in ("", ".", "..") or Path(args.name).name != args.name:
        raise ValueError("Invalid world folder name")
    (copy_world if args.mode == "copy" else export_world)(args.source, args.destination, args.name)


if __name__ == "__main__":
    main()
