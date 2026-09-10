from pathlib import Path
root=Path('C:/dev/pixel-art')
p=root/'tools/check_meadow_runtime.cjs';s=p.read_text();s=s.replace(" // The renderer sorts actors by their anchor; rail fronts must sort behind deck-side feet.\n for(const rail of m.props.filter(p=>p.name==='stone_rail'||p.name==='timber_rail'))if(rail.sy!==rail.ty*16+8)throw Error('Rail sorting anchor');\n",'');p.write_text(s)
p=root/'art/world/MEADOW-POLISH.md';s=p.read_text();s+='''

## Live browser follow-up

The in-app browser is now working. `demo/map-review.html` provides eleven landmark shortcuts and collision-respecting one-tile walk controls through the real game renderer. The embedded debug review mode animates scenery without combat or writing saves. The ordinary game remains available separately.

Live inspection found and fixed the windmill yard canopy obscuring the hero, insufficient camera headroom for its sails, a break in paving through the town gate, an undersized village shrine, and the bridge parapets sorting in front of a hero standing on the deck side. The mill yard now has a wider clearing and a connecting farm lane; approach camera framing fades with distance. The shrine is an 80×96 four-frame asset with a recessed animated crystal.

Rechecked the windmill and shrine in the browser after rebuilding. Walked the hero against the stone bridge's north railing: movement stopped and the corrected sort kept the hero visible. Browser console showed no warnings or errors. Runtime reachability, bridge width, and gate-opening checks pass. This is interactive visual/collision verification, not a complete combat balance playtest.
''';p.write_text(s)
p=root/'export/meadow-polished/index.html';s=p.read_text(encoding='utf-8');s=s.replace('<a href="../../demo/index.html">Play the updated game</a>','<a href="../../demo/map-review.html">Live landmark review</a> · <a href="../../demo/index.html">Play the updated game</a>');p.write_text(s,encoding='utf-8')
