import sys
# usage: splice.py <section-start-marker> <next-section-marker> <newfile>
start, nxt, newf = sys.argv[1], sys.argv[2], sys.argv[3]
src = open('demo/game.js', encoding='utf-8').read()
a = src.index('// ------------------------------------------------------------ ' + start)
b = src.index('// ------------------------------------------------------------ ' + nxt)
new = open(newf, encoding='utf-8').read()
open('demo/game.js', 'w', encoding='utf-8').write(src[:a] + new + src[b:])
print('spliced', start, '->', len(new), 'chars')
