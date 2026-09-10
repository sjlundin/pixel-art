-- crop.lua: --script-param in=... out=... n=3  splits a wide image into n horizontal chunks
local inp, out, n = app.params["in"], app.params["out"], tonumber(app.params["n"] or "3")
local s = Sprite{ fromFile = inp }
local w, h = s.width, s.height
local cw = math.ceil(w / n)
for i = 0, n - 1 do
  local c = Sprite(math.min(cw, w - i*cw), h, ColorMode.RGB)
  local img = Image(s.spec); img:drawSprite(s, 1, Point(0,0))
  c.cels[1].image:drawImage(img, Point(-i*cw, 0))
  c:saveAs(out .. i .. ".png"); c:close()
end
s:close()
