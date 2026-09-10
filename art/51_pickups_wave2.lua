-- Pickups, wave 2: key (16x16), clock (freeze, 16x16), bomb_crate (16x16). Two-frame sparkle/bob.

-- Gold key, ring left, teeth right-down.
local key1 = [[
................
................
................
................
..KKKK..........
.KoWYoK.........
KoYKKKoK........
KoK...KKKKKKKKKK
KoK...KooooooooK
KoYKKKoKKKoKKoKK
.KoooooK.KoK.KoK
..KKKKK..KKK.KKK
................
................
................
................
]]
local key2 = paint(shift(key1, 0, -1), function(x, y, ch)
  if ch == "W" then return "Y" end
  if x == 11 and y == 7 then return "W" end
end)

-- Freeze clock: blue-rimmed alarm clock with gold bells. Hands move between frames.
local clock1 = [[
....KK....KK....
...KooK..KooK...
..KKKKKKKKKKKK..
.KBBBBBBBBBBBBK.
.KBWWWWWWWWWWbK.
KBWWWWWWWWWWWWbK
KBWWWWWWKWWWWWbK
KBWWWWWWKWWWWWbK
KBWWWWWWKKKWWWbK
KBWWWWWWWWWWWWbK
KBWWWWWWWWWWWWbK
.KBWWWWWWWWWWbK.
.KbbbbbbbbbbbbK.
..KKKKKKKKKKKK..
...KK......KK...
................
]]
local clock2 = shift(clock1, 0, -1)
clock2 = paint(clock2, function(x, y, ch)
  -- minute hand swings from 3 o'clock to 6 o'clock
  if y == 7 and (x == 9 or x == 10) then return "W" end
  if x == 8 and (y == 8 or y == 9) then return "K" end
end)

-- Bomb crate: wooden crate with a bomb stencil; fuse spark flickers.
local crate1 = [[
................
................
.KKKKKKKKKKKKKK.
KtttttttttYtttnK
KtNnNNNNNKNNNnnK
KtNnNNNKKKKNNnnK
KtNnNNKkkkkKNnnK
KtNnNKkWkkkkKnnK
KtNnNKkkkkkkKnnK
KtNnNKkkkkkkKnnK
KtNnNNKkkkkKNnnK
KtNnNNNKKKKNNnnK
KtNnNNNNNNNNNnnK
KnnnnnnnnnnnnnnK
.KKKKKKKKKKKKKK.
................
]]
local crate2 = paint(crate1, function(x, y, ch)
  if y == 3 and x == 10 then return "O" end
  if y == 3 and x == 11 then return "Y" end
end)

return {
  { name="key",        kind="pickup", w=16, h=16, anims={ { name="idle", frames={key1, key2}, durs={0.6, 0.2} } } },
  { name="clock",      kind="pickup", w=16, h=16, anims={ { name="idle", frames={clock1, clock2}, dur=0.5 } } },
  { name="bomb_crate", kind="pickup", w=16, h=16, anims={ { name="idle", frames={crate1, crate2}, dur=0.3 } } },
}
