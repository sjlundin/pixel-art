from pathlib import Path
root=Path('C:/dev/pixel-art')
p=root/'demo/game.js';s=p.read_text();needle="  if (ch === 'F') return [9,tframe('mw_ground','forest')];";assert needle in s;s=s.replace(needle,"  if (ch === '=' && x>=147 && x<=161 && y>=69 && y<=75) return [9,tframe('mw_ground','paving')];\n"+needle);p.write_text(s,encoding='utf-8')
p=root/'tools/render_region.py';s=p.read_text();s=s.replace('def ground(ch, get, x, y):',"def ground(ch, get, x, y):\n    if ch=='=' and 147<=x<=161 and 69<=y<=75:\n        return frame('mw_ground','paving')");p.write_text(s)
p=root/'tools/check_meadow_runtime.cjs';s=p.read_text();s=s.replace("fs.readFileSync(path.join(root,'demo/game.js'),'utf8'),sandbox", "fs.readFileSync(path.join(root,'demo/game.js'),'utf8').replace('tick, render: dbgRender,','openGate, tick, render: dbgRender,'),sandbox")
needle=' ms.tick(3);ms.render();'
extra=''' // Wide bridges must remain traversable between their solid parapets.
 for(let y=70;y<=74;y++)for(let x=147;x<=161;x++)if(m.solid[y*m.tw+x])throw Error('Stone bridge lane blocked '+x+','+y);
 for(let y=61;y<=63;y++)for(let x=144;x<=156;x++)if(m.solid[y*m.tw+x])throw Error('Timber bridge lane blocked '+x+','+y);
 const gate=m.runegate;
 for(let x=147;x<=149;x++)if(!m.solid[88*m.tw+x])throw Error('Vault barrier missing '+x);
 ms.openGate(gate);
 for(let x=147;x<=149;x++)if(m.solid[88*m.tw+x])throw Error('Vault barrier did not open '+x);
 for(const x of [146,150])if(!m.solid[88*m.tw+x])throw Error('Vault opening removed side footing');
 for(const g of m.gates){ms.openGate(g);if(!g.open||m.solid[g.ty*m.tw+g.tx])throw Error('Exit failed to open');}
 console.log('PASS: five stone bridge lanes, three timber lanes, wide vault opening and permanent side footings.');
'''
assert needle in s;s=s.replace(needle,extra+needle);p.write_text(s)
