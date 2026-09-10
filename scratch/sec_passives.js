// Passives. The first four use pickup sprites as icons; the rest reuse the shrine's 8x8 stat glyphs (`stat`).
// `max` defaults to MAX_PASSIVE_LV. A run holds at most MAX_PASSIVES different passives, so picks matter.
const PASSIVES = {
  heart: { name: 'Heart Container', desc: '+1 heart and heal one', icon: 'heart' },
  potion: { name: 'Red Potion', desc: 'Restore all hearts', icon: 'potion', once: true },
  magnet: { name: 'Big Magnet', desc: 'Gems come from farther', icon: 'magnet' },
  coin: { name: 'Lucky Coin', desc: '+20% experience', icon: 'coin' },
  might: { name: 'Whetstone', desc: '+12% weapon damage', stat: 'might' },
  area: { name: 'Candle', desc: '+12% weapon size', stat: 'area' },
  cooldown: { name: 'Hourglass', desc: '-8% weapon cooldown', stat: 'cooldown' },
  amount: { name: 'Duplicator', desc: '+1 projectile', stat: 'amount', max: 2 },
  haste: { name: 'Wing Boots', desc: '+8% move speed', stat: 'haste' },
  luck: { name: 'Clover', desc: 'Beasts drop more', stat: 'luck' },
};
const MAX_PASSIVE_LV = 3, MAX_PASSIVES = 4, BASE_WEAPON_SLOTS = 3;   // a 4th weapon slot is the shrine's Arsenal blessing
// Evolutions: a Lv 5 weapon plus its partner passive (any level) offers a legendary card that turns the weapon into
// something much bigger. Numbers are multipliers on the Lv 5 stats; flags are picked up by the weapon code.
// This is the first tier of "combinations that scale hard"; see docs/GAME_DESIGN.md section 6 for the plan.
const EVOS = {
  slash: { name: 'Comet Blade', desc: 'Three swings, one of them huge', with: 'might', dmg: 1.6, area: 1.2 },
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
  ice_shard: { name: 'Blizzard', desc: 'Shards everywhere, beasts crawl', with: 'cooldown', dmg: 1.5, count: 2, slow: 3.5 },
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

