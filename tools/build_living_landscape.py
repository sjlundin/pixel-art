"""Build only the living landscape assets, then validate and compose an offline catalog.

Uses the standard Lua builder's palette/helpers; leaves other packs and the global
manifest untouched. A full tools/build.lua build also discovers these definitions.
"""
from pathlib import Path
import html
import json
import subprocess
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / 'export/living-landscape'
ASE = Path('C:/dev/aseprite/build/bin/aseprite.exe')
NAMES = ['life_ground', 'life_edges', 'life_details', 'life_plants', 'life_trees']


def run(*args):
    subprocess.run([str(a) for a in args], cwd=ROOT, check=True, capture_output=True)


def main():
    DEST.mkdir(parents=True, exist_ok=True)
    (DEST / 'sprites').mkdir(exist_ok=True)
    scratch = ROOT / 'scratch/living-landscape'
    scratch.mkdir(parents=True, exist_ok=True)
    builder = (ROOT / 'tools/build.lua').read_text().split('-- collect definition files')[0]
    builder += '\nfor _,d in ipairs(dofile(ROOT.."/art/99_living_landscape.lua")) do build(d) end\n'
    script = scratch / 'build.lua'
    script.write_text(builder)
    run(ASE, '-b', '--script', script)
    entries, sprites, colors = [], {}, set()
    palette_text = (ROOT / 'tools/build.lua').read_text().split('-- ---- grid helpers')[0]
    import re
    allowed = {tuple(bytes.fromhex(h)) for h in re.findall(r'="([0-9a-f]{6})"', palette_text)}
    for name in NAMES:
        run(ASE, '-b', ROOT / 'aseprite' / f'{name}.aseprite', '--sheet-type', 'horizontal',
            '--sheet', ROOT / 'export' / f'{name}.png', '--data', ROOT / 'export' / f'{name}.json',
            '--list-tags', '--format', 'json-array')
        data = json.loads((ROOT / 'export' / f'{name}.json').read_text())
        im = Image.open(ROOT / 'export' / f'{name}.png').convert('RGBA')
        size = 32 if name == 'life_trees' else 16
        assert im.size == (len(data['frames']) * size, size), name
        assert all(p[3] in (0, 255) for p in im.getdata()), name
        colors.update(p[:3] for p in im.getdata() if p[3])
        tags = data['meta']['frameTags']
        assert len({t['name'] for t in tags}) == len(tags)
        assert tags[0]['from'] == 0 and tags[-1]['to'] == len(data['frames'])-1
        assert all(a['to']+1 == b['from'] for a,b in zip(tags,tags[1:])), 'Overlapping or missing animation ranges'
        for tag in tags:
            frames = []
            for i in range(tag['from'], tag['to'] + 1):
                frame = im.crop((i * size, 0, (i + 1) * size, size))
                assert frame.getbbox(), (name, tag['name'], i)
                if name == 'life_ground':
                    assert frame.getchannel('A').getextrema() == (255, 255)
                    assert list(frame.crop((0,0,1,16)).getdata()) == list(frame.crop((15,0,16,16)).getdata())
                    assert list(frame.crop((0,0,16,1)).getdata()) == list(frame.crop((0,15,16,16)).getdata())
                frames.append(frame)
            key = name + '__' + tag['name']
            strip = im.crop((tag['from'] * size, 0, (tag['to'] + 1) * size, size))
            strip.save(DEST / 'sprites' / f'{key}.png')
            sprites[key] = frames
            ground = name in ('life_ground', 'life_edges', 'life_details')
            entries.append(dict(id=key, sheet=name, tag=tag['name'], size=size,
                                frames=len(frames), duration_ms=600,
                                anchor='top-left' if ground else 'bottom-center',
                                origin=[0,0] if ground else [size//2,size],
                                layer='ground' if name=='life_ground' else 'overlay' if ground else 'objects',
                                collision=False, png=f'sprites/{key}.png',
                                source=f'../../aseprite/{name}.aseprite',
                                frame_from=tag['from'], frame_to=tag['to']))
    assert colors <= allowed, colors - allowed
    # Verify straight runs with equal perpendicular neighbours. Four-bit masks
    # do not encode diagonal neighbours; concave junctions need a detail stamp.
    for material in ('sand', 'mud', 'grass', 'moss'):
        tiles = [sprites[f'life_edges__{material}_{i}'][0] for i in range(16)]
        for a in range(16):
            for b in range(16):
                if a & 2 and b & 8 and (a & 5) == (b & 5):
                    assert list(tiles[a].crop((15,0,16,16)).getdata()) == list(tiles[b].crop((0,0,1,16)).getdata())
                if a & 4 and b & 1 and (a & 10) == (b & 10):
                    assert list(tiles[a].crop((0,15,16,16)).getdata()) == list(tiles[b].crop((0,0,16,1)).getdata())
    manifest = dict(title='Living Landscape', sheets=len(NAMES), entries=len(entries),
                    frames=sum(e['frames'] for e in entries), tile_size=16,
                    connectivity='N=1 E=2 S=4 W=8; bit set means same material neighbour',
                    entries_data=entries)
    (DEST / 'manifest.json').write_text(json.dumps(manifest, indent=2) + '\n')

    def stamp(im, family, tag, x, y, phase=0):
        fs = sprites[f'life_{family}__{tag}']
        im.alpha_composite(fs[phase % len(fs)], (x, y))

    # Four deliberately composed planting recipes with clear paths and clustered borders.
    recipes = [
        ('Sunlit meadow', 'grass_meadow', 'sand', ['oak','rowan','blossom'], ['daisies','poppies','buttercups','clover']),
        ('Woodland floor', 'grass_shade', 'mud', ['birch','pine','copper_beech'], ['fern','mushrooms','berry_bush','heather']),
        ('Reedy wetland', 'mud_wet', 'moss', ['willow','snag','aspen'], ['cattails','tall_grass','fern','cornflowers']),
        ('Rose dune garden', 'sand_rose', 'sand', ['pine','snag','rowan'], ['beach_grass','dry_tuft','lavender','heather']),
    ]
    font = ImageFont.truetype('C:/Windows/Fonts/consola.ttf', 15)
    title_font = ImageFont.truetype('C:/Windows/Fonts/consolab.ttf', 28)
    scenes = Image.new('RGB', (1024, 720), '#181e24')
    sd = ImageDraw.Draw(scenes)
    sd.text((24,16),'LIVING LANDSCAPE',font=title_font,fill='#fee761')
    sd.text((24,53),'Terrain, planting and tree recipes / native 16px and 32px art',font=font,fill='#c0cbdc')
    for idx, (title, base, path, trees, plants) in enumerate(recipes):
        scene_frames=[]
        for phase in range(2):
            im = Image.new('RGBA', (240, 128))
            cells = {(x,y) for y in range(8) for x in range(15) if abs(x-(6+(y//3)%2))<=1}
            for y in range(8):
                for x in range(15):
                    stamp(im,'ground',base+'_'+str((x*7+y*11)%3),x*16,y*16)
                    if (x,y) in cells:
                        mask=sum(bit for dx,dy,bit in ((0,-1,1),(1,0,2),(0,1,4),(-1,0,8)) if (x+dx,y+dy) in cells or not 0<=y+dy<8)
                        stamp(im,'edges',path+'_'+str(mask),x*16,y*16)
            for j,(x,y) in enumerate([(18,27),(174,24),(34,52),(202,50),(16,80),(184,92),(44,104),(214,106),(64,80),(153,69)]):
                stamp(im,'plants',plants[j%4],x,y,phase)
            detail=['petals','leaf_litter','puddle','sand_ripples'][idx]
            for x,y in [(36,88),(175,72),(65,36),(207,27)]: stamp(im,'details',detail,x,y)
            for j,(x,y) in enumerate([(6,1),(42,10),(183,0),(209,23),(8,63),(180,72)]):
                stamp(im,'trees',trees[j%3],x,y)
            scene_frames.append(im.resize((480,256),Image.Resampling.NEAREST))
        scene_frames[0].save(DEST / f'scene-{idx}.png')
        scene_frames[0].save(DEST / f'scene-{idx}.gif',save_all=True,append_images=scene_frames[1:],duration=600,loop=0,disposal=2)
        x=24+idx%2*504;y=104+idx//2*306
        sd.text((x,y),title,font=font,fill='#f5cba0')
        scenes.paste(scene_frames[0].convert('RGB'),(x,y+27))
    scenes.save(DEST / 'scenes.png')
    # Contact sheets show every named entry at exact 6x scale.
    for name in NAMES:
        group=[e for e in entries if e['sheet']==name]
        cw,ch=240,242 if name=='life_trees' else 144
        contact=Image.new('RGB',(cw*4,56+((len(group)+3)//4)*ch),'#252c35')
        d=ImageDraw.Draw(contact);d.text((16,16),name,font=title_font,fill='#fee761')
        for i,e in enumerate(group):
            x=(i%4)*cw;y=56+(i//4)*ch
            frame=sprites[e['id']][0];scaled=frame.resize((e['size']*6,e['size']*6),Image.Resampling.NEAREST)
            contact.paste(scaled,(x+18,y+8),scaled);d.text((x+12,y+ch-26),e['tag'],font=font,fill='#c0cbdc')
        contact.save(DEST / f'{name}-contact.png')
    cards=[]
    for e in entries:
        cards.append(f'<article data-family="{e["sheet"]}"><img alt="{e["tag"]}" src="{e["png"]}" style="width:{e["size"]*4*e["frames"]}px;height:{e["size"]*4}px"><h3>{html.escape(e["tag"])}</h3><p>{e["size"]}px · {e["frames"]} frame(s) · {e["anchor"]}</p><a href="{e["source"]}">Aseprite source</a> · <a href="{e["png"]}" download>PNG</a></article>')
    page='''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Living Landscape</title>
<style>body{margin:0;background:#181e24;color:#c0cbdc;font:16px system-ui}main{max-width:1200px;margin:auto;padding:32px}h1{font-size:48px;color:#fee761;margin-bottom:8px}h2{color:#f5cba0}p{line-height:1.6}a{color:#fee761}img{image-rendering:pixelated;max-width:100%;object-fit:contain}#recipes{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:20px}#recipes img{width:100%}#grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px}article{background:#252c35;padding:20px;border-radius:8px;overflow:auto}article img{max-width:none}h3{font:16px monospace}article p{font-size:12px}select,input{padding:12px;background:#252c35;color:#fff;border:1px solid #5a6988;margin:8px 8px 20px 0}header p{max-width:760px}</style>
<main><header><p>MEADOW SURVIVORS / ENVIRONMENT LIBRARY</p><h1>Living Landscape</h1><p>Small details, distinct places. Quiet ground textures, connected patches, wildflower clusters and nine tree silhouettes in the shared game palette.</p>'''
    page+=f'<p>{len(NAMES)} sheets / {len(entries)} named assets / {manifest["frames"]} frames. <a href="manifest.json">Integration manifest</a> · <a href="../../docs/LIVING_LANDSCAPE.md">Usage notes</a></p></header><h2>Planting recipes</h2><div id="recipes">'
    for i,r in enumerate(recipes): page+=f'<section><h3>{r[0]}</h3><img alt="{r[0]} assembled from the pack" src="scene-{i}.gif"></section>'
    page+='</div><h2>Browse the sheets</h2><label>Family <select id="family"><option value="">All families</option>'+''.join(f'<option>{n}</option>' for n in NAMES)+'</select></label><label>Find <input id="search" type="search" placeholder="sand, birch, daisies…"></label><p id="count" aria-live="polite"></p><div id="grid">'+''.join(cards)+'''</div></main><script>
const family=document.querySelector('#family'),search=document.querySelector('#search'),cards=[...document.querySelectorAll('article')];
function filter(){let n=0;for(const c of cards){c.hidden=!!((family.value&&c.dataset.family!==family.value)||!c.querySelector('h3').textContent.includes(search.value.toLowerCase()));if(!c.hidden)n++;}document.querySelector('#count').textContent=n+' assets';}
family.addEventListener('change',filter);search.addEventListener('input',filter);filter();
if(matchMedia('(prefers-reduced-motion: reduce)').matches)for(const im of document.querySelectorAll('#recipes img'))im.src=im.src.replace('.gif','.png');
</script></html>'''
    (DEST / 'index.html').write_text(page,encoding='utf-8')
    validation=dict(sheets=len(NAMES),entries=len(entries),frames=manifest['frames'],palette_colors=len(colors),
                    checks=['frame dimensions','opaque ground','matching ground borders','shared palette','unique nonoverlapping tags','nonempty frames','all 16 connectivity masks; matching straight-run borders'])
    (DEST/'validation.json').write_text(json.dumps(validation,indent=2)+'\n')
    print(json.dumps(validation))


if __name__=='__main__':
    main()

