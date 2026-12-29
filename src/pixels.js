// A tiny 16-bit paint box: shapes become pixels, shaded in a few flat tones with dark outlines.
// No canvas needed, so sprites can be drawn in Node as well as in the browser.
export const hex = s => { const n = parseInt(s.slice(1), 16), q = v => Math.min(255, Math.round(v / 8) * 8); return (q(n >> 16) << 16 | q(n >> 8 & 255) << 8 | q(n & 255)) >>> 0; };
export const ramp = (...c) => c.map(hex); // darkest first; entry 0 doubles as the outline
const LIGHT = [0.42, -0.68, 0.6];

export class Sheet {
  constructor(w, h) { this.w = w; this.h = h; this.px = new Int32Array(w * h).fill(-1); }
  set(x, y, c) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.px[y * this.w + x] = c; }
  get(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.px[y * this.w + x] : -1; }
  stamp(s, dx, dy, flip = false) { for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const c = s.px[y * s.w + (flip ? s.w - 1 - x : x)]; if (c >= 0) this.set(x + dx, y + dy, c); } }
  // Fill from a function returning a colour or -1, then ring the shape with an outline.
  shape(box, fn, line = -1) {
    const [x0, y0, x1, y1] = [Math.max(1, Math.floor(box[0]) - 1), Math.max(1, Math.floor(box[1]) - 1), Math.min(this.w - 2, Math.ceil(box[2]) + 1), Math.min(this.h - 2, Math.ceil(box[3]) + 1)];
    if (x1 < x0 || y1 < y0) return; // wholly outside the frame
    const w = x1 - x0 + 3, hit = new Uint8Array(w * (y1 - y0 + 3)), at = (x, y) => (y - y0 + 1) * w + x - x0 + 1;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const c = fn(x + 0.5, y + 0.5); if (c >= 0) { hit[at(x, y)] = 1; this.px[y * this.w + x] = c; } }
    if (line >= 0) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (!hit[at(x, y)] && (hit[at(x - 1, y)] || hit[at(x + 1, y)] || hit[at(x, y - 1)] || hit[at(x, y + 1)])) this.px[y * this.w + x] = line;
  }
}
export function tone(r, d) { return r[d > 0.86 ? 4 : d > 0.56 ? 3 : d > 0.14 ? 2 : 1]; }
// Tweed: every other pixel one tone darker, as in John's reference sprite.
export function checked(r, d, x, y) { const i = d > 0.5 ? 4 : d > 0.02 ? 3 : 2; return r[(Math.floor(x) + Math.floor(y)) & 1 ? i - 1 : i]; }
export const lit = (nx, ny) => nx * LIGHT[0] + ny * LIGHT[1] + Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)) * LIGHT[2];

export function inside(poly, x, y) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [d, e] = poly[j]; if (b > y !== e > y && x < (d - a) * (y - b) / (e - b) + a) c = !c; }
  return c;
}
const segment = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return [t, x - a[0] - dx * t, y - a[1] - dy * t, dx, dy]; };

// A bent limb. radii at each joint, bulge between them. paint(s, side, d) -> [ramp, shadeShift] ; s runs 0..joints-1.
export function limb(sheet, pts, radii, bulge, paint, line) {
  const m = Math.max(...radii) + 4, xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const turn = pts.length > 2 ? Math.sign((pts[1][0] - pts[0][0]) * (pts[2][1] - pts[1][1]) - (pts[1][1] - pts[0][1]) * (pts[2][0] - pts[1][0])) || 1 : 1;
  sheet.shape([Math.min(...xs) - m, Math.min(...ys) - m, Math.max(...xs) + m, Math.max(...ys) + m], (x, y) => {
    let best = null;
    for (let i = 0; i < pts.length - 1; i++) {
      const [t, ox, oy, dx, dy] = segment(x, y, pts[i], pts[i + 1]), side = Math.sign(dx * oy - dy * ox) * turn;
      const r = radii[i] + (radii[i + 1] - radii[i]) * t + bulge[i] * Math.sin(Math.PI * t) * (side < 0 ? 1 : 0.55), d = Math.hypot(ox, oy) / r;
      if (d <= 1 && (!best || d < best.d)) best = { d, s: i + t, side: side * d, nx: ox / r, ny: oy / r };
    }
    if (!best) return -1;
    const [r, shift = 0, check = false] = paint(best.s, best.side, best.d, x, y), light = lit(best.nx * 0.95, best.ny * 0.95) + shift;
    return shift === null ? r[0] : check ? checked(r, light, x, y) : tone(r, light);
  }, line);
}
// Local drawing space: rotated and moved, so details stay crisp at any angle.
export function local(ox, oy, angle, scale = 1) {
  const c = Math.cos(angle), s = Math.sin(angle);
  return { to: (x, y) => [ox + (x * c - y * s) * scale, oy + (x * s + y * c) * scale], from: (x, y) => { x = (x - ox) / scale; y = (y - oy) / scale; return [x * c + y * s, -x * s + y * c]; } };
}
export function layers(sheet, space, bounds, list, line) {
  const corners = [[bounds[0], bounds[1]], [bounds[2], bounds[1]], [bounds[0], bounds[3]], [bounds[2], bounds[3]]].map(p => space.to(...p)), xs = corners.map(p => p[0]), ys = corners.map(p => p[1]);
  sheet.shape([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], (px, py) => {
    const [x, y] = space.from(px, py); let c = -1;
    for (const l of list) {
      if (l.clip && c < 0) continue;
      if (l.poly && inside(l.poly, x, y)) c = l.c;
      if (l.path) for (let i = 0; i < l.path.length - 1; i++) { const [, ox, oy] = segment(x, y, l.path[i], l.path[i + 1]); if (Math.hypot(ox, oy) <= l.w / 2) c = l.c; }
    }
    return c;
  }, line);
}
