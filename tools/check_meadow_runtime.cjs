// Exercise actual world construction and collision in a DOM-free Node harness.
const fs=require('fs'),path=require('path'),vm=require('vm');
const root=path.resolve(__dirname,'..');
const manifest=JSON.parse(fs.readFileSync(path.join(root,'export/manifest.json')));
const noop=()=>{};
const ctx=new Proxy({measureText:s=>({width:s.length*5})},{get:(o,k)=>k in o?o[k]:noop,set:(o,k,v)=>(o[k]=v,true)});
const node=()=>({width:480,height:270,style:{},classList:{add:noop,remove:noop},getContext:()=>ctx,addEventListener:noop,focus:noop,getBoundingClientRect:()=>({left:0,top:0,width:960,height:540})});
const els={};
const sandbox={console,Math,Uint8Array,Uint16Array,Int16Array,Set,Map,Promise,Date,performance:{now:()=>0},
 document:{getElementById:id=>els[id]||(els[id]=node()),createElement:node,body:node(),addEventListener:noop,fonts:{load:()=>Promise.resolve()}},
 localStorage:{getItem:()=>null,setItem:noop},location:{search:'?dbg=1'},addEventListener:noop,requestAnimationFrame:noop,
 setTimeout:()=>0,clearTimeout:noop,innerWidth:960,innerHeight:540,devicePixelRatio:1,
 Image:class{constructor(){this.width=16;this.height=16;}set src(v){if(this.onload)this.onload();}},
 __ASSETS:{manifest,images:Object.fromEntries(manifest.map(m=>[m.name,'test']))},
 __REGIONS:{meadow:JSON.parse(fs.readFileSync(path.join(root,'demo/regions/meadow.json')))}
};sandbox.window=sandbox;
vm.createContext(sandbox);vm.runInContext(fs.readFileSync(path.join(root,'demo/game.js'),'utf8').replace('tick, render: dbgRender,','openGate, tick, render: dbgRender,'),sandbox);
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
});
