from hashlib import file_digest
import json
from pathlib import Path
import re
import sys
from zipfile import ZIP_DEFLATED, ZipFile


def build(pack: Path, core: Path, crops: Path, output: Path) -> None:
    manifest = json.loads((pack / 'manifest.json').read_text(encoding='utf-8-sig'))
    projects = {entry['projectID'] for entry in manifest['files']}
    required = {289412, 404465, 404468, 889915, 422301, 618298}
    if not required <= projects or {238856, 238857} & projects or len(projects) != len(manifest['files']):
        raise ValueError('Incorrect FTB Quests or Sophisticated Backpacks dependencies')
    if {581495, 908741} & projects:
        raise ValueError('Standalone Oculus or Embeddium would duplicate the renderer bundled with Core')
    if manifest['minecraft']['version'] != '1.20.1':
        raise ValueError('Expected Minecraft 1.20.1')

    override = pack / 'overrides'
    with ZipFile(core) as jar:
        jar_files = jar.namelist()
        if any(name.startswith(('gtibd/', 'gregsingularity/')) and
               name.endswith(('Probe.class', 'Regression.class')) for name in jar_files):
            raise ValueError('A test build of Core cannot be exported')
        recipe_resource = 'gtibd-recipes.json.gz'
        catalog_source = Path(__file__).resolve().parents[1] / 'addons/gtibd-core/resources' / recipe_resource
        if jar.read(recipe_resource) != catalog_source.read_bytes():
            raise ValueError('Core contains an outdated native recipe catalog')
        if 'gtibd/addon/NativeRecipeCatalog.class' not in jar_files:
            raise ValueError('Core is missing the native recipe loader')
        scripted_recipes = re.compile(rb'\bServerEvents\s*\.\s*recipes\s*\(')
        for name in jar_files:
            if name.startswith('gtibd_scripts/server_scripts/') and name.endswith('.js'):
                if scripted_recipes.search(jar.read(name)):
                    raise ValueError(f'Core still contains a recipe script: {name}')
        for script in (
            'server_scripts/start_inventory.js',
            'client_scripts/addon_progression_jei.js',
        ):
            source = (override / 'kubejs' / script).read_text(encoding='utf-8').splitlines()
            if jar.read('gtibd_scripts/' + script).decode('utf-8').splitlines() != source:
                raise ValueError(f'Core contains an outdated copy of {script}')
    quest_config = override / 'config' / 'ftbquests' / 'quests'
    chapter_files = list((quest_config / 'chapters').glob('*.snbt'))
    required_quest_paths = [quest_config / 'data.snbt', quest_config / 'chapter_groups.snbt',
                            quest_config / 'chapters' / 'factory_shop.snbt']
    if not all(path.is_file() for path in required_quest_paths) or len(chapter_files) < 23:
        raise ValueError('Missing FTB Quests chapters, settings or shop')

    output.parent.mkdir(parents=True, exist_ok=True)
    temporary = output.with_suffix('.zip.partial')
    kube_overlays = (
        'kubejs/config/', 'kubejs/data/craftingstation/', 'kubejs/data/megacells/',
        'kubejs/assets/gtnn/',
    )
    with ZipFile(temporary, 'w', ZIP_DEFLATED, compresslevel=5) as archive:
        archive.writestr('manifest.json', json.dumps(manifest, indent=2) + '\n')
        archive.write(core, 'overrides/mods/' + core.name)
        archive.write(crops, 'overrides/mods/' + crops.name)
        for path in sorted(override.rglob('*')):
            if not path.is_file():
                continue
            name = path.relative_to(override).as_posix()
            if name.startswith(('config/betterquesting/', 'saves/', 'shaderpacks/')):
                continue
            if name.startswith('mods/') and path.name != 'cc-tweaked-1.20.1-forge-1.116.1.jar':
                continue
            if name.startswith('kubejs/') and not name.startswith(kube_overlays):
                continue
            archive.write(path, 'overrides/' + name)

    with ZipFile(temporary) as archive:
        bad_entry = archive.testzip()
        if bad_entry:
            raise ValueError(f'ZIP checksum failed for {bad_entry}')
        entries = archive.namelist()
        quest_paths = {'overrides/' + path.relative_to(override).as_posix()
                       for path in (*chapter_files, *required_quest_paths)}
        if not quest_paths <= set(entries):
            raise ValueError('Incomplete FTB Quests data in the archive')
    temporary.replace(output)
    with output.open('rb') as file:
        print(json.dumps({'archive': output.name, 'sha256': file_digest(file, 'sha256').hexdigest(),
                          'mods': len(projects), 'chapters': len(chapter_files)}))


if __name__ == '__main__':
    build(*(Path(arg) for arg in sys.argv[1:]))
