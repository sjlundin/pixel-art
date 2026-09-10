// Capture a set of game states as 480x270 PNGs. Returns { name: dataURL } for the driver to save.
const M = window.__MS, out = {};
const grab = n => { M.render(); out[n] = document.getElementById('game').toDataURL('image/png'); };
localStorage.removeItem('meadow_meta_v2');

// 1. the Ward, with Castle Lumen above it
M.ward(); let G = M.G;
G.player.y = 27 * 16 + 8; M.tick(2); grab('ward');

// 2. a keeper's menu (the shrine), with some acorns to spend
M.META.acorns = 240; M.META.regions.meadow = { clears: 1, best: 120 };
M.menu('shrine'); grab('shrine');
M.G.state = 'play'; window.__hubclose && window.__hubclose();

// 3. the Hall of Heroes
M.ward(); M.menu('hall'); grab('hall');

// 4. out in the meadows, mid-fight
M.ward(); G = M.G; M.warp(88, 52);
G.weapons = { slash: 3, fireball: 2 }; G.passives = { might: 1 };
G.player.maxHp = 12; G.player.hp = 12; G.mods.dmg = 2;
M.tick(60 * 70); grab('field');

// 5. Kingshill, the boss awake
M.toStone(); G = M.G; G.mods.dmg = 0.35; M.tick(60 * 5); grab('boss');

// 6. the region map
G.state = 'map'; grab('map');
G.state = 'play';

// 7. the choice, after the King falls
G.mods.dmg = 9;
for (let i = 0; i < 20 && G.state === 'play'; i++) M.tick(60 * 5);
if (G.state === 'choice') { grab('choice'); G.choice.sel = 1; G.choice.confirm = true; grab('confirm'); }

// 8. a level-up with an evolution on the table
M.ward(); G = M.G; M.warp(88, 52);
G.weapons = { slash: 5, fireball: 2 }; G.passives = { might: 1 }; G.rerolls = 2;
G.pendingLevels = 1; M.tick(40); if (G.state === 'levelup') grab('levelup');
JSON.stringify(Object.keys(out));
