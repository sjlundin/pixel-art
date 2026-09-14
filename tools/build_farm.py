"""Export the Windmill Farm pack, individual tag strips and an offline animated catalog.

Run from any directory: python tools/build_farm.py [--skip-build]
Rebuilds only generated farm outputs after the standard art build. No region edits here.
"""
from pathlib import Path
import argparse
import base64
import html
import json
import subprocess
from PIL import Image, ImageChops, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / 'export/windmill-farm'
ASE = Path('C:/dev/aseprite/build/bin/aseprite.exe')

def run(*args):
    subprocess.run([str(a) for a in args], cwd=ROOT, check=True, stdout=subprocess.DEVNULL)

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--skip-build', action='store_true')
    args = parser.parse_args()
    DEST.mkdir(parents=True, exist_ok=True)
    (DEST/'sprites').mkdir(exist_ok=True)
    if not args.skip_build:
        run(ASE, '-b', '--script', ROOT/'tools/build.lua')
    pack = [m for m in json.loads((ROOT/'export/manifest.json').read_text()) if m['name'].startswith('farm_')]
    entries = []
    for m in pack:
        name = m['name']
        run(ASE, '-b', ROOT/'aseprite'/f'{name}.aseprite', '--sheet-type', 'horizontal',
            '--sheet', ROOT/'export'/f'{name}.png', '--data', ROOT/'export'/f'{name}.json', '--list-tags', '--format', 'json-array')
        sheet = Image.open(ROOT/'export'/f'{name}.png').convert('RGBA')
        assert sheet.size == (m['w']*m['frames'], m['h']), name
        data = json.loads((ROOT/'export'/f'{name}.json').read_text())
        assert len(data['frames']) == m['frames'], name
        assert [t['name'] for t in data['meta']['frameTags']] == [t['name'] for t in m['anims']], name
        for a in m['anims']:
            key = name+'__'+a['name']
            strip = sheet.crop((a['from']*m['w'],0,(a['to']+1)*m['w'],m['h']))
            assert strip.getbbox(), key+' is blank'
            strip.save(DEST/'sprites'/f'{key}.png')
            anchor = 'top-left' if m['kind']=='tileset' else 'bottom-center'
            entries.append(dict(id=key, sheet=name, tag=a['name'], w=m['w'], h=m['h'],
                frames=a['to']-a['from']+1, duration_ms=a['dur'], kind=m['kind'],
                anchor=anchor, origin=[0,0] if anchor=='top-left' else [m['w']//2,m['h']],
                png='sprites/'+key+'.png', source='../../aseprite/'+name+'.aseprite',
                sheet_png='../'+name+'.png', aseprite_json='../'+name+'.json',
                frame_from=a['from'], frame_to=a['to']))
    manifest = dict(title='Windmill Farm', sheets=len(pack), entries=len(entries),
        frames=sum(m['frames'] for m in pack), tile_size=16,
        note='Entries include crop stages, fence parts, gate states and 16 water-connectivity masks. Critters animate in place; no AI or farming mechanics.',
        entries_data=entries)
    (DEST/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
    # A readable contact sheet at exact integer scale, arranged by asset family.
    cell_w, cell_h, cols = 256, 166, 5
    sheet = Image.new('RGB',(cols*cell_w,96+((len(entries)+cols-1)//cols)*cell_h),'#182920')
    d=ImageDraw.Draw(sheet)
    font=ImageFont.truetype('C:/Windows/Fonts/consola.ttf',14)
    title=ImageFont.truetype('C:/Windows/Fonts/consolab.ttf',30)
    d.text((24,18),'WINDMILL FARM / ASSET LIBRARY',fill='#fee761',font=title)
    d.text((24,57),f"{len(pack)} sheets / {len(entries)} named entries / {manifest['frames']} frames / native pixel art",fill='#c0cbdc',font=font)
    for i,e in enumerate(entries):
        x=(i%cols)*cell_w; y=96+(i//cols)*cell_h
        d.rectangle((x+7,y+5,x+cell_w-7,y+cell_h-5), fill='#263c32')
        im=Image.open(DEST/e['png']).crop((0,0,e['w'],e['h']))
        scale=min(4,220//e['w'],112//e['h'])
        im=im.resize((e['w']*scale,e['h']*scale),Image.Resampling.NEAREST)
        sheet.paste(im,(x+(cell_w-im.width)//2,y+9+(112-im.height)//2),im)
        label=e['sheet'][5:]+' / '+e['tag']
        d.text((x+15,y+125),label,fill='#f5cba0',font=font)
        d.text((x+15,y+144),f"{e['w']}x{e['h']}  {e['frames']}f",fill='#8b9bb4',font=font)
    sheet.save(DEST/'contact-sheet.png')
    # Preview.lua also verifies every Aseprite cel at 6x, grouped to stay manageable.
    for n in range(0,len(pack),5):
        run(ASE,'-b','--script-param','scale=6','--script-param',
            'only='+','.join(m['name'] for m in pack[n:n+5]),'--script-param',
            'out='+str(DEST/f'frames-{n//5+1}.png'),'--script',ROOT/'tools/preview.lua')
    cards=[]
    for e in entries:
        # Embedded images keep the catalog functional when opened directly from disk.
        uri='data:image/png;base64,'+base64.b64encode((DEST/e['png']).read_bytes()).decode()
        label=e['sheet'][5:].replace('_',' ')+' / '+e['tag'].replace('_',' ')
        cards.append(f'''<article data-search="{html.escape(label+' '+e['kind'])}"><div class="sprite"><canvas width="{e['w']}" height="{e['h']}" data-image="{uri}" data-frames="{e['frames']}" data-ms="{e['duration_ms']}"></canvas></div><h3>{label}</h3><p>{e['w']} × {e['h']} · {e['frames']} frame(s) · {e['anchor']}</p><nav><a href="{e['png']}">PNG</a><a href="{e['source']}">Aseprite</a><a href="{e['aseprite_json']}">JSON</a></nav><code>{e['id']}</code></article>''')
    page='''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Windmill Farm · Meadow Survivors</title>
<style>*{box-sizing:border-box}body{margin:0;background:#14261e;color:#e7ecd7;font:15px/1.6 system-ui}header,main{max-width:1440px;margin:auto;padding:32px}header{padding-top:60px}small{letter-spacing:.2em;color:#b5c57d}h1{font:700 clamp(40px,6vw,78px)/1.1 Georgia;margin:16px 0;color:#f5cba0}h2{font:32px Georgia}p{max-width:780px;color:#bbc8b2}a{color:#fee761}input,button{font:inherit;background:#263e32;border:1px solid #698366;padding:12px;color:#fff;border-radius:5px}input{width:min(500px,70%)}button{cursor:pointer}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:16px}article{background:#20382b;border:1px solid #3c5743;padding:16px;border-radius:6px}article h3{font-size:16px;margin:14px 0 4px;text-transform:capitalize}article p{font-size:12px;margin:0 0 10px}.sprite{height:176px;display:flex;align-items:center;justify-content:center;background:repeating-conic-gradient(#2a4535 0% 25%,#304b3a 0% 50%) 0 0/16px 16px}canvas{image-rendering:pixelated}nav{display:flex;gap:18px}code{display:block;color:#9fae99;font-size:10px;margin-top:8px;overflow-wrap:anywhere}.scene{width:100%;image-rendering:pixelated;border:1px solid #527153}details{margin:24px 0}.toolbar{display:flex;gap:12px;position:sticky;top:0;background:#14261ef5;padding:16px 0;z-index:1}footer{padding:40px 0;color:#97a68f}</style>
<header><small>MEADOW SURVIVORS / WILLOW MEADOWS</small><h1>A harvest worth<br>coming home to.</h1><p>Windmill Farm: warm timber, red tile roofs, full granaries and a working mill yard. A focused library of buildings, farm equipment, crop stages and small signs of life.</p><p>STATS</p><a href="manifest.json">Placement manifest</a> · <a href="contact-sheet.png">Full contact sheet</a> · <a href="../../demo/map-review.html">Demo map review</a></header>
<main><h2>The farm in the demo</h2><img class="scene" src="farm-after.png" alt="Windmill farm assembled in the actual demo map"><details><summary>Previous farm</summary><img class="scene" src="farm-before.png" alt="Farm before this asset pass"></details><p>The library also includes optional construction pieces. Animal poses animate in place; growth, harvesting and gate interactions are art states for future use.</p><div class="toolbar"><input id="search" aria-label="Filter assets" placeholder="Find crops, tools, buildings…"><button id="motion">Pause animation</button></div><p id="count" aria-live="polite"></p><div class="grid">CARDS</div><footer>16px tile grid. Fixed project palette. Transparent PNG strips, editable Aseprite sources and named frame tags. Architecture uses the existing landmark size exception.</footer></main>
<script>let paused=matchMedia('(prefers-reduced-motion: reduce)').matches;const btn=document.querySelector('#motion');function label(){btn.textContent=paused?'Play animation':'Pause animation'}label();btn.onclick=()=>{paused=!paused;label()};const cards=[...document.querySelectorAll('article')];document.querySelector('#search').oninput=e=>{const q=e.target.value.toLowerCase();cards.forEach(c=>c.hidden=!c.dataset.search.includes(q));count()};function count(){document.querySelector('#count').textContent=cards.filter(c=>!c.hidden).length+' entries shown'}count();const sprites=[...document.querySelectorAll('canvas')].map(c=>{const i=new Image;i.src=c.dataset.image;const s=Math.min(5,208/c.width,160/c.height);c.style.width=c.width*Math.floor(s)+'px';c.style.height=c.height*Math.floor(s)+'px';return {c,i,g:c.getContext('2d')}});function draw(t){for(const {c,i,g} of sprites){if(!i.complete||!i.naturalWidth)continue;const f=paused?0:Math.floor(t/+c.dataset.ms)%+c.dataset.frames;g.clearRect(0,0,c.width,c.height);g.drawImage(i,f*c.width,0,c.width,c.height,0,0,c.width,c.height)}requestAnimationFrame(draw)}requestAnimationFrame(draw);</script></html>'''
    page=page.replace('STATS',f"{len(pack)} sheets · {len(entries)} named entries · {manifest['frames']} frames. Counts include construction masks and growth states.").replace('CARDS','\n'.join(cards))
    (DEST/'index.html').write_text(page,encoding='utf-8')
    import render_region as rr
    scene=rr.render('meadow',(19,45,48,31),1,layers_dir=DEST/'layers')
    scene.resize((1536,992),Image.Resampling.NEAREST).save(DEST/'farm-after.png')
    rr.render('meadow',(44,57,20,15),3).save(DEST/'mill-yard.png')
    rr.render('meadow',(21,63,17,13),3).save(DEST/'barn-yard.png')
    if rr.MISSING:raise RuntimeError('Missing farm assembly art: '+str(rr.MISSING))
    run(ASE,'-b','--script',ROOT/'art/world/save_windmill_farm.lua')
    with Image.open(DEST/'assembly-roundtrip.png') as verified:
        assert verified.size==scene.size, 'Aseprite assembly dimensions differ'
        # Aseprite and Pillow round semi-transparent shadow blends differently by 1/255.
        diff=ImageChops.difference(verified.convert('RGBA'),scene)
        assert all(high<=1 for low,high in diff.getextrema()), 'Aseprite assembly differs beyond alpha rounding'
    print(f"Farm pack: {len(pack)} sheets, {len(entries)} entries, {manifest['frames']} frames. {DEST}")

if __name__=='__main__':main()
