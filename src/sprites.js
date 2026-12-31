import { FIGHTERS, KINDS } from './fighters.js';
import { Sheet, hex, local, layers, ramp } from './pixels.js';
import { JOHN_SELECT, THOMAS_SELECT } from './art.js';
import { sheets, guardKey, actionKey } from './atlas.js';

export const FRAME = { w: 176, h: 168, x: 88, y: 144 };
const INK = hex('#100808');

function drawGuard(kind, dir, sink = 0) {
  const s = new Sheet(FRAME.w, FRAME.h);
  const guard = sheets.get(guardKey(kind, dir));
  const base = kind === 'john' ? 123 : 125;
  // Keep boot contact fixed. The second idle drawing settles one row at the belt.
  for (let y = 0; y < base; y++) {
    const row = y < 72 ? y - sink : y;
    for (let x = 0; x < guard.w; x++) {
      const color = guard.get(x, row);
      if (color >= 0) s.set(FRAME.x - 64 + x, FRAME.y - base + y, color);
    }
  }
  return s;
}
// Look 0 is the real outfit; the others are for two players picking the same fighter.
const alternates = [{}, { dye: [0.5, 1.5, 0.65] }, { dye: [2, 0.6, 0.6] }, { dye: [1.5, 1.5, 0.65] }];
const EXTRA = {
  ...Object.fromEntries(KINDS.map(k => [k, alternates])),
  // Spare outfits swap the navy, in the reference art as well as the drawn frames.
  john: [{}, { dye: [0.55, 1.35, 0.55] }, { dye: [2.1, 0.55, 0.5] }, { dye: [1.35, 1.3, 0.72] }],
  thomas: [{}, { dye: [0.55, 1.5, 0.5] }, { dye: [2.1, 0.6, 0.5] }, { dye: [1.4, 1.4, 0.72] }],
};
const isNavy = c => (c & 255) > (c >> 16) * 1.25 && (c & 255) > 24 && (c & 255) < 200;
const dye = (c, k) => !k || !isNavy(c) ? c : (Math.min(248, Math.round((c >> 16) * k[0] / 8) * 8) << 16 | Math.min(248, Math.round((c >> 8 & 255) * k[1] / 8) * 8) << 8 | Math.min(248, Math.round((c & 255) * k[2] / 8) * 8));
// Reference pictures, unpacked into colour sheets.
const CHARS = Array.from({ length: 92 }, (_, i) => i + 35).filter(c => c !== 96 && c !== 92).map(c => String.fromCharCode(c));
function unpack(art) { const s = new Sheet(art.w, art.h), pal = art.pal.map(hex); art.rows.forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.') s.set(x, y, pal[CHARS.indexOf(c) - 12]); })); return s; }
const SELECT = { john: unpack(JOHN_SELECT), thomas: unpack(THOMAS_SELECT) };
const dyed = (sheet, k) => { const o = new Sheet(sheet.w, sheet.h); o.px.set(sheet.px); if (k) o.px.forEach((c, i) => { if (c >= 0) o.px[i] = dye(c, k); }); return o; };
export const selectArt = (kind, look) => dyed(SELECT[kind] || sheets.get('select/' + kind), EXTRA[kind][look].dye);

// Rows in the sheets follow the original sequence order. Poses are stable
// objects because the view caches the four costume palettes by pose identity.
// The first 41 cells have a shared order across the cast.
function sequence(start) {
  let cell = start;
  return count => Array.from({ length: count }, () => ({ cell: cell++ }));
}
const loopFrames = sequence(0);
const loop = (hold, count = 1) => [hold, loopFrames(count)];
export const LOOPS = {
  idle: loop(8, 4), run: loop(5, 6), rise: loop(8), fall: loop(8, 2), helpless: loop(9, 2),
  crouch: loop(8), shield: loop(8), hurt: loop(8), tumble: loop(4, 8), roll: loop(3, 8),
  dodge: loop(8), dazed: loop(14, 2), ledge: loop(16, 2), win: loop(26, 2),
};
LOOPS.idle[1].forEach((p, i) => { p.ref = i >> 1; });

// Hold times and hit windows live in fighters.js. Arguments here are drawing
// counts for wind-up and contact, followed by the contact loop period in ticks.
const firstMove = Object.values(LOOPS).reduce((sum, [, poses]) => sum + poses.length, 0);
function attacks(kind) {
  const frames = sequence(firstMove);
  const move = (start = 1, active = 1, loop = 0) =>
    ({ w: frames(start), h: frames(active), r: frames(1), loop });
  const faculty=FIGHTERS[kind].faculty;
  const prepare=kind==='isaac' ? 4 : 2;
  const punches = FIGHTERS[kind].style === 'power';
  return {
    jab: move(), side: move(), up: move(), down: punches ? move() : move(1, 2),
    nair: punches ? move(1, 2, 4) : move(), fair: move(),
    uair: punches ? move() : move(1, 2, 3), dair: move(),
    nspecial: faculty ? move(prepare) : move(), sspecial: faculty ? move(prepare,2) : kind === 'john' ? move(2, 2, 5) : kind === 'thomas' ? move() : move(1, 2, kind === 'will' ? 0 : 4),
    uspecial: faculty ? move(prepare,2) : move(1, 2, punches ? 5 : 4), dspecial: faculty ? move(prepare,2) : kind === 'john' ? move(2) : move(),
    ...(FIGHTERS[kind].moves.riposte ? { riposte: move() } : {}),
  };
}
export const MOVES = Object.fromEntries(KINDS.map(kind => [kind, attacks(kind)]));
MOVES.thomas.sspecial.h[0].bare = MOVES.thomas.sspecial.r[0].bare = true;

// Which drawing shows this fighter right now?
export function poseFor(f, time) {
  const loop = (name, t = time) => { const [hold, list] = LOOPS[name]; return list[Math.floor(Math.max(0, t) / hold) % list.length]; };
  if (f.state === 'attack') {
    const v = f.move, a = MOVES[f.kind][f.moveId], pick = (list, k) => list[Math.max(0, Math.min(list.length - 1, Math.floor(k * list.length)))], t = f.t - v.startup;
    // Isaac's hand takes the visor down during startup. Reverse the gesture
    // in the last six recovery ticks, leaving combat timing untouched.
    if (f.kind==='isaac' && f.moveId.endsWith('special') && t>v.active) {
      const left=v.active+v.recovery-t;
      if(left<6) return a.w[Math.floor(left/2)];
    }
    if (v.prop === 'whip' && t > -4 && t <= 0) return a.h[0];
    if (t <= 0) return pick(a.w, f.t / v.startup);
    if (f.kind === 'kris' && v.dash && t > 3 && t <= v.active) return loop('run', (t - 1) * 5 / 3);
    if (v.shoot === 'sloth' && t > v.active) return a.r[0];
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
export const allPoses = kind => [...Object.values(LOOPS).flatMap(([, set]) => set), ...Object.values(MOVES[kind]).flatMap(m => [...m.w, ...m.h, ...m.r])];
export const loopPose = (kind, name, time) => { const [hold, list] = LOOPS[name]; return list[Math.floor(time / hold) % list.length]; };

export function drawFrame(kind, pose, look = 0, dir = 1) {
  const k = EXTRA[kind]?.[look]?.dye;
  if (pose.ref !== undefined && !pose.bare) {
    const guard = drawGuard(kind, dir, pose.ref);
    return k ? dyed(guard, k) : guard;
  }
  const a = sheets.get(actionKey(kind, dir, pose.bare));
  const { w, h } = FRAME, s = new Sheet(w, h);
  const x = pose.cell % 8 * w, y = Math.floor(pose.cell / 8) * h;
  for (let row = 0; row < h; row++) {
    const offset = (y + row) * a.w + x;
    s.px.set(a.px.subarray(offset, offset + w), row * w);
  }
  return k ? dyed(s, k) : s;
}

// The HUD and off-screen markers use the actual guard's face.
export function drawPortrait(kind, look, size = 48, zoom = 1.4) {
  const face = new Sheet(size, size);
  // Use the group shot for Kris and the updated head from Isaac's poster.
  // These faces appear on both the selection grid and the score cards.
  if (kind === 'kris' || kind === 'isaac') {
    const poster = selectArt(kind, look);
    const [left,w,h] = kind === 'isaac' ? [47,76,76] : [0,poster.w,poster.h];
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++)
      face.set(x, y, poster.get(left+Math.floor((x + 0.5) * w / size), Math.floor((y + 0.5) * h / size)));
    return face;
  }
  const guard = sheets.get(guardKey(kind, 1)), k = EXTRA[kind][look].dye;
  const scale = zoom * (kind === 'john' ? 0.92 : kind === 'kellie' ? 0.78 : 0.86);
  const portraits={michael:69,alvin:72,kevin:74};
  const [centerX,centerY] = kind === 'kellie' ? [65,25] : [portraits[kind]??61,22];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = Math.floor((x - size / 2) / scale + centerX);
    const v = Math.floor((y - size / 2) / scale + centerY);
    face.set(x, y, guard.get(u, v));
  }
  return k ? dyed(face, k) : face;
}

export function drawEraser(s, x, y, angle) {
  layers(s, local(x, y, angle), [-7, -4, 7, 4], [{ c: hex('#b87838'), poly: [[-6, -3.4], [6, -3.4], [6, 0], [-6, 0]] }, { c: hex('#e0a860'), w: 1, path: [[-5, -2.8], [5, -2.8]], clip: true }, { c: hex('#505868'), poly: [[-6, 0], [6, 0], [6, 3.6], [-6, 3.6]] }, { c: hex('#e8ecf0'), w: 1.1, path: [[-6, 3], [6, 3]], clip: true }], INK);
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
export function drawSloth(n) {
  const s = new Sheet(48, 48);
  s.stamp(sheets.get('actions/sloth'), -n * 48, 0);
  return s;
}
export function drawCap(n) {
  const s = new Sheet(40, 24);
  s.stamp(sheets.get('actions/caps'), -n * 40, 0);
  return s;
}
export function drawPaper(n) {
  const s = new Sheet(16, 16), a = n * 0.7, k = n % 3 === 1 ? 0.35 : 1;
  layers(s, local(8, 8, a), [-5, -6, 5, 6], [{ c: hex('#f8f4e8'), poly: [[-4, -5 * k], [4, -5 * k], [4, 5 * k], [-4, 5 * k]] }, ...(k === 1 ? [{ c: hex('#98a0b8'), w: 0.9, path: [[-2.6, 0], [2.6, 0]], clip: true }, { c: hex('#98a0b8'), w: 0.9, path: [[-2.6, 2.4], [1.6, 2.4]], clip: true }, { c: hex('#d82838'), w: 1.3, path: [[1.4, -3.4], [3, -2]], clip: true }] : [])], INK); return s;
}
