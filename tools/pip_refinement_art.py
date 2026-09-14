"""Hand-authored 48px Star Scout, v2. Integer pixels; production palette only.

Pose drawings are independent layers. No image-generation output is resampled.
"""
from PIL import Image, ImageDraw
from build_character_density import COL

LAYERS = ['scarf', 'far-leg', 'far-arm', 'torso', 'near-leg', 'head', 'near-arm', 'details']
ANIMS = [
    {'name':'idle','frames':[0,1,2,3],'durations':[650,500,650,120],'loop':True},
    {'name':'walk','frames':list(range(4,12)),'durations':[85]*8,'loop':True},
    {'name':'hurt','frames':[12],'durations':[160],'loop':False},
    {'name':'talk','frames':[13,14],'durations':[160,180],'loop':True},
]


class Pen:
    def __init__(self, dx=0, dy=0):
        self.im=Image.new('RGBA',(48,48));self.d=ImageDraw.Draw(self.im)
        self.dx,self.dy=dx,dy

    def points(self, pts):return [(x+self.dx,y+self.dy) for x,y in pts]
    def poly(self, pts, c, edge=None):
        self.d.polygon(self.points(pts),fill=COL[c],outline=COL[edge] if edge else None)
    def line(self, pts, c, width=1):self.d.line(self.points(pts),fill=COL[c],width=width)
    def rect(self, box, c):
        x,y,x1,y1=box;self.d.rectangle((x+self.dx,y+self.dy,x1+self.dx,y1+self.dy),fill=COL[c])


def leg(p, hip, foot, lifted, far=False):
    hx,hy=hip;fx,fy=foot
    knee=(hx+fx)//2+(2 if lifted else -1)
    p.poly([(hx-3,hy),(hx+3,hy),(knee+2,40-lifted),
            (fx+2,fy-4),(fx-3,fy-4),(knee-3,40-lifted)],'k' if far else 'n','K')
    p.line([(hx-1,hy+1),(knee,39-lifted),(fx,fy-4)],'E' if far else 'N')
    p.poly([(fx-4,fy-6),(fx+3,fy-6),(fx+3,fy-3),(fx+6,fy-1),
            (fx+6,fy),(fx-4,fy),(fx-5,fy-2)],'n','K')
    p.rect((fx-3,fy-5,fx+2,fy-4),'N')
    p.line([(fx-2,fy-5),(fx+1,fy-5)],'t')
    p.line([(fx-2,fy-2),(fx+3,fy-1)],'N')


def arm(p, near, swing):
    if near:
        p.poly([(30,28),(34,29),(37+swing,32),(36+swing,35),
                (33+swing,36),(31,32)],'S','K')
        p.poly([(31,28),(34,29),(36,31),(33,33),(30,31)],'w','K')
        p.line([(32,29),(34,30)],'W')
        p.poly([(34+swing,34),(37+swing,34),(39+swing,36),
                (38+swing,39),(34+swing,39),(33+swing,37)],'n','K')
        p.rect((35+swing,35,37+swing,36),'N')
        p.line([(36+swing,38),(37+swing,38)],'t')
    else:
        p.poly([(17,28),(20,30),(17+swing,34),(15+swing,36),
                (12+swing,34),(14,30)],'s','K')
        p.poly([(16,28),(19,29),(18,32),(15,33),(13,31)],'w','K')
        p.line([(15,29),(17,30)],'S')
        p.poly([(13+swing,33),(17+swing,34),(17+swing,37),
                (14+swing,39),(11+swing,37),(11+swing,35)],'n','K')
        p.line([(13+swing,35),(15+swing,35)],'N')


def face(p, blink=False, hurt=False, talking=False):
    # More room for the cheeks and swept hair; unequal eye widths turn the face.
    p.poly([(15,15),(18,12),(28,11),(34,14),(36,19),(35,25),
            (31,29),(20,28),(15,25),(13,20)],'n','K')
    p.poly([(17,14),(25,12),(31,13),(34,16),(35,20),(30,24),
            (18,25),(14,22),(14,18)],'O')
    p.poly([(19,17),(24,14),(30,15),(34,18),(34,21),(36,22),
            (36,23),(34,24),(33,27),(29,29),(24,28),(20,26),
            (17,23)],'S','K')
    p.poly([(33,18),(34,20),(33,24),(31,27),(27,28),(30,28),
            (33,26),(34,24),(35,23),(34,22)],'s')
    p.poly([(16,20),(19,20),(20,23),(18,25),(15,24),(14,22)],'S','K')
    p.line([(16,22),(17,22),(17,23)],'s')
    p.poly([(16,14),(21,12),(28,12),(33,14),(36,15),(34,18),
            (31,18),(31,16),(28,19),(27,16),(24,20),(23,17),
            (20,20),(19,24),(17,23),(17,19),(14,20)],'O','n')
    p.line([(17,15),(21,13),(25,13)],'o')
    p.line([(26,14),(29,14),(31,15)],'o')
    p.poly([(14,18),(17,18),(17,21),(14,23),(12,22),(14,21)],'O','n')
    if hurt:
        for x in [24,32]:
            p.line([(x-1,20),(x+1,22)],'K');p.line([(x+1,20),(x-1,22)],'K')
    elif blink:
        p.line([(22,23),(25,23)],'n');p.line([(31,23),(33,23)],'n')
    else:
        p.poly([(23,20),(25,20),(26,21),(26,24),(23,25),(22,24),(22,22)],'K')
        p.rect((24,20,25,22),'W');p.rect((23,24,24,24),'n')
        p.poly([(32,20),(33,20),(34,21),(34,23),(32,24),(31,23),(31,21)],'K')
        p.rect((33,20,33,21),'W');p.rect((32,23,32,23),'n')
        p.line([(23,18),(25,18)],'n');p.rect((32,18,33,18),'n')
    p.rect((20,25,21,25),'p')
    if talking:p.poly([(28,26),(31,25),(31,27),(29,28)],'n')
    else:p.line([(28,26),(30,26),(31,25)],'n')


def hat(p, tail=0):
    # Soft folded cap instead of a hard horizontal brim. No cyan edge.
    p.poly([(6,15+tail),(9,10),(13,6),(19,3),(27,3),(33,5),
            (35,9),(35,12),(31,15),(22,17),(16,16),(13,18+tail),
            (10,21+tail),(6,21+tail),(4,18+tail)],'b','K')
    p.poly([(8,13),(12,8),(18,5),(25,4),(30,6),(32,9),(30,12),
            (23,14),(16,14),(12,17+tail),(8,19+tail),(6,18+tail)],'B')
    p.line([(13,8),(18,5),(24,5)],'L')
    p.line([(12,11),(15,9),(17,8)],'b')
    p.line([(10,13),(9,16+tail),(7,17+tail)],'b')
    p.poly([(16,14),(23,13),(31,11),(35,11),(37,12),(35,14),
            (29,16),(20,18),(15,17)],'b','K')
    p.line([(17,15),(24,14),(31,12),(34,12)],'B')
    # Small clean star, three-value gold instead of an oversized white flare.
    p.poly([(29,7),(30,10),(33,10),(31,12),(32,15),(29,13),
            (27,15),(27,12),(25,10),(28,10)],'o','n')
    p.line([(29,8),(29,11),(27,11)],'Y')
    p.rect((29,10,30,11),'Y')


def draw(frame):
    walking=4<=frame<=11;phase=frame-4 if walking else 0
    stride=[-3,-2,0,2,3,2,0,-2][phase] if walking else 0
    lift=[0,0,1,3,2,0,0,0][phase] if walking else 0
    farlift=[2,0,0,0,0,0,1,3][phase] if walking else 0
    bob=[0,1,1,0,0,1,1,0][phase] if walking else int(frame==1)
    swing=round(-stride/2);tail=[0,-1,-1,0,1,1,0,0][phase] if walking else int(frame==1)
    recoil=-1 if frame==12 else 0
    parts={n:Pen(recoil,bob) for n in LAYERS}
    parts['far-leg']=Pen();parts['near-leg']=Pen()
    # Scarf silhouette includes a broad folded ribbon with a delayed tip.
    s=parts['scarf']
    s.poly([(20,27),(17,28),(13,29),(9,28+tail),(3,29+tail),
            (5,32+tail),(2,35+tail),(9,34+tail),(13,35),(18,31),(23,29)],'r','K')
    s.poly([(4,29+tail),(9,29+tail),(13,31),(18,28),(18,30),
            (13,33),(9,32+tail),(5,33+tail)],'R')
    s.line([(7,30+tail),(11,31+tail)],'p')
    leg(parts['far-leg'],(22,36),(20-stride,45-farlift),farlift,True)
    arm(parts['far-arm'],False,-swing)
    t=parts['torso']
    t.poly([(19,27),(29,27),(33,30),(31,35),(33,39),(28,41),
            (25,39),(22,41),(17,40),(17,35),(15,31)],'r','K')
    t.poly([(19,28),(26,28),(28,31),(25,34),(22,35),(20,38),(18,39),
            (19,33),(17,31)],'R')
    t.line([(20,29),(22,29),(20,32)],'p')
    t.line([(30,32),(28,35),(30,38)],'D')
    t.line([(19,39),(22,39),(24,37)],'R')
    t.poly([(17,34),(22,35),(30,34),(31,36),(23,37),(17,36)],'n','K')
    t.rect((24,34,28,37),'o');t.rect((25,35,27,36),'K');t.rect((25,34,27,34),'Y')
    leg(parts['near-leg'],(28,38),(29+stride,46-lift),lift)
    # Torso overlaps the upper leg without disguising the alternating footfall.
    parts['near-leg'].poly([(25,37),(30,37),(31,39),(28,40),(25,39)],'r','K')
    face(parts['head'],frame==3,frame==12,frame==14)
    hat(parts['head'],tail)
    arm(parts['near-arm'],True,swing)
    d=parts['details']
    d.poly([(19,27),(24,29),(31,27),(33,28),(31,30),(26,32),
            (21,30),(18,29)],'r','K')
    d.poly([(20,27),(25,29),(31,27),(31,29),(26,30),(22,29)],'R')
    d.line([(22,28),(25,29),(29,28)],'p')
    # Tiny utility pouch replaces the idle sheath; the game's sword supplies the blade.
    d.poly([(18,35),(22,36),(22,40),(18,40),(17,38)],'n','K')
    d.line([(18,36),(21,37)],'N');d.rect((20,37,20,38),'o')
    return {k:p.im for k,p in parts.items()}
