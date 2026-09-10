from pathlib import Path
root=Path('C:/dev/pixel-art')
p=root/'demo/game.js'
s=p.read_text(encoding='utf-8')
for old,new in [("s: 'town_gate', a: 'open'","s: 'mw_arrival_gate', a: 'open'"),("s: 'windmill', a: 'spin'","s: 'mw_great_windmill', a: 'spin'"),("s: 'tiles_village', a: 'fountain', anchor: 'tile', shadow: 0, solid: [1, 1]","s: 'mw_court_fountain', a: 'idle', anchor: 'base', shadow: 0, solid: [3, 1]"),("s: 'waystone', a: 'glow', anchor: 'tile'","s: 'mw_elder_waystone', a: 'glow', anchor: 'base'"),("s: 'gate', a: 'closed', anchor: 'tile'","s: 'mw_trail_gate', a: 'closed', anchor: 'base'")]:
 assert old in s,old;s=s.replace(old,new)
p.write_text(s,encoding='utf-8')
p=root/'tools/render_region.py';s=p.read_text()
for old,new in [("('town_gate', 'open', 'base')","('mw_arrival_gate', 'open', 'base')"),("('windmill', 'spin', 'base')","('mw_great_windmill', 'spin', 'base')"),("('tiles_village', 'fountain', 'tile')","('mw_court_fountain', 'idle', 'base')"),("('waystone', 'glow', 'tile')","('mw_elder_waystone', 'glow', 'base')"),("('gate', 'closed', 'tile')","('mw_trail_gate', 'closed', 'base')")]:
 assert old in s;s=s.replace(old,new)
p.write_text(s)
p=root/'tools/regions/meadow.py';s=p.read_text()
insert='''# ================================================================ 11. arrival and exploration composition
# A connected, gently curving fork makes the first choice visible from the gate.
for pts,wd in (([(64,50),(74,49),(82,48),(88,48),(98,49),(111,50)],3),
               ([(39,58),(48,58),(55,61),(55,66)],2),
               ([(88,63),(88,68)],3)):
    r.path(pts,wd,'p',only='G,opR')
# A broad forecourt and low garden beds frame the gate without narrowing the combat shoulders.
r.blob(88,45,7,3,'q',seed=301,wobble=.08,only='Gp,')
for x in (78,98):
    r.blob(x,45,5,2,',',seed=x,wobble=.18,only='G')
    for dx in (-3,-1,1,3):r.prop(x+dx,45,'flowers')
    r.prop(x,44,'blossom');r.prop(x,47,'bench')
for x,y in ((83,44),(93,44),(73,49),(103,50)):
    r.prop(x,y,'lamp')
# The green now has an off-axis picnic grove and a small reflecting pool.
r.blob(104,54,6,3,'~',seed=302,wobble=.15,only='G,')
r.blob(104,54,4,2,'w',seed=303,wobble=.12,only='~')
for x,y,n in ((100,56,'reed'),(108,54,'reed'),(104,53,'lily'),(97,54,'bench'),
              (69,54,'oak'),(73,55,'cart'),(72,53,'flowers'),(76,55,'flowers')):r.prop(x,y,n)
# Break the hub's empty paving into planted commons and a lived-in market lane.
for x0,y0,x1,y1 in ((60,34,66,36),(110,34,116,36),(78,25,81,29),(95,27,98,30)):
    for yy in range(y0,y1+1):
        for xx in range(x0,x1+1):
            if r.get(xx,yy)=='c':r.set(xx,yy,'G')
    r.prop(x0+1,y1,'flowers')
for x,y,n in ((63,35,'bench'),(113,35,'bench'),(64,39,'barrel'),(68,39,'sack'),
              (64,38,'pumpkin'),(68,38,'pumpkin'),(79,29,'flowers'),(97,29,'flowers')):r.prop(x,y,n)
# Landmark bases get authored aprons; nearby clutter cannot overlap the windmill or gate opening.
r.blob(55,65,5,3,'p',seed=304,wobble=.12,only='G,p')
r.props=[(x,y,n) for x,y,n in r.props if not (n in ('rock','bush','oak','pine') and
         ((abs(x-55)<=4 and 58<=y<=66) or (abs(x-88)<=4 and 40<=y<=47)))]
# Low remains and flowers define the ring's perimeter, preserving the open boss floor.
for x,y in ((74,67),(102,69),(77,81),(99,81)):
    r.prop(x,y,'menhir');r.prop(x+1,y,'flowers');r.prop(x-1,y+1,'fern')
# Small story clusters reward the side routes instead of uniform detail scattering.
for x,y,n in ((52,67,'sack'),(53,67,'barrel'),(57,66,'cart'),(29,78,'bench'),
              (30,79,'flowers'),(123,59,'cart'),(124,59,'sack'),(128,60,'petals'),
              (161,78,'bench'),(162,78,'barrel'),(146,94,'menhir'),(150,94,'menhir')):r.prop(x,y,n)
BIG.update({'town_gate':(9,7),'windmill':(9,10),'fountain':(5,5),'waystone':(4,6),'gate':(6,6)})

'''
assert "if __name__ == '__main__':" in s;s=s.replace("if __name__ == '__main__':",insert+"if __name__ == '__main__':")
p.write_text(s)
