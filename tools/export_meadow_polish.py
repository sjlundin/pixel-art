"""Render the assembled region and close-ups, preserving an editable two-layer Aseprite source."""
from pathlib import Path
from PIL import Image
import render_region as rr
root=Path(__file__).resolve().parents[1]
dest=root/'export'/'meadow-polished';dest.mkdir(exist_ok=True)
im=rr.render('meadow',layers_dir=str(dest))
im.save(dest/'meadow.png')
im.resize((1408,800),Image.Resampling.BOX).save(root/'export/region1_meadow_map.png')
for name,crop in [('castle-ward',(56,6,64,40)),('kingshill',(61,56,56,34)),('orchard',(103,42,57,31)),('farm',(17,45,47,29)),('arrival',(70,34,43,25)),('west-gate',(3,73,22,19)),('river',(136,56,39,28)),('vault',(136,81,29,18)),('hill-gameplay',(73,64,30,17))]:
    rr.render('meadow',crop,2).save(dest/(name+'.png'))
rr.render('meadow',(56,6,64,40),1).save(root/'export/region1_castle_ward.png')
if rr.MISSING:raise RuntimeError('Missing art: '+str(rr.MISSING))
print('Exported full map, layer PNGs and four close-ups; no missing art.')
