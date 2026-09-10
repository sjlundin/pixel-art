// Exercise actual world construction and collision in a DOM-free Node harness.
const fs=require('fs'),path=require('path'),vm=require('vm');
const root=path.resolve(__dirname,'..');
const manifest=JSON.parse(fs.readFileSync(path.join(root,'export/manifest.json')));
const noop=()=>{};
const ctx=new Proxy({measureText:s=>({width:s.length*5})},{get:(o,k)=>k in o?o[k]:noop,set:(o,k,v)=>(o[k]=v,true)});
const node=()=>{const listeners={};return {listeners,width:480,height:270,style:{},classList:{add:noop,remove:noop},getContext:()=>ctx,addEventListener:(name,fn)=>listeners[name]=fn,focus:noop,getBoundingClientRect:()=>({left:0,top:0,width:960,height:540})};};
const els={},events={};
const sandbox={menuDraws:[],console,Math,Uint8Array,Uint16Array,Int16Array,Set,Map,Promise,Date,URLSearchParams,performance:{now:()=>0},
 document:{getElementById:id=>els[id]||(els[id]=node()),createElement:node,body:node(),addEventListener:noop,fonts:{load:()=>Promise.resolve()}},
 localStorage:{getItem:()=>null,setItem:noop},location:{search:'?dbg=1'},addEventListener:(name,fn)=>events[name]=fn,requestAnimationFrame:noop,
 setTimeout:()=>0,clearTimeout:noop,innerWidth:960,innerHeight:540,devicePixelRatio:1,
 Image:class{constructor(){this.width=16;this.height=16;}set src(v){if(this.onload)this.onload();}},
 __ASSETS:{manifest,images:Object.fromEntries(manifest.map(m=>[m.name,'test']))},
 __REGIONS:{meadow:JSON.parse(fs.readFileSync(path.join(root,'demo/regions/meadow.json')))}
};sandbox.window=sandbox;
const gameSource=fs.readFileSync(path.join(root,'demo/game.js'),'utf8').replace('/* MENU_UI */',fs.readFileSync(path.join(root,'demo/pixel-menu.js'),'utf8'));
vm.createContext(sandbox);vm.runInContext(gameSource
 .replace('tick, render: dbgRender,','openGate, keeperCount, keeperPage, keeperRows, menuClick, PASSIVES, tick, render: dbgRender,')
 .replace('  menuCtx.font=', '  menuDraws.push({str:String(str),x,y,size,align}); menuCtx.font='),sandbox);
setImmediate(()=>{
 const ms=sandbox.__MS;ms.start('ward');const m=ms.G.map;
 for(const p of m.props){const s=manifest.find(v=>v.name===p.d.s);if(!s||!s.anims.some(a=>a.name===p.d.a))throw Error('Missing prop art '+p.name);}
 const start=m.objects.start,queue=[[start.x,start.y]],seen=new Set([start.y*m.tw+start.x]);
 for(let i=0;i<queue.length;i++){const [x,y]=queue[i];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+dx,yy=y+dy,k=yy*m.tw+xx;if(xx>=0&&yy>=0&&xx<m.tw&&yy<m.th&&!m.solid[k]&&!seen.has(k)){seen.add(k);queue.push([xx,yy]);}}}
 const targets=[['arena',88,76],['farm beacon',43,60],['orchard beacon',132,50],['pond beacon',26,80],['camp',160,76],['west approach',12,82],['east approach',168,72],...m.keepers.map(k=>[k.who,Math.floor(k.x/16),Math.floor(k.y/16)])];
 const blocked=targets.filter(([,x,y])=>!seen.has(y*m.tw+x));if(blocked.length)throw Error('Unreachable runtime targets: '+JSON.stringify(blocked));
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
 for(const hero of ['pip','fern','violet']){ms.G.hero=ms.HEROES[hero];ms.render();if(manifest.find(s=>s.name===ms.G.hero.sheet)?.w!==24)throw Error('Hero upgrade missing');}
 for(const menu of ['hall','shrine','shop','unlocks','records','bestiary','setout']){ms.menu(menu);ms.render();ms.press('Escape');}
 // Verify real text extents for every entry, including late-game/locked content.
 const checkMenuText=label=>{
   const boxes=sandbox.menuDraws.map(t=>({...t,w:t.str.length*t.size,h:t.size+2,left:t.x-(t.align==='center'?t.str.length*t.size/2:t.align==='right'?t.str.length*t.size:0)}));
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
     ms.menu(keeper.menu);ms.HUB.menu.t=keeper;
     for(let i=0;i<Math.max(1,ms.keeperCount(ms.HUB.menu));i++){
       ms.HUB.menu.sel=i;sandbox.menuDraws.length=0;ms.render();checkMenuText(keeper.who+' '+i+' progressed='+progressed);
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
 for(const power of powers){ms.G.state='levelup';ms.G.choices=[power,power,power];ms.G.sel=0;sandbox.menuDraws.length=0;ms.render();checkMenuText('Power '+power.type+' '+power.key);}
 ms.start('ward');ms.menu('levelup');const choice=ms.G.choices[1];ms.press('ArrowDown');if(ms.G.sel!==1)throw Error('Power selection failed');ms.press('Enter');
 if(ms.G.state!=='play'||(choice.type==='weapon'?ms.G.weapons[choice.key]:ms.G.passives[choice.key])!==choice.lv+1)throw Error('Power selection not applied');
 ms.menu('levelup');ms.G.rerolls=1;els.game.listeners.pointerdown({clientX:480,clientY:485});
 if(ms.G.rerolls!==0||ms.G.state!=='levelup')throw Error('Mouse reroll failed');
 const clicked=ms.G.choices[0];els.game.listeners.pointerdown({clientX:250,clientY:130});
 if(ms.G.state!=='play'||(clicked.type==='weapon'?ms.G.weapons[clicked.key]:ms.G.passives[clicked.key])!==clicked.lv+1)throw Error('Mouse power selection failed');
 console.log('PASS: all weapon, evolution and item card text fits; keyboard/mouse choices and reroll apply correctly and resume the run.');
 ms.META.acorns=40;ms.menu('unlocks');ms.press('Enter');
 if(!ms.META.unlocks.lightning||ms.META.acorns!==0)throw Error('Spell purchase failed');
 ms.press('Enter');if(ms.META.acorns!==0)throw Error('Owned spell charged twice');
 ms.HUB.menu.sel=1;ms.META.acorns=55;ms.press('Enter');
 if(!ms.META.unlocks.orb||ms.META.unlocks.axe)throw Error('Wizard has physical weapon stock');
 ms.HUB.menu.sel=2;ms.META.acorns=100;ms.press('Enter');
 if(ms.META.unlocks.holy_book||ms.META.acorns!==100)throw Error('Spell region gate bypassed');
 ms.press('Escape');ms.META.acorns=40;ms.menu('shop');ms.HUB.menu.sel=3;ms.press('Enter');
 if(!ms.META.unlocks.axe||ms.META.acorns!==0)throw Error('Smith blueprint purchase failed');
 ms.HUB.menu.sel=0;ms.META.acorns=20;ms.press('Enter');
 if(ms.META.boosts.whetstone!==1||ms.META.acorns!==0)throw Error('Smith one-run supplies regressed');
 console.log('PASS: garden bridge crossing, torii collision, all hero/menu renders, wizard spell stock, smith blueprints, purchase prices, duplicate protection and region gates.');
 // Follow the real input/update path from a quiet garden to a sealed-gate run.
 ms.press('Escape');ms.start('ward');ms.tick(600);
 if(ms.G.begun||ms.G.enemies.length||ms.META.boosts.whetstone!==1)throw Error('Garden safety or supply timing regressed');
 ms.warp(101,29);ms.tick(1);
 if(ms.HUB.near?.npc!=='garden_elwin')throw Error('Wizard not discoverable on approach');
 ms.press('Enter');if(ms.HUB.menu?.kind!=='unlocks')throw Error('Wizard interaction did not open spells');
 ms.press('Escape');ms.warp(88,35);
 events.keydown({key:'ArrowDown',repeat:false,preventDefault:noop});
 for(let i=0;i<240&&!ms.G.begun;i++)ms.tick(1);
 events.keyup({key:'ArrowDown'});
 if(!ms.G.begun||ms.G.weapons[ms.G.hero.weapon]!==2||ms.META.boosts.whetstone!==0)throw Error('Leaving garden did not start run and consume supply once');
 if(!ms.G.map.solid[42*ms.G.map.tw+88])throw Error('Town gate did not seal after departure');
 ms.tick(60);if(ms.META.boosts.whetstone!==0)throw Error('Supply consumed repeatedly');
 console.log('PASS: quiet garden, approaching and opening wizard, actual keyboard movement through south gate, one-time supply consumption and sealed departure.');
});
