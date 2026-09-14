// Review-only adapter. The iframe runs the unchanged game bundle with private
// memory storage. Its exposed debug API owns simulation, sorting and collision.
window.PipCombat = class {
  constructor(frame, variants, changed) {
    this.frame = frame; this.variants = variants; this.changed = changed;
    this.paused = true; this.variant = 'refined'; this.auto = true;
    this.count = 80; this.ms = null; this.accumulator = 0;
  }

  async attach() {
    const deadline = performance.now() + 20000;
    while (performance.now() < deadline) {
      const win = this.frame.contentWindow;
      if (win?.__MS && win.__PIP_MEMORY_ONLY && win.document.getElementById('loading').hidden) {
        this.ms = win.__MS;
        break;
      }
      await new Promise(resolve => setTimeout(resolve, 80));
    }
    if (!this.ms) throw new Error('Combat preview could not load. Run python tools/build_pip_refinement.py and reload.');
    const ms = this.ms;
    this.original = ms.sheets.garden_pip;
    // Logical coordinates stay 480×270. Higher-density art survives the final
    // present() blit, and all props/enemies retain the game's own depth order.
    ms.back.width = 960; ms.back.height = 540;
    ms.ctx.setTransform(2, 0, 0, 2, 0, 0);
    ms.ctx.imageSmoothingEnabled = false;
    this.reset(this.count);
  }

  setVariant(key) {
    this.variant = key;
    if (!this.ms) return;
    const ms = this.ms, source = this.variants[key];
    if (key === 'original') ms.sheets.garden_pip = this.original;
    else {
      const original = this.original, g = ms.ctx;
      const white = document.createElement('canvas');
      white.width = source.img.width; white.height = source.img.height;
      const wg = white.getContext('2d'); wg.drawImage(source.img, 0, 0);
      wg.globalCompositeOperation = 'source-in'; wg.fillStyle = '#fff'; wg.fillRect(0, 0, white.width, white.height);
      const replacement = Object.create(original);
      // Report logical size so existing foot anchors, sorting, labels and HUD
      // drawing use exactly the same values as the 24px production hero.
      replacement.w = 24; replacement.h = 24;
      replacement.img = source.img; replacement.white = white;
      replacement.frame = (name, t) => window.pipFrame(source.anims, name, t);
      replacement.drawFrame = (f, x, y, o = {}) => {
        g.save();
        g.translate(Math.round(x), Math.round(y));
        if (o.alpha != null) g.globalAlpha = o.alpha;
        if (o.rot) g.rotate(o.rot);
        if (o.flip) g.scale(-1, 1);
        if (o.scale) g.scale(o.scale, o.scale);
        g.imageSmoothingEnabled = false;
        g.drawImage(o.white ? white : source.img, f * 48, 0, 48, 48, -12, -12, 24, 24);
        g.restore();
      };
      ms.sheets.garden_pip = replacement;
    }
    this.render(); this.changed();
  }

  render() {
    // Freeze random camera shake as well as simulation when comparing artwork.
    // Restore the actual random generator immediately after this review draw.
    const math = this.frame.contentWindow.Math, random = math.random;
    let seed = 173;
    if (this.paused) math.random = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    try { this.ms.render(); } finally { math.random = random; }
  }

  reset(count = this.count) {
    this.count = count;
    if (!this.ms) return;
    const ms = this.ms;
    ms.META.hero = 'pip';
    ms.start('ward');
    // This isolated combat study starts with a map, beyond the new-player introduction.
    if(ms.G.openingThought)ms.press('Enter');
    if(ms.META.journey)Object.assign(ms.META.journey,{owned:true,legacy:true,thoughtSeen:true,step:4});
    ms.G.hero = { ...ms.HEROES.pip, sheet: 'garden_pip' };
    // Arrival Green: authored open combat ground south of the town gate.
    ms.warp(88, 55);
    const G = ms.G, p = G.player;
    G.waypointTutorial = false; G.banner = null; G.questShow = 0;
    G.state = 'play'; ms.HUB.menu = null;
    G.enemies = []; G.projectiles = []; G.pickups = []; G.fx = []; G.texts = [];
    G.weapons = { slash: 4, fireball: 3, star: 3 }; G.cds = {};
    G.spawnT = 999; // Hold the chosen test population; the normal AI still runs.
    G.bot = this.auto ? { goAt: Infinity, last: null } : null;
    // Deterministic starting positions; use real spawning for enemy parameters.
    const spots = [];
    for (let y = -112; y <= 112; y += 16) for (let x = -208; x <= 208; x += 16) {
      const d = Math.hypot(x, y);
      if (d < 34 || ms.footBlocked(p.x + x, p.y + y)) continue;
      if (ms.compAt(p.x + x, p.y + y + 3) !== ms.compAt(p.x, p.y + 3)) continue;
      spots.push({ x, y, rank: ((x + 220) * 73 + (y + 120) * 131) % 997 });
    }
    spots.sort((a, b) => a.rank - b.rank);
    const pool = ['shroomp', 'slime', 'bat', 'shroomp', 'spiny'];
    for (let i = 0; i < Math.min(count, spots.length); i++) {
      const q = spots[i], e = ms.spawnEnemy(pool[i % pool.length], p.x + q.x, p.y + q.y);
      e.at = (i * 137) % 900;
    }
    this.spawned = G.enemies.length;
    this.paused = true; this.accumulator = 0;
    this.setVariant(this.variant);
    this.changed();
  }

  advance(dt) {
    if (!this.ms || this.paused) return;
    this.accumulator += Math.min(dt, .05);
    while (this.accumulator >= 1 / 60) {
      this.ms.tick(1, 1 / 60); this.accumulator -= 1 / 60;
    }
    this.ms.present();
    if (!['play', 'levelup'].includes(this.ms.G.state) || this.ms.HUB.menu) this.paused = true;
    this.changed();
  }

  setAuto(value) {
    this.auto = value;
    if (this.ms) this.ms.G.bot = value ? { goAt: Infinity, last: null } : null;
  }
};
