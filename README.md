# GregSingularity

![GregSingularity](branding/public/cover.jpg)

GregTech modpack for Minecraft 1.20.1. Build a field bloomery, set up steam and electric machines, and process ores from other planets.

[Download](https://www.curseforge.com/minecraft/modpacks/gregsingularity) · [Releases](https://github.com/klaran3e-hub/GregSingularity/releases) · [Core source](https://github.com/klaran3e-hub/GregSingularity-Core) · [Discord](https://discord.gg/GXNCjUfSdt)

The pack includes CC: Tweaked by Daniel Ratcliffe, SquidDev, and contributors. [Source and license notices](https://github.com/cc-tweaked/CC-Tweaked/tree/v1.20.1-1.116.1)

## Build the pack

`pack/manifest.json` pins the CurseForge mods, including GregCrops, which is part of the default pack. Packaging stops if GregCrops is neither pinned nor bundled. `pack/overrides` holds configs, quests and CC: Tweaked. Core comes from its own repository.

CurseForge upload, with the approved Core file pinned:

```sh
python3 tools/package-fieldwork.py --core-file-id <CurseForge Core file ID>
```

GitHub profile with the Core JAR embedded:

```sh
python3 tools/package-fieldwork.py --core /path/to/GregSingularity-Core.jar
```

The ZIPs go to `dist/`. Quests are edited in game and committed as `.snbt` files.
