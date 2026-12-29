// John and Thomas as 16-bit fighters. Every frame is drawn from a pose: absolute limb angles in degrees,
// 0 = straight down, 90 = forward, 180 = up, -90 = back. "n" limbs are nearer the viewer, "f" limbs lead.
import { Sheet, ramp, limb, local, layers, tone, lit, hex } from './pixels.js';

export const FRAME = { w: 150, h: 132, x: 70, y: 122 };
const INK = hex('#100818');
const SKIN = ramp('#401818', '#904830', '#d08050', '#f0b080', '#ffdcb0');
const PAL = {
  john: {
    coat: ramp('#301808', '#684020', '#986838', '#c09458', '#e0c088'), patch: ramp('#200c08', '#401c10', '#603020', '#804830', '#986040'),
    knit: ramp('#280010', '#500818', '#801830', '#a83048', '#d05868'), legs: ramp('#101428', '#283050', '#404c70', '#606c98', '#8894b8'),
    shoe: ramp('#180800', '#401c10', '#703818', '#a06030', '#d89860'), sole: hex('#201008'),
  },
  thomas: {
    coat: ramp('#080810', '#181828', '#282c40', '#485068', '#7c88a8'), knit: ramp('#000008', '#080810', '#101018', '#202030', '#383c50'),
    legs: ramp('#040408', '#101018', '#1c2030', '#343c50', '#586480'), glove: ramp('#000000', '#080810', '#181820', '#303040', '#585c70'),
    shoe: ramp('#000008', '#101018', '#202028', '#404450', '#8088a0'), sole: hex('#e8e8f0'),
  },
};
const rad = d => d * Math.PI / 180, reach = (p, a, l) => [p[0] + Math.sin(rad(a)) * l, p[1] + Math.cos(rad(a)) * l];
const near = (v, c, w) => Math.max(0, 1 - Math.abs(v - c) / w);

const H = Object.fromEntries(Object.entries({
  hd: '#200c08', h1: '#40200c', h2: '#683818', h3: '#986030', gy: '#887c78', gl: '#b0a8a0', b0: '#280c08', b1: '#482818', b2: '#706058',
  s1: '#a05838', s2: '#d08858', s3: '#f0b484', s4: '#ffdcb4', wh: '#f8f8f0', ey: '#301008', lip: '#a04038',
  k0: '#000008', k1: '#101018', k2: '#282838', k3: '#505870', red: '#d03040', blu: '#3868d0', gn: '#90a0c8', t0: '#080408', t1: '#201414', t2: '#403030',
}).map(([k, v]) => [k, hex(v)]));

// Heads look right in three-quarter view. One unit is one pixel; y grows downward.
function headLayers(kind, mood) {
  const L = [], P = (c, ...p) => L.push({ c, poly: p }), S = (c, w, ...p) => L.push({ c, w, path: p }), C = (c, ...p) => L.push({ c, poly: p, clip: true }), CS = (c, w, ...p) => L.push({ c, w, path: p, clip: true });
  const hurt = mood === 'hurt', shout = mood === 'shout';
  // Face, ear and the shadow side.
  P(H.s3, [-6, -8], [2, -10], [8, -9], [9.6, -5], [9.4, -1.5], [10.6, 1.2], [12.2, 3.4], [10.2, 4.8], [10, 8], [8, 12], [3, 13], [-3, 10], [-6, 3]);
  C(H.s2, [-6, -8], [-1, -8], [1, -2], [0, 4], [3, 9], [8, 12], [3, 13], [-3, 10], [-6, 3]);
  C(H.s4, [3, -8.5], [8, -8], [8.6, -5], [4, -5]); C(H.s4, [3, 1.5], [6, 1], [6.6, 3.2], [3.6, 4]); CS(H.s4, 1.1, [9.4, -1], [10.8, 2.6]);
  CS(H.s1, 1.1, [8.6, 4.4], [11.6, 4.6]); CS(H.s1, 1, [8, -1.6], [8.4, 1.8]);
  P(H.s2, [-6, -2.6], [-3.4, -3.2], [-2.4, -0.6], [-3.4, 3], [-5.4, 2.6]); CS(H.s1, 1, [-4.8, -1.2], [-3.8, 1.4]);
  if (kind === 'john') {
    // A classic fade: skin at the ear, stubble above it, then into the longer swept top with no hard line.
    P(H.s1, [-7.4, -7], [0.4, -7], [0.2, -3.6], [-1.8, -2.2], [-2.2, 1.4], [-3.4, -3], [-6, -2.8], [-6.2, 4], [-7.4, 2], [-8.2, -3]);
    P(H.b2, [-7.8, -8], [1, -8], [0.6, -4.8], [-2, -4], [-3.6, -4.6], [-6, -4.4], [-7, -1], [-8.4, -3.4]);
    P(H.h1, [-7.8, -10], [2, -10], [1.4, -7], [-2, -6.4], [-5, -6.6], [-7.4, -4.4], [-8.4, -6.6]);
    CS(H.gy, 1, [-0.6, -6.2], [-1, -3.4]); CS(H.gy, 1, [-3, -6], [-3.4, -4.4]);
    P(H.h1, [9.2, -7.8], [10.6, -10.4], [10.8, -13.4], [9, -16], [5.4, -17.2], [1, -17], [-3.4, -15.4], [-6.6, -12.4], [-8.2, -8.4], [-4, -8], [1, -8.2], [4, -9]);
    C(H.h2, [9.4, -9], [10.4, -13.2], [8.6, -15.6], [5, -16.6], [1, -16.4], [-3, -14.8], [-5.6, -12.2], [-1, -12.4], [4, -11.4]);
    CS(H.h3, 1.1, [9.2, -11], [8, -14.4], [4.6, -15.6]); CS(H.h3, 1, [6, -11.8], [3.6, -14.2], [0, -15]); CS(H.h3, 1, [1.6, -12.6], [-1.6, -13.8]);
    CS(H.h1, 0.9, [7.6, -10.4], [6, -13.4], [2.4, -15]); CS(H.h1, 0.9, [3.6, -11.6], [0.6, -13.6], [-3, -13.6]);
    P(H.b1, [-3.6, 1], [-1.6, 2], [0.4, 5], [4, 5.4], [6, 4.8], [10.4, 5], [11, 7], [10.4, 10.4], [8.4, 13.4], [3.6, 14.4], [-2, 11.6], [-4.8, 6]);
    C(H.b0, [-4.8, 5], [-2, 8], [3, 11.4], [8, 12.4], [8.4, 13.4], [3.6, 14.4], [-2, 11.6]);
    CS(H.b0, 1.5, [4.4, 6], [7.4, 5.2], [11, 6]); CS(H.b2, 1, [6, 11.2], [7.4, 12.8]); CS(H.b2, 1, [8.8, 10.8], [8.6, 12.4]); CS(H.b2, 1, [-1.4, 5.6], [0.4, 8.2]); CS(H.b2, 1, [2.6, 10], [3.6, 12]);
    if (shout) { C(H.hd, [5.4, 7], [10, 7], [9.4, 11], [6.2, 10.8]); CS(H.wh, 1.1, [6, 7.6], [9.6, 7.6]); }
    else if (hurt) { CS(H.wh, 1.7, [5.8, 8.6], [9.6, 8]); CS(H.hd, 0.8, [5.8, 8.6], [9.6, 8]); }
    else { CS(H.wh, 1.7, [5, 7.6], [7.4, 8.4], [9.8, 7.6]); CS(H.lip, 0.9, [6, 9.8], [8.8, 9.6]); }
    S(H.hd, 1.5, [2.4, hurt ? -3 : -4], [6, hurt ? -4.4 : -4.2]); S(H.hd, 1.4, [8.2, -4], [9.8, -3.6]);
    if (hurt) { S(H.ey, 1, [3, -2], [5.4, -0.8]); S(H.ey, 1, [3, 0], [5.4, -0.8]); S(H.ey, 1, [8, -1], [9.4, -1]); }
    else { CS(H.wh, 1.9, [3.6, -1.4], [6, -1.4]); CS(H.wh, 1.6, [8.6, -1.4], [9.2, -1.4]); CS(H.ey, 1.6, [5.4, -1.6], [5.6, -1.1]); CS(H.ey, 1.3, [9.2, -1.6], [9.2, -1]); CS(H.b1, 0.9, [3, -2.6], [6.4, -2.6]); }
  } else {
    P(H.t1, [-7, -8], [0, -9], [-0.4, -4], [-2.2, 1], [-3.2, -3], [-6, -3], [-6.4, 3.4], [-8.4, 0], [-8.6, -5]);
    // Beard first, so the shades sit over it.
    P(H.t1, [-3.8, 0], [-1.6, 1.4], [0.4, 4.6], [4, 5], [6, 4.6], [10.6, 5], [11.4, 8], [11, 13], [9, 17], [5.6, 18.4], [1.4, 16.4], [-2.8, 11.6], [-5, 5]);
    C(H.t0, [-5, 5], [-2, 8.6], [2, 13], [6, 16.4], [9, 17], [5.6, 18.4], [1.4, 16.4], [-2.8, 11.6]);
    CS(H.t2, 1, [-1.4, 4.4], [1.2, 8.4]); CS(H.t2, 1, [2, 7.4], [4.4, 12]); CS(H.t2, 1, [7, 11], [7.2, 14.6]); CS(H.t2, 1, [9.6, 10], [9.2, 13.6]); CS(H.t2, 1, [6, 5.8], [8.6, 5.6]);
    if (shout) { C(H.k0, [5.8, 7.4], [10, 7.4], [9.4, 10.6], [6.4, 10.4]); CS(H.wh, 1, [6.2, 7.8], [9.6, 7.8]); } else CS(hurt ? H.wh : H.lip, 1.2, [6.2, 8], [9.4, 8]);
    // Black cycling cap: short brim, white stripe edged in red and blue.
    P(H.k1, [-9.4, -5], [-9.6, -9.6], [-6.4, -14.4], [0, -16.6], [6, -15.4], [10, -11.4], [10.8, -6.6], [4, -7], [-3, -5.6]);
    C(H.k2, [-6, -13], [0, -15.6], [2, -15.4], [0.4, -10], [-5, -8.6]); CS(H.k3, 1, [-5, -12.6], [-1.6, -14.4]);
    C(H.red, [2, -17], [4, -17], [6, -6], [3.6, -6]); C(H.wh, [3.4, -17], [6.4, -17], [8.6, -6], [5.2, -6]); C(H.blu, [6, -17], [7.2, -17], [9.8, -6], [8.4, -6]);
    P(H.k1, [2, -8], [10.4, -8], [15.6, -5.8], [15.4, -4.6], [9, -5.4], [2, -5.6]); CS(H.k3, 0.9, [9.6, -7.4], [14.6, -5.6]); CS(H.k0, 1, [-9, -5.4], [-3, -6], [9, -6]);
    if (hurt) { S(H.k0, 1.2, [-3, -2.8], [3, -3.4]); }
    S(H.k0, 1.3, [-3.4, -2.4], [3, -3]);
    P(H.k0, [0.8, -4.4], [7.8, -4.6], [7.4, 0.9], [6, 1.9], [2.6, 1.8], [1.4, 0.4]); P(H.k0, [7.8, -4.6], [12.4, -4.2], [11.8, 0.8], [9, 1.6], [8.2, 0.4]);
    CS(H.gn, 1, [3.4, -2.6], [5, -2.8]); CS(H.k3, 1, [3.6, -1], [6, -1.4]); CS(H.gn, 0.9, [9, -2.8], [10, -2.8]);
  }
  return L;
}

function hand(sheet, at, angle, r, kind) {
  const sp = local(at[0], at[1], rad(90 - angle));
  if (kind === 'open') { layers(sheet, sp, [-4, -7, 12, 7], [{ c: r[2], poly: [[-3, -4], [4, -5], [6, -3], [6, 4], [2, 5], [-3, 4]] }, { c: SKIN[3], w: 2.2, path: [[4, -4], [10, -5]] }, { c: SKIN[3], w: 2.2, path: [[5, -1.4], [11, -1.4]] }, { c: SKIN[2], w: 2.2, path: [[5, 1.4], [10.4, 2]] }, { c: SKIN[2], w: 2.2, path: [[0, 4], [5, 6.4]] }], SKIN[0]); return; }
  layers(sheet, sp, [-5, -7, 9, 7], [
    { c: r[2], poly: [[-3, -4], [2, -5.6], [6.6, -5], [7.6, -2], [7.4, 3], [5, 5.2], [-1, 5], [-3, 3]] }, { c: r[3], poly: [[-2, -4], [2, -5.6], [6, -5], [6.6, -2.6], [1, -2]], clip: true },
    { c: SKIN[3], poly: [[4, -5.4], [7, -4.8], [7.8, -1], [7.4, 4], [4.6, 5], [4, 0]], clip: true }, { c: SKIN[4], w: 1.4, path: [[6.6, -4], [6.8, -2.6]], clip: true },
    { c: SKIN[1], w: 0.9, path: [[4.4, -2], [7.6, -1.8]], clip: true }, { c: SKIN[1], w: 0.9, path: [[4.4, 0.8], [7.6, 0.8]], clip: true }, { c: SKIN[1], w: 0.9, path: [[4, 3], [7, 3.2]], clip: true }, { c: SKIN[2], w: 2.6, path: [[0.4, 1], [4, 2.4]], clip: true },
  ], SKIN[0]);
}

export function drawFrame(kind, pose) {
  const s = new Sheet(FRAME.w, FRAME.h), p = PAL[kind], john = kind === 'john', lean = pose.lean || 0;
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
    const flat = a[2] === undefined ? 0 : a[2], sp = local(ankle[0], ankle[1] + 1, rad(flat));
    layers(s, sp, [-7, -5, 14, 7], [
      { c: p.shoe[2], poly: [[-5.4, -4], [3, -4], [7, -0.6], [11.6, 1], [12.4, 4.6], [-5.8, 4.6]] }, { c: p.shoe[3], poly: [[3, -3], [7, -0.6], [11, 1], [10, 2.2], [4, 0.6]], clip: true }, { c: p.shoe[4], w: 1.1, path: [[6.4, 0.4], [9.6, 1.4]], clip: true },
      { c: p.shoe[1], poly: [[-6, 0], [-2, 0.4], [0, 4], [-6, 4]], clip: true }, { c: p.sole, poly: [[-6, 3.2], [13, 3.4], [12.6, 6], [-6, 6]], clip: true },
    ], INK);
    limb(s, [root, knee, ankle], [john ? 8.4 : 8, 6, 4.8], [1.2, 1.6], (t, k) => {
      let d = far; d -= 0.5 * near(t, 0.98, 0.09) * (k > 0 ? 1 : 0.2); d += 0.32 * near(t, 0.86, 0.08) * (k < 0 ? 1 : 0); d -= 0.42 * near(t - k * 0.06, 1.72, 0.06) + 0.38 * near(t + k * 0.07, 1.88, 0.05); d -= 0.45 * near(t + k * 0.22, 0.28, 0.07) * (k < 0.4 ? 1 : 0); return [p.legs, d];
    }, INK);
  };
  const arm = (root, a, kindOf, dark) => {
    const elbow = reach(root, a[0], ARM[0]), wrist = reach(elbow, a[1], ARM[1]);
    hand(s, reach(wrist, a[1], 2.4), a[1], john ? SKIN : p.glove, kindOf);
    limb(s, [root, elbow, wrist], john ? [7.2, 5.6, 4.4] : [7.2, 5.2, 3.6], john ? [0.8, 0.9] : [1, 1.5], (t, k) => {
      let d = dark - 0.5 * near(t - k * 0.1, 0.86, 0.05) - 0.4 * near(t + k * 0.1, 1.2, 0.05) - 0.36 * near(t - k * 0.14, 0.45, 0.05) + 0.22 * near(t, 0.2, 0.2);
      if (john) { if (t > 1.93) return [p.knit, 0]; if (t > 0.72 && t < 1.3 && k > 0.12) return [p.patch, 0.12]; return [p.coat, d]; }
      if (t > 1.86) return [p.glove, 0.1]; if (t > 1.2) return [SKIN, dark - 0.3 * near(t - k * 0.2, 1.5, 0.05)]; if (t > 1.06) return [p.coat, 0.34]; return [p.coat, d];
    }, INK);
  };

  arm(shF, pose.fa, pose.fh, -0.16);
  leg([hip[0] + 4, hip[1]], pose.fl, 1);
  leg([hip[0] - 4, hip[1]], pose.nl, 0);

  // Torso: measured along the spine, v = 0 at the hips and 1 at the neck; u = -1..1 across.
  const width = v => { const k = [[-0.3, 12.6], [-0.1, 12.2], [0.1, 11.6], [0.32, 11.4], [0.62, 12.4], [0.8, 13.2], [0.9, 11.4], [0.97, 7], [1.03, 4.4]]; if (v <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (v <= k[i][0]) { const t = (v - k[i - 1][0]) / (k[i][0] - k[i - 1][0]); return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * t; } return 0; };
  const sway = pose.sway || 0, hem = john ? -0.22 : -0.16;
  const torso = (x, y) => {
    const dx = x - hip[0], dy = y - hip[1], v = (dx * Math.sin(rad(lean)) - dy * Math.cos(rad(lean))) / TORSO, side = dx * across[0] + dy * across[1] - (v < 0.1 ? (0.1 - v) * sway * 0.6 : 0) - (v > 0.45 ? twist * 0.25 : 0), w = width(v), u = side / w;
    if (v < hem || v > 1.02 || Math.abs(u) > 1) return -1;
    const mid = 0.3, open = v > 0.36 ? (v - 0.36) * (john ? 0.78 : 0.62) + (john ? 0 : 0.16) : john ? Math.max(0, -0.02 - v) * 0.5 : 0.16, off = u - mid, gap = Math.abs(off) - open;
    let d = lit(u * 0.92, v > 0.75 ? -0.35 : v < 0.45 && v > 0.1 ? 0.22 : 0);
    if (gap < 0) { if (v < (john ? 0.04 : -0.07)) return p.legs[1]; d += 0.24 * near(v, 0.72, 0.12) - 0.3 * near(v, 0.55, 0.05) - (gap > -0.07 ? 0.5 : 0); return tone(p.knit, d); }
    if (john && gap < 0.035 && v < 0.36) return p.coat[0];
    // Lapels.
    const lap = v > 0.36 ? 0.36 * Math.min(1, (v - 0.36) / 0.3) * (v > 0.74 && v < 0.79 ? 0.6 : 1) : 0;
    if (john && lap && gap < lap) return gap > lap - 0.1 ? p.coat[1] : p.coat[off < 0 ? 3 : 4];
    if (!john && gap < 0.13) return p.coat[off < 0 ? 3 : 4];
    if (john && Math.abs(off + 0.17) < 0.07 && (Math.abs(v - 0.27) < 0.03 || Math.abs(v - 0.13) < 0.03)) return p.patch[0];
    d -= 0.34 * near(v + u * 0.12, 0.3, 0.03) * (u < 0 ? 1 : 0.4) + 0.3 * near(v - u * 0.16, 0.44, 0.03) + 0.3 * near(v + u * 0.1, -0.02, 0.03);
    // Pocket flap, and tweed flecks fixed to the cloth.
    if (Math.abs(v + 0.08) < 0.022 && u > -0.85 && u < -0.25) return p.coat[1];
    if (john) { const a = Math.floor(side + 40), b = Math.floor(v * TORSO + 40); if ((a + (a >> 2 & 1 ? b : -b) + 400) % 4 === 0 && b % 2 === 0) d -= 0.3; }
    return tone(p.coat, d);
  };
  limb(s, [spot(1, 3), spot(2.4, -7)], [5, 4.8], [0], () => [SKIN, -0.42], INK);
  s.shape([Math.min(hip[0], neck[0]) - 22, neck[1] - 6, Math.max(hip[0], neck[0]) + 22, hip[1] + 16], torso, INK);
  if (john) { // Rolled collar, and his goggles hanging at the chest.
    layers(s, local(...spot(3, 1), rad(lean)), [-7, -4, 7, 4], [{ c: p.knit[3], poly: [[-6, -2], [5, -2.4], [6, 0.6], [2, 2.6], [-4, 1.6]] }, { c: p.knit[1], w: 0.9, path: [[-5, 0.8], [2, 1.8], [5.6, 0]], clip: true }], INK);
    layers(s, local(...spot(4.6, 8.4), rad(lean)), [-8, -5, 8, 5], [{ c: hex('#303848'), poly: [[-6, -2.4], [6, -2.4], [6.6, 1], [4, 3], [-4, 3], [-6.4, 1]] }, { c: hex('#f08018'), poly: [[-4.8, -1.2], [4.8, -1.2], [5, 0.8], [3, 2], [-3.4, 2], [-5, 0.8]], clip: true }, { c: hex('#ffd868'), w: 1, path: [[-3.6, -0.6], [0, -0.6]], clip: true }], INK);
  } else layers(s, local(...spot(0, 0.5), rad(lean)), [-10, -5, 10, 6], [{ c: p.coat[3], poly: [[-8, -2.6], [-3, -3.6], [1.4, 4], [-6, 4.6]] }, { c: p.coat[4], poly: [[5, -3], [8, -1], [8.6, 4], [4.4, 3.6]] }], INK);
  const face = spot(3.6 + (pose.hx || 0), -14 + (pose.hy || 0));
  layers(s, local(face[0], face[1], rad(pose.head || 0)), [-12, -19, 17, 20], headLayers(kind, pose.mood), INK);
  if (pose.prop === 'guitar') {
    layers(s, local(...spot(1, 22), rad(-24)), [-17, -9, 38, 9], [
      { c: hex('#d8a868'), poly: [[6, -1.8], [30, -1.4], [30, 1.6], [6, 2]] }, { c: hex('#885020'), w: 0.9, path: [[6, 1.4], [30, 1.2]], clip: true }, { c: hex('#181820'), poly: [[30, -3], [36, -4], [37, 1.6], [30, 2.4]] },
      { c: hex('#b01828'), poly: [[-15, -5], [-9, -8], [-3, -5], [4, -8], [9, -6], [6, -2.4], [8, 2.6], [10, 5], [4, 7.6], [-3, 5.4], [-9, 8], [-15, 5.6], [-16, 0]] }, { c: hex('#e84848'), poly: [[-14, -4.6], [-9, -7.6], [-3, -4.4], [4, -7], [6, -5], [-3, -2.6], [-12, -3]], clip: true }, { c: hex('#680818'), poly: [[-15.6, 2], [-9, 5.4], [-3, 3.4], [4, 5.4], [9, 4], [4, 7.6], [-3, 5.4], [-9, 8], [-15, 5.6]], clip: true },
      { c: hex('#f0ecd8'), poly: [[-6, -2.4], [3, -3], [5, 1], [0, 3.4], [-6, 2.4]], clip: true }, { c: hex('#202028'), w: 1.2, path: [[-4, -1.6], [-4, 2]], clip: true }, { c: hex('#202028'), w: 1.2, path: [[0.6, -2], [0.6, 2]], clip: true }, { c: hex('#c8d0d8'), w: 0.8, path: [[-10, 0], [35, -0.6]], clip: true },
    ], INK);
    hand(s, spot(22, 13), 170, p.glove);
  }
  if (pose.prop === 'eraser') { const e = reach(shN, pose.na[0], ARM[0]), w = reach(e, pose.na[1], ARM[1] + 7); drawEraser(s, w[0], w[1], 0.5); }
  arm(shN, pose.na, pose.nh, 0);
  return s;
}

export function drawEraser(s, x, y, angle) {
  layers(s, local(x, y, angle), [-7, -4, 7, 4], [{ c: hex('#b87838'), poly: [[-6, -3.4], [6, -3.4], [6, 0], [-6, 0]] }, { c: hex('#e0a860'), w: 1, path: [[-5, -2.8], [5, -2.8]], clip: true }, { c: hex('#505868'), poly: [[-6, 0], [6, 0], [6, 3.6], [-6, 3.6]] }, { c: hex('#e8ecf0'), w: 1.1, path: [[-6, 3], [6, 3]], clip: true }], INK);
}

// Each animation is a list of [pose, frames held at 60 per second].
const base = { lean: 6, nl: [-24, -8], fl: [34, -10], na: [28, 128], fa: [48, 138] };
const B = o => ({ ...base, ...o });
// Thomas stands side-on and loose: hands low, weight on the balls of his feet.
const T = o => ({ ...base, lean: -4, nl: [2, -40, 10], fl: [36, -14], na: [-24, 84], fa: [32, 102], ...o });
export const ANIMS = {
  idle: {
    john: [[B({}), 9], [B({ nl: [-26, -5], fl: [36, -13], na: [26, 125], fa: [46, 135], hy: 0.5 }), 8], [B({ nl: [-28, -2], fl: [39, -17], lean: 7, na: [24, 121], fa: [44, 131], hy: 1 }), 9], [B({ nl: [-26, -5], fl: [36, -13], na: [26, 125], fa: [46, 135], hy: 0.5 }), 8]],
    thomas: [[T({}), 7], [T({ nl: [6, -46, 14], fl: [40, -20], na: [-20, 78], hy: 0.5 }), 6], [T({ nl: [10, -52, 18], fl: [44, -26], na: [-16, 72], fa: [28, 96], hy: 1 }), 7], [T({ nl: [6, -46, 14], fl: [40, -20], na: [-20, 78], hy: 0.5 }), 6]],
  },
  run: [
    [B({ lean: 18, nl: [48, 10], fl: [-26, -66, 40], na: [-52, 36], fa: [58, 142], sway: -6 }), 5], [B({ lean: 20, nl: [22, 0], fl: [-10, -88, 60], na: [-24, 64], fa: [30, 120], sway: -8 }), 5], [B({ lean: 18, nl: [-10, -18, 10], fl: [32, -48, 20], na: [18, 102], fa: [-8, 82], sway: -7 }), 5],
    [B({ lean: 18, nl: [-26, -66, 40], fl: [48, 10], na: [56, 142], fa: [-48, 40], sway: -6 }), 5], [B({ lean: 20, nl: [-10, -88, 60], fl: [22, 0], na: [30, 120], fa: [-22, 66], sway: -8 }), 5], [B({ lean: 18, nl: [32, -48, 20], fl: [-10, -18, 10], na: [-8, 82], fa: [18, 102], sway: -7 }), 5]],
  jab: {
    john: [[B({ lean: 2, na: [-40, 70], twist: -2 }), 4], [B({ lean: 14, nl: [-38, -20], fl: [44, -4], na: [86, 90], fa: [10, 130], twist: 5, x: 5, mood: 'shout' }), 6], [B({ lean: 9, na: [50, 110], twist: 2 }), 5]],
    thomas: [[T({ fa: [10, 120], twist: -2 }), 3], [T({ lean: 4, nl: [-14, -40, 16], fl: [40, -8], fa: [88, 92], na: [-30, 60], twist: -4, x: 4, mood: 'shout' }), 4], [T({ fa: [60, 110] }), 4]],
  },
  side: {
    john: [[B({ lean: -8, nl: [-34, -14], fl: [28, -4], na: [-62, 40], fa: [70, 110], twist: -4 }), 8], [B({ lean: 20, nl: [-46, -28], fl: [56, 0], na: [82, -160], fa: [-30, 40], twist: 8, x: 8, sway: -10, mood: 'shout' }), 8], [B({ lean: 12, na: [60, 170], twist: 3, x: 4 }), 8]],
    thomas: [[B({ lean: -10, nl: [70, -40, 10], fl: [6, -6], na: [-20, 90], fa: [60, 140] }), 7], [B({ lean: -30, nl: [98, 94, -80], fl: [-8, -4], na: [-40, 20], fa: [36, 110], sway: 6, mood: 'shout' }), 8], [B({ lean: -8, nl: [60, -30, 10], fl: [4, -4] }), 8]],
  },
  up: {
    john: [[B({ lean: 16, nl: [-50, -10], fl: [62, -34], na: [-10, 60] }), 6], [B({ lean: -8, nl: [-14, -4], fl: [20, -4], na: [172, 178], fa: [-20, 60], twist: 4, hx: -2, head: -14, mood: 'shout' }), 8]],
    thomas: [[T({ lean: 4, nl: [60, -50, 20], fl: [6, -8] }), 5], [T({ lean: -46, nl: [140, 146, -130], fl: [-6, -2], na: [-60, -20], fa: [10, 80], mood: 'shout' }), 8]],
  },
  jump: [[B({ air: 2, lean: 8, nl: [-14, -50, 30], fl: [74, -20, 16], na: [40, 120], fa: [100, 150], sway: -6 }), 10]],
  special: {
    john: [[B({ lean: -10, na: [-120, 170], fa: [80, 90], twist: -4, prop: 'eraser' }), 14], [B({ lean: 18, nl: [-40, -24], fl: [48, -4], na: [80, 88], fa: [-30, 30], nh: 'open', twist: 6, x: 6, mood: 'shout' }), 16]],
    thomas: [[T({ lean: -8, nl: [-26, -10], fl: [34, -6], na: [-40, 110], fa: [40, 130], prop: 'guitar' }), 14], [T({ lean: -14, nl: [-34, -16], fl: [40, -4], na: [-4, 44], fa: [40, 130], prop: 'guitar', head: -8, mood: 'shout' }), 6], [T({ lean: -12, nl: [-34, -16], fl: [40, -4], na: [-24, 70], fa: [40, 130], prop: 'guitar', head: -4, mood: 'shout' }), 14]],
  },
  hurt: [[B({ lean: -24, nl: [-10, -30], fl: [40, 14], na: [70, 60], fa: [84, 70], nh: 'open', head: -18, mood: 'hurt', sway: 8 }), 16]],
  win: {
    john: [[B({ lean: 0, nl: [-8, -4], fl: [10, 2], na: [-164, 178], fa: [40, -50] }), 24], [B({ lean: -2, nl: [-8, -4], fl: [10, 2], na: [-170, 172], fa: [40, -50], hy: -0.6 }), 24]],
    thomas: [[B({ lean: -2, nl: [-10, -4], fl: [12, 2], na: [36, 112], fa: [34, -92] }), 24], [B({ lean: -3, nl: [-10, -4], fl: [12, 2], na: [38, 114], fa: [34, -92], hy: -0.6 }), 24]],
  },
};
export const frames = (kind, name) => { const a = ANIMS[name]; return (Array.isArray(a) ? a : a[kind]).map(([pose, hold]) => ({ sheet: drawFrame(kind, pose), hold })); };
