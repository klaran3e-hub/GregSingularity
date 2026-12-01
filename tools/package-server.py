"""Build a dedicated server pack from pack/manifest.json, without client-only mods.

    python -I tools/package-server.py --core <Core jar> [--folder <dir>]

Downloads the pinned CurseForge files (CURSEFORGE_API_KEY in the environment, cached in dist/mod-cache),
adds the server-only mods, copies the server overrides and writes dist/GregSingularity-<version>-server/.
--folder also lays the pack out unzipped in <dir>, which is how QA servers are built so they match the release.
"""
from argparse import ArgumentParser
import json
import os
from pathlib import Path
import shutil
from urllib.request import Request, urlopen
from zipfile import ZIP_DEFLATED, ZipFile

ROOT = Path(__file__).resolve().parents[1]
PACK = ROOT / 'pack'
CACHE = ROOT / 'dist' / 'mod-cache'
LOCAL_MODS = [ROOT / '.dev/jei-tooltip-fix/hotfix5-progression/release-client/mods', ROOT / '.dev/jei-tooltip-fix/claude-qa/mods']
FORGE = '1.20.1-47.4.28'
PACK_KUBEJS = ('config/',)
# Mods that only change rendering, sound, menus or the client UI. Servers do not load them.
CLIENT_ONLY = {
    622888: 'Ponder for KubeJS', 32274: 'JourneyMap', 60089: 'Mouse Tweaks', 367706: 'FancyMenu',
    511770: 'Drippy Loading Screen', 410295: 'Konkrete', 938643: 'Melody', 535489: 'Sound Physics Remastered',
    254284: 'AmbientSounds', 421897: 'Particle Rain', 1219053: 'Particular Reforged', 1679656: 'Emberbium',
    1688083: 'Emberlens', 686911: 'ImmediatelyFast', 448233: 'Entity Culling', 1700987: 'MezzConfigGUI',
    250398: 'Controlling', 858542: 'Searchables',
}
# Starting server settings for a GregTech factory pack. Only the zip carries them, so QA folders keep their own.
SERVER_PROPERTIES = """# GregSingularity defaults. Change freely; the pack does not overwrite this file.
motd=GregSingularity
# Factories keep many block entities ticking: a shorter simulation distance saves the most server time.
view-distance=8
simulation-distance=6
# Writing chunks asynchronously avoids stalls on autosave.
sync-chunk-writes=false
# Large GregTech multiblocks and backups can hold a tick longer than the watchdog allows.
max-tick-time=-1
# Ad Astra jetpacks and space suits fly.
allow-flight=true
spawn-protection=0
"""
# Memory and GC flags for Forge's run scripts, so the server starts with enough memory.
USER_JVM_ARGS = """# GregSingularity: memory and garbage collector settings for run.bat / run.sh.
-Xms6G
-Xmx6G
-XX:+UseG1GC
-XX:+ParallelRefProcEnabled
-XX:MaxGCPauseMillis=200
-XX:+UnlockExperimentalVMOptions
-XX:+DisableExplicitGC
-XX:G1NewSizePercent=30
-XX:G1MaxNewSizePercent=40
-XX:G1HeapRegionSize=8M
-XX:G1ReservePercent=20
-XX:InitiatingHeapOccupancyPercent=15
"""
# Mods that belong on the server only: (project, file).
SERVER_ONLY = []


def api(path):
    key = os.environ.get('CURSEFORGE_API_KEY')
    if not key:
        raise SystemExit('Set CURSEFORGE_API_KEY to download the pinned mods')
    request = Request('https://api.curseforge.com/v1' + path, headers={'x-api-key': key, 'Accept': 'application/json'})
    with urlopen(request) as response:
        return json.load(response)['data']


def fetch(project, file):
    CACHE.mkdir(parents=True, exist_ok=True)
    cached = [p for p in CACHE.glob('%d-%d-*' % (project, file))]
    if cached:
        return cached[0]
    info = api('/mods/%d/files/%d' % (project, file))
    target = CACHE / ('%d-%d-%s' % (project, file, info['fileName']))
    url = info.get('downloadUrl')
    if not url:
        # Some authors turn off third-party downloads. Reuse a copy of the same file from a local profile.
        local = next((p for folder in LOCAL_MODS for p in [folder / info['fileName']] if p.is_file()), None)
        if local is None:
            raise SystemExit('%s (project %d) blocks API downloads: put %s in %s' % (info['displayName'], project, info['fileName'], CACHE))
        shutil.copy2(local, target)
        return target
    with urlopen(Request(url, headers={'User-Agent': 'GregSingularity-packager'})) as response, open(target, 'wb') as out:
        shutil.copyfileobj(response, out)
    return target


def package(core, folder=None):
    manifest = json.loads((PACK / 'manifest.json').read_text(encoding='utf-8'))
    version = manifest['version']
    with ZipFile(core) as jar:
        if jar.testzip() is not None:
            raise ValueError('Damaged Core JAR')
    files = [(f['projectID'], f['fileID']) for f in manifest['files'] if f['projectID'] not in CLIENT_ONLY]
    files += [entry for entry in SERVER_ONLY if entry[0] not in {p for p, _ in files}]
    jars = [fetch(project, file) for project, file in files]
    overrides = PACK / manifest['overrides']
    entries = []
    for entry in sorted(overrides.rglob('*')):
        parts = entry.relative_to(overrides).parts
        if not entry.is_file() or any(part.startswith('.') for part in parts):
            continue
        if parts[0] == 'kubejs' and not '/'.join(parts[1:]).startswith(PACK_KUBEJS):
            continue
        if parts[0] in ('icon.png',) or parts[0] == 'mods' and parts[-1].lower().startswith(('gtibd-core-', 'gregsingularity-core-')):
            continue
        entries.append((entry, '/'.join(parts)))
    for jar in jars:
        entries.append((jar, 'mods/' + jar.name.split('-', 2)[2]))
    entries.append((core, 'mods/' + core.name))
    readme = ('GregSingularity %s server\n\nInstall Forge %s with its installer (--installServer) into this folder,\n'
              'accept eula.txt and start it with run.bat or run.sh.\n'
              'user_jvm_args.txt gives the server 6 GB of memory and tuned garbage collection; raise -Xmx there\n'
              'for large bases. If the installer replaced that file, copy the lines back from this zip.\n'
              'server.properties holds tuned defaults: simulation distance 6, async chunk writes, flight allowed.\n'
              'Clients need the GregSingularity %s modpack from CurseForge.\n') % (version, FORGE, version)
    output = ROOT / 'dist' / ('GregSingularity-%s-server' % version)
    output.mkdir(parents=True, exist_ok=True)
    target = output / ('GregSingularity-%s-server.zip' % version)
    with ZipFile(target, 'w', compression=ZIP_DEFLATED, compresslevel=6) as out:
        out.writestr('README.txt', readme)
        out.writestr('server.properties', SERVER_PROPERTIES)
        out.writestr('user_jvm_args.txt', USER_JVM_ARGS)
        for source, name in entries:
            out.write(source, name)
    if folder is not None:
        mods = folder / 'mods'
        if mods.exists():
            for old in mods.glob('*.jar'):
                old.unlink()
        for source, name in entries:
            path = folder / name
            path.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(source, path)
    names = sorted(name for _, name in entries if name.startswith('mods/'))
    print(target, target.stat().st_size, len(names), 'mods')


if __name__ == '__main__':
    parser = ArgumentParser()
    parser.add_argument('--core', type=Path, required=True, help='Core JAR to include')
    parser.add_argument('--folder', type=Path, help='Also unpack the server into this folder (QA servers)')
    args = parser.parse_args()
    package(args.core, args.folder)
