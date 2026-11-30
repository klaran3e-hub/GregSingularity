"""Build an importable profile using pinned CurseForge files or an unpublished development Core."""
from argparse import ArgumentParser
from hashlib import sha256
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZIP_DEFLATED, ZipFile

ROOT = Path(__file__).resolve().parents[1]
PACK = ROOT / 'pack'
# pack/overrides/kubejs holds the Core sources: build.cjs bakes its scripts, assets and data into the Core JAR.
# The profile carries only the KubeJS config and the files the pack itself owns.
PACK_KUBEJS = ('config/', 'assets/gregsingularity_quests/lang/', 'assets/kubejs/textures/item/steel_press_blank.png')
CORE_PROJECT = 1815128
GREGCROPS_PROJECT = 1814088


def package(core=None, core_file_id=None):
    manifest = json.loads((PACK / 'manifest.json').read_text(encoding='utf-8'))
    if core_file_id is not None:
        # CurseForge upload: pin the approved Core file instead of embedding the JAR.
        manifest['files'].append({'projectID': CORE_PROJECT, 'fileID': core_file_id, 'required': True, 'isLocked': False})
    revision = manifest['version'].removeprefix('fieldwork-')
    core_pins = [entry for entry in manifest['files'] if entry['projectID'] == CORE_PROJECT]
    if len(core_pins) > 1 or any(not entry['required'] or entry['fileID'] <= 0 for entry in core_pins):
        raise ValueError('Invalid CurseForge Core dependency')
    if bool(core_pins) == (core is not None):
        raise ValueError('Use either a CurseForge Core pin or --core with a local Core JAR')
    name = 'GregSingularity-' + revision + ('-CurseForge' if core_file_id is not None else '')
    output = ROOT / 'dist' / name
    output.mkdir(parents=True, exist_ok=True)
    target = output / (name + '.zip')
    overrides = PACK / manifest['overrides']
    if any(p.name.lower().startswith(('gtibd-core-', 'gregsingularity-core-')) for p in (overrides / 'mods').glob('*.jar')):
        raise ValueError('Duplicate Core in overrides/mods')
    # GregCrops is part of the default pack: one CurseForge pin or one JAR in overrides/mods.
    crops_jars = [p for p in (overrides / 'mods').glob('*.jar') if p.name.lower().startswith('gregcrops-')]
    crops_pins = [entry for entry in manifest['files'] if entry['projectID'] == GREGCROPS_PROJECT and entry['required']]
    if len(crops_jars) + len(crops_pins) != 1:
        raise ValueError('The pack needs exactly one GregCrops pin or JAR')
    if core is not None:
        with ZipFile(core) as jar:
            if jar.testzip() is not None:
                raise ValueError('Damaged Core JAR')
            for folder in ('client_scripts', 'server_scripts', 'startup_scripts'):
                for name in jar.read('gtibd_scripts/' + folder + '.txt').decode().splitlines():
                    jar.getinfo('gtibd_scripts/' + folder + '/' + name)
    with TemporaryDirectory(dir=output) as temp:
        archive = Path(temp) / target.name
        with ZipFile(archive, 'w', compression=ZIP_DEFLATED, compresslevel=6) as out:
            out.writestr('manifest.json', json.dumps(manifest, indent=2, ensure_ascii=False) + '\n')
            for entry in sorted(overrides.rglob('*')):
                if not entry.is_file():
                    continue
                parts = entry.relative_to(overrides).parts
                if any(part.startswith('.') for part in parts):
                    continue
                if parts[0] == 'kubejs' and not '/'.join(parts[1:]).startswith(PACK_KUBEJS):
                    continue
                out.write(entry, entry.relative_to(PACK).as_posix())
            if not core_pins:
                out.write(core, 'overrides/mods/' + core.name)
        with ZipFile(archive) as result:
            if result.testzip() is not None:
                raise ValueError('Damaged profile ZIP')
            result.getinfo('overrides/config/ftbquests/quests/chapters/steam.snbt')
            local_mods = list((overrides / 'mods').glob('*.jar'))
            if not core_pins:
                local_mods.append(core)
            for local in local_mods:
                if sha256(result.read('overrides/mods/' + local.name)).digest() != sha256(local.read_bytes()).digest():
                    raise ValueError('Embedded file differs from ' + local.name)
        archive.replace(target)
    print(target.name, target.stat().st_size, sha256(target.read_bytes()).hexdigest())


if __name__ == '__main__':
    parser = ArgumentParser()
    parser.add_argument('--core', type=Path, help='Core JAR to embed for the GitHub profile')
    parser.add_argument('--core-file-id', type=int, help='Approved CurseForge Core file to pin for the CurseForge upload')
    args = parser.parse_args()
    package(args.core, args.core_file_id)
