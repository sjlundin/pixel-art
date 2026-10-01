"""Authored Whispering Woods, 176x100 tiles; east arrival, southern lych gate."""
from pathlib import Path
import sys
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from mapkit import Region,h2
r=Region('woods','WHISPERING WOODS',176,100,'F')
rooms=[(151,49,18,14),(112,48,14,13),(77,42,22,18),(35,23,16,13),
       (115,18,18,11),(34,72,19,14),(82,80,20,12)]
for i,(x,y,rx,ry) in enumerate(rooms):r.blob(x,y,rx,ry,'G',seed=700+i,wobble=.13)
routes=[[(172,49),(151,49),(112,49),(77,49)],[(77,49),(35,49),(35,23)],
        [(77,49),(77,18),(115,18)],[(115,18),(151,18),(151,49)],
        [(35,49),(35,72),(82,72),(82,86)],[(77,49),(82,49),(82,80)],
        [(151,49),(151,80),(82,80)],[(82,80),(82,95)]]
for points in routes:
 for (ax,ay),(bx,by) in zip(points,points[1:]):
  r.rect(min(ax,bx)-4,min(ay,by)-4,max(ax,bx)+4,max(ay,by)+4,'G')
for points in routes:
 for (ax,ay),(bx,by) in zip(points,points[1:]):
  r.rect(min(ax,bx)-1,min(ay,by)-1,max(ax,bx)+1,max(ay,by)+1,'p')
# Water separates arrival and interior, with two broad crossings completing the loop.
r.rect(127,27,131,85,'w')
for yy in (49,80):r.rect(125,yy-3,133,yy+3,'=')
r.blob(113,16,7,4,'w',seed=32,wobble=.1)
# Vault is a real enclosed chamber: its only doorway is the three-tile rune barrier.
r.rect(29,15,41,24,'M');r.rect(30,16,40,23,'q');r.rect(34,24,36,24,'q')
r.prop(35,23,'ww_root_vault');r.prop(35,24,'runegate');r.prop(35,19,'vault')
r.prop(77,37,'ww_hollow_oak');r.prop(77,51,'waystone')
r.prop(152,45,'ww_woodcutter_lodge');r.prop(151,47,'ww_woodcutter')
r.prop(113,12,'ww_mirror_spring');r.prop(82,94,'ww_lych_gate')
# The closed southern passage cannot be bypassed through its canopy flanks.
r.rect(77,93,87,96,'F');r.rect(81,93,83,96,'p');r.prop(82,95,'gate')
r.prop(149,53,'campfire');r.prop(29,73,'chest')
# Heart of the Woods, chapter one: the lodge sits beyond Mosswater bridge.
# Keep the road and the southern half of the clearing open for combat.
r.prop(112,42,'ww_ranger_lodge')
r.rect(111,43,113,48,'p')
for x,y,name in [(108,44,'hanging_lantern'),(116,44,'hanging_lantern'),
 (104,40,'log_stack'),(119,40,'fallen_log'),(105,43,'axe_block'),
 (120,44,'rope_coil'),(121,48,'trail_sign'),(139,47,'trail_sign'),
 (107,38,'trees__silver_birch'),(118,38,'trees__moss_oak'),
 (101,44,'trees__hollow_snag'),(122,41,'trees__silver_birch'),
 (106,53,'understory__stump'),(119,54,'understory__twig_pile'),
 (105,39,'owl'),(118,53,'hedgehog')]:r.prop(x,y,'ww_'+name)
# Local material beds and planted edges use the existing, underused pack.
r.landscape=[]
for cx,cy,rx,ry,material in [(105,46,4,3,'leaf_litter'),(120,46,3,3,'moss'),
 (108,39,4,2,'root_soil'),(117,39,4,2,'root_soil'),(109,54,4,2,'leaf_litter'),
 (137,45,3,2,'moss'),(141,53,3,2,'leaf_litter')]:
 for y in range(cy-ry,cy+ry+1):
  for x in range(cx-rx,cx+rx+1):
   radius=((x-cx)/rx)**2+((y-cy)/ry)**2
   if r.get(x,y)=='G' and radius<.82+h2(x,y,904)*.25:
    r.landscape.append([x,y,'ww_ground',material])
for cx,cy in [(103,42),(121,43),(105,53),(120,53),(137,46),(142,53)]:
 for j,(dx,dy) in enumerate([(0,0),(1,0),(0,1),(-1,1),(2,1)]):
  x,y=cx+dx,cy+dy
  if r.get(x,y)=='G':r.prop(x,y,'ww_understory__'+['fern_tall','sorrel','bluebells','fern','leaf_fan'][j])
r.obj('ranger_lodge',x=112,y=46,name='Old Ranger Lodge')
# Optional woodland errands: deliberately placed discoveries, not random drops.
spring_lanterns=[[104,21],[123,20],[118,11]]  # North bank draws the route around the pond, clear of canopy.
r.obj('woods_errands',tools={'giver':[151,48],'nodes':[[104,44],[43,33],[40,69]]},
      lanterns={'giver':[115,23],'nodes':spring_lanterns})
for x,y,name in [(104,44,'rope'),(43,33,'stone'),(40,69,'knife')]:r.prop(x,y,'ww_lost_tools__'+name)
for x,y in spring_lanterns:r.prop(x,y,'ww_spring_lantern')
for x,y,kind in [(102,15,'elder'),(124,15,'lantern'),(24,69,'fungal'),(45,69,'elder')]:r.prop(x,y,'ww_tall_oak__'+kind)
# Mirror Spring: a pale birch garden, cool flowers and stepping stones on its shore.
for x,y,name in [(102,13,'trees__silver_birch'),(123,13,'trees__silver_birch'),
 (100,20,'trees__moss_oak'),(124,25,'trees__hollow_snag'),(108,23,'understory__split_stone'),
 (110,24,'understory__moss_rock'),(120,23,'understory__snail_shell'),
 (107,20,'ambient__water_glint'),(119,19,'ambient__fireflies'),
 (115,24,'offering_table'),(102,23,'understory__bird_nest'),
 (23,72,'trees__moss_oak'),(43,72,'trees__silver_birch'),(32,65,'root_arch'),
 (24,76,'understory__shelf_fungus'),(42,78,'understory__stump'),
 (32,78,'ambient__spores'),(36,67,'ambient__fireflies'),
 (29,31,'trees__hollow_snag'),(46,33,'trees__silver_birch')]:r.prop(x,y,'ww_'+name)
for cx,cy,plants in [(103,18,['bluebells','white_flowers','fern']),
 (122,23,['white_flowers','sorrel','fern_tall']), (108,25,['bluebells','sorrel','moss_rock']),
 (25,71,['foxglove','fern_tall','shelf_fungus']),(40,76,['foxglove','leaf_fan','fern']),
 (30,30,['fern_tall','leaf_fan','twig_pile']), (143,56,['sorrel','white_flowers','fern'])]:
 for j,(dx,dy) in enumerate([(-1,0),(0,0),(1,0),(-2,1),(0,1),(2,1),(1,2)]):
  if r.get(cx+dx,cy+dy)=='G':r.prop(cx+dx,cy+dy,'ww_understory__'+plants[j%len(plants)])
for cx,cy,rx,ry,mat in [(104,23,5,3,'moss'),(122,24,3,4,'wet_mud'),
 (28,76,5,3,'leaf_litter'),(40,70,4,3,'root_soil'),(31,29,4,3,'moss')]:
 for y in range(cy-ry,cy+ry+1):
  for x in range(cx-rx,cx+rx+1):
   if r.get(x,y)=='G' and ((x-cx)/rx)**2+((y-cy)/ry)**2<.8+h2(x,y,916)*.3:
    r.landscape.append([x,y,'ww_ground',mat])
for x,y in ((44,29),(119,22),(39,77)):r.prop(x,y,'beacon')
for x,y,name in [(145,54,'canvas_tent'),(158,48,'log_stack'),(157,52,'axe_block'),(161,52,'sawhorse'),
 (161,46,'supply_cart'),(144,48,'hanging_lantern'),(166,51,'trail_sign'),(27,69,'offering_table'),
 (23,68,'ruin_column'),(41,67,'ruin_column'),(120,26,'fallen_log'),(47,22,'root_arch'),
 (146,55,'rope_coil'),(150,57,'squirrel'),(156,45,'owl'),(36,75,'hedgehog')]:r.prop(x,y,'ww_'+name)
for y in range(3,97):
 for x in range(3,173):
  edge=r.get(x,y)=='G' and any(r.get(x+dx,y+dy)=='F' for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)))
  if edge and h2(x,y,61)<.35:r.prop(x,y,'ww_understory__'+['fern','fern_tall','bramble','moss_rock'][int(h2(x,y,62)*4)])
  if r.get(x,y)=='F' and x%5==0 and y%5==0 and all(r.get(xx,yy)=='F' for yy in range(y-6,y+1) for xx in range(x-2,x+3)):
   r.prop(x,y,'ww_tall_oak__'+['elder','fungal','lantern'][int(h2(x,y,64)*3)])
for cx,cy in ((69,36),(85,37),(28,70),(40,73),(30,26),(120,24),(76,90)):
 for j in range(7):r.prop(cx+j%4,cy+j//4,'ww_glowcaps__'+('cluster' if j%2 else 'single'))
for x,y in ((69,33),(85,33),(30,68),(145,46)):r.prop(x,y,'ww_ambient__fireflies')
for yy in (49,80):
 for x in range(125,134):
  for y in (yy-4,yy+4):r.prop(x,y,'ww_bridge_rail')
r.obj('start',x=168,y=49,name='Fallen Oak arrival')
r.obj('camp',x=149,y=53,name='Lanternrest',id='lanternrest')
r.obj('hill',x=77,y=51,name='The Hollow Oak')
r.obj('vault',x=35,y=19,name='The Root Archive')
r.obj('gate_south',x=82,y=95,to='hollow',name='The Lych Gate')
targets={'arrival':(168,49),'camp':(149,54),'oak':(77,54),'vault approach':(35,26),
 'spring':(119,23),'garden':(29,74),'exit':(82,92),'west beacon':(44,30),'south beacon':(39,78),'ranger lodge':(112,46)}
r.obj('approaches',**{k:{'x':v[0],'y':v[1]} for k,v in targets.items()})
for quest,data in r.objects['woods_errands'].items():
 for i,(x,y) in enumerate([data['giver']]+data['nodes']):targets[quest+str(i)]=(x,y)
r.obj('approaches',**{k:{'x':v[0],'y':v[1]} for k,v in targets.items()})
bad,n,walk=r.check((168,49),targets)
assert not bad,bad
r.save(str(ROOT))
print(f'Woods: {n}/{walk} floor tiles connected, {len(r.props)} authored props, {len(targets)} approaches.')
