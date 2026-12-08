// Exercise actual world construction, collision, menus and save files through the real game in a
// DOM-free Node harness (tests/harness.cjs). Only the meadow is loaded and a legacy single save is
// seeded, as when this suite was written.
const fs=require('fs'),path=require('path');
const load=require('../harness.cjs');
const root=path.resolve(__dirname,'../..');
const manifest=JSON.parse(fs.readFileSync(path.join(root,'export/manifest.json')));
const noop=()=>{};
(async()=>{
 const ms=await load({regions:['meadow'],start:false,storage:new Map([['meadow_meta_v2',JSON.stringify({acorns:5,runs:2,lost:4321})]])});
 const sandbox=ms.sandbox,els=ms.els,events=ms.events;ms.trace.text=[];
 // The first waypoint unlock shows a tutorial that swallows the next key press; dismiss it like a player would.
 const dismiss=()=>{if(ms.G&&ms.G.waypointTutorial)ms.press('Enter');};
 // Menus are addressed by item key: the wizard's list starts with a quest entry once the book lead is known.
 const pick=key=>{const i=ms.menuItems(ms.HUB.menu).findIndex(it=>it.key===key);if(i<0)throw Error('Menu lacks '+key);ms.HUB.menu.sel=i;};
 ms.start('ward');dismiss();
 const reach=m=>{const start=m.objects.start,queue=[[start.x,start.y]],seen=new Set([start.y*m.tw+start.x]);
   for(let i=0;i<queue.length;i++){const [x,y]=queue[i];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+dx,yy=y+dy,k=yy*m.tw+xx;if(xx>=0&&yy>=0&&xx<m.tw&&yy<m.th&&!m.solid[k]&&!seen.has(k)){seen.add(k);queue.push([xx,yy]);}}}
   return seen;};
 const targetsOf=m=>[['arena',88,76],['farm beacon',43,60],['orchard beacon',132,50],['pond beacon',26,80],['camp',160,76],['west approach',12,82],['east approach',168,72],...m.keepers.map(k=>[k.who,Math.floor(k.x/16),Math.floor(k.y/16)])];
 const blockedIn=m=>{const seen=reach(m);return targetsOf(m).filter(([,x,y])=>!seen.has(y*m.tw+x));};
 // On a save that has never been west, the thorn wall on the Fallen Oak trail (field.js) is the only thing between
 // the start and any target: the west approach lies behind it, everything else is reachable.
 const walled=blockedIn(ms.G.map);
 if(JSON.stringify(walled)!==JSON.stringify([['west approach',12,82]]))throw Error('With the trail wall up only the west approach may be cut off: '+JSON.stringify(walled));
 // The map itself is checked with the wall burnt, the way the game opens it (META.story.ember_trail, read when the world is built).
 ms.META.story.ember_trail=true;ms.start('ward');dismiss();const m=ms.G.map;
 for(const p of m.props){const s=manifest.find(v=>v.name===p.d.s);if(!s||!s.anims.some(a=>a.name===p.d.a))throw Error('Missing prop art '+p.name);}
 const seen=reach(m),targets=targetsOf(m);
 const blocked=blockedIn(m);if(blocked.length)throw Error('Unreachable runtime targets: '+JSON.stringify(blocked));
 // The expanded farm must keep its doorways, equipment and central route accessible.
 const farmTargets=[['barn',30,70],['granary',45,50],['drying shed',29,49],['henhouse',25,70],
   ['mill door',55,65],['farm crossing',38,58],['mill lane',49,69]];
 for(const [name,x,y] of farmTargets)if(!seen.has(y*m.tw+x))throw Error('Farm approach blocked: '+name);
 for(const p of m.props)if(p.d.s==='farm_crops'||['farm_hen','farm_rooster','farm_goose','farm_cat'].includes(p.d.s))
   if(p.d.solid)throw Error('Ambient farm detail has collision: '+p.name);
 console.log('PASS: seven farm approaches accessible; crops and ambient critters are non-solid.');
 // Wide bridges must remain traversable between their solid parapets.
 for(let y=70;y<=74;y++)for(let x=147;x<=161;x++)if(m.solid[y*m.tw+x])throw Error('Stone bridge lane blocked '+x+','+y);
 for(let y=61;y<=63;y++)for(let x=144;x<=156;x++)if(m.solid[y*m.tw+x])throw Error('Timber bridge lane blocked '+x+','+y);
 const gate=m.runegate;
 for(let x=147;x<=149;x++)if(!m.solid[88*m.tw+x])throw Error('Vault barrier missing '+x);
 ms.openGate(gate);
 for(let x=147;x<=149;x++)if(m.solid[88*m.tw+x])throw Error('Vault barrier did not open '+x);
 for(const x of [146,150])if(!m.solid[88*m.tw+x])throw Error('Vault opening removed side footing');
 for(const g of m.gates){ms.openGate(g);if(!g.open||m.solid[g.ty*m.tw+g.tx])throw Error('Exit failed to open');}
 console.log('PASS: five stone bridge lanes, three timber lanes, wide vault opening and permanent side footings.');
 ms.tick(3);ms.render();console.log('PASS: actual runtime constructed '+m.props.length+' props; '+targets.length+' objectives/keeper approaches reachable with prop collision; render smoke check passed.');
 // Garden bridge has three travel rows and solid rails, and the torii leaves its opening clear.
 for(let y=32;y<=34;y++)for(let x=78;x<=84;x++)if(m.solid[y*m.tw+x])throw Error('Garden bridge blocked '+x+','+y);
 for(const y of [31,35])for(let x=78;x<=84;x++)if(!m.solid[y*m.tw+x])throw Error('Garden bridge rail missing');
 for(const x of [70,74])if(!m.solid[33*m.tw+x])throw Error('Torii footing missing');
 if(m.solid[33*m.tw+72])throw Error('Torii opening blocked');
 ms.inspect(77,33);for(let i=0;i<8;i++)ms.inspectStep(1,0);
 if(Math.floor(ms.G.player.x/16)!==85)throw Error('Hero cannot cross the garden bridge');
 const wizard=m.keepers.find(k=>k.menu==='unlocks');
 if(wizard.npc!=='garden_elwin'||wizard.s!=='zen_wizard_house')throw Error('Wizard role not wired');
 for(const hero of ['pip','fern','violet']){ms.G.hero=ms.HEROES[hero];ms.render();const s=ms.sheets[ms.G.hero.sheet];if(s.w!==24||s.h!==24||s.sourceW!==24||s.sourceH!==24)throw Error('Hero art or logical size missing');}
 for(const menu of ['hall','shrine','shop','unlocks','records','bestiary','setout']){ms.menu(menu);ms.render();ms.press('Escape');}
 // Verify real text extents for every entry, including late-game/locked content.
 const checkMenuText=label=>{
   const boxes=ms.trace.text.map(t=>({...t,w:t.str.length*t.size,h:t.size+2,left:t.x-(t.align==='center'?t.str.length*t.size/2:t.align==='right'?t.str.length*t.size:0)}));
   for(const b of boxes){
     if(b.left<0||b.left+b.w>960||b.y<0||b.y+b.h>540)throw Error(label+' text outside canvas: '+b.str);
     if(b.x===510&&b.y<356&&b.y+b.h>346)throw Error(label+' description touches action: '+b.str);
     if(b.x===128&&b.y>=462&&b.y+b.h>514)throw Error(label+' dialogue crosses frame: '+b.str);
     if(b.x===168&&b.y>=106&&b.y<446&&b.y+b.h>106+Math.floor((b.y-106)/116)*116+100)throw Error(label+' power text crosses row: '+b.str);
     for(const a of boxes){if(a===b)break;if(b.left<a.left+a.w&&b.left+b.w>a.left&&b.y<a.y+a.h&&b.y+b.h>a.y)throw Error(label+' text overlap: '+a.str+' / '+b.str);}
   }
 };
 for(const progressed of [false,true]){
   const saved=JSON.stringify(ms.META);
   if(progressed){ms.META.acorns=999;ms.META.feats.survive=9999;for(const key of Object.keys(ms.REGION_DEFS))ms.META.regions[key]={clears:1,best:350};for(const key of Object.keys(ms.ETYPES))ms.META.bestiary[key]={met:true,kills:9,known:{fire:true,holy:true,steel:true,frost:true,shock:true}};}
   for(const keeper of ms.G.map.keepers){
     ms.menu(keeper.menu);
     if(!ms.HUB.menu){ms.G.state='play';continue;}   // the town gate opens the world map; heroes not yet recruited have no menu
     ms.HUB.menu.t=keeper;
     for(let i=0;i<Math.max(1,ms.keeperCount(ms.HUB.menu));i++){
       ms.HUB.menu.sel=i;ms.trace.text.length=0;ms.render();checkMenuText(keeper.who+' '+i+' progressed='+progressed);
     }
   }
   Object.assign(ms.META,JSON.parse(saved));ms.press('Escape');
 }
 ms.menu('shrine');ms.press('ArrowRight');if(ms.HUB.menu.sel!==5)throw Error('Page right failed');
 ms.press('ArrowDown');if(ms.HUB.menu.sel!==6)throw Error('Row navigation failed');
 ms.press('ArrowRight');if(ms.HUB.menu.sel!==11)throw Error('Final page failed');
 ms.press('ArrowRight');if(ms.HUB.menu.sel!==1)throw Error('Page wrap failed');
 ms.render();ms.menuClick({x:223,y:198});if(ms.HUB.menu.sel!==6)throw Error('Mouse pagination failed');
 ms.render();ms.menuClick({x:100,y:55});if(ms.HUB.menu.sel!==5)throw Error('Mouse row selection failed');
 ms.HUB.menu.sel=0;ms.META.acorns=18;ms.render();ms.menuClick({x:350,y:188});
 if(ms.META.stats.might!==1||ms.META.acorns!==0)throw Error('Mouse shrine purchase failed');
 ms.render();ms.menuClick({x:350,y:188});if(ms.META.stats.might!==1)throw Error('Shrine cap bypassed');
 ms.menuClick({x:448,y:25});if(ms.HUB.menu)throw Error('Mouse close failed');
 console.log('PASS: every keeper entry fits without text overlap; keyboard/mouse pagination, shrine purchase, cap and close controls.');
 ms.G.weapons=Object.fromEntries(Object.keys(ms.WEAPONS).map(k=>[k,1]));
 ms.G.passives=Object.fromEntries(Object.keys(ms.PASSIVES).map(k=>[k,1]));
 const powers=[...Object.keys(ms.WEAPONS).flatMap(key=>[{type:'weapon',key,lv:0},{type:'weapon',key,lv:4},{type:'evo',key,lv:5}]),...Object.keys(ms.PASSIVES).map(key=>({type:'passive',key,lv:0}))];
 for(const power of powers){ms.G.state='levelup';ms.G.choices=[power,power,power];ms.G.sel=0;ms.trace.text.length=0;ms.render();checkMenuText('Power '+power.type+' '+power.key);}
 ms.start('ward');dismiss();ms.menu('levelup');const choice=ms.G.choices[1];ms.press('ArrowDown');if(ms.G.sel!==1)throw Error('Power selection failed');ms.press('Enter');
 if(ms.G.state!=='play'||(choice.type==='weapon'?ms.G.weapons[choice.key]:ms.G.passives[choice.key])!==choice.lv+1)throw Error('Power selection not applied');
 ms.menu('levelup');ms.G.rerolls=1;els.game.listeners.pointerdown({clientX:480,clientY:485});
 if(ms.G.rerolls!==0||ms.G.state!=='levelup')throw Error('Mouse reroll failed');
 const clicked=ms.G.choices[0];els.game.listeners.pointerdown({clientX:250,clientY:130});
 if(ms.G.state!=='play'||(clicked.type==='weapon'?ms.G.weapons[clicked.key]:ms.G.passives[clicked.key])!==clicked.lv+1)throw Error('Mouse power selection failed');
 console.log('PASS: all weapon, evolution and item card text fits; keyboard/mouse choices and reroll apply correctly and resume the run.');
 ms.META.acorns=40;ms.menu('unlocks');pick('lightning');ms.press('Enter');
 if(!ms.META.unlocks.lightning||ms.META.acorns!==0)throw Error('Spell purchase failed');
 ms.press('Enter');if(ms.META.acorns!==0)throw Error('Owned spell charged twice');
 pick('orb');ms.META.acorns=55;ms.press('Enter');
 if(!ms.META.unlocks.orb||ms.META.unlocks.axe)throw Error('Wizard has physical weapon stock');
 // The Unholy Book is a quest reward (docs/features/BOOK_CODEX.md); the wizard never stocks it.
 if(ms.menuItems(ms.HUB.menu).some(it=>it.key==='holy_book'))throw Error('Wizard stocks the Unholy Book');
 ms.press('Escape');ms.META.acorns=40;ms.menu('shop');pick('axe');ms.press('Enter');
 if(!ms.META.unlocks.axe||ms.META.acorns!==0)throw Error('Smith blueprint purchase failed');
 pick('whetstone');ms.META.acorns=20;ms.press('Enter');
 if(ms.META.boosts.whetstone!==1||ms.META.acorns!==0)throw Error('Smith one-run supplies regressed');
 console.log('PASS: garden bridge crossing, torii collision, all hero/menu renders, wizard spell stock, smith blueprints, purchase prices, duplicate protection and region gates.');
 // Follow the real input/update path from a quiet garden to a sealed-gate run.
 ms.press('Escape');ms.start('ward');dismiss();ms.tick(600);
 if(ms.G.begun||ms.G.enemies.length||ms.META.boosts.whetstone!==1)throw Error('Garden safety or supply timing regressed');
 ms.warp(101,29);ms.tick(1);
 if(ms.HUB.near?.npc!=='garden_elwin')throw Error('Wizard not discoverable on approach');
 ms.press('Enter');if(ms.HUB.menu?.kind!=='unlocks')throw Error('Wizard interaction did not open spells');
 ms.press('Escape');ms.warp(88,35);
 events.keydown({key:'ArrowDown',repeat:false,preventDefault:noop});
 for(let i=0;i<240&&!ms.G.begun;i++)ms.tick(1);
 events.keyup({key:'ArrowDown'});
 if(!ms.G.begun||ms.G.weapons[ms.G.hero.weapon]!==2||ms.META.boosts.whetstone!==0)throw Error('Leaving garden did not start run and consume supply once');
 if(ms.G.map.solid[42*ms.G.map.tw+88])throw Error('Town gate must stay open: the town is a safe zone you can walk back into (docs/design/MAP.md)');
 ms.tick(60);if(ms.META.boosts.whetstone!==0)throw Error('Supply consumed repeatedly');
 console.log('PASS: quiet garden, approaching and opening wizard, actual keyboard movement through the south gate, one-time supply consumption and an open gate behind you.');
 // ---- save files: the old single save became file 1; three files; X asks twice; T on the pause screen returns to the title.
 if(ms.file!==1||!ms.fileUsed(1)||JSON.parse(sandbox.localStorage.getItem('meadow_file_1')).lost!==4321||sandbox.localStorage.getItem('meadow_meta_v2')!=null)throw Error('Legacy save did not migrate into file 1');
 ms.META.acorns=77;ms.save();
 ms.title();if(ms.screen!=='title'||ms.G)throw Error('Return to title failed');
 ms.press('Enter');if(ms.screen!=='files'||ms.FILES.sel!==0)throw Error('File select did not open on file 1');
 ms.trace.text.length=0;ms.render();checkMenuText('files one used');
 ms.press('ArrowDown');ms.press('Enter');
 if(ms.screen!=='run'||ms.file!==2||ms.META.acorns!==0||!ms.fileUsed(2))throw Error('File 2 did not start fresh');
 ms.META.acorns=12;ms.META.runs=3;ms.save();
 ms.title();ms.press('Enter');if(ms.FILES.sel!==1)throw Error('File select should highlight the file played last');
 ms.trace.text.length=0;ms.render();checkMenuText('files two used');
 ms.press('x');if(ms.FILES.confirm!==1||ms.FILES.yes)throw Error('Delete question missing or defaulting to yes');
 ms.trace.text.length=0;ms.render();checkMenuText('files delete question');
 ms.press('Enter');if(ms.FILES.confirm!==-1||!ms.fileUsed(2))throw Error('The default answer must keep the file');
 ms.press('x');ms.press('ArrowRight');ms.press('Enter');
 if(ms.fileUsed(2)||ms.fileSummary(1).acorns!==77||ms.file!==0)throw Error('Deleting file 2 failed or touched file 1');
 ms.press('x');if(ms.FILES.confirm!==-1)throw Error('An empty file must not offer deletion');
 ms.trace.text.length=0;ms.render();checkMenuText('files after delete');
 ms.press('ArrowUp');ms.press('Enter');if(ms.file!==1||ms.META.acorns!==77)throw Error('File 1 did not load back');
 ms.press('Escape');ms.press('t');if(ms.screen!=='title')throw Error('T on the pause screen did not return to the title');
 ms.press('Enter');ms.press('Escape');if(ms.screen!=='title')throw Error('Escape did not leave the file select');
 ms.press('Enter');ms.render();ms.menuClick({x:240,y:201});ms.menuClick({x:240,y:201});
 if(ms.file!==3||ms.screen!=='run'||!ms.fileUsed(3))throw Error('Mouse file pick failed');
 ms.title();ms.press('Enter');ms.render();ms.menuClick({x:370,y:(350+62+16)/2});if(ms.FILES.confirm!==2)throw Error('Mouse delete button failed');
 ms.render();ms.menuClick({x:(494+120)/2,y:(290+22)/2});if(ms.fileUsed(3)||ms.FILES.confirm!==-1)throw Error('Mouse delete answer failed');
 console.log('PASS: legacy save migrated to file 1; file select by keyboard and mouse, fresh files, delete question defaulting to no, delete, reload, T to title; all file select text fits.');
 // ---- spawning lands on ground that connects to the hero, preferring a straight walk in.
 ms.press('Enter');dismiss();
 // The fresh third file must fetch its map before the later combat scenarios.
 if(ms.G.openingThought)ms.press('Enter');
 if(!ms.META.journey.owned){ms.warp(93,41);ms.tick(1);ms.press('Enter');ms.press('Enter');ms.press('Escape');}
 const g=ms.G,gm=g.map;ms.warp(88,76);
 const pc=ms.compAt(g.player.x,g.player.y+4);if(pc<0)throw Error('Hero stands on a solid tile');
 let straight=0;
 for(let i=0;i<300;i++){const f=ms.spawnSpot(false);
   if(gm.solid[Math.floor((f.y+3)/16)*gm.tw+Math.floor(f.x/16)])throw Error('Spawn on a solid tile');
   if(ms.compAt(f.x,f.y+3)!==pc)throw Error('Spawn in a region the hero cannot be reached from');
   if(ms.clearWalk(f.x,f.y+3,g.player.x,g.player.y+3))straight++;}
 if(straight<150)throw Error('Too few spawns with a clear approach from the arena: '+straight+'/300');
 console.log('PASS: 300 spawns from the arena all on ground that reaches the hero, '+straight+' of them with a clear straight approach.');
 // Synthetic terrain in an open field: a lone tree, a treeline and a pocket, each restored afterwards.
 const free=(x0,y0,w,h)=>{for(let y=y0;y<y0+h;y++)for(let x=x0;x<x0+w;x++){if(x<2||y<2||x>=gm.tw-2||y>=gm.th-2||gm.solid[y*gm.tw+x])return false;}return true;};
 const ward=gm.objects.ward,stone=gm.stone;
 const findField=(w,h)=>{for(let y=ward.y1+3;y<gm.th-h-2;y++)for(let x=2;x<gm.tw-w-2;x++){if(!free(x,y,w,h))continue;const cx=(x+w/2)*16,cy=(y+h/2)*16;if(Math.hypot(cx-stone.x,cy-stone.y)<200)continue;if(ms.compAt(cx,cy)!==ms.compAt(g.player.x,g.player.y+4))continue;return {x,y};}throw Error('No open field of '+w+'x'+h+' tiles');};
 const quiet=()=>{g.enemies.length=0;g.weapons={};g.player.inv=999;g.state='play';};
 const walkTo=(e,limit)=>{let t=0;while(t<limit&&Math.hypot(e.x-g.player.x,e.y-g.player.y)>20){ms.tick(1);t+=1/60;if(g.state!=='play')throw Error('Run state changed during walk test: '+g.state);}return t;};
 const put=(tiles,v)=>{for(const [x,y] of tiles)gm.solid[y*gm.tw+x]=v;ms.markSolidDirty();};
 { const f=findField(7,11),tx=f.x+3,ty=f.y+5;put([[tx,ty]],1);quiet();
   g.player.x=tx*16+8;g.player.y=(ty+4)*16+8;const e=ms.spawnEnemy('shroomp',tx*16+8,(ty-4)*16+5);e.hp=e.maxHp=1e9;
   const t=walkTo(e,14);put([[tx,ty]],0);if(t>=14)throw Error('Walker jammed behind a lone tree');
   console.log('PASS: a walker aligned behind a lone tree sidesteps and arrives in '+t.toFixed(1)+' s.'); }
 { const f=findField(15,11),wy=f.y+5,wall=[];for(let x=f.x+3;x<f.x+12;x++)wall.push([x,wy]);put(wall,1);quiet();
   const cx=f.x+7;g.player.x=cx*16+8;g.player.y=(wy+4)*16+8;const e=ms.spawnEnemy('shroomp',cx*16+8,(wy-4)*16+5);e.hp=e.maxHp=1e9;
   const t=walkTo(e,40);put(wall,0);if(t>=40)throw Error('Walker never got round a nine-tile treeline');
   console.log('PASS: a walker behind a nine-tile treeline works its way round in '+t.toFixed(1)+' s.'); }
 { const f=findField(27,7),px=f.x+2,cx=f.x+23,cy=f.y+3,ring=[];for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(dx||dy)ring.push([cx+dx,cy+dy]);put(ring,1);quiet();
   g.player.x=px*16+8;g.player.y=cy*16+8;const hc=ms.compAt(g.player.x,g.player.y+4);
   const e=ms.spawnEnemy('shroomp',cx*16+8,cy*16+5);e.hp=e.maxHp=1e9;if(ms.compAt(e.x,e.y+3)===hc)throw Error('Pocket is not sealed');
   if(!ms.offScreen(e.x,e.y))throw Error('Pocket should be out of sight');
   for(let i=0;i<60*6&&ms.compAt(e.x,e.y+3)!==hc;i++)ms.tick(1);
   put(ring,0);if(ms.compAt(e.x,e.y+3)!==hc)throw Error('Stuck walker in an unseen pocket was not brought back');
   console.log('PASS: a walker stuck out of sight in a sealed pocket is moved back to ground that reaches the hero.'); }
 { quiet();const b=ms.spawnEnemy('king_shroomp',g.player.x+200,g.player.y);b.boss=true;ms.damageEnemy(b,1,300,0);if(b.kx!==0||b.ky!==0)throw Error('Boss took knockback');
   const s=ms.spawnEnemy('shroomp',g.player.x+200,g.player.y+40);ms.damageEnemy(s,1,300,0);if(!(s.kx>0))throw Error('Walker lost its knockback');
   console.log('PASS: bosses take no knockback, walkers still do.'); }
})().catch(e=>{console.error(e);process.exitCode=1;});
