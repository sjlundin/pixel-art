// ------------------------------------------------------------ game data
// Damage elements. Every weapon deals one; enemies may be `weak` to some (x1.5) and `resist` others (x0.6).
// The lands are themed so the hero who unlocks with a land is the comfortable (never the only) answer to it:
// the Hollow's undead burn (Violet's fireball), the Dunes' heat-born beasts shrug off fire but cut easily (Fern's
// steel boomerangs). Weaknesses are discovered by hitting things, and the notice board (bestiary) remembers.
const ELEMENTS = {
  steel: { name: 'STEEL', color: '#c0cbdc' }, fire: { name: 'FIRE', color: '#f77622' }, frost: { name: 'FROST', color: '#2ce8f5' },
  shock: { name: 'SHOCK', color: '#fee761' }, holy: { name: 'HOLY', color: '#ffffff' },
};
const WEAK_MUL = 1.5, RESIST_MUL = 0.6;
// Enemy archetypes. Flags: fly (ignores terrain, bobs), hop, wobble, charger, zigzag (crab), still (cactus),
// hover (storm cloud: keeps above you and drops bolts), tank (knockback resist), boss (immune to knockback and to the
// crowd's shoving, walks through terrain). `about` = bestiary line.
const ETYPES = {
  ww_briarling:{hp:9,speed:29,dmg:1,xp:2,r:6,weak:['fire'],about:'A grumpy walking tangle of leaves.'},
  ww_acorn_hopper:{hp:8,speed:25,dmg:1,xp:2,r:6,hop:true,weak:['frost'],about:'A restless acorn that hops through the roots.'},
  ww_briar_captain:{hp:100,speed:40,dmg:1,xp:12,r:11,hop:true,weak:['frost'],about:'The lodge raider. A broad acorn shield and amber crest mark its leader.'},
  ww_lantern_moth:{hp:5,speed:43,dmg:1,xp:3,r:5,fly:true,wobble:true,weak:['shock'],about:'A warm light with restless wings.'},
  ww_hollow_oak_boss:{hp:650,speed:19,dmg:3,xp:110,r:13,boss:true,title:'THE HOLLOW OAK',weak:['fire'],about:'An ancient crowned root-king. Calls briarlings to its side.'},
  shroomp: { hp: 6, speed: 26, dmg: 1, xp: 1, r: 6, weak: ['fire'], about: 'A walking mushroom. Slow, dim and very numerous.' },
  slime: { hp: 5, speed: 20, dmg: 1, xp: 1, r: 6, hop: true, weak: ['frost'], about: 'Hops in bursts. Sticks to your boots.' },
  bat: { hp: 3, speed: 52, dmg: 1, xp: 2, r: 5, fly: true, wobble: true, weak: ['shock'], about: 'Fast and wobbly. Flies over anything.' },
  ghost: { hp: 9, speed: 32, dmg: 1, xp: 3, r: 6, fly: true, alpha: 0.85, weak: ['fire', 'holy'], resist: ['steel'], about: 'Drifts through trees and graves alike.' },
  skeleton: { hp: 18, speed: 30, dmg: 2, xp: 4, r: 6, weak: ['fire', 'holy'], resist: ['frost'], about: 'Old bones that refuse to stay buried.' },
  spiny: { hp: 10, speed: 90, dmg: 2, xp: 4, r: 6, charger: true, weak: ['frost'], about: 'Winds up, then rolls at you. Step off the red line.' },
  crab: { hp: 10, speed: 44, dmg: 1, xp: 2, r: 6, zigzag: true, weak: ['steel'], resist: ['fire'], about: 'Sidesteps as it comes. Born in the heat.' },
  cactus: { hp: 16, speed: 0, dmg: 2, xp: 3, r: 6, still: true, weak: ['steel'], resist: ['fire'], about: 'Never moves. Do not walk into it.' },
  stormcloud: { hp: 8, speed: 46, dmg: 1, xp: 3, r: 6, fly: true, hover: true, weak: ['frost'], resist: ['shock'], about: 'Hangs above you and drops a bolt where you stood.' },
  beetle: { hp: 32, speed: 22, dmg: 2, xp: 5, r: 7, tank: true, weak: ['shock'], resist: ['fire'], about: 'Thick shell. Hard to shove, hard to kill.' },
  imp: { hp: 9, speed: 34, dmg: 1, xp: 3, r: 5, hop: true, hopMul: 2.6, weak: ['frost'], resist: ['fire'], about: 'A leaping heat spirit with a nasty grin.' },
  king_shroomp: { hp: 600, speed: 20, dmg: 3, xp: 80, r: 13, boss: true, title: 'KING SHROOMP', weak: ['fire'], about: 'Bursts spores of shroomps. Faster when hurt.' },
  grand_spook: { hp: 440, speed: 34, dmg: 2, xp: 80, r: 12, boss: true, fly: true, alpha: 0.85, title: 'GRAND SPOOK', weak: ['fire', 'holy'], resist: ['steel'], about: 'Blinks to your side and calls its ghosts.' },
  gravekeeper: { hp: 520, speed: 24, dmg: 2, xp: 60, r: 12, boss: true, tank: true, title: 'THE GRAVEKEEPER', weak: ['fire', 'holy'], resist: ['frost'], about: 'Slams his shovel, lobs skulls, calls the buried.' },
  bone_knight: { hp: 680, speed: 26, dmg: 3, xp: 90, r: 13, boss: true, tank: true, title: 'BONE KNIGHT', weak: ['shock'], resist: ['fire'], about: 'Winds up, then charges. Raises skeletons.' },
};
const ENEMY_ORDER = Object.keys(ETYPES);
function elemMul(type, elem) { const d = ETYPES[type]; return d.weak && d.weak.includes(elem) ? WEAK_MUL : d.resist && d.resist.includes(elem) ? RESIST_MUL : 1; }
