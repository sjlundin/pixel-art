"""Author the 48px hero studies; optionally export production Fern and Violet.

Integer pixel shapes, fixed production palette, layered Aseprite sources.
Run: python tools/build_character_density.py
"""
from pathlib import Path
import argparse, json, os
import subprocess
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'art/prototypes/character-density'
PAL = dict(zip(
    'KkELwWRrpOoYGghcBbPv uNntSsD'.replace(' ', ''),
    ['181425','3a4466','5a6988','8b9bb4','c0cbdc','ffffff',
     'e43b44','a22633','f6757a','f77622','feae34','fee761',
     '63c74d','3e8948','265c42','2ce8f5','0099db','124e89',
     'b55088','68386c','c98ee6','b86f50','743f39','e4a672',
     'f5cba0','d9a066','5e3a4c']))
COL = {k: '#' + v for k, v in PAL.items()}
NAMES = ['pip', 'fern', 'violet']
LAYERS = ['cloak', 'body', 'head', 'equipment']


class Pixels:
    def __init__(self):
        self.im = Image.new('RGBA', (48, 48))
        self.d = ImageDraw.Draw(self.im)

    def poly(self, pts, c, edge=None):
        self.d.polygon(pts, fill=COL[c], outline=COL[edge] if edge else None)

    def rect(self, box, c):
        self.d.rectangle(box, fill=COL[c])

    def line(self, pts, c, width=1):
        self.d.line(pts, fill=COL[c], width=width)

    def oval(self, box, c, edge=None):
        self.d.ellipse(box, fill=COL[c], outline=COL[edge] if edge else None)


def star(p, x, y):
    p.poly([(x,y-4),(x+1,y-1),(x+4,y-1),(x+2,y+1),(x+3,y+4),
            (x,y+2),(x-3,y+4),(x-2,y+1),(x-4,y-1),(x-1,y-1)], 'o')
    p.line([(x,y-2),(x,y+1),(x-2,y+2)], 'Y')
    p.rect((x,y-1,x,y), 'W')


def actor(who, frame):
    layers = {name: Pixels() for name in LAYERS}
    back, body, head, gear = (layers[n] for n in LAYERS)
    step = {2:-1, 4:1}.get(frame, 0)
    bob = 1 if frame in (3, 5) else 0
    blink, hurt = frame == 1, frame == 6
    # Legs remain independent of torso/head, planted on the same baseline.
    for x, shift in [(18, step), (28, -step)]:
        body.poly([(x,36),(x+6,36),(x+5+shift,43),(x+shift,43)], 'k', 'K')
        body.poly([(x-1+shift,41),(x+5+shift,41),(x+5+shift,44),
                   (x+7+shift,45),(x+7+shift,46),(x-2+shift,46),
                   (x-2+shift,44)], 'n', 'K')
        body.rect((x+shift,42,x+4+shift,43), 'N')
        body.line([(x+shift,44),(x+3+shift,44)], 't')
        body.line([(x-1+shift,46),(x+6+shift,46)], 'K')

    if who == 'pip':
        back.poly([(20,26),(15,27),(10,30+step),(3,28+step),(6,32+step),
                   (3,35+step),(12,34),(20,30)], 'r', 'K')
        back.line([(5,30+step),(11,32+step),(17,28)], 'R')
        body.poly([(18,27),(29,26),(34,30),(32,36),(34,40),(26,39),
                   (24,37),(21,40),(15,40),(17,33)], 'R', 'K')
        body.poly([(28,29),(31,31),(29,35),(32,39),(27,38),(25,35)], 'r')
        body.line([(19,29),(18,34),(20,34)], 'p')
        body.rect((17,35,31,37), 'n')
        body.rect((23,35,27,38), 'o'); body.rect((24,36,26,37), 'K')
        body.poly([(16,28),(19,30),(17,34),(14,35),(12,32)], 'w', 'K')
        body.line([(14,29),(16,30)], 'W')
        body.poly([(13,33),(17,34),(16,38),(12,38),(11,36)], 'n', 'K')
        body.rect((13,34,15,35), 'N')
        body.poly([(31,28),(34,29),(36,33),(33,35),(30,32)], 'S', 'K')
        body.line([(32,29),(33,31)], 'w')
        body.poly([(33,33),(37,33),(38,36),(35,38),(32,36)], 'n', 'K')
        body.rect((34,34,36,35), 'N')
    elif who == 'fern':
        # Wayfinder's broad hood/poncho and back-mounted bow.
        back.poly([(15,24),(31,24),(36,32+step),(33,40),(27,38),
                   (22,40),(15,37),(11,38),(13,30)], 'h', 'K')
        back.line([(12,14),(9,17),(8,23),(9,29),(12,33)], 'K', 3)
        back.line([(12,14),(10,18),(9,23),(10,29),(12,33)], 'N')
        back.line([(12,15),(12,32)], 't')
        body.poly([(17,27),(31,27),(35,35),(33,37),(29,35),(26,39),
                   (23,36),(20,39),(17,36),(13,37),(14,32)], 'g', 'K')
        body.poly([(27,28),(31,29),(33,35),(29,34),(27,37)], 'h')
        body.line([(17,29),(16,32),(15,34)], 'G')
        body.poly([(17,28),(19,28),(26,36),(24,37)], 't', 'n')
        body.poly([(13,35),(19,34),(21,39),(15,41),(12,39)], 'n', 'K')
        body.poly([(13,35),(18,35),(19,37),(14,38)], 'N')
        body.rect((16,36,17,37), 'o')
        body.rect((23,29,27,30), 'n'); body.line([(24,29),(26,29)], 't')
        body.rect((23,32,27,33), 'n'); body.line([(24,32),(26,32)], 't')
    else:
        back.poly([(16,25),(32,25),(35,30),(36,37+step),(31,41),
                   (28,36),(21,38),(15,40),(11,36-step),(13,30)], 'v', 'K')
        back.poly([(15,27),(19,29),(16,35),(15,38),(12,35)], 'P')
        back.line([(32,29),(34,35),(32,38)], 'D')
        body.poly([(19,27),(29,27),(32,33),(30,35),(33,40),(26,40),
                   (24,37),(22,40),(16,40),(18,34)], 'v', 'K')
        body.poly([(20,30),(24,30),(23,36),(21,38),(18,38)], 'P')
        body.line([(27,32),(28,37),(30,38)], 'P')
        body.rect((18,33,31,35), 'n')
        body.rect((24,33,27,35), 'o'); body.rect((25,34,26,34), 'K')
        body.poly([(17,28),(20,29),(17,33),(13,32),(13,30)], 'v', 'K')
        body.poly([(13,31),(16,32),(15,34),(12,34),(11,32)], 'S', 'K')
        body.poly([(29,28),(32,28),(35,31),(34,34),(30,32)], 'v', 'K')
        body.line([(31,29),(33,31)], 'P')
        body.poly([(34,30),(37,30),(38,32),(37,34),(34,33)], 'S', 'K')

    # Shaped hair, ear, cheeks and large eyes. Face points slightly right.
    y = bob
    hair, hairlight, hairshadow = ('O','o','n') if who == 'pip' else ('N','t','n') if who == 'fern' else ('w','W','u')
    head.poly([(15,12+y),(22,10+y),(29,11+y),(33,15+y),(34,21+y),
               (32,25+y),(29,27+y),(18,26+y),(14,23+y),(13,17+y)], hairshadow, 'K')
    head.poly([(16,13+y),(24,11+y),(30,13+y),(32,17+y),(30,22+y),
               (16,22+y),(14,18+y)], hair)
    head.oval((16,15+y,33,27+y), 'S', 'K')
    head.poly([(30,17+y),(32,17+y),(33,22+y),(30,25+y),(25,26+y),
               (30,26+y),(33,24+y),(33,18+y)], 's')
    head.oval((14,19+y,18,23+y), 'S', 'K'); head.rect((16,20+y,17,21+y), 's')
    head.poly([(16,14+y),(23,12+y),(30,13+y),(33,16+y),(29,16+y),
               (29,19+y),(27,17+y),(25,18+y),(25,15+y),(22,19+y),
               (22,16+y),(19,20+y),(18,23+y),(16,22+y)], hair)
    head.line([(18,14+y),(22,13+y),(26,13+y)], hairlight)
    for x in (22,29):
        if hurt:
            head.line([(x-1,20+y),(x+1,22+y)], 'K')
            head.line([(x+1,20+y),(x-1,22+y)], 'K')
        elif blink:
            head.line([(x-1,22+y),(x+1,22+y)], 'K')
        else:
            head.rect((x-1,20+y,x+1,23+y), 'K')
            head.rect((x,20+y,x+1,21+y), 'W')
            head.rect((x+1,23+y,x+1,23+y), 'n')
    head.rect((19,24+y,20,24+y), 'p'); head.rect((31,24+y,32,24+y), 'p')
    head.line([(25,25+y),(27,25+y),(28,24+y)], 'n')
    if frame == 7: head.rect((25,25+y,27,26+y), 'n')

    if who == 'pip':
        head.poly([(11,16+y),(7,15+y),(9,11+y),(12,8+y),(19,5+y),
                   (28,5+y),(32,7+y),(33,12+y),(30,15+y),(18,15+y),
                   (15,18+y)], 'B', 'K')
        head.poly([(8,13+y),(13,11+y),(17,8+y),(16,13+y),(12,16+y)], 'b')
        head.line([(14,8+y),(20,6+y),(27,6+y)], 'c')
        head.poly([(16,13+y),(30,12+y),(35,13+y),(35,15+y),(27,16+y),
                   (17,16+y)], 'b', 'K')
        head.line([(18,13+y),(28,13+y),(33,14+y)], 'B')
        star(head,27,10+y)
        gear.poly([(17,26+y),(22,27+y),(30,26+y),(31,28+y),(26,30+y),
                   (19,29+y),(16,28+y)], 'R', 'K')
        gear.line([(18,27+y),(24,28+y),(29,27+y)], 'p')
        # A small sheathed sword, kept clear of the runtime attack weapon.
        gear.line([(35,37),(40,43)], 'K', 4)
        gear.line([(35,37),(40,43)], 'b', 2)
        gear.line([(33,36),(37,34)], 'o', 2)
        gear.line([(34,35),(32,32)], 'n', 2)
    elif who == 'fern':
        head.poly([(13,25+y),(10,20+y),(11,11+y),(15,8+y),(15,5+y),
                   (23,7+y),(30,7+y),(34,11+y),(35,20+y),(33,25+y),
                   (31,26+y),(33,20+y),(31,14+y),(27,12+y),(21,14+y),
                   (17,18+y),(17,25+y)], 'g', 'K')
        head.poly([(11,17+y),(12,11+y),(16,9+y),(16,7+y),(22,8+y),
                   (19,11+y),(16,15+y),(14,22+y)], 'h')
        head.line([(17,8+y),(22,9+y),(29,9+y),(32,12+y)], 'G')
        head.line([(16,25+y),(15,20+y),(18,15+y),(25,11+y)], 'h')
        gear.poly([(25,34),(29,33),(33,34),(38,32),(38,39),(33,41),(28,39),
                   (25,40)], 'n', 'K')
        gear.poly([(26,34),(29,34),(33,35),(37,33),(37,38),(33,40),
                   (29,38),(26,39)], 't')
        gear.line([(33,35),(33,39)], 'n')
        gear.line([(28,35),(30,36)], 'N'); gear.line([(28,37),(31,38)], 'N')
        gear.line([(35,35),(36,34)], 'N'); gear.rect((35,37,36,37), 'N')
        gear.oval((24,36,27,38), 'S', 'K'); gear.oval((36,36,39,38), 'S', 'K')
    else:
        head.poly([(15,18+y),(17,19+y),(17,25+y),(19,27+y),(16,28+y),
                   (13,25+y),(14,20+y)], 'w', 'K')
        head.line([(15,21+y),(15,25+y),(17,26+y)], 'u')
        head.poly([(31,17+y),(33,17+y),(35,24+y),(33,28+y),(30,27+y),
                   (32,24+y)], 'w', 'K')
        head.line([(33,21+y),(33,25+y),(31,26+y)], 'u')
        head.poly([(10,15+y),(13,10+y),(16,5+y),(19,2+y),(26,3+y),
                   (29,7+y),(31,12+y),(34,14+y),(25,17+y)], 'v', 'K')
        head.poly([(16,5+y),(19,3+y),(23,4+y),(23,6+y),(19,7+y),
                   (16,10+y),(14,11+y)], 'P')
        head.poly([(19,3+y),(16,5+y),(14,10+y),(12,11+y),(11,8+y),
                   (13,4+y),(16,2+y)], 'v', 'K')
        head.line([(14,5+y),(14,8+y),(12,10+y)], 'P')
        head.poly([(16,12+y),(29,10+y),(31,13+y),(17,15+y)], 'n', 'K')
        head.line([(18,12+y),(28,11+y)], 'o')
        head.poly([(4,17+y),(10,14+y),(19,15+y),(29,13+y),(38,11+y),
                   (40,12+y),(36,16+y),(26,19+y),(14,20+y),(6,19+y)], 'v', 'K')
        head.line([(7,17+y),(14,18+y),(25,17+y),(34,14+y)], 'P')
        head.oval((23,10+y,27,14+y), 'o'); head.rect((25,10+y,27,12+y), 'v')
        gear.line([(39,43),(39,28),(40,22)], 'K', 3)
        gear.line([(39,42),(39,28),(40,22)], 'N')
        gear.poly([(40,14),(43,17),(42,22),(39,24),(37,20)], 'b', 'K')
        gear.poly([(40,15),(42,17),(41,21),(39,22),(38,20)], 'c')
        gear.line([(40,16),(39,19)], 'W')
        gear.line([(36,21),(38,25),(41,24),(43,21)], 'n')
        gear.poly([(13,34),(19,35),(18,42),(12,41)], 'n', 'K')
        gear.poly([(14,35),(18,36),(17,40),(13,40)], 'v')
        gear.line([(18,36),(18,40)], 'w')
        gear.rect((15,37,16,39), 'o'); gear.rect((14,38,17,38), 'o')
        gear.oval((23,27,26,30), 'o', 'K'); gear.rect((24,28,25,29), 'Y')
    return {n:p.im for n,p in layers.items()}


def build():
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT/'layers').mkdir(exist_ok=True)
    manifest=[]
    for who in NAMES:
        frames=[actor(who,i) for i in range(9)]
        sheet=Image.new('RGBA',(48*9,48))
        for layer in LAYERS:
            strip=Image.new('RGBA',sheet.size)
            for i,frame in enumerate(frames):strip.alpha_composite(frame[layer],(48*i,0))
            strip.save(OUT/'layers'/f'{who}-{layer}.png')
            sheet.alpha_composite(strip)
        sheet.save(OUT/f'{who}-48.png')
        manifest.append(dict(name=who,w=48,h=48,anims=[
            dict(name='idle',frames=[0,1],durations=[900,150]),
            dict(name='walk',frames=[2,3,4,5],durations=[110]*4),
            dict(name='hurt',frames=[6],durations=[160]),
            dict(name='talk',frames=[7,8],durations=[150,150])]))
        # Builder guarantees each authored pixel uses the fixed palette and hard alpha.
        allowed={tuple(bytes.fromhex(v)) for v in PAL.values()}
        assert all(a in (0,255) and (not a or (r,g,b) in allowed)
                   for r,g,b,a in sheet.get_flattened_data())
        assert all(sheet.crop((i*48,0,(i+1)*48,48)).getbbox() for i in range(9))
    (OUT/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
    subprocess.run([os.environ.get('ASEPRITE','C:/dev/aseprite/build/bin/aseprite.exe'),'-b','--script',
                    str(ROOT/'tools/import_character_density.lua')],check=True,cwd=ROOT)
    # Comparison: equal 192px bounding boxes, all resizing by integer factors.
    preview=Image.new('RGB',(900,760),'#181e2a'); draw=ImageDraw.Draw(preview)
    try:font=ImageFont.truetype('C:/Windows/Fonts/consola.ttf',20)
    except OSError:font=ImageFont.load_default()
    draw.text((36,20),'HERO DENSITY / SAME DISPLAY SIZE',font=font,fill='#fee761')
    for col,who in enumerate(NAMES):
        x=36+col*290
        draw.text((x,72),who.upper(),font=font,fill='#c0cbdc')
        old=Image.open(ROOT/'export'/f'garden_{who}.png').convert('RGBA').crop((0,0,24,24))
        new=Image.open(OUT/f'{who}-48.png').crop((0,0,48,48))
        preview.paste(old.resize((192,192),Image.Resampling.NEAREST),(x,130),old.resize((192,192),Image.Resampling.NEAREST))
        preview.paste(new.resize((192,192),Image.Resampling.NEAREST),(x,420),new.resize((192,192),Image.Resampling.NEAREST))
        draw.text((x,340),'CURRENT / 24 x 24',font=font,fill='#8b9bb4')
        draw.text((x,632),'AUTHORED / 48 x 48',font=font,fill='#fee761')
    draw.text((36,705),'4x pixel budget / fixed palette / editable layers',font=font,fill='#c0cbdc')
    preview.save(OUT/'comparison.png')
    print(f'Built 3 layered 48px heroes with 9 frames each: {OUT}')


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--production',action='store_true',help='Export Fern and Violet through the production pipeline and bundle the game')
    args=parser.parse_args()
    build()
    if args.production:
        exe=os.environ.get('ASEPRITE','C:/dev/aseprite/build/bin/aseprite.exe')
        subprocess.run([exe,'-b','--script-param','only=14_hero_density.lua',
                        '--script',str(ROOT/'tools/build.lua')],check=True,cwd=ROOT)
        for who in ('fern','violet'):
            name=who+'_density'
            subprocess.run([exe,'-b',str(ROOT/'aseprite'/f'{name}.aseprite'),
                            '--sheet-type','horizontal','--sheet',str(ROOT/'export'/f'{name}.png'),
                            '--data',str(ROOT/'export'/f'{name}.json'),'--list-tags',
                            '--format','json-array'],check=True)
            metadata=ROOT/'export'/f'{name}.json'
            metadata.write_bytes(metadata.read_bytes().replace(b'\r\n',b'\n'))
        import build_demo
        build_demo.main([])
