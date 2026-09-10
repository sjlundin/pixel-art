-- 24px actors: original identities, clearer silhouettes, 1px outlines, feet at row 23.
-- Gameplay still uses the original foot position and collision radius.
local P=dofile('C:/dev/pixel-art/art/world/pixel_brush.lua')
local out={}
local function actor(role,pose)
 local c=P.canvas(24,24)
 local robe,shade,hair='R','r','O'
 if role=='fern' then robe,shade,hair='g','h','N' elseif role=='violet' or role=='elwin' then robe,shade,hair='P','v','w'
 elseif role=='sera' then robe,shade,hair='w','L','P' elseif role=='brann' then robe,shade,hair='E','k','n'
 elseif role=='greta' then robe,shade,hair='b','k','N' elseif role=='morrel' then robe,shade,hair='g','h','w'
 elseif role=='marta' then robe,shade,hair='N','n','n' elseif role=='ollo' then robe,shade,hair='P','v','n' end
 local step=pose==2 and -1 or pose==4 and 1 or 0
 c:rect(7+step,20,5,4,'K'):rect(14-step,20,5,4,'K'):rect(8+step,20,3,2,'n'):rect(15-step,20,3,2,'n')
 c:oval(5,11,15,11,'K'):rect(7,13,11,8,robe):rect(15,14,3,7,shade):line(8,14,8,17,'S')
 c:rect(6,18,12,2,'n'):rect(11,18,3,2,'o'):dot(12,18,'Y')
 c:rect(3,14+step,4,6,'K'):rect(4,15+step,2,3,'S'):rect(18,14-step,4,6,'K'):rect(19,15-step,2,3,'S')
 c:oval(5,3,15,12,'K'):oval(6,4,13,10,hair):rect(8,7,11,6,'S'):rect(17,9,2,4,'s'):rect(6,6,3,6,hair)
 if pose==1 then c:line(10,9,11,9,'K'):line(16,9,17,9,'K')
 elseif pose==5 then c:line(10,8,11,10,'K'):line(11,8,10,10,'K'):line(16,8,17,10,'K'):line(17,8,16,10,'K')
 else c:rect(10,8,2,3,'K'):rect(16,8,2,3,'K'):dot(11,8,'W'):dot(17,8,'W') end
 c:dot(9,11,'p'):dot(18,11,'p'):line(13,12,14,12,'n')
 if pose==6 then c:rect(13,11,2,2,'K') end
 if role=='pip' then
  c:oval(4,1,15,7,'K'):oval(5,2,13,5,'B'):line(6,2,13,2,'c'):rect(5,6,17,2,'K'):line(6,6,20,6,'b')
  c:dot(13,2,'Y'):line(11,3,15,3,'Y'):dot(13,4,'W')
  c:rect(6,13,13,2,'o'):line(5,14,2,17+step,'r'):line(5,15,2,18+step,'R')
 elseif role=='fern' then
  c:oval(4,1,16,8,'K'):oval(5,2,14,7,'g'):line(7,2,13,2,'G'):line(7,5,17,5,'h')
  c:line(7,3,3,0,'t'):dot(4,1,'W'):rect(2,10,3,9,'n'):line(2,8,2,15,'t'):line(4,7,4,14,'w')
  c:line(8,14,16,18,'t'):line(21,12,22,16,'N'):line(22,16,20,21,'N'):line(21,12,20,21,'S')
 elseif role=='violet' or role=='elwin' then
  for y=0,6 do local x=12-math.floor(y*.65);c:line(x,y,15+math.floor(y*.55),y,'K');if y>0 then c:line(x+1,y,14+math.floor(y*.55),y,role=='elwin' and 'b' or 'v') end end
  c:rect(3,6,20,2,'K'):line(4,6,21,6,role=='elwin' and 'B' or 'P'):line(8,5,18,5,'o'):dot(14,2,'Y')
  c:rect(21,8,2,15,'K'):line(21,9,21,21,'N'):oval(19,7,5,5,'K'):oval(20,8,3,3,'c'):dot(20,8,'W')
  c:line(8,20,17,20,'o'):dot(10,16,'Y')
  if role=='elwin' then c:line(8,11,12,16,'w'):line(9,11,13,16,'W'):line(18,11,13,17,'L'):line(17,11,13,16,'w'):line(12,13,14,13,'K')
  else c:line(6,9,5,15,'P'):line(7,10,6,16,'u') end
 elseif role=='brann' then
  c:rect(6,4,14,2,'r'):line(7,4,18,4,'R'):line(8,11,11,14,'n'):rect(10,12,7,3,'n'):line(16,12,18,10,'n')
  c:rect(8,15,9,5,'k'):dot(9,16,'w'):rect(20,13,2,9,'N'):rect(17,12,7,4,'K'):rect(18,12,5,2,'L')
 elseif role=='sera' then
  c:line(6,3,6,12,'P'):line(7,2,18,2,'u'):line(18,3,19,12,'v'):line(8,5,18,5,'o')
  c:line(8,14,12,18,'Y'):line(17,14,12,18,'o'):rect(8,20,10,2,'w'):rect(1,15,5,5,'n'):rect(2,15,3,3,'c')
 elseif role=='greta' then
  c:oval(5,1,16,7,'K'):oval(6,2,14,5,'E'):line(7,2,15,2,'w'):rect(13,0,3,4,'R')
  c:rect(3,13,6,8,'K'):rect(4,14,4,6,'B'):line(6,14,6,18,'Y'):rect(20,12,2,9,'w'):line(18,17,23,17,'o')
 elseif role=='morrel' then
  c:rect(8,7,11,4,'K'):rect(9,8,3,2,'c'):rect(15,8,3,2,'c'):dot(10,8,'W'):dot(16,8,'W')
  c:dot(6,2,'W'):dot(17,1,'W'):rect(20,14,2,3,'o'):oval(18,17,6,6,'K'):oval(19,18,4,4,'P'):dot(20,18,'W')
 elseif role=='marta' then
  c:oval(3,2,6,7,'n'):rect(9,15,8,6,'w'):rect(18,16,5,5,'K'):rect(19,17,3,3,'o'):line(18,16,22,16,'W')
 elseif role=='ollo' then
  c:oval(5,1,16,7,'K'):oval(6,2,14,5,'o'):line(8,2,16,2,'Y'):dot(14,4,'R'):line(10,11,12,12,'n'):line(15,12,18,11,'n'):oval(18,17,6,6,'n'):oval(19,18,4,4,'o')
 end
 return c:grid()
end
for _,role in ipairs({'pip','fern','violet','elwin','brann','sera','greta','morrel','marta','ollo'}) do
 local rest=actor(role,0)
 local anims={{name='idle',frames={rest,rest,rest,rest,rest,rest,rest,rest,actor(role,1)},dur=.13}}
 if role=='pip' or role=='fern' or role=='violet' then
  anims[#anims+1]={name='walk',frames={actor(role,2),actor(role,3),actor(role,4),actor(role,3)},dur=.11}
  anims[#anims+1]={name='hurt',frames={actor(role,5)},dur=.3,loop=false}
 else anims[#anims+1]={name='talk',frames={actor(role,6),actor(role,0)},dur=.12} end
 out[#out+1]={name='garden_'..role,w=24,h=24,kind=#anims==3 and 'player' or 'npc',anims=anims}
end
return out
