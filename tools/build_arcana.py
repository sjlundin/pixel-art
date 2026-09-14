"""Build the optional Arcana sprites and a review catalog; never edits game code/maps.

Run: python tools/build_arcana.py [--catalog-only]
Uses the standard Lua pipeline and only exports arc_* sheets. ASEPRITE overrides the binary.
"""
import argparse
import html
import json
import os
from pathlib import Path
import subprocess

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / 'export/arcana'
ASE = os.environ.get('ASEPRITE', 'C:/dev/aseprite/build/bin/aseprite.exe')
SOURCES = '61_arcana_fx.lua,82_arcana_ui.lua,99_arcana_world.lua'
GROUPS = {
    'Spellcraft': ['rune_circle', 'frost_bloom', 'ember_burst', 'leaf_blessing', 'comet', 'crescent', 'spell_glint'],
    'Enchanted places': ['rune_lantern', 'crystal_cluster', 'floating_tome', 'scrying_well', 'mooncap_cluster', 'sealed_scroll'],
    'Menus & dialogue': ['ui_panel', 'ui_spells', 'ui_slot', 'ui_dialogue', 'ui_markers'],
}
LABELS = {
    'rune_circle': 'Orbiting rune seal', 'frost_bloom': 'Frost bloom', 'ember_burst': 'Ember burst',
    'leaf_blessing': 'Leaf blessing', 'comet': 'Cyan comet', 'crescent': 'Moon crescent',
    'spell_glint': 'Ambient spell glints', 'rune_lantern': 'Rune lantern', 'crystal_cluster': 'Lumen crystals',
    'floating_tome': 'Floating grimoire', 'scrying_well': 'Scrying well', 'mooncap_cluster': 'Mooncaps',
    'sealed_scroll': 'Sealed scroll', 'ui_panel': 'Nine-slice panels', 'ui_spells': 'Spell & service icons',
    'ui_slot': 'Loadout slots', 'ui_dialogue': 'Dialogue bubbles', 'ui_markers': 'Conversation markers',
}


def run(*args):
    subprocess.run([str(a) for a in args], cwd=ROOT, check=True)


def build():
    run(ASE, '-b', '--script-param', f'only={SOURCES}', '--script', ROOT / 'tools/build.lua')
    for group in GROUPS.values():
        for short in group:
            name = 'arc_' + short
            run(ASE, '-b', ROOT / f'aseprite/{name}.aseprite', '--sheet-type', 'horizontal',
                '--sheet', ROOT / f'export/{name}.png', '--data', ROOT / f'export/{name}.json',
                '--list-tags', '--format', 'json-array')
            path = ROOT / f'export/{name}.json'
            path.write_bytes(path.read_bytes().replace(b'\r\n', b'\n'))
    names = ','.join('arc_' + name for group in GROUPS.values() for name in group)
    run(ASE, '-b', '--script-param', 'scale=6', '--script-param', f'only={names}',
        '--script-param', f'out={DEST.as_posix()}/all-frames-6x.png', '--script', ROOT / 'tools/preview.lua')


def frame(entry, tag=None, offset=0):
    anim = next((a for a in entry['anims'] if a['name'] == tag), entry['anims'][0])
    i = anim['from'] + offset % (anim['to'] - anim['from'] + 1)
    w, h = entry['w'], entry['h']
    with Image.open(ROOT / f"export/{entry['name']}.png") as image:
        return image.convert('RGBA').crop((i*w, 0, (i+1)*w, h))


def nine_slice(sprite, width, height):
    output = Image.new('RGBA', (width, height))
    source = [0, 4, 20, 24]
    for row, (y, h) in enumerate([(0, 4), (4, height-8), (height-4, 4)]):
        for col, (x, w) in enumerate([(0, 4), (4, width-8), (width-4, 4)]):
            tile = sprite.crop((source[col], source[row], source[col+1], source[row+1]))
            output.alpha_composite(tile.resize((w, h), Image.Resampling.NEAREST), (x, y))
    return output


def compose(entries):
    # Presentation labels are external to the sprites. No text is baked into game assets.
    font = ImageFont.load_default(size=18)
    small = ImageFont.load_default(size=13)
    title = ImageFont.load_default(size=36)
    board = Image.new('RGBA', (1200, 1110), '#181425')
    d = ImageDraw.Draw(board)
    d.text((40, 30), 'ARCANA / MEADOW SURVIVORS', font=title, fill='#fee761')
    d.text((40, 82), '18 native sprite sheets  /  fixed palette  /  art only', font=font, fill='#c0cbdc')
    y = 132
    for group, names in GROUPS.items():
        d.text((40, y), group.upper(), font=font, fill='#2ce8f5')
        y += 36
        for i, name in enumerate(names):
            x, cy = 40+(i % 6)*190, y+(i//6)*170
            d.rounded_rectangle((x, cy, x+174, cy+151), radius=8, fill='#263447')
            entry = entries['arc_' + name]
            preview = frame(entry)
            if entry['w'] == 32 and entry['kind'] == 'fx':
                preview = frame(entry, offset=1)
            preview = preview.resize((entry['w']*3, entry['h']*3), Image.Resampling.NEAREST)
            board.alpha_composite(preview, (x+(174-preview.width)//2, cy+12+(96-preview.height)//2))
            d.text((x+10, cy+113), LABELS[name], font=small, fill='#ffffff')
            d.text((x+10, cy+132), f"{entry['w']} x {entry['h']} / {entry['frames']} frames", font=small, fill='#8b9bb4')
        y += ((len(names)+5)//6)*170 + 22
    d.text((40, 1065), 'Editable Aseprite + transparent PNG strips + animation tags. No gameplay integration.',
           font=small, fill='#c0cbdc')
    board.convert('RGB').save(DEST / 'overview.png')

    # A small, authored staging vignette. This is a review board, not an exported region.
    stage = Image.new('RGBA', (320, 180), '#265c42')
    sd = ImageDraw.Draw(stage)
    sd.rectangle((0, 113, 319, 179), fill='#3e8948')
    for x, y in [(18, 122), (46, 158), (280, 121), (295, 167), (136, 170), (237, 159)]:
        sd.line((x, y, x+3, y), fill='#63c74d')
    stage.alpha_composite(frame(entries['arc_scrying_well']), (141, 82))
    for name, x, y in [('rune_lantern', 99, 103), ('rune_lantern', 202, 103),
                       ('mooncap_cluster', 53, 120), ('mooncap_cluster', 253, 127),
                       ('crystal_cluster', 216, 132), ('floating_tome', 78, 136)]:
        stage.alpha_composite(frame(entries['arc_'+name]), (x, y))
    stage.alpha_composite(frame(entries['arc_rune_circle']), (143, 123))
    stage.alpha_composite(frame(entries['arc_spell_glint']), (177, 111))
    panel = frame(entries['arc_ui_panel'])
    stage.alpha_composite(nine_slice(panel, 288, 64), (16, 12))
    # Use Pillow's native bitmap font at native scale for the illustrative dialog copy.
    bitmap = ImageFont.load_default_imagefont()
    sd.text((28, 22), 'THE SCRYING GARDEN', font=bitmap, fill='#fee761')
    sd.text((28, 38), 'A little light sleeps in every leaf.', font=bitmap, fill='#ffffff')
    sd.text((28, 53), 'Listen to the spring.', font=bitmap, fill='#c0cbdc')
    stage.alpha_composite(frame(entries['arc_ui_markers'], 'next'), (282, 55))
    stage.resize((1280, 720), Image.Resampling.NEAREST).convert('RGB').save(DEST / 'dialogue-study.png')


def catalog(entries):
    cards = []
    for group, names in GROUPS.items():
        cards.append(f'<h2>{html.escape(group)}</h2><div class="grid">')
        for name in names:
            entry = entries['arc_' + name]
            options = ''.join(f'<option>{a["name"]}</option>' for a in entry['anims'])
            cards.append(f'''<article data-name="arc_{name}"><div class="art"><canvas width="192" height="144"
                aria-label="{LABELS[name]} animated preview"></canvas></div><h3>{LABELS[name]}</h3>
                <p>{entry['w']} × {entry['h']} · {entry['frames']} frames</p>
                <label>Animation <select>{options}</select></label><nav>
                <a href="../arc_{name}.png">PNG</a><a href="../arc_{name}.json">JSON</a>
                <a href="../../aseprite/arc_{name}.aseprite">Aseprite</a></nav></article>''')
        cards.append('</div>')
    page = '''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>Arcana · Meadow Survivors</title><style>
*{box-sizing:border-box}body{margin:0;background:#181425;color:#fff;font:16px/1.5 system-ui,sans-serif}
main{max-width:1240px;margin:auto;padding:48px 32px}header{max-width:850px}h1{font-size:56px;line-height:1.1;margin:16px 0;color:#fee761}
.eyebrow{color:#2ce8f5;letter-spacing:.2em}p{color:#c0cbdc}h2{margin-top:48px;color:#2ce8f5}h3{margin:12px 0 4px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:18px}article{background:#263447;border:1px solid #3a4466;border-radius:10px;padding:16px}
.art{display:flex;justify-content:center;border-radius:6px;background:repeating-conic-gradient(#304052 0% 25%,#2b394b 0% 50%) 0/16px 16px}
canvas{image-rendering:pixelated;width:192px;height:144px}article p{font-size:13px;margin:0 0 12px}label{font-size:13px}
select,button{background:#181425;color:#fee761;border:1px solid #5a6988;border-radius:4px;padding:8px;font:inherit}
button{cursor:pointer}nav{display:flex;gap:16px;margin-top:16px}a{color:#2ce8f5}button:focus-visible,select:focus-visible,a:focus-visible{outline:2px solid #fee761;outline-offset:4px}
.controls{display:flex;gap:20px;align-items:center;flex-wrap:wrap;margin:28px 0}.study{width:100%;height:auto;image-rendering:pixelated;border-radius:8px}
footer{margin-top:50px;border-top:1px solid #3a4466;padding:24px 0;color:#8b9bb4}@media(max-width:600px){main{padding:28px 18px}h1{font-size:40px}}
</style><main><header><div class="eyebrow">MEADOW SURVIVORS / ASSET LIBRARY 01</div><h1>A little everyday magic.</h1>
<p>Arcana brings luminous spellcraft, enchanted garden objects, and crisp menu and dialogue pieces to the existing palette.
18 sheets, authored at native resolution. These assets are available for later placement; gameplay and maps are unchanged.</p></header>
<div class="controls"><button id="play" aria-pressed="true">Pause animation</button><label>Preview ground <select id="ground">
<option value="checker">Checkerboard</option><option value="#3e8948">Meadow</option><option value="#181425">Night</option></select></label>
<a href="all-frames-6x.png">Every frame at 6×</a><a href="overview.png">Contact sheet</a></div>
<img class="study" src="dialogue-study.png" alt="Illustrative dialogue panel above a small enchanted garden with a scrying well, floating tome, runes and crystals">
<!--CARDS--><footer>Transparent PNG strips · Editable Aseprite · JSON tags · Fixed Endesga palette<br>
Panels use a 4px nine-slice border. Effects have no shadows. Projectiles face right. Burst tags play once.<br>
Rebuild: <code>python tools/build_arcana.py</code></footer></main><script>
const assets=/*DATA*/, items=[], reduced=matchMedia('(prefers-reduced-motion: reduce)');
let playing=!reduced.matches, clock=0, last=performance.now();
const play=document.querySelector('#play');
function button(){play.textContent=playing?'Pause animation':'Play animation';play.setAttribute('aria-pressed',String(playing));}
button();play.onclick=()=>{playing=!playing;button();};
reduced.addEventListener('change',e=>{if(e.matches){playing=false;button();}});
document.querySelector('#ground').onchange=e=>document.querySelectorAll('.art').forEach(a=>a.style.background=e.target.value==='checker'?'':e.target.value);
for(const card of document.querySelectorAll('article')){
 const data=assets[card.dataset.name], img=new Image(); img.src='../'+data.name+'.png';
 items.push({data,img,canvas:card.querySelector('canvas'),select:card.querySelector('select')});
}
function draw(now){
 if(playing)clock+=Math.min(now-last,100);last=now;
 for(const {data,img,canvas,select} of items){
  if(!img.complete||!img.naturalWidth)continue;
  const a=data.anims.find(a=>a.name===select.value),count=a.to-a.from+1;
  const cycle=clock%(count*a.dur+(a.loop?0:600));
  const frame=a.from+Math.min(count-1,Math.floor(cycle/a.dur));
  const ctx=canvas.getContext('2d'),scale=Math.min(4,Math.floor(128/Math.max(data.w,data.h)));
  ctx.imageSmoothingEnabled=false;ctx.clearRect(0,0,192,144);
  ctx.drawImage(img,frame*data.w,0,data.w,data.h,(192-data.w*scale)/2,(144-data.h*scale)/2,data.w*scale,data.h*scale);
 }
 requestAnimationFrame(draw);
}requestAnimationFrame(draw);
</script></html>'''
    page = page.replace('<!--CARDS-->', '\n'.join(cards)).replace('/*DATA*/', json.dumps(entries))
    (DEST / 'index.html').write_text(page, encoding='utf-8')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--catalog-only', action='store_true', help='Use already exported sprites')
    args = parser.parse_args()
    DEST.mkdir(parents=True, exist_ok=True)
    if not args.catalog_only:
        build()
    manifest = json.loads((ROOT / 'export/manifest.json').read_text(encoding='utf-8'))
    wanted = {'arc_'+name for group in GROUPS.values() for name in group}
    entries = {e['name']: e for e in manifest if e['name'] in wanted}
    if set(entries) != wanted:
        raise ValueError(f'Missing sprites: {wanted-set(entries)}')
    for entry in entries.values():
        with Image.open(ROOT / f"export/{entry['name']}.png") as image:
            if image.size != (entry['w']*entry['frames'], entry['h']):
                raise ValueError(f"Sheet dimensions disagree with manifest: {entry['name']}")
    compose(entries)
    catalog(entries)
    print(f"Arcana: {len(entries)} sheets / {sum(e['frames'] for e in entries.values())} frames")
    print(DEST / 'index.html')


if __name__ == '__main__':
    main()
