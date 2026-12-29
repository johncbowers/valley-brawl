// The Quad at dusk, painted in flat 16-bit colours, in two layers: the scenery, and the terrace the fight is on.
// Coordinates are the painting's own: x = 240 is the middle and y = FLOOR is where fighters stand.
import { Sheet, hex, inside } from './pixels.js';
export const FLOOR = 226, ORIGIN = { x: 110, y: 80 };
class Canvas extends Sheet { constructor() { super(700, 440); } set(x, y, c) { super.set(Math.floor(x) + ORIGIN.x, Math.floor(y) + ORIGIN.y, c); } }
const K = s => s.split(' ').map(hex);
const rnd = seed => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const rect = (s, x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) s.set(x + i, y + j, c); };
const poly = (s, c, ...p) => { const ys = p.map(q => q[1]), xs = p.map(q => q[0]); for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) for (let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x++) if (inside(p, x + 0.5, y + 0.5)) s.set(x, y, c); };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function stones(s, x, y, w, h, c, rh, rw, r) { // c: mortar, dark, mid, light, highlight
  rect(s, x, y, w, h, c[0]);
  for (let j = 0; j < h; j += rh) for (let i = -Math.floor(r() * rw); i < w;) { const l = Math.round(rw * (0.6 + r() * 0.8)), k = 1 + Math.floor(r() * 3), a = Math.max(0, i), b = Math.min(w, i + l - 1); rect(s, x + a, y + j, Math.max(0, b - a), Math.min(rh - 1, h - j), c[k]); if (r() < 0.6) rect(s, x + a, y + j, Math.max(0, b - a), 1, c[Math.min(4, k + 1)]); i += l; }
}
export function paintQuad() {
  const s = new Canvas(), r = rnd(9);
  const sky = K('#181038 #281848 #402058 #602c60 #884060 #b85c58 #e08850 #f8b860');
  for (let y = -80; y < 190; y++) for (let x = -110; x < 590; x++) { const v = Math.pow(Math.max(0, y) / 172, 1.15) * 7, i = Math.min(7, Math.floor(v)); s.set(x, y, sky[Math.min(7, i + (v - i > (BAYER[(y & 3) * 4 + (x & 3)] + 1) / 17 ? 1 : 0))]); }
  for (let i = 0; i < 90; i++) s.set(r() * 700 - 110, r() * 140 - 78, hex(r() < 0.3 ? '#f8f0d8' : '#9888c0'));
  // The long ridge of Massanutten, dropping off at its southern peak.
  const ridge = x => 120 - 16 * Math.exp(-(((x - 92) / 60) ** 2)) - (x < 92 ? 6 : 6 * Math.exp(-(x - 92) / 60)) + Math.sin(x * 0.09) * 1.4 + Math.sin(x * 0.31);
  for (let x = -110; x < 590; x++) for (let y = Math.floor(ridge(x)); y < 190; y++) s.set(x, y, hex(y < ridge(x) + 2 ? '#a06078' : y < ridge(x) + 11 + (x * 7 % 5) ? '#683c68' : '#482c58'));

  const blue = K('#30344c #48506c #606c88 #7888a0 #98a8b8'), lime = K('#706878 #a098a0 #d0c8c0 #f0ece0'), snow = K('#5868a0 #8898c8 #b8c8e8 #e8f0f8 #f8f8f8'), glow = K('#a04820 #e89038 #f8d070 #f8f0b8');
  const win = (x, y, w, h, on) => { rect(s, x - 1, y - 1, w + 2, h + 2, lime[1]); rect(s, x, y, w, h, on ? glow[2] : hex('#202848')); if (on) { rect(s, x, y, w, 2, glow[1]); rect(s, x + 1, y + 3, w - 2, 2, glow[3]); } else rect(s, x, y, 1, h, hex('#485888')); rect(s, x + (w >> 1), y, 1, h, lime[0]); rect(s, x, y + (h >> 1), w, 1, lime[0]); rect(s, x - 2, y + h, w + 4, 1, lime[3]); };
  // Side halls.
  for (const [x, w, dir] of [[-108, 210, 1], [378, 210, -1]]) {
    stones(s, x, 104, w, 84, blue, 5, 12, r); poly(s, snow[2], [x - 5, 104], [x + 14, 82], [x + w - 14, 82], [x + w + 5, 104]); poly(s, snow[3], [x - 2, 101], [x + 14, 83], [x + w - 14, 83], [x + w - 22, 90], [x + 12, 92]); rect(s, x - 5, 103, w + 10, 2, lime[2]); rect(s, x - 5, 105, w + 10, 2, blue[0]);
    for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) win(x + 9 + i * 17, 112 + j * 24, 8, 13, (i * 5 + j * 3 + dir) % 4 !== 0);
    for (const c of [0.2, 0.55, 0.86]) { stones(s, Math.round(x + w * c), 70, 9, 18, blue, 4, 5, r); rect(s, Math.round(x + w * c) - 1, 69, 11, 2, snow[3]); }
  }
  // Wilson Hall.
  const cx = 240;
  stones(s, cx - 92, 100, 184, 86, blue, 5, 12, r); poly(s, snow[2], [cx - 98, 101], [cx - 80, 76], [cx + 80, 76], [cx + 98, 101]); poly(s, snow[3], [cx - 94, 98], [cx - 80, 77], [cx + 70, 77], [cx + 50, 86], [cx - 60, 88]); rect(s, cx - 98, 100, 196, 3, lime[2]); rect(s, cx - 98, 103, 196, 1, blue[0]);
  for (const side of [-1, 1]) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) win(cx + side * (44 + i * 17) - 4, 109 + j * 24, 8, 14, (i + j * 2 + side) % 3 !== 0);
  rect(s, cx - 13, 58, 26, 20, lime[2]); rect(s, cx - 13, 58, 5, 20, lime[3]); rect(s, cx + 8, 58, 5, 20, lime[1]); rect(s, cx - 15, 56, 30, 2, lime[3]);
  for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) { const d = Math.hypot(x, y); if (d < 6.4) s.set(cx + x, 67 + y, d > 5.2 ? hex('#282030') : hex('#f8f0d0')); } rect(s, cx, 63, 1, 5, hex('#282030')); rect(s, cx, 67, 4, 1, hex('#282030'));
  rect(s, cx - 8, 42, 16, 14, glow[2]); for (let i = -8; i < 9; i += 4) rect(s, cx + i, 42, 2, 14, lime[i < 0 ? 3 : 2]); rect(s, cx - 11, 40, 22, 2, lime[3]);
  const gold = K('#704010 #b87820 #e8b030 #f8e080'); for (let y = 0; y < 11; y++) { const w = Math.round(Math.sqrt(1 - ((11 - y) / 11.5) ** 2) * 10); for (let x = -w; x <= w; x++) s.set(cx + x, 29 + y, gold[x < -w * 0.35 && x > -w * 0.7 ? 3 : x < w * 0.3 ? 2 : x < w * 0.75 ? 1 : 0]); } rect(s, cx, 20, 1, 9, gold[2]); rect(s, cx - 1, 24, 3, 2, gold[3]);
  rect(s, cx - 36, 112, 72, 74, blue[1]); for (const x of [-20, -4, 12]) { win(cx + x, 152, 8, 24, true); win(cx + x, 122, 8, 16, true); }
  rect(s, cx - 39, 106, 78, 6, lime[2]); rect(s, cx - 39, 106, 78, 1, lime[3]); rect(s, cx - 39, 112, 78, 2, lime[0]); poly(s, lime[3], [cx - 41, 106], [cx, 88], [cx + 41, 106]); poly(s, lime[2], [cx - 32, 105], [cx, 91], [cx + 32, 105]); poly(s, lime[1], [cx - 18, 104], [cx, 95], [cx + 18, 104]);
  for (let i = 0; i < 6; i++) { const x = cx - 36 + i * 13; rect(s, x, 114, 7, 64, lime[2]); rect(s, x, 114, 2, 64, lime[3]); rect(s, x + 5, 114, 2, 64, lime[1]); rect(s, x - 1, 112, 9, 2, lime[3]); rect(s, x - 1, 176, 9, 3, lime[3]); }
  for (let i = 0; i < 4; i++) { rect(s, cx - 42 - i * 3, 179 + i * 2, 84 + i * 6, 1, lime[3]); rect(s, cx - 42 - i * 3, 180 + i * 2, 84 + i * 6, 1, lime[0]); }

  // Snowy lawn with a brick path.
  for (let y = 186; y < 360; y++) for (let x = -110; x < 590; x++) { const v = 2.2 + Math.sin(x * 0.045 + y * 0.2) * 0.7 + (y - 186) / 40 + (BAYER[(y & 3) * 4 + (x & 3)] - 8) / 26, half = 13 + (y - 186) * 1.7, d = Math.abs(x - cx); s.set(x, y, d < half ? hex((y >> 1) % 2 && (x + (y >> 1) * 3) % 7 === 0 ? '#582c38' : (y >> 1) % 2 ? '#985048' : '#804040') : snow[Math.max(1, Math.min(4, Math.floor(y > 262 ? v - (y - 262) / 22 : v)))]); }
  // Bare trees.
  const twig = (x, y, a, l, w) => { for (let i = 0; i < l; i++) { const q = x + Math.sin(a) * i, z = y - Math.cos(a) * i; rect(s, Math.round(q - w / 2), Math.round(z), Math.max(1, Math.round(w)), 1, hex('#382438')); if (w > 2) s.set(q - w / 2, z, hex('#886078')); } if (l > 5) for (const b of [-0.5, 0.42]) twig(x + Math.sin(a) * l, y - Math.cos(a) * l, a + b + (r() - 0.5) * 0.4, l * 0.7, w * 0.58); };
  twig(122, 200, 0.05, 30, 6); twig(446, 204, -0.06, 32, 6.5);
  // The purple and gold tree.
  const tx = 344, green = K('#081c28 #103830 #205840 #408058 #88b0a0'), lights = [];
  rect(s, tx - 3, 194, 7, 12, hex('#402028'));
  for (let t = 0; t < 7; t++) { const top = 62 + t * 18, w = 13 + t * 6.6; for (let y = 0; y < 27; y++) { const half = w * (y + 3) / 30 + Math.sin(y * 2.1 + t) * 1.5; for (let x = -Math.round(half); x <= half; x++) { if (y > 21 && (x * 5 + t * 3 + 60) % 7 < y - 21) continue; const u = x / half, k = u < -0.45 ? 3 : u < 0.2 ? 2 : u < 0.7 ? 1 : 0; s.set(tx + x, top + y, green[Math.max(0, (y < 4 && t ? k - 1 : k) - ((x * 3 + y * 5 + 90) % 11 === 0 ? 1 : 0))]); if (y > 17 && y < 21 && u < 0.3 && (x + y * 2 + 90) % 5 < 2) s.set(tx + x, top + y, green[4]); } } for (let i = 0; i < 4 + t * 2; i++) { const u = (i + 0.5) / (4 + t * 2) * 2 - 1; lights.push([Math.round(tx + u * w * 0.78), Math.round(top + 16 + (1 - u * u) * 5), (i + t) % 2]); } }
  for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) { const a = Math.atan2(x, -y), d = Math.hypot(x, y), k = Math.cos(((a * 5 / (2 * Math.PI) + 10.5) % 1 - 0.5) * Math.PI) ; if (d < 2.6 + 4.6 * k ** 3) s.set(tx + x, 58 + y, gold[x < 0 ? 3 : 2]); }
  // Lamp posts and a small bronze James Madison.
  const iron = K('#101020 #303850 #687898');
  for (const x of [172, 296]) { rect(s, x, 156, 3, 46, iron[0]); rect(s, x, 156, 1, 46, iron[2]); rect(s, x - 2, 200, 7, 4, iron[0]); rect(s, x - 3, 145, 9, 10, glow[2]); rect(s, x - 2, 147, 5, 6, glow[3]); rect(s, x - 4, 143, 11, 2, iron[0]); rect(s, x - 1, 140, 5, 3, iron[0]); rect(s, x - 3, 155, 9, 2, iron[0]); }
  const bz = K('#281418 #583420 #906030 #d09850'), bx = 66; stones(s, bx - 9, 186, 18, 18, lime, 6, 9, r); rect(s, bx - 11, 184, 22, 2, lime[3]); poly(s, bz[1], [bx - 5, 172], [bx - 4, 160], [bx + 4, 160], [bx + 6, 173], [bx + 3, 184], [bx + 1, 184], [bx, 174], [bx - 2, 184], [bx - 4, 184]); rect(s, bx - 4, 161, 2, 12, bz[3]); rect(s, bx - 1, 161, 2, 9, bz[2]); rect(s, bx - 3, 151, 6, 8, bz[1]); rect(s, bx - 3, 152, 2, 5, bz[3]); rect(s, bx - 4, 154, 1, 5, bz[2]); rect(s, bx + 5, 162, 2, 8, bz[2]);

  return { back: s, front: paintTerrace(r, blue, lime, snow), lights };
}
function paintTerrace(r, blue, lime, snow) {
  const s = new Canvas(), L = -25, W = 530;
  rect(s, L, FLOOR - 5, W, 5, lime[1]); for (let x = L; x < L + W; x++) if (((x + 200) * 7 + (x + 200 >> 3)) % 29 === 0) rect(s, x, FLOOR - 5, 1, 5, lime[0]);
  rect(s, L, FLOOR, W, 9, lime[2]); rect(s, L, FLOOR, W, 2, lime[3]); rect(s, L, FLOOR + 7, W, 2, lime[0]);
  for (let x = L; x < L + W; x += 38) rect(s, x, FLOOR + 1, 1, 7, lime[0]);
  stones(s, L + 8, FLOOR + 9, W - 16, 120, blue, 7, 20, r); rect(s, L + 8, FLOOR + 9, W - 16, 3, blue[0]);
  for (const x of [L + 8, 116, 344, L + W - 28]) { stones(s, x, FLOOR + 9, 20, 120, lime, 9, 12, r); rect(s, x - 1, FLOOR + 9, 1, 120, blue[0]); rect(s, x + 20, FLOOR + 9, 1, 120, blue[0]); }
  for (let i = 0; i < 48; i++) { const x = L + 2 + r() * (W - 24), w = 5 + r() * 16; for (let j = 0; j < w; j++) { const h = Math.round(Math.sin(j / w * Math.PI) * 3); rect(s, x + j, FLOOR - 5 - h, 1, h, snow[3]); } }
  return s;
}
// One hanging balcony; the chains are drawn by the view, since their length changes.
export function paintBalcony(w = 110) {
  const s = new Sheet(w + 4, 20), c = K('#706878 #a098a0 #d0c8c0 #f0ece0'), i = K('#101020 #505c78');
  rect(s, 1, 0, w + 2, 11, i[0]); rect(s, 2, 1, w, 9, c[2]); rect(s, 2, 1, w, 2, hex('#f8f8f8')); rect(s, 2, 8, w, 2, c[0]);
  for (let q = 14; q < w; q += 16) rect(s, 2 + q, 3, 1, 5, c[1]);
  for (let q = 3; q < w - 3; q += 5) rect(s, 2 + q, 11, 1, 1 + (q * 7 % 4), hex('#b8d8f8'));
  return s;
}
