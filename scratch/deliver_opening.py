from pathlib import Path
root=Path('C:/dev/pixel-art')
p=root/'tools/export_meadow_polish.py';s=p.read_text();s=s.replace("('west-gate',(3,73,22,19))","('west-gate',(3,73,22,19)),('river',(136,56,39,28)),('vault',(136,81,29,18)),('hill-gameplay',(73,64,30,17))");p.write_text(s)
p=root/'export/meadow-polished/index.html';s=p.read_text(encoding='utf-8');s=s.replace('Connected arrival paths, planted commons, a reflecting pool and farm details.','Connected arrival paths, planted commons, a reflecting pool, a stone bridge, timber footbridge, fallen-oak exit and ruined vault arch.');s=s.replace('<div class="crops">','<div class="crops"><figure><a href="river.png"><img src="river.png" alt="Stone bridge and orchard footbridge"></a><figcaption>Two distinct river crossings</figcaption></figure><figure><a href="west-gate.png"><img src="west-gate.png" alt="Fallen oak threshold"></a><figcaption>The fallen oak</figcaption></figure><figure><a href="vault.png"><img src="vault.png" alt="Ruined vault approach"></a><figcaption>The vault hollow</figcaption></figure>');p.write_text(s,encoding='utf-8')
p=root/'art/world/MEADOW-POLISH.md';s=p.read_text();s+='''

## Opening-area revision — September 10

`art/99_opening_landmarks.lua` adds native-size environmental architecture: 144×112 town gate, 144×160 eight-frame windmill, 80×72 animated fountains, 64×88 pulsing elder waystone, 96×96 trail gate, 144×112 fallen-oak western threshold, 96×112 vault arch, 32×48 ring stones, and separate stone/timber bridge parapets. These are authored pixel grids, exported through Aseprite; they are not enlarged 32×32 images.

The arrival fork now connects the farm and orchard. A paved forecourt, planted commons, small reflecting pool, mill apron, furrowed fields and localized activity clusters add detail. Kingshill's centre has fewer blocking props. The main bridge has five clear travel rows; the orchard footbridge has three. The vault's three-tile barrier opens together while its side footings stay solid. The menu preview fits larger assets to its available space.

The previous assembly for this revision is `export/meadow-polished/before-opening.png`. The comparison page includes arrival, crossings, fallen oak, vault, farm and hill close-ups. Both still and runtime renderers use the same landmark mappings and main-bridge paving selection. The generated Aseprite scene is refreshed from the final assembly.

Verification: terrain reachability and runtime checks pass for all 16 objective/keeper approaches; the test also verifies every bridge lane, the full vault opening, persistent side footings and both exit openings. A runtime render smoke check passes. Visual inspection used assembled crops. Interactive Firefox inspection was unavailable because the computer-use tool stopped for unsupported browser URL policy enforcement; no interactive combat playtest is claimed.
''';p.write_text(s)
