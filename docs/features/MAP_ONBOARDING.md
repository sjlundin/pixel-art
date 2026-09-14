# First map and farm introduction

New save files start with the hero's thought: fetch the map from Tam beside the
south gate before setting off. The thought pauses play and accepts Enter, Escape,
Space or a tap. A persistent objective continues to point to Tam after dismissal.

The map and minimap become available when the player accepts Tam's **Take map &
quest** offer. That same explicit acceptance starts **Find Morrel** at Windmill
Farm. Reading or declining his dialogue grants neither. Walking outside town,
fast travel, regional trails and alternate starting points require the map and
accepted lead. Blocked departure consumes no supplies and starts no expedition clock.

Acceptance opens the new atlas with a four-step guide. The player uses Quests [Q],
Waypoints [E], Local [R], then Quests [Q] again to locate Morrel. Both keyboard and
pointer controls advance the guide. It explains destination tracking with Enter
and closing with M / Tab. The guide can be closed at any time; it resumes at the
unfinished step on reopening or reload. Tutorial completion is not an additional
departure requirement.

Map possession, thought acknowledgement and guide progress live in `META.journey`
per save file. Old saves lacking this field retain map and travel access without
inventing accepted story quests. Old, unacknowledged waypoint tutorials still work.
New files receive the atlas guide after Tam's offer instead of a tutorial on spawn.

Implementation: `onboarding.js`, with integration in run, movement, input, dialogue,
HUD and atlas fragments. Verification: `npm run check` and
`npm run test:browser -- map quest_dialogue world_travel`. The `map_onboarding`
browser suite includes fresh-file UI, declining/accepting the offer, blocked and
successful movement, mouse/keyboard tab changes, reload and compact screenshots.
