"""Build Pip v2 in isolation, plus a side-by-side image and walk animation."""
from pathlib import Path
import argparse, json, os, subprocess
import build_demo

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'art/prototypes/pip-refinement'
FRAMES=15


def build_preview(use_built_game=False):
    check=ROOT/'scratch/pip-refinement';check.mkdir(parents=True,exist_ok=True)
    game=(ROOT/'demo/index.html').read_text(encoding='utf-8') if use_built_game else build_demo.build_html()
    assert 'window.__ASSETS=' in game and 'window.__REGIONS=' in game, 'A built game is required'
    review='<script src="../../demo/pip-review-memory.js"></script>\n'+game
    (check/'game.html').write_text(review,encoding='utf-8')
    (check/'preview-source.json').write_text(json.dumps({'source':'demo/index.html' if use_built_game else 'current source and exported assets','savedBuild':use_built_game})+'\n')


def main(use_built_game=False):
    from PIL import Image, ImageDraw, ImageFont, ImageChops
    from pip_refinement_art import draw, LAYERS, ANIMS
    from build_character_density import PAL
    OUT.mkdir(parents=True,exist_ok=True);(OUT/'layers').mkdir(exist_ok=True)
    frames=[draw(i) for i in range(FRAMES)]
    sheet=Image.new('RGBA',(48*FRAMES,48))
    for layer in LAYERS:
        strip=Image.new('RGBA',sheet.size)
        for i,frame in enumerate(frames):strip.alpha_composite(frame[layer],(i*48,0))
        strip.save(OUT/'layers'/f'pip-{layer}.png');sheet.alpha_composite(strip)
    allowed={tuple(bytes.fromhex(v)) for v in PAL.values()}
    assert all(a in (0,255) and (a==0 or (r,g,b) in allowed) for r,g,b,a in sheet.get_flattened_data())
    for i in range(FRAMES):
        box=sheet.crop((48*i,0,48*(i+1),48)).getbbox()
        assert box and min(box[:2])>=1 and max(box[2:])<=47, (i,box)
    assert len({sheet.crop((48*i,0,48*(i+1),48)).tobytes() for i in range(4,12)})==8
    sheet.save(OUT/'pip-48-v2.png')
    meta={'name':'pip','w':48,'h':48,'logicalWidth':24,'logicalHeight':24,
          'layers':LAYERS,'anims':ANIMS}
    (OUT/'manifest.json').write_text(json.dumps(meta,indent=2)+'\n')
    # The Lua source remains reviewable; Aseprite paths are supplied per build.
    exe=os.environ.get('ASEPRITE','C:/dev/aseprite/build/bin/aseprite.exe')
    subprocess.run([exe,'-b','--script-param',f'root={OUT.as_posix()}',
                    '--script',str(ROOT/'tools/import_pip_refinement.lua')],check=True)
    check=ROOT/'scratch/pip-refinement';check.mkdir(parents=True,exist_ok=True)
    subprocess.run([exe,'-b',str(OUT/'pip-48-v2.aseprite'),'--sheet-type','horizontal',
                    '--sheet',str(check/'roundtrip.png'),'--data',str(check/'roundtrip.json'),
                    '--format','json-array','--list-tags'],check=True)
    restored=Image.open(check/'roundtrip.png').convert('RGBA')
    assert restored.size==sheet.size and ImageChops.difference(sheet,restored).getbbox(alpha_only=False) is None
    tags=json.loads((check/'roundtrip.json').read_text())['meta']['frameTags']
    assert [(a['name'],a['from'],a['to']) for a in tags]==[(a['name'],a['frames'][0],a['frames'][-1]) for a in ANIMS]
    try:font=ImageFont.truetype('C:/Windows/Fonts/consola.ttf',19)
    except OSError:font=ImageFont.load_default()
    old=Image.open(ROOT/'export/garden_pip.png').convert('RGBA').crop((0,0,24,24))
    first=Image.open(ROOT/'art/prototypes/character-density/pip-48.png').crop((0,0,48,48))
    now=sheet.crop((0,0,48,48))
    preview=Image.new('RGB',(960,474),'#17202b');p=ImageDraw.Draw(preview)
    p.text((32,25),'PIP / SHAPE AND MOTION / SAME DISPLAY SIZE',font=font,fill='#fee761')
    for i,(im,label) in enumerate([(old,'Original / 24 px'),(first,'First study / 48 px'),(now,'Refined / 48 px')]):
        im=im.resize((240,240),Image.Resampling.NEAREST)
        preview.paste(im,(42+i*306,102),im)
        p.text((42+i*306,370),label,font=font,fill='#fee761' if i==2 else '#8b9bb4')
    p.text((32,432),'Softer cap / turned face / weighted stance / 8-frame walk',font=font,fill='#c0cbdc')
    preview.save(OUT/'comparison.png')
    walk=[]
    for i in range(4,12):
        im=sheet.crop((i*48,0,(i+1)*48,48)).resize((288,288),Image.Resampling.NEAREST)
        bg=Image.new('RGB',(336,328),'#17202b');bg.paste(im,(24,16),im);walk.append(bg)
    walk[0].save(OUT/'walk.gif',save_all=True,append_images=walk[1:],duration=85,loop=0,disposal=2)
    # A private review copy of the unchanged current game; no production source
    # substitution. The memory shim executes before its bundled asset/game code.
    build_preview(use_built_game)
    print('Built Pip v2: 48px, 15 frames, 8 layers; palette, margins, unique walk frames and Aseprite roundtrip PASS.')


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--production',action='store_true',help='Also rebuild and export the approved production Pip sheet')
    parser.add_argument('--preview-only',action='store_true',help='Rebundle the private game preview without rebuilding art')
    parser.add_argument('--use-built-game',action='store_true',help='Explicitly use demo/index.html as the game snapshot during concurrent asset rebuilds')
    args=parser.parse_args()
    if args.preview_only:build_preview(args.use_built_game)
    else:main(args.use_built_game)
    if args.production:
        exe=os.environ.get('ASEPRITE','C:/dev/aseprite/build/bin/aseprite.exe')
        subprocess.run([exe,'-b','--script-param','only=13_pip_refined.lua',
                        '--script',str(ROOT/'tools/build.lua')],check=True)
        subprocess.run([exe,'-b',str(ROOT/'aseprite/pip_refined.aseprite'),'--sheet-type','horizontal',
                        '--sheet',str(ROOT/'export/pip_refined.png'),'--data',str(ROOT/'export/pip_refined.json'),
                        '--list-tags','--format','json-array'],check=True)
        metadata=ROOT/'export/pip_refined.json'
        metadata.write_bytes(metadata.read_bytes().replace(b'\r\n',b'\n'))
        build_demo.main([])
        build_preview(args.use_built_game)
        print('Production Pip rebuilt and bundled.')
