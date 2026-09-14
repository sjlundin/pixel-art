import base64, json, os
from sync_living_assets import sync
sync()
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
man = json.load(open(os.path.join(root, 'export', 'manifest.json')))
images = {}
for m in man:
    with open(os.path.join(root, 'export', m['name'] + '.png'), 'rb') as f:
        images[m['name']] = 'data:image/png;base64,' + base64.b64encode(f.read()).decode()
regions = {}
rdir = os.path.join(root, 'demo', 'regions')
if os.path.isdir(rdir):
    for fn in sorted(os.listdir(rdir)):
        if fn.endswith('.json'):
            regions[fn[:-5]] = json.load(open(os.path.join(rdir, fn), encoding='utf-8'))
assets = ('<script>window.__ASSETS=' + json.dumps({'manifest': man, 'images': images}) +
          ';window.__REGIONS=' + json.dumps(regions, separators=(',', ':')) + ';</script>')
game_source = open(os.path.join(root, 'demo', 'game.js'), encoding='utf-8').read()
menu_source = open(os.path.join(root, 'demo', 'pixel-menu.js'), encoding='utf-8').read()
assert game_source.count('/* MENU_UI */') == 1, 'Missing menu module inclusion point'
map_source = open(os.path.join(root, 'demo', 'pixel-map.js'), encoding='utf-8').read()
assert game_source.count('/* MAP_UI */') == 1, 'Missing map module inclusion point'
game = '<script>\n' + game_source.replace('/* MENU_UI */', menu_source).replace('/* MAP_UI */', map_source) + '\n</script>'
page = open(os.path.join(root, 'demo', 'page.html'), encoding='utf-8').read()
page = page.replace('<!--ASSETS-->', assets).replace('<!--GAME-->', game)
out = os.path.join(root, 'demo', 'index.html')
open(out, 'w', encoding='utf-8').write(page)
print('wrote', out, len(page) // 1024, 'KB')
