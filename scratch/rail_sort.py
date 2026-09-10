from pathlib import Path
root=Path('C:/dev/pixel-art')
p=root/'demo/game.js';s=p.read_text();needle="    p.sy = d.anchor === 'base' ? py * TS + 16 : py * TS + 10;";assert needle in s;s=s.replace(needle,needle+"\n    if(name==='stone_rail'||name==='timber_rail')p.sy-=8; // Sort against the railing foot, so deck-side actors stay in front.");p.write_text(s,encoding='utf-8')
p=root/'tools/check_meadow_runtime.cjs';s=p.read_text();needle=" const gate=m.runegate;";insert=""" // The renderer sorts actors by their anchor; rail fronts must sort behind deck-side feet.
 for(const rail of m.props.filter(p=>p.name==='stone_rail'||p.name==='timber_rail'))if(rail.sy!==rail.ty*16+8)throw Error('Rail sorting anchor');
""";s=s.replace(needle,insert+needle);p.write_text(s)
