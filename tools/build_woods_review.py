"""Create a save-free live Woods review using the existing review page controls."""
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
s=(ROOT/'demo/map-review.html').read_text(encoding='utf-8')
s=s.replace('Willow Meadows','Whispering Woods').replace('Live meadow renderer','Live Woods renderer')
s=s.replace('../export/meadow-polished/index.html','../art/world/whispering-woods/index.html').replace('Before &amp; after','Asset library')
start=s.index('const locations=');end=s.index(';',start)
s=s[:start]+"const locations=[['Arrival',168,49],['Lanternrest',151,48],['Mosswater bridge',129,49],['Ranger lodge',112,44],['Hollow Oak',77,40],['Boss arena',77,54],['Root Archive',35,26],['Mirror Spring',113,18],['Spore Garden',34,73],['Lych Gate',82,92]]"+s[end:]
s=s.replace('api.inspect(88,31);',"api.ward();api.G.map=api.buildWorld('woods');api.G.maps.woods=api.G.map;api.G.regionKey='woods';api.inspect(168,49);")
(ROOT/'demo/woods-review.html').write_text(s,encoding='utf-8')
print('Wrote demo/woods-review.html')
