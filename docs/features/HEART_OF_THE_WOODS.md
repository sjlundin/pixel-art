# The Heart of the Woods

An expansion built from the existing Whispering Woods kit, with finished expeditions
as its production milestones. The full campaign remains in development. Chapter one
is playable as of 2026-09-11.

The current follow-up focuses on **[refinements and optional woodland errands](WOODS_SIDE_QUESTS.md)**.
The later campaign chapters below remain planned.

The Root Archive now hosts the [magic-book retrieval quest](BOOK_CODEX.md): bringing
the book home and handing it to Elwin unlocks the Unholy Book, Codex and eight formulas.
Each zone after zone two is planned to supply a missing page with further formulas. See the
[book progression contract](../proposals/NPC_PROGRESSION_PLAN.md#the-magic-book-and-missing-pages).
Keep this reward independent of Fern's journal and the archive's trail seals.

## Chapter one: The Ranger Journal — BUILT

Restore Lanternrest. Cross its western timber bridge and follow the short northern
spur to the Old Ranger Lodge. Examine the Ranger Journal, explicitly accept the lodge
defense, defeat the Briar Captain and its four companions, then collect the journal.
Return to Lanternrest and choose home. Fern studies the recovered trails and becomes
playable as your guide in the town square. No Fern actor or captive appears at the lodge.

The captain is an encounter leader, not a regional boss: recovering the journal does not clear
the Woods, open the Lych Gate, or grant guardian mastery. The journal and its companion unlock
are carried discoveries. Death before returning home loses them, including on a
normal expedition without the press-on risk flag. Retry starts the encounter fresh.
Existing Haunted Hollow clears continue to unlock Fern.

Ambient spawning and the regional night countdown pause during the five-enemy
encounter. Existing enemies remain active. The captain uses a fixed 100 HP / 40 speed /
1 contact damage baseline; its four companions use normal regional scaling. Its amber
health bar and crest distinguish it. This first balance pass still needs ordinary
player combat testing, especially after long expeditions.

## Asset audit and quality work

The original kit already supplied 39 sheets: terrain, bridges, construction pieces,
four small trees, three large trees, understory, luminous fungi, wildlife, lodge,
archive, spring, gate, three enemies and the Hollow Oak. Reuse these before adding
another near-duplicate set.

This chapter adds two native Lua/Aseprite sheets (four frames):

- `ww_ranger_lodge`: 96x96, two lit frames. Derived from the shared lodge construction
  with slate roofing, a gold trail arrow, green pennant, shutters, beams, stone footing
  and moss. The existing woodcutter lodge stays at Lanternrest.
- `ww_briar_captain`: 32x32, two walk frames, fixed actor palette. Acorn-cap silhouette,
  leaf mantle, separate seed shield and alternating feet.

The previously empty central clearing now contains the lodge and a deliberate
approach, contrasting material beds, small trees, plants and wildlife. The southern
clearing remains open for dodging. Material beds use 35% opacity in both the game and
offline renderer to avoid harsh full-tile boundaries. The map now checks ten named
approaches, including the lodge, with every floor tile still connected.

The field atlas names the lodge, displays encounter/recovery guidance, and marks the
captain during combat. HUD guidance follows the recovery stage. The return screen names
the carried Ranger Journal and its Fern unlock. Live review includes a Ranger lodge shortcut.

The September 17 redesign reuses the existing book sheet as a collectible at the lodge;
it disappears after collection. Internal `rescued` and `story.fern` flags are retained for
compatibility. Encounter balance and reward lifetime are unchanged. See
[redesign and interaction evidence](../log/2026-09-17-ranger-journal-interaction.md).

## Remaining campaign — PLANNED

| Chapter | Expedition and lasting change | Reuse first | New work |
|---|---|---|---|
| 2. The Root Archive | Fern translates the journal; retrieve trail seals from the archive and spring on separate outings. Restored markers reveal a sanctuary route. | Root vault, barrier, beacons, Mirror Spring, offering table, ruins | Journal progress UI, authored search encounters, two elite families, trail-marker states |
| 3. The Lost Sanctuary | An authored dungeon within ancient roots, with chambers around a central garden. Restore its waterways and face its keeper. | Construction, roots, stone, fungi, stream tiles | Dungeon entrance and map, water-control objectives, new keeper boss, first woodland weapon and evolution |
| 4. The Heart Wakes | Return with Fern to confront the source of the Hollow Oak's distress. Choose how to restore the guardian. | Hollow Oak landmark and boss, existing return routes | Guardian encounter phases, persistent forest restoration, opened shortcuts, visiting woodland NPCs, ending dialogue |

The full package target remains three substantial woodland areas, one sanctuary
dungeon, twelve enemy types, three major bosses, and four weapons with evolutions.
Those are campaign targets, not counts delivered by this chapter. The current region
provides the first area; the deeper woodland and sanctuary need separately authored
spaces. Keep rescue, archive, sanctuary and guardian completion flags independent.

Quality gates for each next chapter: a composed scene inspected at game scale,
distinct actors at 1x, uninterrupted dodge routes, one clear objective, failure/retry
and reload checks, and a playable beginning-to-return loop. Build and assess one
chapter before populating the whole map with new systems.

## Rebuild and verify

```powershell
python art/world/build_woods.py
python tools/sync_woods_assets.py
python tools/regions/woods.py
python tools/build_demo.py
python tools/build_woods_review.py
node tests/runtime/heart_woods.cjs
node tests/runtime/woods.cjs
node tests/runtime/story_progression.cjs
# With Playwright available on NODE_PATH:
node tests/browser/heart_woods.cjs
```

The pack builder validates dimensions, tags, durations, nonempty frames and animation
changes, and checks the editable assembly roundtrip. Native sprites inspected at 6x.
The new runtime test covers unrelated/duplicate kills, repeated interaction, encounter
clock/spawns, safe recruitment, loss/retry, veteran access and absence of regional
clear credit. The Chrome test checks scenes, dialogue, map, home screen, recruitment
across reload, selecting Fern and save-slot isolation in a disposable browser context.

Screenshots: `scratch/heart-woods/`; sprite sheet: `scratch/heart-woods-sprites.png`.
Browser review caught and fixed an inherited "Talk to Morrel" action on Fern's menu
and an overlong recruitment line on the return screen. No external art-director verdict
or full player-driven balance pass is claimed.

The map browser regression also passes after fixing its synthetic-click timing: it
now renders the recentered atlas before clicking its new hit targets. Lodge camera
headroom keeps the roof in view on approach. Review pack 004 contains the final images.
