# Meadow Survivors — visual inspiration, 2026-09-14

Three discussion boards generated with the built-in image generation tool. These explore directions; they do not establish approved art direction or change the game.

Grounded in the current Maple Garden and 24×24 heroes, the woodland encounter preview, and the art/world/game design documents. Existing screenshots were inspected for context; the generation calls used text prompts without reference-image inputs.

## 1. Environments

![Maple Garden, Whispering Woods, Sunken Cathedral](01-environments.png)

**Discuss:** garden intimacy and grouped planting; warm lodge windows against cool forest; repeated cyan doorways connecting the world's mysteries; recognizable landmark silhouettes.

**Translate into the game:** group detail around room edges, give entrances one strong accent, and use foliage masses to frame clear ground. Retain the actual top-down camera and broad combat clearings. This board is more oblique and much denser than the current game, especially the cathedral causeway; its compositions are mood references, not ready gameplay layouts. The cathedral is a future-region exploration.

## 2. Characters and creatures

![Pip, Fern, Violet and woodland creatures](02-characters-and-creatures.png)

**Discuss:** Pip's soft star cap and scarf, Fern's hood versus cap, Violet's bent hat, and the acorn-and-leaf construction of the Briar Captain.

**Translate into the game:** keep each hero's established color identity and simplify to a few defining shapes at 24×24. Compare silhouettes and legibility at actual game scale before adopting detail. These enlarged concepts use more detail and colors than the production constraints; the smaller studies are visual variants, not validated sprite-size tests.

## 3. Spells

![Six spell sequences](03-spells.png)

**Discuss:** a visible weapon within the sword arc; short directional fire tails; angular thunder versus crystalline ice; hollow orbital effects that keep the caster visible.

**Translate into the game:** choose one distinct silhouette per effect, then author short native-pixel animations with the production palette. The three columns illustrate stages; they are not an importable animation strip. Caster designs on this board are illustrative and do not replace the hero board. Any wind-up or ground-warning behavior needs a separate gameplay decision; this sheet changes no timing or mechanics.

## Suggested first discussion

Choose the elements that feel most like our game: one environment treatment, one defining feature per hero, and one spell sequence. A useful first practical experiment is a single woodland clearing with grouped foliage and warm lodge light, retaining enough quiet ground to judge a crowded fight.

## Generation prompts

The exact prompts below were used with the built-in tool. No CLI/API fallback was used.

### 01-environments

```text
Use case: stylized-concept.
Asset type: environment inspiration board for the original pixel-art game Meadow Survivors.
Primary request: Create one beautiful landscape-format art-direction board with three generously sized equally important scenes arranged horizontally, each showing an aspirational environment for this same game. Small clean labels only: "MAPLE GARDEN", "WHISPERING WOODS", "SUNKEN CATHEDRAL".
Scene 1: a welcoming Japanese-garden-inspired medieval fantasy town beneath pale Castle Lumen masonry with blue slate roofs. Crescent koi pond, red arched footbridge, pruned pines and crimson maple, a cozy tea house and wizard pavilion with different silhouettes, warm window lights. Compose a coherent intimate place, with clear broad walking paths and grouped planting.
Scene 2: an ancient woodland clearing enclosed by overlapping oak canopies, a crooked timber ranger lodge with warm lantern light, stream and wooden crossing, mossy ruined standing stones and a massive hollow oak with a subtle mysterious cyan opening. Cool layered forest greens with sparse warm accents, tranquil but adventurous.
Scene 3: an exploratory future lake region: partly flooded cathedral ruins with pale stone arches, dark blue water, reeds, exposed flagstone causeways and a cyan rune doorway. Friendly storybook mystery, not horror. Clear safe land and water separation.
Style/medium: accomplished handcrafted-looking 16-bit pixel concept art; strong deliberate pixel clusters, stepped edges, selective dark outlines, restrained detail, top-left lighting, no smoothing or painterly blur. Elevated three-quarter TOP-DOWN game camera, orthographic, no horizon, no isometric diamond grid. Each scene should look like an achievable upgraded game screenshot, not a distant fantasy panorama. Small chibi blue-capped red-tunic adventurer in each for scale, approximately 1/15 scene height.
Color: inspired by Endesga-32: dark outline #181425, forest #265c42, green #3e8948 and #63c74d, slate blue #3a4466, cyan #2ce8f5, amber #feae34; quieter desaturated ground than actors. Mood varies by place while material language remains unified.
Composition: intentional forest-enclosed rooms, memorable landmark per scene, 40 percent calm traversable ground, details clustered near edges, beautifully framed but playable. Slim dark gutters and discreet captions. No HUD, no logos, no watermark, no existing franchise characters. This is inspiration for discussion, not a production tile sheet.
```

### 02-characters-and-creatures

```text
Use case: stylized-concept.
Asset type: character and creature exploration board for Meadow Survivors, an original friendly pixel-art action RPG with crowds of enemies.
Primary request: Create one landscape-format polished concept board exploring the game's THREE EXISTING HEROES and THREE EXISTING WOODLAND ENEMY TYPES, so we can discuss improved silhouettes and personality. Dark slate neutral background, generous empty separation, beautiful coherent pixel art presentation.
Layout: top two-thirds: three columns labelled "PIP", "FERN", "VIOLET". Each column has a large full-body pixel character and two smaller alternate silhouette studies underneath, retaining their color identity.
Pip: cheerful young adventurer, orange hair, BLUE soft cap with GOLD STAR emblem, RED tunic, brown boots, short practical star sword. Explore distinct cap and scarf shapes without resembling an existing franchise hero.
Fern: observant woodland ranger, GREEN hood or soft green cap, brown and green tunic, bow and compact trail journal, sturdy boots. Distinct asymmetrical hood and cape outline, calm capable expression.
Violet: curious witch, PLUM pointed hat, lilac hair, purple robe, small CYAN crystal staff and spellbook. Explore a bent oversized hat and short practical traveling cape, approachable clever expression.
Bottom third: three separate large creatures labelled "SHROOMP", "BRIARLING", "BRIAR CAPTAIN". Shroomp a grumpy squat mushroom with red-brown broad cap and stubby feet; Briarling a small mischievous pointed sprout creature; Briar Captain a larger stocky acorn-armored woodland guardian with leaf plume and round wooden shield. Cute-menacing, never gory.
Style: very readable original 16-bit pixel art, bold stepped clusters and dark #181425 outline, no antialiasing, no gradients, no painterly rendering. Chibi heads about 55 percent of hero height, compact bodies and strong eye expression; existing hero target is 24x24 pixels and enemies 16x16 to 32x32, so think in simple economical shapes even when enlarged for the concept board. Full body visible, three-quarter front facing slightly right, top-left light. Two or three tones per material. Palette inspired by Endesga-32, warm tan skin, saturated costume identity, cyan reserved for magic. No elaborate tiny armor filigree. Bottom enemies must be distinguishable purely from silhouette. Label text only as specified, no descriptive paragraphs, logos, watermark or UI. Concept explorations, not a claimed ready-to-import sprite sheet.
```

### 03-spells

```text
Use case: stylized-concept.
Asset type: spell and combat-effect inspiration board for Meadow Survivors.
Primary request: Create one beautifully organized landscape-format pixel-art VFX concept sheet with SIX rows and THREE visual stages per row, showing wind-up -> active effect -> impact or decay. Clear generous separation, dark desaturated green-slate background like calm gameplay terrain. Each sequence must be legible and distinctly shaped; all stages drawn as separate images, not joined.
Six rows, exact short labels at left:
"STAR SWORD": a tangible short steel sword with star-shaped gold guard, clean cyan-white cutting crescent attached to its swing, ending in a compact gold star spark. Preserve the visible sword rather than replacing it with a large magical beam.
"FIREBALL": small orange ember -> right-moving teardrop orange-red flame with white-yellow core and a SHORT stepped tail -> compact irregular petal-shaped fire burst.
"THUNDER": small clear ground warning ring -> narrow angular cyan-white vertical bolt -> low broken electric ground star, brief and sharply bounded.
"ICE SHARD": pale-blue charged crystal -> three sharp directional cyan ice splinters -> small angular crystalline impact with detached fragments.
"GRAVITY ORB": violet seed orb -> indigo-violet sphere with one asymmetrical elliptical orbit and sparse inward-moving square motes -> small collapsing purple ring. Avoid a giant opaque dark blob.
"UNHOLY BOOK": readable small plum-bound book with cream pages -> two orbiting books following a sparse cyan arc around a tiny purple-hatted witch -> isolated rune/page sparks with ample empty center. Whimsical mysterious magic, no horror.
Style: handcrafted-looking retro 16-bit pixel concept art. Crisp nearest-neighbor-like pixel clusters, no smooth glows, no gradients, no lens flares, no blur, no photorealism. Effects built with 3-4 discrete colors, top-left-lit physical objects, white used very sparingly at energy core. Most effects designed to translate to 16x16, 16x24 or 32x32 game sprites, enlarged visibly for discussion. Conceptual stages, not a claimed exact usable animation strip.
Composition: slim unobtrusive row dividers, very small column headings "WIND-UP", "ACTIVE", "IMPACT / DECAY"; keep most space for art, no ornate frames. Gameplay priorities: effects readable amid 150 actors, compact flashes, empty interiors, tails indicate direction, no full-screen fog. The types need different shapes even in grayscale. Original visual language consistent with cheerful chibi forest fantasy. No logos, watermark or additional text.
```

