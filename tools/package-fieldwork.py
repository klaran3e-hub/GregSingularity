"""Build an importable profile using pinned CurseForge files or an unpublished development Core."""
from argparse import ArgumentParser
from hashlib import sha256
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZIP_DEFLATED, ZipFile

ROOT = Path(__file__).resolve().parents[1]
PACK = ROOT / 'pack'
# Core ships the KubeJS scripts. The pack keeps only its own assets and config under kubejs.
SCRIPTS = ('server_scripts', 'startup_scripts', 'client_scripts')


def package(core=None):
    manifest = json.loads((PACK / 'manifest.json').read_text(encoding='utf-8'))
    revision = manifest['version'].removeprefix('fieldwork-')
    core_pins = [entry for entry in manifest['files'] if entry['projectID'] == 1815128]
    if len(core_pins) > 1 or any(not entry['required'] or entry['fileID'] <= 0 for entry in core_pins):
        raise ValueError('Invalid CurseForge Core dependency')
    if bool(core_pins) == (core is not None):
        raise ValueError('Use either a CurseForge Core pin or --core with a local Core JAR')
    output = ROOT / 'dist' / ('GregSingularity-' + revision)
    output.mkdir(parents=True, exist_ok=True)
    target = output / ('GregSingularity-' + revision + '.zip')
    overrides = PACK / manifest['overrides']
    if any(p.name.lower().startswith(('gtibd-core-', 'gregsingularity-core-')) for p in (overrides / 'mods').glob('*.jar')):
        raise ValueError('Duplicate Core in overrides/mods')
    # GregCrops is part of the default pack.
    if len([p for p in (overrides / 'mods').glob('*.jar') if p.name.lower().startswith('gregcrops-')]) != 1:
        raise ValueError('The pack needs exactly one GregCrops JAR in overrides/mods')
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
            out.write(PACK / 'manifest.json', 'manifest.json')
            for entry in sorted(overrides.rglob('*')):
                if not entry.is_file():
                    continue
                parts = entry.relative_to(overrides).parts
                if any(part.startswith('.') for part in parts):
                    continue
                if len(parts) > 1 and parts[0] == 'kubejs' and parts[1] in SCRIPTS:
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
    parser.add_argument('--core', type=Path, help='Core JAR for a manifest without a CurseForge Core pin')
    package(parser.parse_args().core)
