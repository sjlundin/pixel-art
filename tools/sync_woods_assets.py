"""Publish the validated art pack to the game's existing export and Aseprite folders."""
from pathlib import Path
import json,shutil
ROOT=Path(__file__).resolve().parents[1]
pack=ROOT/'art/world/whispering-woods'
new=json.loads((pack/'sheets/manifest.json').read_text())
old=json.loads((ROOT/'export/manifest.json').read_text())
assert new and all(m['name'].startswith('ww_') for m in new)
for m in new:
 for ext in ('png','json'):shutil.copy2(pack/'sheets'/f"{m['name']}.{ext}",ROOT/'export'/f"{m['name']}.{ext}")
 shutil.copy2(pack/'aseprite'/f"{m['name']}.aseprite",ROOT/'aseprite'/f"{m['name']}.aseprite")
(ROOT/'export/manifest.json').write_text(json.dumps([m for m in old if not m['name'].startswith('ww_')]+new,indent=2)+'\n')
print(f'Synced {len(new)} Woods sheets.')
