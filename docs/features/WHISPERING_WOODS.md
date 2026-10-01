# Whispering Woods — playable vertical slice

The first **[Heart of the Woods chapter](HEART_OF_THE_WOODS.md)** is now playable:
restore Lanternrest, cross the western bridge to the Old Ranger Lodge, defeat
the Briar Captain's group, recover the Ranger Journal and return home to unlock Fern as your guide.
The pack now has 41 sheets; the region checks ten named approaches. The live review
includes a Ranger lodge shortcut. See the chapter document for save rules and tests.

The western Fallen Oak now leads from the Meadows to an authored **176×100** Woods region.
For fresh saves, follow Morrel's Kingshill lead, rescue Violet, meet Alder as Violet, complete
the Covenant Candle and claim its chest. Walk into the open Fallen Oak to cross automatically;
**Enter** or the travel prompt also works nearby. Older saves retain their earlier access.
The run keeps health, weapons, passives, currency, level, rerolls,
elapsed time and cleared-region rewards. Each region caches its enemies, projectiles, loose pickups,
encounters and clocks while away, alongside its world object and objective states.
Uncollected drops do not become banked rewards. Travel does not create a save checkpoint.

The Woods has three beacons, a sealed Root Archive with a three-tile barrier, a free Spore Garden
chest, two broad timber bridges, Lanternrest camp, Mirror Spring, a Hollow Oak arena and a southern
Lych Gate. Its quest lasts eight minutes. Briarlings walk, acorns hop, moths fly, and the crowned
Hollow Oak calls three briarlings every eight seconds. These first encounter values still need
full player-driven balance testing. The large tree scenery remains separate from the mobile boss.

Clearing the Woods offers **Go Home / Keep Exploring**; continuing adds no all-or-nothing loss mode.
Banking through its cleared waystone
credits both region clears and the carried rewards. The Lych Gate names Haunted Hollow but does
not enter it; that destination and Reedmarsh remain unbuilt. Lanternrest now has a six-briarling
reclamation quest and a return waystone. Restore it and return safely to unlock it as a starting
point. The camp and regional clear are separate rewards. The guardian and night clock wait for
camp restoration; see `docs/features/FARM_STORY.md` for the complete quest and save rules.

## Review and rebuild

`demo/woods-review.html` shows the actual game renderer with nine landmark shortcuts and movement
buttons that respect runtime collision. Its debug review mode suppresses save writes. Serve the
repository and open `/demo/woods-review.html`; use `/demo/index.html` for normal play.

```powershell
python art/world/build_woods.py
python tools/sync_woods_assets.py
python tools/regions/woods.py
python tools/build_woods_review.py
python tools/build_demo.py
node tests/runtime/woods.cjs
python tools/render_region.py woods --half
```

The pack's authoring source is `art/99_whispering_woods.lua`. Its PNGs, metadata and Aseprite
documents are copied into the established game folders by the sync step, which preserves other
manifest entries. The pack-only build corrects Aseprite tag endpoints after frame creation.

The map is 41% walkable. Its generator checks all nine named approaches. The runtime test checks
those approaches again with solid props, both seven-tile bridge lanes, closed/open vault access,
permanent vault walls, all three beacons, boss wake/summoning/clear, closed-gate travel rejection,
run state preservation, the unbuilt southern destination, atlas rendering and banking both clears.
The test uses isolated in-memory storage and does not touch player saves.

Live visual review led to additional camera headroom for the Hollow Oak on its northern approach;
the camera returns to normal outside that approach. Native-size Woods beacons do not inherit the
Meadows beacon scale. Root barriers are drawn across all three tiles of their collision footprint.
The minimap uses teal Woods colors and the field atlas names its guardian, camp and treasure.

The broader Meadows regression check passed its route, collision and keeper checks but reported
a text overlap in the existing boomerang evolution card. That weapon-menu issue is separate from
this region delivery. No full combat balance playtest is claimed.
