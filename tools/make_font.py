"""Builds Prickle Round, the game's display typeface, from strokes defined here. Output: src/ui/prickle-round.woff2.

Needs fonttools, brotli and shapely. Every glyph is original to this repo.
"""
import math
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from shapely.geometry import LineString, Point
from shapely.ops import unary_union

S = 136          # stroke
h = S / 2
CAP, XH, DESC = 700, 510, -190
T, B, X = CAP - h, h, XH - h   # centre lines: cap top, baseline, x-height
CM, XM = CAP / 2, XH / 2


def line(*p, w=S):
    return LineString(p).buffer(w / 2, quad_segs=10)


def arc(cx, cy, rx, ry, a0, a1, w=S, n=28):
    pts = [(cx + rx * math.cos(math.radians(a0 + (a1 - a0) * i / n)), cy + ry * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]
    return LineString(pts).buffer(w / 2, quad_segs=10)


def ring(cx, cy, rx, ry, w=S):
    return arc(cx, cy, rx, ry, 0, 180, w).union(arc(cx, cy, rx, ry, 180, 360, w))


def dot(x, y, r=h * 1.12):
    return Point(x, y).buffer(r, quad_segs=12)


R = (XH - S) / 2           # radius of a round lowercase letter
CR = (CAP - S) / 2
g = {}
# Lowercase
g['a'] = [ring(h + R, XM, R, R), line((h + 2 * R, X), (h + 2 * R, B))]
g['b'] = [line((h, T), (h, B)), ring(h + R, XM, R, R)]
g['c'] = [arc(h + R, XM, R, R, 48, 312)]
g['d'] = [line((h + 2 * R, T), (h + 2 * R, B)), ring(h + R, XM, R, R)]
g['e'] = [arc(h + R, XM, R, R, 0, 312), line((h + 8, XM - 6), (h + 2 * R, XM - 6), w=S * .82)]
g['f'] = [arc(h + 190, T - 120, 120, 120, 70, 180), line((h + 70, T - 120), (h + 70, B)), line((h, X - 6), (h + 200, X - 6), w=S * .86)]
g['g'] = [ring(h + R, XM, R, R), line((h + 2 * R, X), (h + 2 * R, -40)), arc(h + R, -40, R, 118, 0, -145)]
g['h'] = [line((h, T), (h, B)), arc(h + 160, X - 160, 160, 160, 180, 0), line((h + 320, X - 160), (h + 320, B))]
g['i'] = [line((h, X), (h, B)), dot(h, T + 14)]
g['j'] = [line((h + 60, X), (h + 60, -50)), arc(h - 40, -50, 100, 100, 0, -90), dot(h + 60, T + 14)]
g['k'] = [line((h, T), (h, B)), line((h + 280, X), (h + 20, XM - 20)), line((h + 110, XM + 40), (h + 300, B))]
g['l'] = [line((h, T), (h, B))]
g['m'] = [line((h, X), (h, B)), arc(h + 135, X - 135, 135, 135, 180, 0), line((h + 270, X - 135), (h + 270, B)), arc(h + 405, X - 135, 135, 135, 180, 0), line((h + 540, X - 135), (h + 540, B))]
g['n'] = [line((h, X), (h, B)), arc(h + 155, X - 155, 155, 155, 180, 0), line((h + 310, X - 155), (h + 310, B))]
g['o'] = [ring(h + R + 6, XM, R + 6, R)]
g['p'] = [line((h, X), (h, DESC + h)), ring(h + R, XM, R, R)]
g['q'] = [line((h + 2 * R, X), (h + 2 * R, DESC + h)), ring(h + R, XM, R, R)]
g['r'] = [line((h, X), (h, B)), arc(h + 165, X - 165, 165, 165, 180, 72)]
g['s'] = [arc(h + 128, X - 93, 128, 93, 38, 270, w=S * .94), arc(h + 128, B + 93, 128, 93, 90, -142, w=S * .94)]
g['t'] = [line((h + 90, T - 60), (h + 90, B + 100)), arc(h + 190, B + 100, 100, 100, 180, 285), line((h, X - 6), (h + 200, X - 6), w=S * .86)]
g['u'] = [line((h, X), (h, B + 155)), arc(h + 155, B + 155, 155, 155, 180, 360), line((h + 310, X), (h + 310, B))]
g['v'] = [line((h, X), (h + 165, B), (h + 330, X))]
g['w'] = [line((h, X), (h + 130, B), (h + 260, X - 40), (h + 390, B), (h + 520, X))]
g['x'] = [line((h, X), (h + 300, B)), line((h + 300, X), (h, B))]
g['y'] = [line((h, X), (h + 170, B + 20)), line((h + 330, X), (h + 170, B + 20), (h + 90, DESC + h))]
g['z'] = [line((h, X), (h + 270, X), (h, B), (h + 280, B))]
# Capitals
W = 400
g['A'] = [line((h, B), (h + 215, T), (h + 430, B)), line((h + 90, B + 165), (h + 340, B + 165), w=S * .86)]
g['B'] = [line((h, B), (h, T)), line((h, T), (h + 170, T)), arc(h + 170, T - 137, 150, 137, 90, -90), line((h, CM + 10), (h + 190, CM + 10)), arc(h + 190, B + 147, 170, 147, 90, -90), line((h, B), (h + 190, B))]
g['C'] = [arc(h + CR, CM, CR, CR, 47, 313)]
g['D'] = [line((h, B), (h, T)), line((h, T), (h + 130, T)), arc(h + 130, CM, 270, CR, 90, -90), line((h, B), (h + 130, B))]
g['E'] = [line((h + 310, T), (h, T), (h, B), (h + 310, B)), line((h, CM), (h + 260, CM))]
g['F'] = [line((h + 310, T), (h, T), (h, B)), line((h, CM - 5), (h + 250, CM - 5))]
g['G'] = [arc(h + CR, CM, CR, CR, 50, 345), line((h + 2 * CR - 6, CM - 30), (h + CR + 40, CM - 30))]
g['H'] = [line((h, B), (h, T)), line((h + W, B), (h + W, T)), line((h, CM), (h + W, CM))]
g['I'] = [line((h, B), (h, T))]
g['J'] = [line((h + 280, T), (h + 280, B + 150)), arc(h + 135, B + 150, 145, 150, 0, -150)]
g['K'] = [line((h, B), (h, T)), line((h + 350, T), (h + 20, CM - 30)), line((h + 130, CM + 50), (h + 370, B))]
g['L'] = [line((h, T), (h, B), (h + 290, B))]
g['M'] = [line((h, B), (h, T), (h + 250, B + 150), (h + 500, T), (h + 500, B))]
g['N'] = [line((h, B), (h, T), (h + W, B), (h + W, T))]
g['O'] = [ring(h + CR + 12, CM, CR + 12, CR)]
g['P'] = [line((h, B), (h, T)), line((h, T), (h + 180, T)), arc(h + 180, T - 165, 175, 165, 90, -90), line((h, T - 330), (h + 180, T - 330))]
g['Q'] = [ring(h + CR + 12, CM, CR + 12, CR), line((h + CR + 80, B + 150), (h + 2 * CR + 24, B - 20))]
g['R'] = [line((h, B), (h, T)), line((h, T), (h + 180, T)), arc(h + 180, T - 160, 170, 160, 90, -90), line((h, T - 320), (h + 180, T - 320)), line((h + 190, T - 320), (h + 360, B))]
g['S'] = [arc(h + 175, T - 146, 175, 146, 35, 270), arc(h + 175, B + 142, 180, 142, 90, -145)]
g['T'] = [line((h, T), (h + W, T)), line((h + W / 2, T), (h + W / 2, B))]
g['U'] = [line((h, T), (h, B + 195)), arc(h + 195, B + 195, 195, 195, 180, 360), line((h + 390, T), (h + 390, B + 195))]
g['V'] = [line((h, T), (h + 215, B), (h + 430, T))]
g['W'] = [line((h, T), (h + 160, B), (h + 330, T - 90), (h + 500, B), (h + 660, T))]
g['X'] = [line((h, T), (h + 380, B)), line((h + 380, T), (h, B))]
g['Y'] = [line((h, T), (h + 200, CM), (h + 400, T)), line((h + 200, CM), (h + 200, B))]
g['Z'] = [line((h, T), (h + 350, T), (h, B), (h + 360, B))]
# Figures share one width, so counters do not jitter.
FW = 470
fig = {}
fig['zero'] = [ring(FW / 2, CM, 160, CR)]
fig['one'] = [line((130, T - 100), (260, T), (260, B))]
fig['two'] = [arc(FW / 2, T - 155, 155, 155, 165, -35), line((FW / 2 + 128, T - 243), (85, B), (FW - 78, B))]
fig['three'] = [arc(FW / 2 - 10, T - 137, 145, 137, 150, -90), arc(FW / 2 - 10, B + 150, 165, 150, 90, -150), line((FW / 2 - 30, CM + 14), (FW / 2, CM + 14))]
fig['four'] = [line((300, T), (74, B + 150), (400, B + 150)), line((315, CM + 20), (315, B))]
fig['five'] = [line((370, T), (110, T), (98, CM + 45)), arc(FW / 2 - 15, B + 178, 178, 178, 125, -145)]
fig['six'] = [ring(FW / 2, B + 170, 165, 170), line((FW / 2 + 60, T), (FW / 2 - 130, B + 270))]
fig['seven'] = [line((78, T), (390, T), (190, B))]
fig['eight'] = [ring(FW / 2, T - 135, 138, 135), ring(FW / 2, B + 152, 165, 152)]
fig['nine'] = [ring(FW / 2, T - 170, 165, 170), line((FW / 2 - 60, B), (FW / 2 + 130, T - 270))]
g['period'] = [dot(h, h)]
g['comma'] = [dot(h, h), line((h + 10, h), (h - 40, -70), w=S * .6)]
g['colon'] = [dot(h, h + 20), dot(h, X - 10)]
g['exclam'] = [line((h, T), (h, B + 210)), dot(h, h)]
g['question'] = [arc(h + 145, T - 145, 145, 145, 165, -70), line((h + 170, T - 285), (h + 145, B + 200)), dot(h + 145, h)]
g['quotesingle'] = [line((h * .8, T), (h * .8, T - 90), w=S * .8)]
g['quotedbl'] = [line((h * .8, T), (h * .8, T - 90), w=S * .8), line((h * .8 + 150, T), (h * .8 + 150, T - 90), w=S * .8)]
g['hyphen'] = [line((h, XM), (h + 150, XM), w=S * .9)]
g['plus'] = [line((h, CM), (h + 270, CM)), line((h + 135, CM - 135), (h + 135, CM + 135))]
g['slash'] = [line((h, -40), (h + 240, CAP - 20), w=S * .85)]
g['percent'] = [ring(h + 60, T - 70, 72, 80, w=S * .62), ring(h + 390, B + 70, 72, 80, w=S * .62), line((h + 60, B - 10), (h + 390, T + 10), w=S * .62)]
g['ampersand'] = [line((h + 400, B), (h + 95, CM + 100)), arc(h + 185, T - 110, 110, 110, 215, -35), line((h + 275, T - 175), (h + 60, B + 240)), arc(h + 155, B + 145, 155, 145, 130, 340), line((h + 300, B + 95), (h + 400, B + 250))]
g['parenleft'] = [arc(h + 260, CM, 260, 400, 140, 220)]
g['parenright'] = [arc(h - 200, CM, 260, 400, 40, -40)]
g['multiply'] = [line((h, CM - 120), (h + 230, CM + 110)), line((h + 230, CM - 120), (h, CM + 110))]

names = {c: c for c in 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'}
names |= dict(zip('0123456789', 'zero one two three four five six seven eight nine'.split()))
names |= {'.': 'period', ',': 'comma', ':': 'colon', '!': 'exclam', '?': 'question', "'": 'quotesingle', '\u2019': 'quotesingle', '"': 'quotedbl', '-': 'hyphen', '\u2212': 'hyphen', '+': 'plus', '/': 'slash', '%': 'percent', '&': 'ampersand', '(': 'parenleft', ')': 'parenright', '\u00d7': 'multiply'}
SIDE = 26
glyphs, metrics = {}, {}
for n in ('.notdef', 'space'):
    glyphs[n], metrics[n] = TTGlyphPen(None).glyph(), (215, 0)


def put(name, parts, adv=None):
    shape = unary_union(parts).simplify(0.8)
    x0, _, x1, _ = shape.bounds
    dx = SIDE - x0 if adv is None else 0
    pen = TTGlyphPen(None)
    for poly in (shape.geoms if hasattr(shape, 'geoms') else [shape]):
        for i, r in enumerate([poly.exterior, *poly.interiors]):
            pts = [(round(x + dx), round(y)) for x, y in r.coords[:-1]]
            if r.is_ccw == (i == 0):
                pts.reverse()
            pen.moveTo(pts[0])
            for q in pts[1:]:
                pen.lineTo(q)
            pen.closePath()
    glyphs[name] = pen.glyph()
    metrics[name] = (round(adv or x1 - x0 + 2 * SIDE), round(x0 + dx))


for n, parts in g.items():
    put(n, parts)
for n, parts in fig.items():
    put(n, parts, FW)
cmap = {ord(k): n for k, n in names.items()} | {32: 'space', 160: 'space'}
fb = FontBuilder(1000, isTTF=True)
fb.setupGlyphOrder(list(glyphs)); fb.setupCharacterMap(cmap); fb.setupGlyf(glyphs); fb.setupHorizontalMetrics(metrics)
fb.setupHorizontalHeader(ascent=820, descent=-220)
fb.setupNameTable({'familyName': 'Prickle Round', 'styleName': 'Regular'})
fb.setupOS2(sTypoAscender=820, sTypoDescender=-220, usWinAscent=820, usWinDescent=220, sCapHeight=CAP, sxHeight=XH)
fb.setupPost()
fb.font.flavor = 'woff2'
fb.save('src/ui/prickle-round.woff2')
