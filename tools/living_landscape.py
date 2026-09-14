"""Authored meadow planting beds. Decoration never changes terrain or collision."""
from mapkit import h2


def plant_meadow(r):
    r.landscape = []
    # Existing small flowers/grass are replaced in beds; reserve larger silhouettes.
    small = {'flowers','petals','fern','bush','mushrooms','tallgrass','reed','lily'}
    occupied = [(x,y,n) for x,y,n in r.props if n not in small]
    def clear(x, y):
        return (all(abs(x-px)>1 or abs(y-py)>1 for px,py,_ in occupied)
                and all(abs(x-o['x'])>2 or abs(y-o['y'])>2 for o in r.objects.values()
                        if isinstance(o,dict) and 'x' in o and 'y' in o))

    # Each ellipse belongs to a particular room, leaving roads and objectives open.
    beds = [
        (76,49,8,3,'grass','grass_meadow',('daisies','clover','short_grass')),
        (100,52,7,4,'grass','grass_meadow',('poppies','cornflowers','short_grass')),
        (36,73,7,3,'grass','grass_meadow',('buttercups','dry_tuft','clover')),
        (123,53,8,5,'grass','grass_meadow',('daisies','lavender','short_grass')),
        (135,62,7,4,'grass','grass_meadow',('heather','berry_bush','clover')),
        (24,76,6,3,'mud','mud_wet',('cattails','tall_grass','fern')),
        (35,83,7,3,'sand','sand_gold',('beach_grass','dry_tuft','cattails')),
        (20,66,6,4,'moss','grass_moss',('fern','mushrooms','clover')),
        (140,78,5,4,'mud','mud_wet',('cattails','tall_grass','buttercups')),
        (113,83,6,3,'grass','grass_meadow',('heather','short_grass','poppies')),
    ]
    for bed,(cx,cy,rx,ry,edge,ground,plants) in enumerate(beds):
        cells={(x,y) for y in range(cy-ry,cy+ry+1) for x in range(cx-rx,cx+rx+1)
               if ((x-cx)/rx)**2+((y-cy)/ry)**2 <= 1
               and r.get(x,y) in "G,'os" and clear(x,y)}
        for x,y in sorted(cells):
            mask=sum(bit for dx,dy,bit in [(0,-1,1),(1,0,2),(0,1,4),(-1,0,8)] if (x+dx,y+dy) in cells)
            if mask==15:
                r.landscape.append([x,y,'life_ground',ground+'_'+str(int(h2(x,y,901)*3))])
            else:
                r.landscape.append([x,y,'life_edges',edge+'_'+str(mask)])
            if h2(x,y,902)<.12:
                detail='puddle' if edge=='mud' else 'sand_ripples' if edge=='sand' else 'leaf_litter' if edge=='moss' else 'petals'
                r.landscape.append([x,y,'life_details',detail])
            if h2(x,y,903)<.23:
                r.prop(x,y,'life_plants__'+plants[int(h2(x,y,904)*len(plants))])
        r.props = [(x,y,n) for x,y,n in r.props if n not in small or (x,y) not in cells]
    # Small trees at room margins, away from landmarks and walking routes.
    for x,y,tag in [(71,48,'birch'),(105,51,'rowan'),(120,57,'blossom'),
                    (137,60,'aspen'),(34,81,'willow'),(22,68,'birch'),(114,85,'copper_beech')]:
        candidates=[(x+dx,y+dy) for dy in range(-2,3) for dx in range(-2,3)]
        for tx,ty in sorted(candidates,key=lambda p:abs(p[0]-x)+abs(p[1]-y)):
            if r.get(tx,ty) in "G,'o" and clear(tx,ty):
                r.prop(tx,ty,'life_trees__'+tag)
                occupied.append((tx,ty,tag))
                break
