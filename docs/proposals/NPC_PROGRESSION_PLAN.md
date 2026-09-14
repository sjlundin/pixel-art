# NPC introductions and a growing Maple Garden

Status: **PROPOSED — future development, no gameplay changes implemented.**
Written 2026-09-11 against the current working tree, including the recent farm,
Violet and Lanternrest progression. This is the recommended starting design for
implementation and playtesting; pacing targets below are hypotheses, not results.

The opening should give the player one person to help and one reason to leave
town. Coming home should gradually turn familiar buildings into places with
people, relationships and useful choices. Start with **Tam and Marta in town**,
meet Morrel in the field, and introduce the remaining keepers through progress.
Keep Pip as the only starting playable hero.

## What currently creates the overload

The main quest already provides a strong sequence: Tam points to Morrel; three
beacons bring Morrel home; his town lead reveals Violet; helping her defeat King
Shroomp recruits her; her next lead opens the Woods and Lanternrest.

The surrounding town does not follow that pacing. In `src/game/` (see `docs/ARCHITECTURE.md`), building
definitions create Brann, Marta, Elwin, Sera, Greta and Ollo immediately.
`keeperVisible()` gates the recent quest characters and companions but otherwise
returns true. A new player can therefore encounter seven named town NPCs including
Tam, plus Morrel outside town, before completing the first rescue. Having zero
acorns prevents purchases, but does not remove the competing menus or concepts.

| Character | Current behavior | Experience concern |
| --- | --- | --- |
| Tam | Gate lead until Morrel is recruited | Useful opening focus; currently disappears once his job is done. |
| Marta | Records available immediately | Welcoming resident, but an empty records menu is a weak first conversation. |
| Sera | Shrine immediately available; stat caps depend on region clears | Introduces a large permanent-upgrade menu before the player understands combat. |
| Brann | Temporary boosts and permanent physical weapon unlocks | Two different spending decisions appear together before the first expedition. |
| Elwin | Permanent magic unlocks; some require region clears | Competes with Brann and Sera for attention and the same acorns. |
| Greta | Hero hall available immediately | Exposes locked heroes and future content before there is a companion to choose. |
| Ollo | Market conversation, no distinct trading system | Looks like another service but currently adds little beyond currency explanation. |
| Morrel | Field rescue, town lead, then apothecary access | Good earned arrival; preserve the rescue and free tonic. |
| Violet | Hidden until Morrel's rescue and town lead; recruited on the King kill | Good second relationship; companion selection and Woods guidance share her arrival. |
| Fern | Unlock condition is a Haunted Hollow clear | Not an opening unlock. Her eventual story needs an authored route beyond the current Woods slice. |
| Bo | NPC asset exists; not a dedicated keeper in the inspected meadow setup | Future optional farm character, not another opening tutorial. |

The problem is chiefly the starting service cast, not too many playable heroes.
Hiding characters alone will not solve it if their doors, map icons or purchase
menus still advertise everything from the start.

## Experience rules

1. **One main request at a time.** Keep the existing contextual HUD objective.
   Optional conversations never replace the rescue or expedition objective.
2. **Let a useful action explain a system.** A blessing follows an expedition;
   a weapon unlock follows experience with combat; hero selection follows meeting
   another hero. Avoid a tour of every building.
3. **Separate presence, service access and attention.** A resident can be present
   without a quest marker. An earned service can be usable without a forced
   announcement. Seeing a building does not mean its full menu must be available.
4. **Use world milestones, not grind.** No recruitment price, real-time waiting,
   arbitrary kill quota or compulsory extra run just to space out arrivals.
5. **Keep the baseline expedition viable.** Purchases and a specific hero must
   never be required to reach the milestone that opens those purchases or heroes.
6. **Let recovery create opportunity.** A failed first expedition should still
   make a modest support service available. Failure must not repeatedly replay
   introductions or take recruited townspeople away.
7. **Preserve exploration.** Finding Morrel before speaking to Tam still works.
   Story prerequisites prevent broken sequences, not harmless route variation.

## Recommended introduction sequence

Milestones below describe eligibility, not a compulsory number of runs. Skilled
players can advance quickly; slower players can use support between attempts.
Except for existing rewards explicitly called out, new availability is committed
at the relevant durable event and presented when the player next visits town.

| Moment | Cast or service change | First useful interaction | Attention limit |
| --- | --- | --- | --- |
| Fresh save | Tam and Marta are the only named town residents; Pip is the player | Tam gives the farm lead. Marta offers a short, optional welcome. | Tam is the only town quest marker. |
| First resolved expedition, whether a rescue, death or abandonment after departure | Sera returns to tend the shrine | Show a small set of immediately understandable blessings, with the rest accessible through an optional full list. | Quiet arrival if Morrel also comes home; no automatic menu. |
| Bring Morrel home | Preserve his recruitment, apothecary and one free Red Tonic | Give the tonic clear next-expedition wording; Morrel's next town conversation supplies Violet's lead. | Morrel owns this homecoming. |
| Accept Violet's rescue request | Brann becomes eligible to return; usable on the next town visit | First offer the permanent Battle Axe unlock. Put one-run supplies behind a separate optional tab. | Never interrupt the active boss encounter. If Violet is rescued on that attempt, she gets the homecoming spotlight. |
| Defeat the King and visit town | Violet joins the square under the existing rescue rules | Give her Woods lead and allow direct companion selection. | Violet is the featured arrival; no separate Greta tutorial. |
| Restore Lanternrest and return safely | Greta arrives at the dojo | Optional training explanations and a central selector for already recruited heroes. | Lanternrest's secured departure point remains the primary reward. |
| Defeat the Hollow Oak and bank the Woods clear | Elwin opens the spell pavilion | Give a lead to recover a magic book from the Root Archive in zone two. Existing eligible spells remain optional purchases. | One story invitation on return, no forced shopping. |
| A later authored trade-route objective | Ollo arrives only when a distinct market feature is ready | A small optional trade or utility service with a clearly different purpose from existing shops. | Do not enable this milestone in the first implementation. |
| A later optional farm chapter | Bo becomes a farm resident | A short, local improvement that visibly helps the farm. | No dependency for rescuing Violet or entering the Woods. |
| Future Haunted Hollow chapter | Give Fern an encounter and earned relationship before recruitment | Retain the Hollow-clear unlock as the compatibility baseline; design her local story with that region. | Do not move her unlock to Lanternrest as an incidental change. |

Why this order: Sera provides permanent support early enough to help struggling
players. Morrel then demonstrates a temporary benefit through a free item. Brann
introduces permanent build variety before repeat boss attempts or the Woods.
Violet provides a whole new play style. Greta becomes useful once companions and
mastery have context. Elwin broadens the magic pool after the player has learned
the basic expedition loop. The Woods guardian is the **Hollow Oak**, not a clear
of the separate **Haunted Hollow** region required by Fern today.

Brann's proposed acceptance trigger deliberately does not require surviving the
King: a player who loses can return to a newly useful forge. It also avoids
placing another new merchant beside Morrel's first homecoming. No quest requires
buying an axe or a boost. Elwin's later arrival must be tested with the starter
weapon pool and zero purchases; bring him earlier if that makes the Woods feel
too repetitive, rather than making players grind to compensate.

Marta stays because a quiet host makes the town feel inhabited without adding a
progression system. Her first interaction is a welcome, with records as a
secondary option; after an expedition, her conversation reflects what happened.
Tam remains an ambient resident after Morrel returns, with a relieved response
and no quest marker. Early town life should come from these familiar people,
animals and environmental activity, not a row of unavailable vendors.

## The magic book and missing pages

**First two zones BUILT as of 2026-09-12; later missing pages remain planned.** See
[the implemented quest, initial formulas and compatibility](../features/BOOK_CODEX.md).
The broader staged NPC arrival sequence in this document remains proposed. Weapon
evolution knowledge belongs to exploration and story progress. Remove explicit
recipe instructions from ordinary level-up cards, passive cards, general tips and
keeper introductions. Those surfaces may describe an item's own effect. Recovered
formulas belong in the Codex, where players deliberately consult their discoveries.

Use the Root Archive in the Whispering Woods (zone two) for Elwin's magic-book
request. His lead is about finding and bringing home a lost book: “A book vanished
into the roots long ago. If you find it, bring it home.” Recover it at an authored
archive encounter and return safely to Elwin. Handing it over permanently unlocks
the **Unholy Book weapon**, the **Codex**, and an initial set of formulas suited to
weapons available by the end of zone two. No acorn payment or purchase prerequisite.
Do not explain weapon upgrading in the quest prompt or its completion dialogue;
announce the discoveries and let the player open the recovered book.

Each zone from **zone three onward** has one authored missing-page discovery.
Give each page a fixed identity and a small, themed set of additional formulas,
chosen with that zone's available weapons in mind. Recovering and safely bringing
home that page permanently adds its formulas to the Codex and makes those
evolutions eligible. Repeat visits cannot grant extra unlocks. Undiscovered pages
must not reveal partner names or complete recipes. Formula discovery is permanent;
weapon levels and partner items are still earned within each expedition.

The book and pages are carried quest discoveries until safe return; death or
abandonment loses only the unbanked discovery and leaves a retry available. Keep
book recovery, book hand-in, page IDs and learned formula IDs separate from region
clears, the Ranger Journal and Fern's rescue. Bank pages found before the book is
handed in, then reveal their formulas when the Codex opens. Never consume a page
without preserving its reward. Duplicate hand-ins, reloads and slot changes must
not repeat or leak rewards.

Implementation must replace the current Holy Book shop unlock with this quest's
Unholy Book reward, retaining the stable `holy_book` save/asset key where useful.
Preserve existing ownership and access to existing evolutions for legacy saves;
do not infer completion of the new quest from a region clear or vendor access.
Choose the initial formulas and per-zone page contents when those encounters are
authored. This does not add the unfinished later zones to the playable build.

Verify fresh-save secrecy, book loss/retry/hand-in, pages recovered before and
after the book, duplicate discoveries, formula eligibility, legacy access and
save-slot isolation. The quest must be completable without any formula it unlocks.

## A homecoming that respects the player's time

Use this repeatable structure: finish an expedition, see its result, return to
the familiar square, notice one meaningful change, then choose whether to talk,
prepare or depart. Never open a keeper menu automatically. Existing residents
receive one short contextual response before adding another new quest giver.

If several milestones happen together, unlock every earned service immediately
but feature only one arrival: main-story rescue first, then a new expedition
route, then an optional vendor. Give other arrivals ordinary world presence and
an optional compact town-news entry. Do not queue mandatory visits, delay access
until another run, or replay every missed announcement after loading a save.
Mark a featured arrival as seen when its message is actually presented; allow
dismissal without requiring a conversation.

Retain each keeper's established location so the player builds a mental map.
Before their arrival, keep buildings and their collision footprints. Show a
quiet closed storefront, packed workstation or unlit interior, with no keeper,
coin bubble, service marker or purchase prompt. Most closed buildings need no
interaction. Morrel's existing note is the deliberate exception because it
supports the current objective. Avoid listing the entire missing population or
showing a future-hero silhouette on the fresh-save route.

At the shrine, suggest three simple existing choices: Armor, Might and
Magnet. Explain effects and costs
in plain language and retain an optional full eligible list. Do not secretly
remove purchased upgrades or create a second currency. At the forge, explicitly
separate **permanent weapon discovery** from **supplies consumed on departure**.
Keep Morrel's full eligible inventory available on request while making the free
tonic the first focus. Progressive disclosure should reduce reading, not reduce
player agency.

## Persistence and progression contracts

Use stable character IDs and a small centralized definition table. Define each
character's presence condition, service condition, introduction text and optional
featured-arrival priority once. Derive eligibility from durable story facts where
possible; persist first-outing resolution, migration version and seen arrivals
where existing facts are insufficient. Do not introduce a general quest engine
for this change.

One availability policy must drive keeper construction/visibility, nearby
interaction, menu opening, purchase confirmation, map markers, bubbles and
building service cues. Character visibility and building access are separate
checks: hiding a sprite must not leave an invisible shop or stale menu usable.
Re-evaluate after milestones, hero switching and save-file changes. An open menu
whose service becomes unavailable must close without spending currency.

Persist the first-outing milestone in the finalized-run path, exactly once and
only if the player left town. `META.runs` increments at departure today, so it is
not proof of a resolved expedition. Visiting a menu, switching heroes, returning
to the title while still in town, or repeatedly reloading cannot grant arrival
rewards. Death and a deliberately abandoned active expedition qualify for Sera;
browser closure alone does not. There is no repeatable currency gift to farm.

Preserve the current differences between story rewards:

- Completing all meadow beacons survives death/reload; Morrel's hand-in recruits
  him and grants the tonic once. Do not silently replace this with a new beacon
  banking requirement or claim that every individual beacon is already saved.
- Violet's recruitment is saved on the qualifying King kill today. Keep it if
  the player reloads before returning, and show her on the next valid town visit.
  Preserve the Morrel prerequisite and town-lead protections for partial saves.
- Lanternrest becomes a permanent departure point only on safe return. Losing
  the unbanked camp does not bring Greta home. A camp unlock is not a Woods clear.
- Elwin requires a banked Woods clear, not merely entering the region or restoring
  its camp. Closing and reopening town must never repeat an arrival gift.
- Companions are selectable directly without Greta. The currently selected hero
  must not also stand in the square. Pip remains selectable after switching away.

Existing saves need an explicit migration version. For every valid pre-change
save, grandfather the previously available Brann, Sera, Elwin, Greta and Ollo
access, even if the player had not bought anything. The old saves cannot prove
which conversations mattered to that player. Leave Morrel and companion access
under their existing compatibility rules; do not treat migration as permission
to skip the farm quest. Preserve currency, purchases, boosts, heroes, mastery,
camps and leads. Suppress old arrival announcements on migration. Brand-new
slots use the staged opening; switching among slots must not share progression.

## Implementation work, in order

1. **Capture the baseline and define save fixtures.** Record the fresh town cast,
   early menus and complete farm-to-Lanternrest route. Create fixtures for a new
   slot, failed first outing, rescued Morrel, accepted Violet quest, recruited
   Violet, unbanked/banked Lanternrest and an established purchased-upgrade save.
   Identify every gate before changing behavior.
2. **Build availability and migration together.** Add centralized character and
   service eligibility in `src/game/` (see `docs/ARCHITECTURE.md`), the durable first-outing event and
   versioned compatibility. Wire all interaction and confirmation paths before
   hiding any keepers. Keep current combat numbers and prices for comparison.
3. **Deliver the opening slice.** Stage Tam, Marta, Sera, Morrel and Brann through
   the first boss attempts. Update keeper menus in `src/game/ui_menu.js` and map
   discovery in `src/game/ui_map.js`. Test whether town visits are clearer and
   whether failure recovery still feels fair before extending the sequence.
4. **Extend through the Woods.** Add Greta after banked Lanternrest and Elwin
   after the banked guardian clear. Verify direct hero selection and fresh-run
   departures without relying on locked region travel. Leave Ollo's new feature,
   Bo's chapter and Fern's authored recruitment in the later content backlog.
5. **Add arrival presentation and tune.** Write brief character-specific lines,
   reuse current assets first, and commission any closed/open building variants
   through the repository's art workflow. Rebuild `demo/index.html` with
   `tools/build_demo.py`. Update the game design and farm story docs to match the
   implemented behavior, with proposed features still labelled as such.

Map layout changes, if needed, belong in `tools/regions/meadow.py`, followed by
regeneration; do not hand-edit generated region JSON. Changing encounter balance,
inventing Ollo's economy, introducing relationship meters, or redesigning the
whole town is outside the first slice.

The latest completion updates in `FARM_STORY.md` and `GAME_DESIGN.md` supersede
older Press On descriptions: completion currently offers Go Home, then a fresh
expedition. Some older Woods prose still describes the previous flow. This plan
depends on the current home-only completion behavior and does not reinstate risk
choices or require access to an unbuilt region.

## Verification and playtest decisions

Extend existing progression checks rather than only testing the new condition
functions. Use `tests/runtime/first_quest_gating.cjs`, `tests/runtime/farm_story.cjs`,
`tests/runtime/story_progression.cjs` and `tests/runtime/run_reset.cjs` for relevant
regressions. Add focused coverage for staged service access and migration. Run
the farm/story browser checks against the rebuilt demo and inspect the town and
map with the actual menus; simulation success alone cannot establish good pacing.

| Scenario | Required result |
| --- | --- |
| New slot, zero currency | Only Tam and Marta are named town residents; no hidden vendor menus, service markers or future-hero roster. Morrel remains discoverable in the field. |
| Skip Tam and find the farm | Quest proceeds; no mandatory return to hear the introduction. |
| First departure ends in death or abandonment | Sera is available next town visit; no rescue, camp or clear is granted. |
| Stay in town, switch hero where permitted, or reload | No first-outing completion or duplicated reward. |
| Complete Morrel rescue on the first outing | Morrel is featured; Sera is quietly available; tonic granted exactly once. |
| Accept Violet's quest and lose | Brann is available next visit; Violet remains unrecruited; boss retry remains possible without buying anything. |
| Rescue Violet in that same attempt | Her arrival takes priority over Brann; both earned features work without another run. |
| Select Violet before her lead / load an older selected-Violet save | Woods guidance remains reachable; no duplicate companion; Pip can be selected again. |
| Restore Lanternrest, then lose/reload before safe return | No permanent camp or Greta arrival. Existing banked progress remains intact. |
| Bank Lanternrest without defeating the guardian | Greta available; Elwin locked for new-format saves; no region-clear reward. |
| Bank Woods clear | Elwin available; Fern still follows the separate Hollow condition. |
| Stale menu or alternate door interaction | Unavailable service cannot spend currency or grant content. |
| Old saves and three alternating save slots | Existing access and purchases survive; new-slot staging and arrival messages remain isolated. |

Run a small formative playtest with roughly 5–8 first-time players, plus returning
players loading established saves. Observe both a successful opening and repeated
failed attempts. Test Pip with zero purchases through the farm and initial Woods
objectives; also test a player who spends every available acorn on consumables.
No economy dead end should require a reset or a particular companion.

Provisional acceptance targets:

- At least 4 of 5 observed first-time players can explain their next destination
  and reason without outside help after the opening interaction.
- Most leave town within about two minutes if they are trying to begin the quest;
  voluntary exploration is not counted as confusion or forcibly interrupted.
- Before first departure, players encounter at most one prompted story request
  and no required shopping or hero-choice lesson.
- After a failure, players can identify a retry route and an optional support
  option without searching every building.
- Players can explain the difference between a permanent unlock and a one-run
  boost after using the relevant service. If they cannot, simplify presentation
  before changing prices.
- After each main rescue, players can name who came home and what changed.
  Record menu openings, aimless town loops and missed leads alongside their
  explanation; do not judge pacing only by completion speed.

These are small-sample design signals, not statistical proof. If the town feels
empty, improve Marta, Tam and ambient activity first. If shrine choices still
overwhelm, reduce the suggested list. If repeated failures leave players unable
to afford help, tune baseline difficulty or support costs rather than delaying
Sera. If the Woods feels build-starved, test Elwin at banked Lanternrest before
inventing another quest. Keep only changes that make players' next decision
clearer while preserving curiosity about the people still to come.
