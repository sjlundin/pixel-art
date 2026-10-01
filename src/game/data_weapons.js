const L = (a, b, c, d, e) => [a, b, c, d, e];
// Weapons. `locked` ones join the pool through shops or quest rewards; `hero` ones are that hero's exclusive
// and join the pool at mastery rank 1 (a stage cleared with that hero). `elem` defaults to steel.
// `melee` weapons knock a beast out of a telegraphed attack when they hit (see interruptEnemy).
const WEAPONS = {
  slash: { name: 'Star Sword', desc: 'Sweep a sword at the nearest foe', upgrades: ['Sweep a sword at the nearest foe', 'Faster cuts leave a bright silver trail', 'A wider sweep with a sharp cyan edge', 'Follow each swing with a returning cut', 'Golden sparks trace your strongest cuts'], icon: 'slash', cd: L(750, 680, 610, 540, 440), dmg: L(4, 5, 6, 8, 10), melee: true },
  fireball: { name: 'Fireball', desc: 'Shoots the nearest enemy', icon: 'fireball', cd: L(1300, 1150, 1000, 900, 700), dmg: L(4, 5, 6, 8, 10), count: L(1, 1, 2, 2, 3), elem: 'fire' },
  // Keep 3 damage: a bat takes one hit and a shroomp takes both passes.
  // Ease only the opening cadence; Lv 3+, piercing and Fern's extra rang stay intact.
  boomerang: { name: 'Boomerang', desc: 'Pierces out and back. Move to steer the return', icon: 'boomerang', cd: L(2150, 1850, 1500, 1300, 1000), dmg: L(3, 4, 5, 6, 8), count: L(1, 1, 2, 2, 3) },
  star: { name: 'Super Star', desc: 'Stars orbit around you', icon: 'star', cd: L(0, 0, 0, 0, 0), dmg: L(2, 2, 3, 3, 4), count: L(1, 2, 3, 4, 5), elem: 'holy' },
  lightning: { name: 'Thunder', desc: 'Strikes random enemies', icon: 'lightning', cd: L(2300, 2100, 1900, 1600, 1200), dmg: L(8, 10, 12, 15, 20), count: L(1, 1, 2, 2, 3), locked: true, elem: 'shock' },
  axe: { name: 'Battle Axe', desc: 'Thrown high, hits hard', icon: 'axe', cd: L(1700, 1500, 1350, 1200, 950), dmg: L(6, 7, 9, 11, 14), count: L(1, 2, 2, 3, 4), locked: true },
  bomb: { name: 'Bob-Bomb', desc: 'Drops a bomb. Stand back!', icon: 'bomb', cd: L(2800, 2500, 2200, 2000, 1600), dmg: L(10, 12, 15, 18, 25), locked: true, elem: 'fire' },
  orb: { name: 'Magic Orb', desc: 'Homing orbs of light', icon: 'orb', cd: L(1200, 1050, 950, 800, 600), dmg: L(2, 3, 3, 4, 5), count: L(1, 1, 2, 2, 3), locked: true, elem: 'holy' },
  holy_book: { name: 'Unholy Book', desc: 'Wide orbit that shoves crowds back', icon: 'holy_book', cd: L(0, 0, 0, 0, 0), dmg: L(3, 4, 5, 6, 8), count: L(1, 1, 2, 2, 3), locked: true, elem: 'holy' },
  hammer: { name: 'Sky Hammer', desc: 'Flies straight, hits like a wall', icon: 'hammer', cd: L(1800, 1600, 1400, 1200, 950), dmg: L(8, 10, 12, 15, 20), count: L(1, 1, 2, 2, 3), hero: 'pip' },
  whip: { name: 'Vine Whip', desc: 'A long lash out to the side', icon: 'whip', cd: L(900, 800, 720, 640, 520), dmg: L(5, 6, 8, 10, 13), hero: 'fern', melee: true },
  ice_shard: { name: 'Ice Bloom', desc: 'A growing snowflake bursts, slowing an area', icon: 'ice_shard', cd: L(2200, 2100, 2000, 1850, 1650), dmg: L(2, 3, 4, 9, 15), count: L(1, 1, 1, 1, 1), radius: L(32, 36, 40, 46, 54), slow: L(2, 2.3, 2.6, 2.8, 3), hero: 'violet', elem: 'frost' },
};
// Passives. The first four use pickup sprites as icons; the rest reuse the shrine's 8x8 stat glyphs (`stat`).
// `max` defaults to MAX_PASSIVE_LV. A run holds at most MAX_PASSIVES different passives, so picks matter.
const PASSIVES = {
  heart: { name: 'Heart Container', desc: '+1 max heart; heal half a heart', icon: 'heart' },
  potion: { name: 'Red Potion', desc: 'Restore all hearts', icon: 'potion', once: true },
  magnet: { name: 'Big Magnet', desc: 'Gems come from farther', icon: 'magnet' },
  coin: { name: 'Lucky Coin', desc: '+20% experience', icon: 'coin' },
  might: { name: 'Whetstone', desc: '+12% weapon damage', stat: 'might' },
  area: { name: 'Candle', desc: '+12% weapon size', stat: 'area' },
  cooldown: { name: 'Hourglass', desc: '-8% weapon cooldown', stat: 'cooldown' },
  amount: { name: 'Duplicator', desc: '+1 projectile', stat: 'amount', max: 2, vault: true },   // Covenant Candle unlock; versionless saves retain their vault offer.
  haste: { name: 'Wing Boots', desc: '+8% move speed', stat: 'haste' },
  luck: { name: 'Clover', desc: 'Beasts drop more', stat: 'luck' },
};
const MAX_PASSIVE_LV = 3, MAX_PASSIVES = 4, BASE_WEAPON_SLOTS = 3;   // a 4th weapon slot is the shrine's Arsenal blessing
// Evolutions: a Lv 5 weapon plus its partner passive (any level) offers a legendary card that turns the weapon into
// something much bigger. Numbers are multipliers on the Lv 5 stats; flags are picked up by the weapon code.
// This is the first tier of "combinations that scale hard"; see docs/design/GAME_DESIGN.md section 6 for the plan.
const EVOS = {
  slash: { name: 'Star Sword', desc: 'Mastered cuts with a golden edge', with: 'might', dmg: 1.6, area: 1.2 },
  fireball: { name: 'Inferno', desc: 'Fireballs pierce and explode on hit', with: 'area', dmg: 1.3, boom: 26 },
  boomerang: { name: 'Gale Rangs', desc: 'More rangs that fly far longer', with: 'amount', dmg: 1.4, count: 2, life: 9 },
  star: { name: 'Nova Ring', desc: 'A wide, fast ring of stars', with: 'cooldown', dmg: 1.5, count: 3, radius: 1.3, spin: 1.7 },
  lightning: { name: 'Tempest', desc: 'More bolts, each one wider', with: 'haste', dmg: 1.3, count: 2, area: 1.8 },
  axe: { name: 'Executioner', desc: 'Axes twice as heavy', with: 'might', dmg: 2, count: 1 },
  bomb: { name: 'Cluster Bomb', desc: 'Every blast scatters three more', with: 'luck', dmg: 1.2, cluster: 3 },
  orb: { name: 'Gravity Orb', desc: 'Orbs drag beasts in and linger', with: 'magnet', dmg: 1.4, pull: 40, life: 6 },
  holy_book: { name: 'Testament', desc: 'More books, wider, shoves harder', with: 'coin', dmg: 1.5, count: 2, radius: 1.2, kb: 1.5 },
  hammer: { name: 'Titan Hammer', desc: 'Hits like a mountain', with: 'might', dmg: 1.8, count: 1, kb: 1.5 },
  whip: { name: 'Thorn Lash', desc: 'Both sides, longer, meaner', with: 'haste', dmg: 1.5, area: 1.4, both: true },
  ice_shard: { name: 'Blizzard', desc: 'Twin ice blooms burst into a wider, lasting chill', with: 'cooldown', dmg: 1.5, count: 1, area: 1.2, slow: 3.5 },
};
// Element resonance: two or more weapons of one element wake a shared bonus. Frost and shock have a single weapon
// today, so their resonances are placeholders waiting for more weapons of that element.
const RESONANCE = {
  steel: { name: 'STEEL', desc: '12% crits for double damage' },
  fire: { name: 'FIRE', desc: 'Hits burn for 2s' },
  holy: { name: 'HOLY', desc: 'Every 25 kills heals half a heart' },
  frost: { name: 'FROST', desc: 'Every hit slows' },
  shock: { name: 'SHOCK', desc: 'Hits arc to a neighbour' },
};
