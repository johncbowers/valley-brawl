// John and Thomas as 16-bit fighters. Every frame is drawn from a pose: absolute limb angles in degrees,
// 0 = straight down, 90 = forward, 180 = up, -90 = back. "n" limbs are nearer the viewer, "f" limbs lead.
import { Sheet, ramp, limb, local, layers, inside, tone, lit, checked, hex } from './pixels.js';
import { JOHN_SPRITE, JOHN_SELECT, THOMAS_LEFT, THOMAS_RIGHT, THOMAS_SELECT } from './art.js';

export const FRAME = { w: 170, h: 160, x: 80, y: 140 };
const INK = hex('#100808');
const BASE = {
  john: { // Colours sampled from the reference sprite.
    coat: ramp('#180808', '#783808', '#b06010', '#d88820', '#f8a830'), patch: ramp('#180808', '#401008', '#602010', '#782810', '#a05020'), stitch: hex('#f8b848'),
    knit: ramp('#080008', '#101020', '#202048', '#303068', '#404080'), legs: ramp('#100810', '#101020', '#282858', '#303068', '#483c88'), skin: ramp('#180808', '#b04820', '#e07840', '#f8a868', '#f8b880'),
    shoe: ramp('#180808', '#702808', '#a84810', '#e08020', '#f8b040'), sole: hex('#c06018'),
  },
  thomas: {
    coat: ramp('#080008', '#100810', '#201828', '#302440', '#483878'), knit: ramp('#080008', '#100810', '#201828', '#302440', '#483878'), legs: ramp('#080010', '#101020', '#282058', '#302868', '#483c88'),
    skin: ramp('#180808', '#a84828', '#d87040', '#f8a068', '#f8b078'), shoe: ramp('#080008', '#181018', '#382830', '#584850', '#b0a0a8'), sole: hex('#584850'),
  },
};
// Look 0 is the real outfit; the others are for two players picking the same fighter.
const EXTRA = {
  // Spare outfits swap the navy, in the reference art as well as the drawn frames.
  john: [{}, { dye: [0.55, 1.35, 0.55] }, { dye: [2.1, 0.55, 0.5] }, { dye: [1.35, 1.3, 0.72] }],
  thomas: [{}, { dye: [0.55, 1.5, 0.5] }, { dye: [2.1, 0.6, 0.5] }, { dye: [1.4, 1.4, 0.72] }],
};
export const TAGS = { john: ['#f0a030', '#58a070', '#5888b8', '#a080d0'], thomas: ['#6888f0', '#40b0c8', '#d86878', '#70b080'] };
const isNavy = c => (c & 255) > (c >> 16) * 1.25 && (c & 255) > 24 && (c & 255) < 200;
const dye = (c, k) => !k || !isNavy(c) ? c : (Math.min(248, Math.round((c >> 16) * k[0] / 8) * 8) << 16 | Math.min(248, Math.round((c >> 8 & 255) * k[1] / 8) * 8) << 8 | Math.min(248, Math.round((c & 255) * k[2] / 8) * 8));
const outfit = (kind, look) => { const e = EXTRA[kind][look], p = { ...BASE[kind], ...e }; if (e.dye) for (const k of ['knit', 'legs']) p[k] = p[k].map(c => dye(c, e.dye)); return p; };
// Reference pictures, unpacked into colour sheets.
const CHARS = Array.from({ length: 92 }, (_, i) => i + 35).filter(c => c !== 96 && c !== 92).map(c => String.fromCharCode(c));
function unpack(art) { const s = new Sheet(art.w, art.h), pal = art.pal.map(hex); art.rows.forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.') s.set(x, y, pal[CHARS.indexOf(c) - 12]); })); return s; }
const mirrored = a => { const o = new Sheet(a.w, a.h); o.stamp(a, 0, 0, true); return o; };
// Everything is drawn facing right and flipped by the view, so Thomas's left-facing art is stored mirrored:
// the flip then puts the cap's lettering and stripe, and the tattooed arm, the right way round.
const LEFT = mirrored(unpack(THOMAS_LEFT)), REFS = {
  john: { 1: { art: unpack(JOHN_SPRITE), dx: 0 } }, thomas: { 1: { art: unpack(THOMAS_RIGHT), dx: 0 }, [-1]: { art: LEFT, dx: -1.5 } },
};
export const TWO_SIDED = { john: false, thomas: true };
const refFor = (kind, dir) => REFS[kind][dir] || REFS[kind][1], SELECT = { john: unpack(JOHN_SELECT), thomas: unpack(THOMAS_SELECT) };
const dyed = (sheet, k) => { const o = new Sheet(sheet.w, sheet.h); o.px.set(sheet.px); if (k) o.px.forEach((c, i) => { if (c >= 0) o.px[i] = dye(c, k); }); return o; };
export const selectArt = (kind, look) => dyed(SELECT[kind], EXTRA[kind][look].dye);
// Heads come straight from the reference art: the outline to cut along, the turning point, and the belt line for breathing.
const HEAD = {
  john: { at: [39, 17], belt: 62, cut: [[22, -1], [57, -1], [57, 24], [52.6, 30], [51, 34], [44, 34], [40, 31.6], [36.6, 28.4], [34.6, 24.6], [29, 24.6], [25, 21], [22, 12]] },
  thomas: { at: [38, 20], belt: 66, cut: [[20, -1], [56, -1], [56, 16], [53.4, 19], [53.4, 27], [51.6, 31], [51.4, 38.4], [42, 38.4], [37, 34], [33.6, 28.6], [29, 28.4], [24, 25], [20, 18]] },
};
function headPixel(kind, ref, x, y, mood, bare) {
  const u = x - ref.dx, v = y;
  if (kind === 'john') {
    if (mood === 'hurt' && ((u > 40.5 && u < 47 && v > 16.5 && v < 21) || (u > 48.6 && u < 52 && v > 17 && v < 21))) return Math.abs(v - 19 - (u < 48 ? Math.abs(u - 44) * -0.4 + 0.6 : 0)) < 0.8 ? INK : hex('#f8a868');
  } else {
    if (mood === 'hurt' && u > 39 && u < 47 && v > 18.4 && v < 23) return Math.abs(v - 21 + Math.abs(u - 43) * 0.4) < 0.8 ? INK : hex('#f8a068');
    if (mood === 'shout' && u > 43 && u < 50.5 && v > 28 && v < 33) return v < 29.4 ? hex('#f8f8f8') : hex('#480810');
    if (mood === 'shades') { if (u > 38.4 && u < 52.6 && v > 17.6 && v < 23 - (Math.abs(u - 47.4) < 1 ? 2.6 : 0)) return v < 19.6 && ((u > 40 && u < 43) || (u > 48.4 && u < 50)) ? hex('#90a0c8') : INK; if (u > 31 && u < 39 && v > 18.4 && v < 20.4) return INK; }
    if (bare && (v < 13.4 + Math.max(0, 50 - u) * 0.2 || (u < 29 && v < 25))) { // The cap is out flying: close-cropped hair.
      const a = Math.hypot((u - 38.5) / 14, (v - 17) / 14); if (a > 1 || (u < 27 && v > 21)) return -1; if (a > 0.92) return INK;
      return u > 43 - (v - 8) * 0.3 && v > 7.6 ? hex('#f8a068') : hex(u - v * 0.6 > 34 ? '#584048' : '#382830');
    }
  }
  return ref.art.get(Math.floor(x), Math.floor(y));
}
function refHead(s, kind, at, angle, { mood, bare, dir = 1, zoom = 1 } = {}) {
  const ref = refFor(kind, dir), h = HEAD[kind], sp = local(at[0], at[1], angle, zoom), c = [[-19, -21], [19, -21], [-19, 20], [19, 20]].map(q => sp.to(...q)), xs = c.map(q => q[0]), ys = c.map(q => q[1]);
  s.shape([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], (px, py) => {
    const [x, y] = sp.from(px, py), u = x + h.at[0], v = y + h.at[1]; return inside(h.cut, u, v) ? headPixel(kind, ref, u + ref.dx, v, mood, bare) : -1;
  });
}
const rad = d => d * Math.PI / 180, reach = (p, a, l) => [p[0] + Math.sin(rad(a)) * l, p[1] + Math.cos(rad(a)) * l];
const near = (v, c, w) => Math.max(0, 1 - Math.abs(v - c) / w);

const H = Object.fromEntries(Object.entries({
  hd: '#200c08', h1: '#40200c', h2: '#683818', h3: '#986030', gy: '#887c78', gl: '#b0a8a0', b0: '#280c08', b1: '#482818', b2: '#706058',
  s1: '#a05838', s2: '#d08858', s3: '#f0b484', s4: '#ffdcb4', wh: '#f8f8f0', ey: '#301008', lip: '#a04038',
  k0: '#000008', k1: '#101018', k2: '#282838', k3: '#505870', red: '#d03040', blu: '#3868d0', gn: '#90a0c8', t0: '#080408', t1: '#201414', t2: '#403030',
}).map(([k, v]) => [k, hex(v)]));

function hand(sheet, at, angle, skin, kind) {
  const r = skin;
  const sp = local(at[0], at[1], rad(90 - angle), 1.34);
  if (kind === 'open') { layers(sheet, sp, [-4, -7, 12, 7], [{ c: r[2], poly: [[-3, -4], [4, -5], [6, -3], [6, 4], [2, 5], [-3, 4]] }, { c: skin[3], w: 2.2, path: [[4, -4], [10, -5]] }, { c: skin[3], w: 2.2, path: [[5, -1.4], [11, -1.4]] }, { c: skin[2], w: 2.2, path: [[5, 1.4], [10.4, 2]] }, { c: skin[2], w: 2.2, path: [[0, 4], [5, 6.4]] }], skin[0]); return; }
  layers(sheet, sp, [-5, -7, 9, 7], [
    { c: r[2], poly: [[-3, -4], [2, -5.6], [6.6, -5], [7.6, -2], [7.4, 3], [5, 5.2], [-1, 5], [-3, 3]] }, { c: r[3], poly: [[-2, -4], [2, -5.6], [6, -5], [6.6, -2.6], [1, -2]], clip: true },
    { c: skin[3], poly: [[4, -5.4], [7, -4.8], [7.8, -1], [7.4, 4], [4.6, 5], [4, 0]], clip: true }, { c: skin[4], w: 1.4, path: [[6.6, -4], [6.8, -2.6]], clip: true },
    { c: skin[1], w: 0.9, path: [[4.4, -2], [7.6, -1.8]], clip: true }, { c: skin[1], w: 0.9, path: [[4.4, 0.8], [7.6, 0.8]], clip: true }, { c: skin[1], w: 0.9, path: [[4, 3], [7, 3.2]], clip: true }, { c: skin[2], w: 2.6, path: [[0.4, 1], [4, 2.4]], clip: true },
  ], skin[0]);
}

// dir is the way the fighter will face on screen; only fighters in TWO_SIDED look different.
export function drawFrame(kind, pose, look = 0, dir = 1) {
  if (pose.ref !== undefined) { // The fighting stance is the reference sprite itself; breathing sinks everything above the belt.
    const s = new Sheet(FRAME.w, FRAME.h), ref = refFor(kind, dir), r = ref.art, h = HEAD[kind], x0 = FRAME.x - (r.w >> 1), k = EXTRA[kind][look].dye;
    for (let y = r.h - 1; y >= 0; y--) for (let x = 0; x < r.w; x++) {
      const v = y < h.belt ? y - pose.ref : y, c = inside(h.cut, x + 0.5 - ref.dx, v + 0.5) ? headPixel(kind, ref, x + 0.5, v + 0.5, pose.mood, pose.bare) : r.get(x, v);
      if (c >= 0) s.set(x + x0, y + FRAME.y + 1 - r.h, dye(c, k));
    }
    return s;
  }
  if (pose.turn) { // Turn the whole body, limb by limb, so pixels stay crisp.
    const T = pose.turn, limbs = a => [a[0] - T, a[1] - T, (a[2] || 0) + T];
    pose = { ...pose, lean: (pose.lean || 0) + T, head: (pose.head || 0) + T, nl: limbs(pose.nl), fl: limbs(pose.fl), na: limbs(pose.na), fa: limbs(pose.fa) };
  }
  const s = new Sheet(FRAME.w, FRAME.h), p = outfit(kind, look), john = kind === 'john', lean = pose.lean || 0;
  const LEG = [23, 22], ARM = [16.5, 15], TORSO = 31;
  // Hang the body from the lowest foot, unless the pose is airborne.
  const drop = a => Math.cos(rad(a[0])) * LEG[0] + Math.cos(rad(a[1])) * LEG[1];
  const hip = [FRAME.x + (pose.x || 0), FRAME.y - 6 - (pose.air !== undefined ? pose.air + 42 : Math.max(drop(pose.nl), drop(pose.fl)))];
  const neck = [hip[0] + Math.sin(rad(lean)) * TORSO, hip[1] - Math.cos(rad(lean)) * TORSO];
  const across = [Math.cos(rad(lean)), Math.sin(rad(lean))], down = [-Math.sin(rad(lean)), Math.cos(rad(lean))], twist = pose.twist || 0;
  const spot = (u, v) => [neck[0] + across[0] * u + down[0] * v, neck[1] + across[1] * u + down[1] * v];
  const shN = spot(-9.5 + twist, 6.5), shF = spot(8.5 - twist * 0.6, 6);

  const leg = (root, a, side) => {
    const knee = reach(root, a[0], LEG[0]), ankle = reach(knee, a[1], LEG[1]), far = side > 0 ? -0.22 : 0;
    // Shoe first, trouser hem over it.
    const flat = a[2] === undefined ? 0 : a[2], sp = local(ankle[0], ankle[1] + 1, rad(flat), 1.24);
    layers(s, sp, [-7, -5, 14, 7], [
      { c: p.shoe[2], poly: [[-5.4, -4], [3, -4], [7, -0.6], [11.6, 1], [12.4, 4.6], [-5.8, 4.6]] }, { c: p.shoe[3], poly: [[3, -3], [7, -0.6], [11, 1], [10, 2.2], [4, 0.6]], clip: true }, { c: p.shoe[4], w: 1.1, path: [[6.4, 0.4], [9.6, 1.4]], clip: true },
      { c: p.shoe[1], poly: [[-6, 0], [-2, 0.4], [0, 4], [-6, 4]], clip: true }, ...(john ? [{ c: INK, w: 0.9, path: [[1, -2.4], [4.4, -1.8]], clip: true }, { c: INK, w: 0.9, path: [[2.6, -0.4], [6, 0]], clip: true }] : [{ c: hex('#e8a828'), w: 1, path: [[2.4, -3], [2.6, -2.8]], clip: true }, { c: hex('#e8a828'), w: 1, path: [[4.4, -1.2], [4.6, -1]], clip: true }]), { c: p.sole, poly: [[-6, 3.2], [13, 3.4], [12.6, 6], [-6, 6]], clip: true },
    ], INK);
    limb(s, [root, knee, ankle], [10.2, 8, 5.4], [1.2, 1.6], (t, k) => {
      let d = far; d -= 0.5 * near(t, 0.98, 0.09) * (k > 0 ? 1 : 0.2); d += 0.32 * near(t, 0.86, 0.08) * (k < 0 ? 1 : 0); d -= 0.42 * near(t - k * 0.06, 1.72, 0.06) + 0.38 * near(t + k * 0.07, 1.88, 0.05); d -= 0.45 * near(t + k * 0.22, 0.28, 0.07) * (k < 0.4 ? 1 : 0); d -= 0.6 * near(t - k * 0.3, 0.55, 0.07) + 0.6 * near(t + k * 0.32, 1.3, 0.08) + 0.5 * near(t - k * 0.2, 0.92, 0.05); return [p.legs, d];
    }, INK);
  };
  const arm = (root, a, kindOf, dark, inked) => { // t runs shoulder 0, elbow 1, wrist 2
    const elbow = reach(root, a[0], ARM[0]), wrist = reach(elbow, a[1], ARM[1]);
    limb(s, [root, elbow, wrist], john ? [8.2, 7, 5.6] : [8.8, 7, 5], john ? [0.8, 0.9] : [1, 2], (t, k, r0, x, y) => {
      let d = dark - 0.5 * near(t - k * 0.1, 0.86, 0.05) - 0.4 * near(t + k * 0.1, 1.2, 0.05) - 0.36 * near(t - k * 0.14, 0.45, 0.05) + 0.22 * near(t, 0.2, 0.2);
      if (john) {
        const e = Math.hypot((t - 1) / 0.36, (k - 0.34) / 0.6);
        if (e < 1) return e > 0.74 && (Math.floor(x) + Math.floor(y)) % 3 ? [[p.stitch], null] : [p.patch, 0.1];
        return [p.coat, d + 0.12 - 0.5 * near(t - k * 0.12, 0.3, 0.035) - 0.5 * near(t + k * 0.12, 1.62, 0.035), true];
      }
      // Bare arms below a rolled sleeve, with crossed keys inked on his right forearm.
      if (t < 0.56) return [p.coat, d + 0.1]; if (t < 0.66) return [p.coat, null];
      const q = Math.abs((t - 1.42) / 0.3), w = Math.abs((k + 0.05) / 0.62);
      if (inked && q < 1 && w < 1 && (Math.abs(q - w) < 0.26 || (q > 0.62 && w > 0.5 && t < 1.42))) return [[INK], null];
      return [p.skin, dark + 0.2 - 0.4 * near(t - k * 0.2, 1.02, 0.05) - 0.35 * near(k, -0.55, 0.2) * (t > 1.1 ? 1 : 0.4)];
    }, INK);
    hand(s, reach(wrist, a[1], 6.4), a[1], p.skin, kindOf);
  };

  arm(shF, pose.fa, pose.fh, -0.16, dir < 0);
  leg([hip[0] + 4, hip[1]], pose.fl, 1);
  leg([hip[0] - 4, hip[1]], pose.nl, 0);

  // Torso: measured along the spine, v = 0 at the hips and 1 at the neck; u = -1..1 across.
  const width = v => { const k = john ? [[-0.36, 18], [-0.2, 16], [0, 13.6], [0.2, 12.4], [0.36, 12.6], [0.62, 14], [0.8, 14.6], [0.9, 12.6], [0.97, 8], [1.03, 5]] : [[-0.12, 12.4], [0.1, 12], [0.3, 12.2], [0.62, 14.4], [0.8, 15.2], [0.9, 13], [0.97, 8], [1.03, 5]]; if (v <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (v <= k[i][0]) { const t = (v - k[i - 1][0]) / (k[i][0] - k[i - 1][0]); return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * t; } return 0; };
  const sway = pose.sway || 0, hem = john ? -0.26 : -0.1;
  const torso = (x, y) => {
    const dx = x - hip[0], dy = y - hip[1], v = (dx * Math.sin(rad(lean)) - dy * Math.cos(rad(lean))) / TORSO, side = dx * across[0] + dy * across[1] - (v < 0.1 ? (0.1 - v) * sway * 0.6 : 0) - (v > 0.45 ? twist * 0.25 : 0), w = width(v), u = side / w;
    if (v < hem || v > 1.02 || Math.abs(u) > 1) return -1;
    if (john) { // Open jacket over a navy polo, belt and buckle.
      const m = 0.24, o = u - m, gapJ = Math.abs(o) - (v > 0.5 ? 0.3 + (v - 0.5) * 0.14 : 0.3 + Math.max(0, 0.06 - v) * 0.6), lightJ = lit(u * 0.85, v < 0.4 && v > 0.12 ? 0.2 : -0.1);
      if (v < hem + Math.max(0, 0.3 - gapJ) * 0.12) return -1;
      if (gapJ < 0) {
        if (v < 0.02) return v < -0.06 ? -1 : p.legs[2];
        if (v < 0.13) return Math.abs(o) < 0.2 ? (Math.abs(o) < 0.1 && Math.abs(v - 0.075) < 0.028 ? p.patch[1] : hex('#f8a830')) : p.patch[2];
        if (v > 0.86 - Math.abs(o) * 0.5 && Math.abs(o) < 0.26) return v > 0.9 ? p.skin[3] : p.skin[2];
        if (Math.abs(o - 0.02) < 0.05 && (Math.abs(v - 0.76) < 0.022 || Math.abs(v - 0.66) < 0.022)) return hex('#f8f0e0');
        if (v > 0.8) return p.knit[4];
        const f = near(v + o * 0.5, 0.3, 0.05) + near(v + o * 0.5, 0.48, 0.045) + near(v - o * 0.4, 0.62, 0.03); return p.knit[gapJ > -0.09 ? 1 : f > 0.25 ? 1 : lightJ > 0.5 ? 3 : 2];
      }
      if (gapJ < 0.07) return p.coat[0];
      if (v > 0.52 && gapJ < 0.36 && gapJ > 0.29) return p.coat[0]; // lapel edge
      if (o < 0 && Math.abs(gapJ - 0.17) < 0.07 && (Math.abs(v - 0.33) < 0.035 || Math.abs(v - 0.16) < 0.035)) return p.patch[1];
      if (v < 0.06 && v > 0.02 && gapJ > 0.36) return p.coat[0]; // pocket
      return checked(p.coat, lightJ + 0.1 - 0.5 * near(v + u * 0.2, 0.42, 0.03), x, y);
    }
    // Thomas: black V-neck tucked over jeans with copper stitching and a brass button.
    const o = u - 0.24, light = lit(u * 0.92, v > 0.75 ? -0.35 : v < 0.45 && v > 0.1 ? 0.22 : 0);
    if (v < 0.08) { if (Math.hypot(o * 12, (v - 0.02) * TORSO) < 1.5) return hex('#e8a828'); if (v > 0.045) return p.legs[1]; return Math.abs(Math.abs(o) - 0.42) < 0.05 ? hex('#985028') : p.legs[light > 0.5 ? 3 : 2]; }
    if (v < 0.11) return p.coat[0];
    if (v > 0.74 && Math.abs(o) < (v - 0.74) * 1.5) return p.skin[o < 0 ? 2 : 3];
    if (v > 0.7 && Math.abs(o) < (v - 0.7) * 1.5) return p.coat[0];
    return tone(p.coat, light - 0.5 * near(v + u * 0.2, 0.3, 0.035) - 0.45 * near(v - u * 0.16, 0.46, 0.03) - 0.4 * near(v + u * 0.12, 0.2, 0.025));
  };
  limb(s, [spot(1, 3), spot(2.4, -7)], john ? [5, 4.8] : [7, 6.4], [0], () => [p.skin, -0.3], INK);
  s.shape([Math.min(hip[0], neck[0]) - 22, neck[1] - 6, Math.max(hip[0], neck[0]) + 22, hip[1] + 16], torso, INK);
  if (john) { // Polo collar points
    layers(s, local(...spot(3.4, 2.4), rad(lean)), [-10, -5, 10, 7], [{ c: p.knit[3], poly: [[-8, -2.4], [-4.4, -3.4], [-0.6, 5], [-6, 4.4]] }, { c: p.knit[4], poly: [[3.4, -3], [6.6, -2], [6.6, 4], [2.4, 5]] }], INK);
  }
  const face = spot(3 + (pose.hx || 0), (john ? -15 : -15.6) + (pose.hy || 0));
  refHead(s, kind, face, rad(pose.head || 0), { mood: pose.mood, bare: pose.bare, dir });
  if (pose.prop === 'guitar') {
    layers(s, local(...spot(1, 22), rad(-24)), [-17, -9, 38, 9], [
      { c: hex('#d8a868'), poly: [[6, -1.8], [30, -1.4], [30, 1.6], [6, 2]] }, { c: hex('#885020'), w: 0.9, path: [[6, 1.4], [30, 1.2]], clip: true }, { c: hex('#181820'), poly: [[30, -3], [36, -4], [37, 1.6], [30, 2.4]] },
      { c: hex('#b01828'), poly: [[-15, -5], [-9, -8], [-3, -5], [4, -8], [9, -6], [6, -2.4], [8, 2.6], [10, 5], [4, 7.6], [-3, 5.4], [-9, 8], [-15, 5.6], [-16, 0]] }, { c: hex('#e84848'), poly: [[-14, -4.6], [-9, -7.6], [-3, -4.4], [4, -7], [6, -5], [-3, -2.6], [-12, -3]], clip: true }, { c: hex('#680818'), poly: [[-15.6, 2], [-9, 5.4], [-3, 3.4], [4, 5.4], [9, 4], [4, 7.6], [-3, 5.4], [-9, 8], [-15, 5.6]], clip: true },
      { c: hex('#f0ecd8'), poly: [[-6, -2.4], [3, -3], [5, 1], [0, 3.4], [-6, 2.4]], clip: true }, { c: hex('#202028'), w: 1.2, path: [[-4, -1.6], [-4, 2]], clip: true }, { c: hex('#202028'), w: 1.2, path: [[0.6, -2], [0.6, 2]], clip: true }, { c: hex('#c8d0d8'), w: 0.8, path: [[-10, 0], [35, -0.6]], clip: true },
    ], INK);
    hand(s, spot(22, 13), 170, p.skin);
  }
  if (pose.prop === 'eraser') { const e = reach(shN, pose.na[0], ARM[0]), w = reach(e, pose.na[1], ARM[1] + 7); drawEraser(s, w[0], w[1], 0.5); }
  arm(shN, pose.na, pose.nh, 0, dir > 0);
  return s;
}

export function drawEraser(s, x, y, angle) {
  layers(s, local(x, y, angle), [-7, -4, 7, 4], [{ c: hex('#b87838'), poly: [[-6, -3.4], [6, -3.4], [6, 0], [-6, 0]] }, { c: hex('#e0a860'), w: 1, path: [[-5, -2.8], [5, -2.8]], clip: true }, { c: hex('#505868'), poly: [[-6, 0], [6, 0], [6, 3.6], [-6, 3.6]] }, { c: hex('#e8ecf0'), w: 1.1, path: [[-6, 3], [6, 3]], clip: true }], INK);
}

// Each animation is a list of [pose, frames held at 60 per second].
const base = { lean: 3, nl: [-44, -20], fl: [52, 12], na: [6, 138], fa: [30, 138] };
const B = o => ({ ...base, ...o });
// Thomas squares up lower and wider, lead fist out.
const T = o => ({ ...base, lean: 0, na: [4, 140], fa: [46, 130], ...o });

const A = o => B({ air: 0, ...o }), TA = o => T({ air: 0, ...o });
const TUCK = { nl: [96, -30, 20], fl: [112, -14, 20], na: [50, 120], fa: [62, 126] };
const spin = (o, n, dir = 1) => Array.from({ length: n }, (_, i) => A({ ...o, turn: dir * i * 360 / n }));
const LIMP = { nl: [30, -20, 10], fl: [62, 10, 0], na: [96, 70], fa: [112, 84], lean: -30, nh: 'open', head: -14, mood: 'hurt' };
const same = (john, thomas) => ({ john, thomas });

// Looping animations: [ticks per frame, poses]
const stand = [{ ref: 0 }, { ref: 0 }, { ref: 1 }, { ref: 1 }];
const stride = (lean, arms) => [
  [[48, 10], [-26, -66, 40], [-52, 36], [58, 142]], [[22, 0], [-10, -88, 60], [-24, 64], [30, 120]], [[-10, -18, 10], [32, -48, 20], [18, 102], [-8, 82]],
  [[-26, -66, 40], [48, 10], [56, 142], [-48, 40]], [[-10, -88, 60], [22, 0], [30, 120], [-22, 66]], [[32, -48, 20], [-10, -18, 10], [-8, 82], [18, 102]],
].map(([nl, fl, na, fa], i) => B({ lean: lean + (i % 3 === 1 ? 2 : 0), nl, fl, na, fa, sway: -7, ...arms }));
export const LOOPS = {
  idle: [8, stand], run: [5, same(stride(16), stride(24))],
  rise: [8, same([A({ lean: 8, nl: [-14, -50, 30], fl: [74, -20, 16], na: [40, 120], fa: [100, 150], sway: -6 })], [TA({ lean: 2, nl: [70, -40, 10], fl: [-10, -50, 30], na: [-50, 20], fa: [70, 130] })])],
  fall: [8, same([A({ lean: 4, nl: [-10, -30, 20], fl: [44, -10, 10], na: [-70, -110], fa: [80, 130], sway: 6 }), A({ lean: 4, nl: [-14, -34, 22], fl: [48, -6, 10], na: [-78, -120], fa: [86, 138], sway: 9 })], [TA({ nl: [-20, -60, 30], fl: [36, -20, 10], na: [-80, -120], fa: [74, 100] }), TA({ nl: [-24, -64, 32], fl: [40, -16, 10], na: [-88, -130], fa: [80, 108] })])],
  helpless: [9, [A({ ...LIMP, mood: null, lean: 4, na: [-140, 170], fa: [150, 176] }), A({ ...LIMP, mood: null, lean: 0, na: [-150, 178], fa: [158, 170] })]],
  crouch: [8, [B({ lean: 16, nl: [-70, 18, 0], fl: [84, -26], na: [20, 120], fa: [46, 136] })]],
  shield: [8, [B({ lean: 0, nl: [-34, -2], fl: [44, -20], na: [52, 160], fa: [58, 168], head: 6 })]],
  hurt: [8, [B({ lean: -24, nl: [-10, -30], fl: [40, 14], na: [70, 60], fa: [84, 70], nh: 'open', head: -18, mood: 'hurt', sway: 8 })]],
  tumble: [4, spin(LIMP, 8, -1)], roll: [3, spin({ ...TUCK, lean: 40 }, 8)], dodge: [8, [A({ ...TUCK, lean: -18 })]],
  dazed: [14, [B({ lean: 8, nl: [-14, 0], fl: [18, -4], na: [4, 8], fa: [12, 16], head: -12, mood: 'hurt' }), B({ lean: 2, nl: [-14, 0], fl: [18, -4], na: [-4, 0], fa: [4, 8], head: 12, mood: 'hurt', hx: 1 })]],
  ledge: [16, [A({ lean: -4, nl: [2, -16, 20], fl: [18, -10, 10], na: [158, 166], fa: [162, 170] }), A({ lean: -4, nl: [6, -10, 20], fl: [22, -4, 10], na: [158, 166], fa: [162, 170], hy: 0.6 })]],
  win: [26, same([B({ lean: 0, nl: [-8, -4], fl: [10, 2], na: [-164, 178], fa: [40, -50] }), B({ lean: -2, nl: [-8, -4], fl: [10, 2], na: [-170, 172], fa: [40, -50], hy: -0.6 })], [T({ lean: -8, nl: [-24, -8], fl: [28, -4], na: [-10, 50], fa: [40, 130], prop: 'guitar', head: -6 }), T({ lean: -11, nl: [-24, -8], fl: [28, -4], na: [-26, 76], fa: [40, 130], prop: 'guitar', head: -10, mood: 'shout' })])],
};
// Attacks: w = wind-up, h = while it can hit (loop sets ticks per frame), r = recovery.
const M = (w, h, r, loop = 0) => ({ w, h, r, loop });
const DROP = o => A({ lean: 62, nl: [-50, -84, 30], fl: [-16, -96, 30], na: [34, -168], fa: [-70, -110], head: -30, mood: 'shout', ...o });
const lecternRun = i => B({ lean: 24, na: [66, 86], fa: [72, 92], nl: i ? [44, 6] : [-34, -60, 34], fl: i ? [-30, -58, 34] : [46, 8], x: 2, head: -8, mood: 'shout', sway: -8 });
export const MOVES = {
  john: {
    jab: M([B({ lean: 2, na: [-40, 70], twist: -2 })], [B({ lean: 14, nl: [-38, -20], fl: [44, -4], na: [86, 90], fa: [10, 130], twist: 5, x: 5, mood: 'shout' })], [B({ lean: 9, na: [50, 110], twist: 2 })]),
    side: M([B({ lean: -8, nl: [-34, -14], fl: [28, -4], na: [-62, 40], fa: [70, 110], twist: -4 })], [B({ lean: 20, nl: [-46, -28], fl: [56, 0], na: [82, -160], fa: [-30, 40], twist: 8, x: 8, sway: -10, mood: 'shout' })], [B({ lean: 12, na: [60, 170], twist: 3, x: 4 })]),
    up: M([B({ lean: 16, nl: [-50, -10], fl: [62, -34], na: [-10, 60] })], [B({ lean: -8, nl: [-14, -4], fl: [20, -4], na: [172, 178], fa: [-20, 60], twist: 4, hx: -2, head: -14, mood: 'shout' })], [B({ lean: 2, na: [110, 160] })]),
    // Both fists into the paving.
    down: M([B({ lean: -12, nl: [-30, -6], fl: [34, -8], na: [168, -170], fa: [160, 178], mood: 'shout' })], [B({ lean: 48, nl: [-62, -26], fl: [80, -22], na: [6, 4], fa: [30, 14], head: -24, mood: 'shout' })], [B({ lean: 30, nl: [-50, -18], fl: [66, -20], na: [10, 60], fa: [34, 80], head: -12 })]),
    nair: M([A({ ...TUCK, lean: 10 })], [A({ lean: 6, nl: [20, -40, 20], fl: [56, -24, 10], na: [-88, -92], fa: [88, 92], mood: 'shout' }), A({ lean: -4, nl: [50, -20, 20], fl: [24, -44, 10], na: [92, 88], fa: [-80, -88], twist: 6, mood: 'shout' })], [A({ lean: 4 })], 4),
    fair: M([A({ lean: -14, nl: [-20, -60, 30], fl: [30, -30, 10], na: [160, -168], fa: [150, 176] })], [A({ lean: 24, nl: [-30, -70, 40], fl: [30, -50, 20], na: [72, 66], fa: [80, 72], x: 4, sway: -8, mood: 'shout' })], [A({ lean: 18, na: [30, 60], fa: [40, 70] })]),
    uair: M([A({ lean: 14, nl: [50, -30, 10], fl: [70, -20, 10], na: [20, 100], fa: [10, 110] })], [A({ lean: -6, nl: [-10, -20, 30], fl: [30, -50, 20], na: [168, 176], fa: [160, 172], head: -14, mood: 'shout' })], [A({ lean: 4, na: [100, 150] })]),
    dair: M([A({ nl: [100, -10, 10], fl: [112, 0, 10], na: [140, 160], fa: [130, 160] })], [A({ lean: -4, nl: [2, 0], fl: [12, 4], na: [148, 166], fa: [140, 160], x: -2, mood: 'shout' })], [A({ nl: [20, -20], fl: [40, -20] })]),
    nspecial: M([B({ lean: -10, na: [-120, 170], fa: [80, 90], twist: -4, prop: 'eraser' })], [B({ lean: 18, nl: [-40, -24], fl: [48, -4], na: [80, 88], fa: [-30, 30], nh: 'open', twist: 6, x: 6, mood: 'shout' })], [B({ lean: 12, na: [50, 80], nh: 'open' })]),
    sspecial: M([B({ lean: -6, na: [40, 80], fa: [50, 86] }), B({ lean: 12, na: [60, 84], fa: [66, 90] })], [lecternRun(0), lecternRun(1)], [B({ lean: -14, nl: [-10, 0], fl: [50, 30, -20], na: [70, 86], fa: [76, 92] })], 5),
    uspecial: M([B({ lean: 14, nl: [-56, 0], fl: [68, -30], na: [-30, -10], fa: [20, 40] })], [A({ lean: 0, nl: [-8, -24, 30], fl: [40, -40, 20], na: [164, 176], fa: [152, 172], nh: 'open', fh: 'open', head: -12, mood: 'shout' }), A({ lean: -4, nl: [-4, -18, 30], fl: [34, -34, 20], na: [158, 170], fa: [160, 178], nh: 'open', fh: 'open', head: -12, mood: 'shout' })], [A({ na: [120, 150], fa: [120, 150] })], 5),
    dspecial: M([A({ lean: -10, nl: [60, -30, 10], fl: [80, -10, 10], na: [150, -60], fa: [60, 110] }), A({ lean: 20, nl: [20, -50, 20], fl: [40, -40, 20], na: [120, -120], fa: [30, 60] })], [DROP({})], [B({ lean: 40, nl: [-66, 0], fl: [84, -24], na: [30, 120], fa: [40, 100], head: -14 })]),
  },
  thomas: {
    jab: M([T({ fa: [10, 120], twist: -2 })], [T({ lean: 4, nl: [-14, -40, 16], fl: [40, -8], fa: [88, 92], na: [-30, 60], twist: -4, x: 4, mood: 'shout' })], [T({ fa: [60, 110] })]),
    side: M([B({ lean: -10, nl: [70, -40, 10], fl: [6, -6], na: [-20, 90], fa: [60, 140] })], [B({ lean: -30, nl: [98, 94, -80], fl: [-8, -4], na: [-40, 20], fa: [36, 110], sway: 6, mood: 'shout' })], [B({ lean: -8, nl: [60, -30, 10], fl: [4, -4] })]),
    up: M([T({ lean: 4, nl: [60, -50, 20], fl: [6, -8] })], [T({ lean: -46, nl: [140, 146, -130], fl: [-6, -2], na: [-60, -20], fa: [10, 80], mood: 'shout' })], [T({ lean: -10, nl: [70, -20, 0], fl: [4, -4] })]),
    // A spinning sweep: front, then back.
    down: M([B({ lean: 26, nl: [-78, 30], fl: [86, -34], na: [10, 40], fa: [30, 60] })], [B({ lean: -26, nl: [64, 74, -50], fl: [66, -72, 20], na: [-40, -10], fa: [40, 100], x: -4, mood: 'shout' }), B({ lean: 34, nl: [-60, -72, 40], fl: [72, -58, 0], na: [30, 6], fa: [60, 30], x: 4, head: -14, mood: 'shout' })], [B({ lean: 22, nl: [-70, 16], fl: [80, -28] })]),
    nair: M([TA({ ...TUCK, lean: 6 })], [TA({ lean: 0, nl: [-78, -84, 60], fl: [82, 86, -60], na: [-60, -100], fa: [70, 110], mood: 'shout' })], [TA({})]),
    fair: M([TA({ lean: -6, nl: [96, -30, 10], fl: [-20, -70, 30] })], [TA({ lean: -34, nl: [92, 92, -70], fl: [50, -40, 10], na: [-60, -20], fa: [20, 90], x: 2, mood: 'shout' })], [TA({ lean: -10, nl: [70, 0, 0], fl: [10, -50, 20] })]),
    // Pedalling a bike that isn't there, upside down.
    uair: M([TA({ ...TUCK, turn: -40 })], [TA({ lean: -66, nl: [166, 172, -150], fl: [120, 60, -80], na: [-70, -40], fa: [-40, 0], mood: 'shout' }), TA({ lean: -66, nl: [120, 60, -80], fl: [166, 172, -150], na: [-70, -40], fa: [-40, 0], mood: 'shout' })], [TA({ lean: -30, nl: [90, 0, 0], fl: [70, -10, 0] })], 3),
    dair: M([TA({ nl: [90, -40, 10], fl: [70, -50, 10], na: [110, 150] })], [TA({ lean: -14, nl: [16, 14, 50], fl: [-6, -84, 60], na: [-120, -150], fa: [110, 150], mood: 'shout' })], [TA({ nl: [30, -20], fl: [20, -40] })]),
    nspecial: M([T({ lean: -8, nl: [-26, -10], fl: [34, -6], na: [-40, 110], fa: [40, 130], prop: 'guitar' })], [T({ lean: -14, nl: [-34, -16], fl: [40, -4], na: [-4, 44], fa: [40, 130], prop: 'guitar', head: -8, mood: 'shout' })], [T({ lean: -12, nl: [-34, -16], fl: [40, -4], na: [-24, 70], fa: [40, 130], prop: 'guitar', head: -4, mood: 'shout' })]),
    sspecial: M([T({ lean: -8, na: [120, -170], fa: [60, 90] })], [T({ lean: 14, nl: [-30, -16], fl: [44, -6], na: [84, 88], fa: [-20, 40], nh: 'open', x: 4, bare: true })], [T({ lean: 6, na: [50, 80], nh: 'open', bare: true })]),
    uspecial: M([T({ lean: 30, nl: [-50, 0], fl: [60, -30], na: [40, 70], fa: [46, 76] })], [TA({ lean: 40, nl: [50, -30, 10], fl: [76, 0, 10], na: [56, 80], fa: [62, 86], head: -20, mood: 'shout' }), TA({ lean: 40, nl: [76, 0, 10], fl: [50, -30, 10], na: [56, 80], fa: [62, 86], head: -20, mood: 'shout' })], [TA({ lean: 20, na: [60, 90], fa: [66, 96] })], 4),
    dspecial: M([T({ lean: -2, nl: [-6, -4], fl: [12, -2], na: [40, 130] })], [T({ lean: -6, nl: [-8, -4], fl: [12, 0], na: [58, 156], fa: [8, 14], head: 8, mood: 'shades' })], [T({ lean: -4, nl: [-8, -4], fl: [12, 0], na: [40, 110], fa: [10, 20] })]),
    riposte: M([T({ lean: 0, nl: [70, -40, 10], fl: [6, -6] })], [T({ lean: -30, nl: [98, 94, -80], fl: [-8, -4], na: [58, 150], fa: [10, 40], sway: 6, mood: 'shout' })], [T({ nl: [40, -30, 10], fl: [4, -4] })]),
  },
};

// Which drawing shows this fighter right now?
export function poseFor(f, time) {
  const loop = (name, t = time) => { const [hold, set] = LOOPS[name], list = Array.isArray(set) ? set : set[f.kind]; return list[Math.floor(Math.max(0, t) / hold) % list.length]; };
  if (f.state === 'attack') {
    const v = f.move, a = MOVES[f.kind][f.moveId], pick = (list, k) => list[Math.max(0, Math.min(list.length - 1, Math.floor(k * list.length)))], t = f.t - v.startup;
    if (t <= 0) return pick(a.w, f.t / v.startup);
    if (t <= v.active) return a.loop ? a.h[Math.floor(t / a.loop) % a.h.length] : pick(a.h, (t - 1) / v.active);
    return t - v.active < v.recovery * 0.35 ? a.h.at(-1) : pick(a.r, 0);
  }
  if (f.state === 'stun') return !f.ground && f.launched > 9 ? loop('tumble') : loop('hurt');
  if (f.state === 'roll') { const list = LOOPS.roll[1], n = Math.floor(Math.min(1, f.t / 20) * 8) % 8; return list[f.roll === f.face ? n : (8 - n) % 8]; }
  if (f.state === 'landing') return loop('crouch');
  if (['shield', 'dodge', 'dazed', 'ledge', 'helpless'].includes(f.state)) return loop(f.state);
  if (f.state === 'respawn') return loop('idle');
  if (!f.ground) return loop(f.vy > 0 ? 'rise' : 'fall');
  if (f.crouch) return loop('crouch');
  if (Math.abs(f.vx) > 0.9) return loop('run', Math.abs(f.x) * 14 * 5 / 7 + 1000);
  return loop('idle', time + f.slot * 11);
}
export const allPoses = kind => [...Object.values(LOOPS).flatMap(([, set]) => Array.isArray(set) ? set : set[kind]), ...Object.values(MOVES[kind]).flatMap(m => [...m.w, ...m.h, ...m.r])];
export const loopPose = (kind, name, time) => { const [hold, set] = LOOPS[name], list = Array.isArray(set) ? set : set[kind]; return list[Math.floor(time / hold) % list.length]; };

// Bigger head for menus, score cards and the marker when someone is off screen.
export function drawPortrait(kind, look, size = 48, zoom = 1.4) {
  const s = new Sheet(size, size), p = outfit(kind, look), at = local(size * 0.46, size * 0.52, 0, zoom);
  layers(s, at, [-20, 8, 20, 30], [{ c: p.coat[2], poly: [[-20, 30], [-16, 18], [-6, 13], [8, 14], [16, 19], [19, 30]] }, { c: p.coat[3], poly: [[4, 16], [9, 15], [16, 20], [18, 30], [10, 30]], clip: true }, { c: p.knit[2], poly: [[-4, 12], [7, 13], [4, 30], [0, 30]], clip: true }], INK);
  refHead(s, kind, [size * 0.46, size * 0.52], 0, { zoom: zoom * (kind === 'john' ? 0.92 : 0.86) });
  return s;
}
// Props
export function drawLectern() {
  const s = new Sheet(40, 56), [d, a, b, c, e] = ramp('#180800', '#482010', '#784020', '#a86838', '#d09858'), sp = local(20, 54, 0);
  layers(s, sp, [-18, -52, 18, 0], [{ c: b, poly: [[-11, -40], [11, -40], [12, -5], [-12, -5]] }, { c: a, poly: [[5, -40], [11, -40], [12, -5], [6, -5]], clip: true }, { c: c, w: 1.4, path: [[-9, -38], [-10, -7]], clip: true }, { c: c, poly: [[-16, -42], [14, -50], [16, -44], [-14, -37]] }, { c: e, w: 1.2, path: [[-15, -42], [13, -49]], clip: true }, { c: hex('#f8f4e8'), poly: [[-9, -44.6], [7, -48.8], [8, -46.6], [-8, -42.4]], clip: true }, { c: hex('#801830'), poly: [[-7, -34], [4, -34], [4, -14], [-1.5, -10], [-7, -14]] }, { c: hex('#e8b030'), w: 1.3, path: [[-4, -28], [1, -28], [1, -20], [-4, -20], [-4, -28]], clip: true }, { c: a, poly: [[-15, -7], [15, -7], [15, -3], [-15, -3]] }, { c: d, w: 5, path: [[-10, -2.4], [-9.9, -2.4]] }, { c: d, w: 5, path: [[10, -2.4], [10.1, -2.4]] }, { c: hex('#98a0b0'), w: 1.4, path: [[-10, -2.4], [-9.9, -2.4]], clip: true }, { c: hex('#98a0b0'), w: 1.4, path: [[10, -2.4], [10.1, -2.4]], clip: true }], INK); return s;
}
export function drawWheel(turn) {
  const s = new Sheet(60, 60);
  s.shape([1, 1, 59, 59], (x, y) => { const dx = x - 30, dy = y - 30, d = Math.hypot(dx, dy), a = ((Math.atan2(dy, dx) - turn) / (Math.PI * 2) * 10 % 1 + 1) % 1; if (d > 26) return -1; if (d > 23) return hex(dy < -10 ? '#585c70' : '#181820'); if (d > 20.6) return hex(dx - dy > 8 ? '#f07078' : '#c02838'); if (d < 3.4) return hex('#c8d0d8'); return Math.abs(a - 0.5) * d < 1.1 ? hex('#a0a8b8') : -1; }, INK); return s;
}
export function drawCap(n) {
  const s = new Sheet(40, 24), flip = n === 2, thin = n % 2, at = local(20, 20, 0);
  const x = v => flip ? -v : v, W = thin ? 8 : 13;
  layers(s, at, [-20, -16, 20, 4], [{ c: H.k1, poly: [[-W, -1], [-W, -6], [-W * 0.6, -11], [0, -12.6], [W * 0.6, -11], [W, -6], [W, -1]] }, { c: H.k3, w: 1.2, path: [[-W * 0.7, -6], [-W * 0.4, -10]], clip: true }, { c: H.red, w: 6, path: [[x(1), -13], [x(2), 0]], clip: true }, { c: H.wh, w: 3.2, path: [[x(1), -13], [x(2), 0]], clip: true }, ...(thin ? [] : [{ c: H.k1, poly: [[x(8), -4], [x(19), -2], [x(18), 0.6], [x(8), 0]] }])], INK); return s;
}
export function drawPaper(n) {
  const s = new Sheet(16, 16), a = n * 0.7, k = n % 3 === 1 ? 0.35 : 1;
  layers(s, local(8, 8, a), [-5, -6, 5, 6], [{ c: hex('#f8f4e8'), poly: [[-4, -5 * k], [4, -5 * k], [4, 5 * k], [-4, 5 * k]] }, ...(k === 1 ? [{ c: hex('#98a0b8'), w: 0.9, path: [[-2.6, 0], [2.6, 0]], clip: true }, { c: hex('#98a0b8'), w: 0.9, path: [[-2.6, 2.4], [1.6, 2.4]], clip: true }, { c: hex('#d82838'), w: 1.3, path: [[1.4, -3.4], [3, -2]], clip: true }] : [])], INK); return s;
}
