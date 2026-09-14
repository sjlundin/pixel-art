"""Build the Whispering Woods art pack and review scene without touching the live demo.

Uses the project's actual Lua/Aseprite builder with a pack-only output directory.
All output stays under art/world/whispering-woods. Run with Python + Pillow.
"""
from pathlib import Path
import base64
import html
import json
import math
import subprocess
import zipfile
from collections import deque
from PIL import Image, ImageDraw, ImageFont, ImageChops

ROOT = Path(__file__).resolve().parents[2]
DEST = Path(__file__).resolve().parent / 'whispering-woods'
ASE = Path('C:/dev/aseprite/build/bin/aseprite.exe')
FONT = 'C:/Windows/Fonts/consola.ttf'


def run(*args):
    p = subprocess.run([str(x) for x in args], cwd=ROOT, capture_output=True, text=True)
    if p.returncode:
        raise RuntimeError(p.stdout + p.stderr)
    return p.stdout


def build():
    for folder in ('aseprite', 'sheets', 'sprites', 'layers', 'review'):
        (DEST / folder).mkdir(parents=True, exist_ok=True)
    # Reuse the real pixel parser, palette, tag creation and frame timing implementation.
    source = (ROOT / 'tools/build.lua').read_text()
    source = source.replace('ROOT.."/aseprite"', '"'+(DEST/'aseprite').as_posix()+'"')
    source = source.replace('local files = app.fs.listFiles(ART)', 'local files = {"99_whispering_woods.lua"}')
    source = source.replace('ROOT.."/export/manifest.json"', '"'+(DEST/'sheets/manifest.json').as_posix()+'"')
    # Aseprite extends earlier tags when new frames are appended at their endpoint.
    # Restore every intended range after the final frame exists, before saving.
    source = source.replace('  local path = OUT', '  for i, a in ipairs(anims) do\n    spr.tags[i].fromFrame = a.from + 1\n    spr.tags[i].toFrame = a.to + 1\n  end\n  local path = OUT')
    (DEST / 'build_local.lua').write_text(source)
    run(ASE, '-b', '--script', DEST/'build_local.lua')
    pack = json.loads((DEST/'sheets/manifest.json').read_text())
    assert pack and all(m['name'].startswith('ww_') for m in pack)
    entries, images = [], {}
    for m in pack:
        name = m['name']
        run(ASE, '-b', DEST/'aseprite'/f'{name}.aseprite', '--sheet-type', 'horizontal',
            '--sheet', DEST/'sheets'/f'{name}.png', '--data', DEST/'sheets'/f'{name}.json',
            '--list-tags', '--format', 'json-array')
        sheet = Image.open(DEST/'sheets'/f'{name}.png').convert('RGBA')
        data = json.loads((DEST/'sheets'/f'{name}.json').read_text())
        assert sheet.size == (m['w']*m['frames'], m['h']), name
        assert len(data['frames']) == m['frames'], name
        assert [(t['name'],t['from'],t['to']) for t in data['meta']['frameTags']] == [(a['name'],a['from'],a['to']) for a in m['anims']], name
        for a in m['anims']:
            key = name+'__'+a['name']
            strip = sheet.crop((a['from']*m['w'], 0, (a['to']+1)*m['w'], m['h']))
            frames = [strip.crop((f*m['w'],0,(f+1)*m['w'],m['h'])) for f in range(a['to']-a['from']+1)]
            assert all(f.getbbox() for f in frames), key+' has an empty frame'
            if len(frames)>1:
                assert len({f.tobytes() for f in frames})>1, key+' animation never changes'
            assert all(data['frames'][f]['duration']==a['dur'] for f in range(a['from'], a['to']+1)), key
            strip.save(DEST/'sprites'/f'{key}.png')
            images[key] = frames
            is_ground = m['kind']=='tileset'
            entry = dict(id=key,sheet=name,tag=a['name'],w=m['w'],h=m['h'],frames=len(frames),
                duration_ms=a['dur'],kind=m['kind'],anchor='top-left' if is_ground else 'bottom-center',
                origin=[0,0] if is_ground else [m['w']//2,m['h']],
                png='sprites/'+key+'.png',source='aseprite/'+name+'.aseprite',
                sheet_png='sheets/'+name+'.png',aseprite_json='sheets/'+name+'.json',
                frame_from=a['from'],frame_to=a['to'],collision='author separately')
            entries.append(entry)
    manifest = dict(title='Whispering Woods',sheets=len(pack),entries=len(entries),
        frames=sum(m['frames'] for m in pack),tile_size=16,
        status='Production art pack and composed art review; not a playable region.',
        note='Counts include path/shore masks, construction parts, states and botanical variants.',
        entries_data=entries)
    (DEST/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
    return manifest, entries, images


def contacts(entries, images):
    font=ImageFont.truetype(FONT,14)
    title=ImageFont.truetype(FONT,26)
    # Separate actual objects from the intentionally repetitive construction masks.
    for category in ('landmarks','objects','terrain'):
        subset=[e for e in entries if ('landmarks' if e['w']>32 or e['h']>32 else 'terrain' if e['kind']=='tileset' else 'objects')==category]
        cols=3 if category=='landmarks' else 5
        cw,ch=(420,460) if category=='landmarks' else (240,168)
        im=Image.new('RGB',(cols*cw,90+math.ceil(len(subset)/cols)*ch),'#12282c')
        d=ImageDraw.Draw(im);d.text((24,18),'WHISPERING WOODS / '+category.upper(),font=title,fill='#c5cfb0')
        d.text((24,54),'Native pixel art / first frame / integer nearest-neighbor scale',font=font,fill='#83cec5')
        for i,e in enumerate(subset):
            x=i%cols*cw;y=90+i//cols*ch
            d.rectangle((x+6,y+6,x+cw-6,y+ch-6),fill='#24433e')
            f=images[e['id']][0];s=min(6,(cw-30)//f.width,(ch-60)//f.height)
            f=f.resize((f.width*s,f.height*s),Image.Resampling.NEAREST)
            im.paste(f,(x+(cw-f.width)//2,y+12+(ch-66-f.height)//2),f)
            label=e['sheet'][3:]+' / '+e['tag']
            d.text((x+14,y+ch-46),label,font=font,fill='#c5cfb0')
            d.text((x+14,y+ch-26),f"{e['w']}x{e['h']} / {e['frames']} frame(s)",font=font,fill='#83cec5')
        im.save(DEST/f'contact-{category}.png')
    # Every animated cel at exactly 6x, paginated so huge landmarks don't shrink.
    animated=[e for e in entries if e['frames']>1]
    pages=[];rows=[];height=70
    for e in animated:
        rh=e['h']*6+44
        if rows and height+rh>1800:
            pages.append(rows);rows=[];height=70
        rows.append(e);height+=rh
    if rows:pages.append(rows)
    for page,rows in enumerate(pages,1):
        width=max(1000,max(e['w']*6*e['frames']+24 for e in rows))
        im=Image.new('RGB',(width,70+sum(e['h']*6+44 for e in rows)),'#24433e')
        d=ImageDraw.Draw(im);d.text((14,14),f'ANIMATION CELS / {page} / 6x',font=title,fill='#c5cfb0');y=70
        for e in rows:
            d.text((12,y),e['id'],font=font,fill='#c5cfb0');y+=30
            for f,frame in enumerate(images[e['id']]):
                z=frame.resize((frame.width*6,frame.height*6),Image.Resampling.NEAREST)
                im.paste(z,(12+f*z.width,y),z)
            y+=e['h']*6+14
        im.save(DEST/'review'/f'animation-{page}.png')


def compose(images):
    W,H=80,60
    terrain=[['forest']*W for _ in range(H)]
    rooms=[(35,28,15,13),(65,28,12,10),(14,20,9,9),(54,11,10,7),(14,45,10,8),(42,51,13,7)]
    def ellipse(cx,cy,rx,ry,kind):
        for y in range(max(0,cy-ry),min(H,cy+ry+1)):
            for x in range(max(0,cx-rx),min(W,cx+rx+1)):
                if ((x-cx)/rx)**2+((y-cy)/ry)**2<=1:terrain[y][x]=kind
    def road(points,width,kind):
        for (ax,ay),(bx,by) in zip(points,points[1:]):
            assert ax==bx or ay==by,'Roads must follow the axes'
            for y in range(max(0,min(ay,by)-width),min(H,max(ay,by)+width+1)):
                for x in range(max(0,min(ax,bx)-width),min(W,max(ax,bx)+width+1)):terrain[y][x]=kind
    for r in rooms:ellipse(*r,'clearing')
    routes=[[(79,29),(65,29),(35,29)],[(35,29),(14,29),(14,20)],[(35,29),(35,12),(54,12)],
            [(54,12),(65,12),(65,29)],[(14,29),(14,45),(42,45),(42,52)],[(35,29),(42,29),(42,52)],[(65,29),(65,45),(42,45)]]
    for points in routes:road(points,4,'clearing')
    for points in routes:road(points,1,'path_fill')
    # A dark stream between the lodge and arena, with a genuinely broad bridge apron.
    river=set()
    for y in range(18,47):
        cx=52+(1 if y>36 else 0)
        for x in range(cx-1,cx+2):river.add((x,y));terrain[y][x]='water'
    for y in range(26,33):
        for x in range(49,55):terrain[y][x]='deck';river.discard((x,y))
    ellipse(54,10,5,3,'water')
    # Walkability check applies to this art-layout sketch, not runtime collision.
    start=(78,29);targets={'Hollow Oak':(35,28),'Woodcutter camp':(65,29),'Root vault':(14,22),
        'Mirror spring':(54,14),'Spore garden':(14,45),'Lych gate':(42,53),
        'West beacon':(10,26),'Spring beacon':(61,13),'Garden beacon':(18,47)}
    seen={start};q=deque([start])
    while q:
        x,y=q.popleft()
        for xx,yy in ((x-1,y),(x+1,y),(x,y-1),(x,y+1)):
            if 0<=xx<W and 0<=yy<H and (xx,yy) not in seen and terrain[yy][xx] not in ('forest','water'):
                seen.add((xx,yy));q.append((xx,yy))
    assert all(p in seen for p in targets.values()),targets
    ground=Image.new('RGBA',(W*16,H*16));objects=[]
    def frame(sheet,tag='idle',n=0):return images['ww_'+sheet+'__'+tag][n%len(images['ww_'+sheet+'__'+tag])]
    def prop(sheet,x,y,tag='idle',order=None):objects.append(dict(sheet=sheet,tag=tag,x=x,y=y,sort=y if order is None else order))
    for y in range(H):
        for x in range(W):
            t=terrain[y][x]
            if t=='forest':im=frame('ground','root_soil')
            elif t=='water':
                mask=sum(bit for dx,dy,bit in ((0,-1,1),(1,0,2),(0,1,4),(-1,0,8)) if 0<=x+dx<W and 0<=y+dy<H and terrain[y+dy][x+dx]!='water')
                im=frame('stream',f'shore_{mask:02d}')
            elif t=='deck':im=frame('construction','deck_moss' if (x+y)%4==0 else 'deck')
            else:
                tag=t
                if t in ('floor','clearing') and (x*37+y*19)%41==0:tag='moss'
                im=frame('ground',tag)
            ground.alpha_composite(im,(x*16,y*16))
    # Feather dirt boundaries in integer pixels, with the same contiguous path interior.
    for y in range(1,H-1):
        for x in range(1,W-1):
            if terrain[y][x]!='path_fill':continue
            g=ImageDraw.Draw(ground)
            for dx,dy in ((0,-1),(1,0),(0,1),(-1,0)):
                if terrain[y+dy][x+dx] not in ('path_fill','deck'):
                    for k in range(16):
                        depth=1+(k//3+x+y)%3
                        if dx:xx=x*16+(15 if dx==1 else 0);g.line((xx,k+y*16,xx-dx*depth,k+y*16),fill='#486653')
                        else:yy=y*16+(15 if dy==1 else 0);g.line((k+x*16,yy,k+x*16,yy-dy*depth),fill='#486653')
    # Break the narrow path tile edges with calm floor, fern and leaf decals at room edges.
    for y in range(2,H-2):
        for x in range(2,W-2):
            h=(x*71+y*127)%101
            edge=terrain[y][x]!='forest' and any(terrain[y+dy][x+dx]=='forest' for dx,dy in ((-1,0),(1,0),(0,-1),(0,1)))
            if edge and h<48:prop('understory',x*16+8,y*16+16,('fern','fern_tall','bramble','moss_rock')[h%4])
            if terrain[y][x]=='forest' and x%3==0 and y%3==0:
                # Avoid projecting a tall crown onto an open approach below its anchor.
                safe=all(terrain[yy][xx]=='forest' for yy in range(max(0,y-5),y+1) for xx in range(max(0,x-2),min(W,x+3)))
                if safe:prop('tall_oak',x*16+8+(h%9)-4,y*16+16,('elder','fungal','lantern')[h%3])
                else:prop('trees',x*16+8,y*16+16,('oak','moss_oak','silver_birch')[h%3])
    # A continuous overhead canopy closes the forest between occasional visible trunks.
    for y in range(1,H,2):
        for x in range(1,W,2):
            if terrain[y][x]=='forest':
                if all(terrain[yy][xx]=='forest' for yy in range(max(0,y-1),min(H,y+1)) for xx in range(max(0,x-1),min(W,x+2))):
                    prop('canopy',x*16+8+(x*7+y*3)%9-4,y*16+16,'crown_'+str((x*3+y)%4),y*16+35)
    prop('hollow_oak',35*16,25*16,'glow')
    prop('woodcutter_lodge',66*16,26*16,'lit')
    prop('root_vault',14*16,19*16)
    prop('lych_gate',42*16,53*16)
    prop('mirror_spring',54*16,10*16,'flow')
    prop('waystone',35*16,34*16,'glow')
    prop('root_chest',14*16,19*16,'closed',19*16-1)
    # Three distinct beacon courts plus a camp and optional story detour.
    for x,y in ((10,26),(61,13),(18,47)):prop('beacon',x*16,y*16,'lit')
    for sheet,x,y,tag in [('canvas_tent',61,31,'idle'),('log_stack',70,29,'idle'),('axe_block',68,31,'idle'),
        ('sawhorse',70,32,'idle'),('supply_cart',73,28,'idle'),('hanging_lantern',60,27,'idle'),('trail_sign',75,30,'idle'),
        ('offering_table',13,43,'idle'),('root_chest',9,44,'open'),('ruin_column',8,41,'idle'),('ruin_column',19,42,'idle'),
        ('fallen_log',57,17,'idle'),('root_arch',21,19,'idle'),('rope_coil',62,32,'idle'),('owl',68,25,'idle'),
        ('squirrel',62,34,'idle'),('hedgehog',17,46,'walk'),('trail_sign',45,50,'idle')]:prop(sheet,x*16,y*16,tag)
    prop('woodcutter',65*16,27*16,'idle')
    for x,y in ((49,26),(50,26),(51,26),(52,26),(53,26),(54,26),(49,33),(50,33),(51,33),(52,33),(53,33),(54,33)):
        prop('construction',x*16+8,y*16,'rail_n')
    for i in range(16):
        theta=i*math.tau/16;x=35*16+round(math.cos(theta)*137);y=30*16+round(math.sin(theta)*89)
        if abs(x-35*16)>27:prop('understory',x,y,'moss_rock')
    for cx,cy in ((28,25),(42,24),(12,44),(19,44),(11,19),(57,15),(37,51)):
        for j in range(5):prop('glowcaps',cx*16+(j*23)%57-28,cy*16+(j*13)%29,'cluster' if j%2 else 'single')
    for cx,cy in ((31,21),(39,21),(10,43),(17,42),(60,24),(68,23)):
        prop('ambient',cx*16,cy*16,'fireflies')
    # Hero is reference scale only and is not included in the new art counts.
    actors=Image.new('RGBA',ground.size)
    hero_source=ROOT/'export/hero.png'
    if hero_source.exists():
        hero=Image.open(hero_source).convert('RGBA').crop((0,0,16,16));actors.alpha_composite(hero,(59*16,29*16))
    def render_objects(n=0):
        layer=Image.new('RGBA',ground.size)
        for o in sorted(objects,key=lambda o:o['sort']):
            im=frame(o['sheet'],o['tag'],n);layer.alpha_composite(im,(o['x']-im.width//2,o['y']-im.height))
        return layer
    obj=render_objects();scene=Image.alpha_composite(Image.alpha_composite(ground,obj),actors)
    ground.save(DEST/'layers/ground.png');obj.save(DEST/'layers/objects.png');actors.save(DEST/'layers/scale-reference.png')
    scene.save(DEST/'zone-scene.png')
    crops={'hollow-oak':(320,168,800,438),'arrival-camp':(800,224,1280,494),
           'root-vault':(0,128,480,398),'lych-gate':(432,640,912,910),'spore-garden':(0,576,480,846)}
    for name,box in crops.items():scene.crop(box).resize((960,540),Image.Resampling.NEAREST).save(DEST/f'{name}.png')
    animation=[]
    for n in range(4):
        rendered=Image.alpha_composite(Image.alpha_composite(ground,render_objects(n)),actors)
        animation.append(rendered.crop(crops['hollow-oak']).resize((960,540),Image.Resampling.NEAREST).convert('RGB'))
    animation[0].save(DEST/'hollow-oak.gif',save_all=True,append_images=animation[1:],duration=600,loop=0,disposal=2)
    layout=dict(width=W,height=H,tile_size=16,purpose='Art assembly sketch, not engine region data',
        terrain=terrain,objects=objects,arrival=start,landmark_approaches=targets,
        proposed_region_size=[176,100],route='Meadow Fallen Oak -> Woods -> Haunted Hollow')
    (DEST/'scene-layout.json').write_text(json.dumps(layout,indent=2)+'\n')
    # Editable layers with a verified Aseprite round-trip.
    lua='local s=Sprite(1280,960,ColorMode.RGB)\n'
    for i,name in enumerate(('ground','objects','scale-reference')):
        lua+=f'local l={"s.layers[1]" if i==0 else "s:newLayer()"};l.name="{name}"\n'
        lua+=f's:newCel(l,1,Image{{fromFile="{(DEST/"layers"/(name+".png")).as_posix()}"}},Point(0,0))\n'
    lua+=f's:saveAs("{(DEST/"whispering-woods.aseprite").as_posix()}")\n'
    lua+=f's:saveCopyAs("{(DEST/"assembly-roundtrip.png").as_posix()}")\ns:close()\n'
    (DEST/'save_scene.lua').write_text(lua)
    run(ASE,'-b','--script',DEST/'save_scene.lua')
    actual=Image.open(DEST/'assembly-roundtrip.png').convert('RGBA')
    assert actual.size==scene.size
    assert all(hi<=1 for lo,hi in ImageChops.difference(actual,scene).getextrema()),'Aseprite assembly mismatch'
    return dict(art_layout_reachable=len(targets),walkable_tiles=len(seen),assembly_roundtrip='within 1 RGB level for alpha rounding')


def catalog(manifest,entries):
    cards=[]
    priority={'landmark':0,'building':1,'boss':2,'enemy':3,'npc':4,'prop':5,'critter':6,'fx':7,'tileset':8}
    for e in sorted(entries,key=lambda e:priority.get(e['kind'],9)):
        label=e['sheet'][3:].replace('_',' ')+' / '+e['tag'].replace('_',' ')
        uri='data:image/png;base64,'+base64.b64encode((DEST/e['png']).read_bytes()).decode()
        cards.append(f'''<article data-search="{html.escape(label+' '+e['kind'])}" data-kind="{e['kind']}"><div class="sprite"><canvas width="{e['w']}" height="{e['h']}" data-image="{uri}" data-frames="{e['frames']}" data-ms="{e['duration_ms']}"></canvas></div><h3>{label}</h3><p>{e['w']} × {e['h']} · {e['frames']}f · {e['anchor']}</p><nav><a href="{e['png']}">PNG</a><a href="{e['source']}">Aseprite</a><a href="{e['aseprite_json']}">JSON</a></nav><code>{e['id']}</code></article>''')
    page='''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Whispering Woods · Asset library</title>
<style>*{box-sizing:border-box}body{margin:0;background:#10262b;color:#c5cfb0;font:15px/1.6 system-ui}header,main{max-width:1400px;margin:auto;padding:36px}header{padding-top:65px}small{color:#83cec5;letter-spacing:.2em}h1{font:clamp(48px,7vw,90px)/1.05 Georgia;margin:20px 0;color:#ecdec0}h2{font:36px Georgia;color:#ecdec0}p{max-width:790px;color:#aec0ae}a{color:#e4b7d1}button,input,select{font:inherit;color:#ecdec0;background:#24433e;border:1px solid #567969;border-radius:4px;padding:11px}button{cursor:pointer}input{flex:1;min-width:120px}nav{display:flex;gap:18px;flex-wrap:wrap}.scene{width:100%;image-rendering:pixelated;border:1px solid #3c655b}.crops{display:grid;grid-template-columns:1fr 1fr;gap:24px}.crops img{width:100%;image-rendering:pixelated}figure{margin:0}figcaption{color:#83cec5;margin:8px 0 20px}.toolbar{position:sticky;top:0;z-index:2;display:flex;gap:12px;background:#10262bf5;padding:16px 0}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:16px}article{background:#1c3736;border:1px solid #355b52;padding:18px;border-radius:5px}article[hidden]{display:none}.sprite{height:208px;display:flex;align-items:center;justify-content:center;background:repeating-conic-gradient(#29483f 0% 25%,#304e45 0% 50%) 0 0/16px 16px}canvas{image-rendering:pixelated}article h3{text-transform:capitalize;font-size:17px;margin:14px 0 5px}article p{font-size:12px}code{display:block;font-size:10px;color:#8ca99a;overflow-wrap:anywhere;margin-top:12px}.note{border-left:2px solid #c98ee6;padding:8px 20px}.stats{color:#83cec5;font-family:monospace}footer{padding:50px 0;color:#8ca99a}@media(max-width:700px){header,main{padding:20px}.crops{grid-template-columns:1fr}.toolbar{flex-wrap:wrap}h1{font-size:52px}}</style>
<header><small>THE LUMENWILD / WESTERN ROUTE / TIER 02</small><h1>The woods keep<br>a little light.</h1><p>Beyond the Fallen Oak, the path slips beneath tall teal crowns. A woodcutter’s lantern still burns. Pink mushrooms gather at the roots of something much older than the village.</p><p class="stats">STATS</p><nav><a href="manifest.json">Placement manifest</a><a href="whispering-woods.aseprite">Layered scene</a><a href="contact-landmarks.png">Landmarks</a><a href="contact-objects.png">Objects</a><a href="contact-terrain.png">Terrain</a></nav></header>
<main><img class="scene" src="zone-scene.png" alt="Whispering Woods assembled from the production pixel assets"><p class="note">Composed art study: six connected landmark clearings, three beacon approaches and an eastern arrival. This is an asset delivery and layout study; region travel, collision and combat are not implemented here.</p><h2>Places worth remembering</h2><div class="crops"><figure><img src="hollow-oak.png" alt="Giant teal Hollow Oak with lanterns and pink mushrooms"><figcaption>The Hollow Oak · warm light under ancient roots</figcaption></figure><figure><img src="arrival-camp.png" alt="Woodcutter lodge and broad wooden crossing"><figcaption>Lanternrest · a safe arrival and timber camp</figcaption></figure><figure><img src="root-vault.png" alt="Root vault beneath mossy arch"><figcaption>The Root Archive · three beacons reveal its treasure</figcaption></figure><figure><img src="lych-gate.png" alt="Slate roof held between two old trees"><figcaption>The Lych Gate · onward to Haunted Hollow</figcaption></figure></div><h2>The asset library</h2><div class="toolbar"><input id="search" aria-label="Search assets" placeholder="Search trees, fungi, bridges…"><select id="kind" aria-label="Asset family"><option value="">All families</option><option>landmark</option><option>building</option><option>prop</option><option>tileset</option><option>critter</option><option>fx</option></select><button id="motion">Pause animation</button></div><p id="count" aria-live="polite"></p><div class="grid">CARDS</div><footer>16px terrain grid. Native pixel art through the project’s Lua/Aseprite pipeline. Transparent, untrimmed strips. Environment colors extend the established meadow ramps into teal; actors retain the original palette. Large trees and architecture use the established landmark exception.</footer></main>
<script>let paused=matchMedia('(prefers-reduced-motion: reduce)').matches;const btn=document.querySelector('#motion');function label(){btn.textContent=paused?'Play animation':'Pause animation'}label();btn.onclick=()=>{paused=!paused;label()};const cards=[...document.querySelectorAll('article')];function filter(){const q=document.querySelector('#search').value.toLowerCase(),k=document.querySelector('#kind').value;cards.forEach(c=>c.hidden=!c.dataset.search.includes(q)||(k&&k!==c.dataset.kind));document.querySelector('#count').textContent=cards.filter(c=>!c.hidden).length+' entries shown'}document.querySelector('#search').oninput=filter;document.querySelector('#kind').onchange=filter;filter();const sprites=[...document.querySelectorAll('canvas')].map(c=>{const i=new Image;i.src=c.dataset.image;const s=Math.max(1,Math.min(6,Math.floor(220/c.width),Math.floor(196/c.height)));c.style.width=c.width*s+'px';c.style.height=c.height*s+'px';return {c,i,g:c.getContext('2d')}});function draw(t){for(const {c,i,g} of sprites){if(c.closest('article').hidden||!i.complete||!i.naturalWidth)continue;const f=paused?0:Math.floor(t/+c.dataset.ms)%+c.dataset.frames;g.clearRect(0,0,c.width,c.height);g.drawImage(i,f*c.width,0,c.width,c.height,0,0,c.width,c.height)}requestAnimationFrame(draw)}requestAnimationFrame(draw);</script></html>'''
    page=page.replace('STATS',f"{manifest['sheets']} sheets / {manifest['entries']} named entries / {manifest['frames']} frames").replace('CARDS','\n'.join(cards))
    page=page.replace('<option>critter</option>', '<option>boss</option><option>enemy</option><option>npc</option><option>critter</option>')
    page=page.replace('<a href="manifest.json">Placement manifest</a>', '<a href="whispering-woods-pack.zip">Download pack</a><a href="README.md">Art direction &amp; placement</a><a href="manifest.json">Placement manifest</a>')
    (DEST/'index.html').write_text(page,encoding='utf-8')


def main():
    manifest,entries,images=build()
    contacts(entries,images)
    checks=compose(images)
    catalog(manifest,entries)
    checks.update(sheets=manifest['sheets'],entries=manifest['entries'],frames=manifest['frames'],
        dimensions_tags_durations='pass',all_frames_nonempty=True,animated_entries_change=True)
    (DEST/'validation.json').write_text(json.dumps(checks,indent=2)+'\n')
    readme=Path(__file__).resolve().parent/'WHISPERING-WOODS.md'
    if readme.exists():(DEST/'README.md').write_text(readme.read_text(encoding='utf-8'),encoding='utf-8')
    # The zip contains editable sources as well as the portable exported assets/catalog.
    with zipfile.ZipFile(DEST/'whispering-woods-pack.zip','w',zipfile.ZIP_DEFLATED) as z:
        for p in sorted(DEST.rglob('*')):
            if p.is_file() and p.suffix not in ('.zip','.lua'):
                z.write(p,p.relative_to(DEST).as_posix())
        for p in (ROOT/'art/99_whispering_woods.lua',Path(__file__),ROOT/'art/world/pixel_brush.lua'):
            z.write(p,'authoring/'+p.name)
    with zipfile.ZipFile(DEST/'whispering-woods-pack.zip') as z:
        assert z.testzip() is None
    print(json.dumps(checks,indent=2))


if __name__=='__main__':main()
