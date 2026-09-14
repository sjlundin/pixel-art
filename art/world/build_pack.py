"""Export only this pack; generate a standalone, offline asset catalog."""
from pathlib import Path
import os
import json, subprocess
ROOT=Path(__file__).resolve().parents[2]
ASE = Path(os.environ.get('ASEPRITE', 'C:/dev/aseprite/build/bin/aseprite.exe'))   # set ASEPRITE to use another binary
DEST=ROOT/'export'/'lumenwild-pack'
DEST.mkdir(exist_ok=True)
manifest=json.loads((ROOT/'export/manifest.json').read_text())
pack=[m for m in manifest if m['name'].startswith('lw_') or m['name']=='lumenwild_details']
for m in pack:
    n=m['name']
    subprocess.run([str(ASE),'-b',str(ROOT/'aseprite'/f'{n}.aseprite'),'--sheet-type','horizontal','--sheet',str(ROOT/'export'/f'{n}.png'),'--data',str(ROOT/'export'/f'{n}.json'),'--list-tags','--format','json-array'],check=True,capture_output=True)
    meta=json.loads((ROOT/'export'/f'{n}.json').read_text())
    assert len(meta['frames'])==m['frames'], n
    for f in meta['frames']:
        assert f['frame']['w']==m['w'] and f['frame']['h']==m['h'],n
    m['image']='../'+n+'.png'
    m['source']='../../aseprite/'+n+'.aseprite'
    m['metadata']='../'+n+'.json'
    m['anchor']={'x':m['w']//2,'y':m['h']}
    m['collision']='Authored by the level builder; not inferred from transparent pixels.'
(DEST/'manifest.json').write_text(json.dumps(pack,indent=2)+'\n')
stats={'sheets':len(pack),'named_assets':sum(len(m['anims']) for m in pack),'frames':sum(m['frames'] for m in pack)}
html='''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Lumenwild · Production assets</title>
<style>*{box-sizing:border-box}body{background:#122325;color:#ecedd9;margin:0;font:14px system-ui}header{padding:30px 5%;border-bottom:1px solid #405348}h1{font:38px Georgia;margin:10px 0;color:#cde4b3}p{color:#a9beb3;line-height:1.6}a{color:#ead095}main{padding:20px 5%}input,select,button{background:#243b37;color:#ecebd0;border:1px solid #52664f;padding:10px;border-radius:4px;margin-right:8px}input{width:260px;max-width:80%}.controls{position:sticky;top:0;background:#122325ee;padding:14px 0;z-index:1}#grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px}.asset{padding:12px;background:#1d302f;border:1px solid #3c5148;border-radius:4px;overflow:hidden}.asset canvas{image-rendering:pixelated;display:block;margin:8px auto;background:repeating-conic-gradient(#32453e 0% 25%,#2c3e37 0% 50%) 0/16px 16px}.asset b{font-size:11px;display:block;overflow-wrap:anywhere}.asset small{font-size:10px;color:#9eb5a8;display:block;line-height:1.8}h2{font:26px Georgia}figure{margin:20px 0}figure img{width:100%;max-width:1152px;image-rendering:pixelated;border:1px solid #52664f}summary{cursor:pointer;color:#e2cb92}#count{color:#a7c0af;margin:15px 0;font-size:12px}a:focus-visible,button:focus-visible,input:focus-visible{outline:2px solid #efd49e}</style>
<header><small>MEADOW SURVIVORS / PRODUCTION PACK 01</small><h1>Little pieces. A living world.</h1><p>STATS · Native Aseprite sources · Fixed project palette · 16px terrain / 32px trees<br>Includes connectivity masks, material variants and animation frames; counts are not all unique objects.</p><a href="manifest.json">Pack manifest</a> · <a href="../../art/world/PACK.md">Integration notes</a> · <a href="../../art/world/index.html">World atlas</a></header>
<main><details open><summary>A scene made from these pieces</summary><figure><img src="sample-scene.png" alt="Production pixel-art sample with trees, a camp, crops, paths and a river bridge"><figcaption><p>Actual 16px tiles and 32px trees, composed in Aseprite. A visual assembly sample, not a playable level.</p></figcaption></figure></details><div class="controls"><input id="search" placeholder="Search assets…" aria-label="Search assets"><select id="family" aria-label="Asset family"><option value="">All families</option><option>ground</option><option>water</option><option>cliff</option><option>trees</option><option>props</option><option>structures</option><option>details</option></select><button id="pause" aria-pressed="false">Pause animations</button></div><div id="count"></div><div id="grid"></div></main>
<script>const PACK=DATA;const assets=[];let paused=matchMedia('(prefers-reduced-motion: reduce)').matches;let freeze=0;
for(const m of PACK){const img=new Image();img.src=m.image;for(const a of m.anims)assets.push({m,a,img});}
let visible=[];function rebuild(){const q=document.querySelector('#search').value.toLowerCase(),f=document.querySelector('#family').value;const grid=document.querySelector('#grid');grid.replaceChildren();visible=[];for(const asset of assets){const {m,a}=asset;if(!(m.name+' '+a.name).includes(q)||!m.name.includes(f))continue;const card=document.createElement('article');card.className='asset';const cv=document.createElement('canvas');cv.width=m.w*3;cv.height=m.h*3;cv.setAttribute('aria-label',m.name+' '+a.name);card.append(cv);const info=document.createElement('div');info.innerHTML=`<b>${a.name}</b><small>${m.name}<br>${m.w} × ${m.h} · ${a.to-a.from+1} frame(s)</small><small><a href="${m.source}">Aseprite</a> · <a href="${m.image}">Sheet</a> · <a href="${m.metadata}">JSON</a></small>`;card.append(info);grid.append(card);visible.push({...asset,cv});}document.querySelector('#count').textContent=visible.length+' named assets shown';}
function draw(t){for(const {m,a,img,cv} of visible){if(!img.complete||!img.naturalWidth)continue;const r=cv.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)continue;const ctx=cv.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.clearRect(0,0,cv.width,cv.height);const frame=a.from+Math.floor((paused?freeze:t)/a.dur)%(a.to-a.from+1);ctx.drawImage(img,frame*m.w,0,m.w,m.h,0,0,cv.width,cv.height);}requestAnimationFrame(draw)}
document.querySelector('#search').oninput=rebuild;document.querySelector('#family').onchange=rebuild;function button(){document.querySelector('#pause').textContent=paused?'Play animations':'Pause animations';document.querySelector('#pause').setAttribute('aria-pressed',paused)}document.querySelector('#pause').onclick=()=>{paused=!paused;freeze=performance.now();button()};button();rebuild();requestAnimationFrame(draw);</script></html>'''
html=html.replace('STATS',f"{stats['sheets']} sheets · {stats['named_assets']} named assets · {stats['frames']} total frames").replace('DATA',json.dumps(pack))
(DEST/'index.html').write_text(html,encoding='utf-8')
(DEST/'stats.json').write_text(json.dumps(stats,indent=2)+'\n')
print(stats)
