import sys
sys.path.insert(0,'C:/dev/pixel-art/tools')
import render_region as rr
from pathlib import Path
p=Path('C:/dev/pixel-art/export/meadow-polished')
for name,crop in [('river',(136,56,39,28)),('vault',(136,81,29,18)),('hill-gameplay',(73,64,30,17))]:rr.render('meadow',crop,2).save(p/(name+'.png'))
