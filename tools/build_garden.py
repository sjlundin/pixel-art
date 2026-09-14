"""Rebuild/export garden art and actors, compose the map and bundle the playable demo."""
from pathlib import Path
import os
import subprocess
import sys
import json
ROOT=Path(__file__).resolve().parents[1]
ASE = Path(os.environ.get('ASEPRITE', 'C:/dev/aseprite/build/bin/aseprite.exe'))   # set ASEPRITE to use another binary
def run(*args):subprocess.run([str(a) for a in args],cwd=ROOT,check=True)
run(ASE,'-b','--script',ROOT/'tools/build.lua')
for file in sorted((ROOT/'aseprite').glob('*.aseprite')):
    if not file.stem.startswith(('garden_','zen_')):continue
    run(ASE,'-b',file,'--sheet-type','horizontal','--sheet',ROOT/'export'/f'{file.stem}.png',
        '--data',ROOT/'export'/f'{file.stem}.json','--list-tags','--format','json-array')
run(sys.executable,ROOT/'tools/regions/meadow.py')
run(sys.executable,ROOT/'tools/build_demo.py')
run(ASE,'-b','--script-param','scale=6','--script-param',
    'only=garden_pip,garden_fern,garden_violet,garden_elwin,garden_brann,garden_sera,garden_greta,garden_morrel,garden_marta,garden_ollo',
    '--script-param',f'out={ROOT.as_posix()}/scratch/garden-characters.png','--script',ROOT/'tools/preview.lua')
from PIL import Image
import render_region as rr
dest=ROOT/'export/garden';dest.mkdir(exist_ok=True)
rr.render('meadow',(58,21,60,23),2).save(dest/'town.png')
if rr.MISSING:raise RuntimeError('Missing garden art: '+str(rr.MISSING))
# Compact first-frame contact sheet, in reading order rather than build-file order.
roster=['pip','fern','violet','elwin','brann','sera','greta','morrel','marta','ollo']
sheet=Image.new('RGBA',(5*40,2*40),(24,41,33,255))
for i,name in enumerate(roster):
    actor=Image.open(ROOT/'export'/f'garden_{name}.png').convert('RGBA').crop((0,0,24,24))
    sheet.alpha_composite(actor,((i%5)*40+8,(i//5)*40+8))
sheet.resize((1000,400),Image.Resampling.NEAREST).save(dest/'characters.png')
print('Garden art, actors, region and playable bundle rebuilt.')
