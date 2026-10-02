// ------------------------------------------------------------ the realm (hand-authored regions)
// A region is composed in tools/regions/<key>.py, validated there, and written to
// demo/regions/<key>.json (terrain rows, a prop list, named gameplay objects). This section loads
// one, autotiles it with the same rules tools/render_region.py previews with, and hands the run a
// walkable world. Nothing here is generated: every road, room and landmark was placed by hand.
//
// Region 1 is Castle Lumen, the Outer Ward and Willow Meadows. The Ward is inside the world, not a
// separate screen: you walk out of the town gate into the run and back through a cleared waystone.
const SCR_W = 30, SCR_H = 17;
const REGION_DEFS = {
  meadow: {
    name: 'WILLOW MEADOWS', quest: 'Wake the King at the Kingshill stones', tier: 1, hpMul: 1,
    limit: 7 * 60, bonus: [60, 25], bosses: ['king_shroomp'],
    pool: m => { const l = ['shroomp', 'shroomp', 'slime']; if (m > 0.7) l.push('bat', 'bat'); if (m > 1.8) l.push('spiny'); if (m > 2.8) l.push('beetle', 'spiny'); if (m > 4) l.push('skeleton', 'bat'); return l; },
  },
  // Regions beyond the two gates, designed in docs/design/WORLD.md but not built yet. Their gates name
  // them so the shape of what is coming is visible from the first run.
  woods: { name:'WHISPERING WOODS', quest:'Wake the Hollow Oak beneath the ancient roots', tier:2, hpMul:1.7,
    limit:8*60, bonus:[90,35], bosses:['ww_hollow_oak_boss'],
    pool:m=>m<1?['ww_briarling','ww_acorn_hopper']:m<3?['ww_briarling','ww_acorn_hopper','ww_lantern_moth']:['ww_briarling','ww_acorn_hopper','ww_lantern_moth','beetle'] },
  hollow:{name:'HAUNTED HOLLOW',tier:3,future:true,hint:'THE MAUSOLEUM LIES BEYOND THE LYCH GATE'},
  marsh: { name: 'REEDMARSH', tier: 2, future: true, hint: 'THE MARSH HAG SINGS AT THE SUNKEN CHAPEL' },
  // An interior, entered by its stair in Willow Meadows: no clock, no roaming spawns, no waypoint (crypt.js).
  crypt: { name: 'THE SUNKEN CRYPT', quest: 'Take the big key to the Warden', tier: 2, hpMul: 1.5, interior: true,
    limit: 9999, bonus: [0, 0], bosses: [], pool: () => [] },
};
const REGION_ORDER = ['meadow','woods'];

