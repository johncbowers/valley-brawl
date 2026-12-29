"""Recover true pixels from the reference pictures John supplied: python3 art/extract.py
The source blocks are slightly uneven, so each grid line is placed where the picture actually changes colour."""
import json
from collections import deque
import numpy as np
from PIL import Image

def cuts(energy, size, slack):
    n = len(energy) + 1; lo, hi = int(size * (1 - slack)), int(np.ceil(size * (1 + slack)))
    best = np.full(n + 1, -1e18); prev = np.zeros(n + 1, int); best[0:hi] = 0; prev[0:hi] = -1
    e = np.concatenate([[0], energy, [0]])
    for x in range(lo, n + 1):
        for s in range(lo, hi + 1):
            if x - s < 0: break
            v = best[x - s] + e[x] - 0.02 * energy.max() * (s - size) ** 2 / size
            if v > best[x]: best[x] = v; prev[x] = x - s
    x = n - lo + int(np.argmax(best[n - lo:])); out = []
    while x >= 0: out.append(x); x = prev[x]
    return out[::-1]

def recover(path, size, slack, box=None):
    im = Image.open(path).convert('RGBA'); im = im.crop(box) if box else im; a = np.asarray(im).astype(int); rgb = np.where(a[..., 3:] < 128, 255, a[..., :3])
    grid = []
    for ax in (1, 0): grid.append(cuts(np.minimum(np.abs(np.diff(rgb, axis=ax)).sum(2), 240).sum(1 - ax).astype(float), size, slack))
    xs, ys = grid; out = np.zeros((len(ys) - 1, len(xs) - 1, 4), int)
    for j in range(len(ys) - 1):
        for i in range(len(xs) - 1):
            w, h = xs[i + 1] - xs[i], ys[j + 1] - ys[j]; c = a[ys[j] + h // 4:ys[j + 1] - h // 5, xs[i] + w // 4:xs[i + 1] - w // 5].reshape(-1, 4)
            out[j, i] = np.median(c, axis=0)
    return out

def even(path, cell, box=None):
    # Thomas's pictures have finer cells than the game does, so sample them on an even grid at the game's size.
    im = Image.open(path).convert('RGBA'); im = im.crop(box) if box else im; a = np.asarray(im).astype(int); h, w = int(a.shape[0] / cell), int(a.shape[1] / cell); out = np.zeros((h, w, 4), int)
    for j in range(h):
        for i in range(w):
            c = a[int(j * cell):int((j + 1) * cell), int(i * cell):int((i + 1) * cell)].reshape(-1, 4); m = np.median(c, axis=0); out[j, i] = c[np.abs(c - m).sum(1).argmin()]
    return out

def clear(px, test):
    h, w = px.shape[:2]; gone = np.zeros((h, w), bool); q = deque((y, x) for y in range(h) for x in range(w) if (x in (0, w - 1) or y in (0, h - 1)))
    while q:
        y, x = q.popleft()
        if 0 <= y < h and 0 <= x < w and not gone[y, x] and test(px[y, x], y): gone[y, x] = True; q.extend([(y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)])
    return gone

def pack(px, gone, colours, keep=()):
    # Background colour that bled into edge blocks: drop it at the rim, grey it inside.
    for _ in range(2):
        bled = (px[..., 1] > px[..., 0] + 22) & (px[..., 2] > px[..., 0] + 12) & (px[..., 1] > 90) & ~gone
        rim = np.pad(gone, 1, constant_values=True); rim = rim[:-2, 1:-1] | rim[2:, 1:-1] | rim[1:-1, :-2] | rim[1:-1, 2:]
        gone = gone | (bled & rim)
    inner = bled & ~gone; px = px.copy(); px[inner, 0] = px[inner, 1] = px[inner, 2] = 128
    ys, xs = np.where(~gone); px, gone = px[ys.min():ys.max() + 1, xs.min():xs.max() + 1, :3], gone[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    solid = px[~gone].astype(np.uint8); strip = Image.fromarray(solid[None]); q = strip.quantize(colours, method=Image.Quantize.MEDIANCUT, kmeans=4, dither=0)
    pal = [tuple(min(255, round(v / 8) * 8) for v in q.getpalette()[i * 3:i * 3 + 3]) for i in range(colours)]; idx = np.full(gone.shape, -1); idx[~gone] = np.asarray(q)[0]
    # Small bright details are too few to win a palette entry on their own, so they are named.
    if keep:
        full = pal + [tuple(int(k[i:i + 2], 16) for i in (1, 3, 5)) for k in keep]; near = np.abs(px[:, :, None, :] - np.array(full)[None, None]).sum(3); near[..., len(pal):] -= 10; idx = np.where(gone, -1, near.argmin(2)); pal = full
    chars = [chr(c) for c in range(35, 127) if chr(c) not in '`\\']
    return {'w': idx.shape[1], 'h': idx.shape[0], 'pal': ['#%02x%02x%02x' % p for p in pal], 'rows': [''.join('.' if v < 0 else chars[v + 12] for v in r) for r in idx]}

white = lambda c, y: c[3] < 128 or min(c[:3]) > 225
def sprite(path, size, slack, colours, box=None): s = recover(path, size, slack, box); return pack(s, clear(s, white), colours)
CAP = ('#e02828', '#2858d0', '#f8f8f8', '#e8a828')
def thomas(box): s = even('art/thomas-sprite-source.webp', 8.4, box); return pack(s, clear(s, white), 28, CAP)
def select(path, size, colours, sky, flat=False, keep=()):
    f = even(path, size) if flat else recover(path, size, 0.3); H = f.shape[0]
    return pack(f, clear(f, lambda c, y: sky(c) or (y > H * 0.93 and c[1] > c[0] + 18 and c[2] > c[0] + 8 and c[1] > 50)), colours, keep)
art = {
    'JOHN_SPRITE': sprite('art/john-sprite-source.webp', 13.45, 0.32, 28), 'JOHN_SELECT': select('art/john-select-source.webp', 6.85, 48, lambda c: c[1] > 200 and c[2] > 200 and c[0] < 215),
    # Thomas was drawn facing each way, so the lettering on his cap never comes out backwards.
    'THOMAS_LEFT': thomas((0, 0, 768, 1024)), 'THOMAS_RIGHT': thomas((768, 0, 1536, 1024)), 'THOMAS_SELECT': select('art/thomas-select-source.webp', 5.45, 48, lambda c: c[1] > 200 and c[2] > 180 and c[0] < 200, True, CAP),
}
chars = [chr(c) for c in range(35, 127) if chr(c) not in '`\\']
open('src/art.js', 'w').write('// Made by art/extract.py from the pictures John supplied on 2026-12-28. Do not edit by hand.\n' + ''.join(f'export const {n} = {json.dumps(d)};\n' for n, d in art.items()))
for n, d in art.items():
    print(n, d['w'], d['h']); k = 4 if 'SELECT' in n else 8; im = Image.new('RGB', (d['w'], d['h']), (88, 96, 120))
    for y, r in enumerate(d['rows']):
        for x, ch in enumerate(r):
            if ch != '.': im.putpixel((x, y), tuple(int(d['pal'][chars.index(ch) - 12][i:i + 2], 16) for i in (1, 3, 5)))
    im.resize((d['w'] * k, d['h'] * k), 0).save(f'artifacts/ref-{n}.png')
