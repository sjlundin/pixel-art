from pathlib import Path
root=Path('C:/dev/pixel-art')
p=root/'tools/regions/meadow.py';s=p.read_text();insert='''# ================================================================ 12. crossings and ancient landmarks
# Main bridge has five clear travel rows between its full-length parapets.
r.rect(147,69,161,75,'=')
r.prop(154,69,'stone_rail');r.prop(154,75,'stone_rail')
# Orchard footbridge retains three clear rows, with timber guardrails.
r.rect(144,60,156,64,'=')
r.prop(150,60,'timber_rail');r.prop(150,64,'timber_rail')
# Clear the landings and connect them to the existing broad grass corridors.
r.path([(141,72),(146,72)],5,'p',only='Gs,p')
r.path([(162,72),(168,72)],5,'p',only='Gs,p')
r.props=[(x,y,n) for x,y,n in r.props if not (n in ('rock','bush','oak','blossom','pine','reed') and
         ((145<=x<=163 and 69<=y<=75) or (143<=x<=157 and 60<=y<=64)))]
# Relieve the hill's geometric inner ring: clumps of weathered stones sit at the perimeter.
r.props=[(x,y,n) for x,y,n in r.props if not (n in ('oak','rock','bush') and ((x-HX)/13)**2+((y-HY)/7)**2<1)]
# The approach to the vault is framed by masonry with three open tiles beneath its arch.
# Permanent side footings are terrain; the central barrier remains the gameplay runegate.
r.rect(146,87,146,88,'R');r.rect(150,87,150,88,'R')
r.prop(146,88,'vault_pier');r.prop(150,88,'vault_pier')
for x,y,n in ((142,90,'fern'),(153,90,'fern'),(144,93,'flowers'),(152,94,'flowers'),
              (144,68,'lamp'),(164,68,'lamp'),(143,65,'reed'),(158,64,'reed')):r.prop(x,y,n)
BIG.update({'stone_rail':(15,2),'timber_rail':(13,2),'menhir':(2,3),'runegate':(6,7),'vault_pier':(1,1)})
PROP_COL.update({'stone_rail':(147,162,138),'timber_rail':(184,111,80),'vault_pier':(103,121,111)})

''';s=s.replace("if __name__ == '__main__':",insert+"if __name__ == '__main__':");p.write_text(s)
p=root/'demo/game.js';s=p.read_text();s=s.replace('const PROPS = {',"const PROPS = {\n  stone_rail: {s:'mw_stone_rail',a:'idle',anchor:'base',solid:[15,1]},\n  timber_rail: {s:'mw_timber_rail',a:'idle',anchor:'base',solid:[13,1]},\n  vault_pier: {s:'mw_ground',a:'forest',anchor:'tile',solid:[1,1],hidden:true},")
s=s.replace("s: 'menhir', a: 'idle'","s: 'mw_ring_stone', a: 'idle'")
s=s.replace("s: 'rune_gate', a: 'closed', anchor: 'tile', shadow: 0, solid: [1, 1]","s: 'mw_vault_arch', a: 'closed', anchor: 'base', shadow: 0, solid: [3, 1]")
s=s.replace("    const homes={", "    if (name==='gate' && px===src.objects?.gate_west?.x && py===src.objects?.gate_west?.y) d={...d,s:'mw_fallen_oak_gate'};\n    const homes={")
s=s.replace("  M.solid[g.ty * M.tw + g.tx] = 0;", "  const [gw,gh]=g.d.solid || [1,1];\n  for(let dy=0;dy<gh;dy++) for(let dx=0;dx<gw;dx++) {\n    const x=g.tx-((gw-1)>>1)+dx,y=g.ty-(gh-1)+dy;\n    if(x>=0&&y>=0&&x<M.tw&&y<M.th) M.solid[y*M.tw+x]=SOLID_CH.has(M.get(x,y))?1:0;\n  }")
s=s.replace('function drawProp(p) {','function drawProp(p) {\n  if(p.d.hidden) return;')
# Footings are invisible collision; their art is already in the large vault arch.
p.write_text(s,encoding='utf-8')
p=root/'tools/render_region.py';s=p.read_text();s=s.replace('PROPS = {',"PROPS = {\n    'stone_rail':('mw_stone_rail','idle','base'),\n    'timber_rail':('mw_timber_rail','idle','base'),")
s=s.replace("('menhir', 'idle', 'base')","('mw_ring_stone', 'idle', 'base')").replace("('rune_gate', 'closed', 'tile')","('mw_vault_arch', 'closed', 'base')")
s=s.replace("        spr, anim, anchor = PROPS.get", "        if name=='vault_pier':continue\n        spr, anim, anchor = PROPS.get")
s=s.replace("        if name=='_wheat':", "        if name=='gate' and [px,py]==[reg['objects']['gate_west']['x'],reg['objects']['gate_west']['y']]:spr='mw_fallen_oak_gate'\n        if name=='_wheat':")
p.write_text(s)
