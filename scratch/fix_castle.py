import io, sys
p = 'art/98_castle.lua'
s = open(p, encoding='utf-8').read()


def rep(a, b):
    global s
    assert s.count(a) == 1, a[:80]
    s = s.replace(a, b)


# roofs: slate laid in courses, not random dither. Scalloped course lines read as tiles.
rep('''local function cone(w, h)
  return mk(w, h, function(x, y)
    local half = (w - 1) / 2
    local reach = half * (y + 1) / h
    local d = x - half
    if math.abs(d) > reach then return nil end
    if math.abs(d) >= reach - 1 then return "K" end
    if y >= h - 2 then return "b" end
    if d < -reach * 0.45 then return "c" end
    if d > reach * 0.4 then return "b" end
    if (x + y * 2) % 7 == 0 then return "b" end
    return "B"
  end)
end''',
    '''local function slate(d, reach, y, lit)
  if y % 3 == 2 then return "b" end                      -- the lap of each course
  if (y % 3 == 0) and ((x_off(x_cur) + y) % 4 == 0) then return "b" end
  if d < -reach * lit then return "c" end
  if d > reach * 0.45 then return "b" end
  return "B"
end
-- a steep conical roof `w` wide and `h` tall in blue slate, laid in courses, lit from the left
local function cone(w, h)
  return mk(w, h, function(x, y)
    local half = (w - 1) / 2
    local reach = half * (y + 1) / h
    local d = x - half
    if math.abs(d) > reach then return nil end
    if math.abs(d) >= reach - 1 then return "K" end
    if y >= h - 2 then return "b" end
    if y % 3 == 2 then return "b" end
    if (x + math.floor(y / 3) * 2) % 5 == 0 and y % 3 == 1 then return "b" end
    if d < -reach * 0.45 then return "c" end
    if d > reach * 0.45 then return "b" end
    return "B"
  end)
end''')
# drop the half-written helper that referenced undefined locals
rep('''local function slate(d, reach, y, lit)
  if y % 3 == 2 then return "b" end                      -- the lap of each course
  if (y % 3 == 0) and ((x_off(x_cur) + y) % 4 == 0) then return "b" end
  if d < -reach * lit then return "c" end
  if d > reach * 0.45 then return "b" end
  return "B"
end
''', '')

# the keep's great gabled roof, same course treatment
rep('''  if y >= 24 then return "b" end
  if d < -reach * 0.5 then return "c" end
  if d > reach * 0.35 then return "b" end
  if (x + y * 3) % 9 == 0 then return "b" end
  return "B"''',
    '''  if y >= 24 then return "b" end
  if y % 3 == 2 then return "b" end
  if (x + math.floor(y / 3) * 2) % 5 == 0 and y % 3 == 1 then return "b" end
  if d < -reach * 0.5 then return "c" end
  if d > reach * 0.4 then return "b" end
  return "B"''')

# windows: unlit panes go dark, so only the warm ones draw the eye
rep('''    if lit then
      if y >= h - 3 then return "o" end
      return (x + y) % 3 == 0 and "Y" or "o"
    end
    if y >= h - 3 then return "b" end
    return (x + y) % 3 == 0 and "B" or "b"''',
    '''    if lit then
      if y >= h - 3 then return "o" end
      return (x + y) % 3 == 0 and "Y" or "o"
    end
    if y >= h - 2 then return "K" end
    return (x + y) % 4 == 0 and "b" or "k"''')

# banners: a hanging cloth with a small gold diamond, not a striped stick
rep('''local function banner(w, h, main, dark)
  return mk(w, h, function(x, y)
    if y == 0 then return "o" end
    if y == h - 1 or y == h - 2 then
      local d = math.abs(x - (w - 1) / 2)
      if d < (h - 1 - y) then return nil end
    end
    if y == 3 or y == 4 then return (x % 3 == 1) and "Y" or "o" end
    if x == w - 1 then return "K" end
    if x >= w - 2 then return dark end
    if x <= 0 then return "K" end
    return main
  end)
end''',
    '''local function banner(w, h, main, dark)
  local cx, cy = (w - 1) / 2, math.floor(h * 0.45)
  return mk(w, h, function(x, y)
    if y == 0 then return "K" end
    if y == 1 then return "o" end                          -- the rail it hangs from
    if y >= h - 3 then                                     -- the swallow tail
      local d = math.abs(x - cx)
      if d < (h - 1 - y) then return nil end
    end
    if x == 0 or x == w - 1 then return "K" end
    local d = math.abs(x - cx) + math.abs(y - cy)
    if d <= 1 then return "Y" end                          -- a gold diamond, dead centre
    if d == 2 then return "o" end
    if x >= w - 2 then return dark end
    if x == 1 then return main end
    return main
  end)
end''')
open(p, 'w', encoding='utf-8').write(s)
print('castle art updated')
