-- Deterministic pixel primitives used by authored production assets; all coordinates are integer pixels.
local M={}
function M.canvas(w,h,bg)
 local c={w=w,h=h,p={}}
 for y=0,h-1 do c.p[y]={};for x=0,w-1 do c.p[y][x]=bg or '.' end end
 function c:dot(x,y,v) if self.p[y] and x>=0 and x<self.w then self.p[y][x]=v end return self end
 function c:rect(x,y,w,h,v) for yy=y,y+h-1 do for xx=x,x+w-1 do self:dot(xx,yy,v) end end return self end
 function c:line(x,y,x1,y1,v)
  local dx,dy=math.abs(x1-x),math.abs(y1-y);local sx,sy=x<x1 and 1 or -1,y<y1 and 1 or -1;local e=dx-dy
  while true do self:dot(x,y,v);if x==x1 and y==y1 then break end;local e2=e*2;if e2>-dy then e=e-dy;x=x+sx end;if e2<dx then e=e+dx;y=y+sy end end return self
 end
 function c:oval(x,y,w,h,v)
  for yy=y,y+h-1 do for xx=x,x+w-1 do if ((xx-x+.5-w/2)/(w/2))^2+((yy-y+.5-h/2)/(h/2))^2<=1 then self:dot(xx,yy,v) end end end return self
 end
 function c:grid() local r={};for y=0,self.h-1 do local row={};for x=0,self.w-1 do row[#row+1]=self.p[y][x] end;r[#r+1]=table.concat(row) end;return table.concat(r,'\n') end
 return c
end
function M.anim(name,grid,dur) return {name=name,frames={type(grid)=='table' and grid:grid() or grid},dur=dur or 1} end
return M
