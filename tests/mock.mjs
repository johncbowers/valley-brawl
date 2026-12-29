// A staged clip for judging the look, not the game itself: node tests/mock.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { Sheet, hex } from '../src/pixels.js';
import { frames, FRAME, drawEraser } from '../src/sprites.js';
import { paintQuad, drawPlatform, VIEW, FLOOR } from '../src/quad2d.js';
import { savePng } from './png.mjs';
mkdirSync('artifacts', { recursive: true });
const FONT = { J: '00111000010000100001100010111000000', O: '01110100011000110001100011000101110', H: '10001100011000111111100011000110001', N: '10001110011010110011100011000110001', T: '11111001000010000100001000010000100', M: '10001110111010110001100011000110001', A: '01110100011000111111100011000110001', S: '01111100001000001110000010000111110', '%': '11001110010001000100010001001110011',
  0: '01110100011001110101110011000101110', 1: '00100011000010000100001000010001110', 2: '01110100010000100110010001000011111', 3: '11110000010000101110000010000111110', 4: '00010001100101010010111110001000010', 5: '11111100001111000001000011000101110', 6: '01110100001000011110100011000101110', 7: '11111000010001000100010000100001000', 8: '01110100011000101110100011000101110', 9: '01110100011000101111000010000101110' };
const text = (s, t, x, y, k, c) => [...t].forEach((ch, n) => { for (const [o, col] of [[1, hex('#100818')], [0, c]]) for (let i = 0; i < 35; i++) if (FONT[ch][i] === '1') for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) s.set(x + n * 6 * k + i % 5 * k + a + o * Math.ceil(k / 2), y + (i / 5 | 0) * k + b + o * Math.ceil(k / 2), col); });
const quad = paintQuad(), anim = Object.fromEntries(['john', 'thomas'].map(k => [k, Object.fromEntries(['idle', 'special', 'hurt', 'jump'].map(n => [n, frames(k, n)]))]));
const at = (list, t) => { const total = list.reduce((n, f) => n + f.hold, 0); t %= total; for (const f of list) if ((t -= f.hold) < 0) return f.sheet; };
const disc = (s, x, y, r, c, ring = 0) => { for (let j = -Math.ceil(r); j <= r; j++) for (let i = -Math.ceil(r); i <= r; i++) { const d = Math.hypot(i, j); if (d <= r && d >= ring) s.set(Math.round(x) + i, Math.round(y) + j, c); } };
const flakes = Array.from({ length: 70 }, (_, i) => [i * 97 % 480, i * 53 % 270, 0.35 + i % 4 * 0.14]);
function scene(t) { // t in 60ths; loops every 240
  const s = new Sheet(VIEW.w, VIEW.h); s.px.set(quad.sheet.px);
  for (const [x, y, k] of quad.lights) { const on = (Math.floor(t / 20) + k) % 2, c = k ? (on ? '#f8d848' : '#b07820') : (on ? '#c070f8' : '#6830a8'); s.set(x, y, hex(c)); s.set(x + 1, y, hex(c)); s.set(x, y + 1, hex(c)); s.set(x + 1, y + 1, hex(c)); if (on) s.set(x, y, hex('#f8f0f8')); }
  const swing = Math.sin(t / 240 * Math.PI * 2); drawPlatform(s, 96 + swing * 14, 126 - swing * 12); drawPlatform(s, 384 + swing * 14, 126 + swing * 12);
  let jx = 150, tx = 318, john = at(anim.john.idle, t), tom = at(anim.thomas.idle, t); const f = FRAME;
  if (t >= 30 && t < 60) john = at(anim.john.special, t - 30); if (t >= 130 && t < 164) tom = at(anim.thomas.special, t - 130);
  const back = (n, len) => n < len ? 1 - (1 - n / len) ** 2 : 1;
  if (t >= 72 && t < 104) { tom = anim.thomas.hurt[0].sheet; } if (t >= 72) tx += 26 * back(t - 72, 24) * (t < 190 ? 1 : Math.max(0, 1 - (t - 190) / 30));
  if (t >= 168 && t < 198) john = anim.john.hurt[0].sheet; if (t >= 168) jx -= 26 * back(t - 168, 24) * (t < 210 ? 1 : Math.max(0, 1 - (t - 210) / 30));
  for (const x of [jx, tx]) for (let i = -24; i <= 24; i++) for (let j = -2; j <= 2; j++) if ((i / 24) ** 2 + (j / 2.4) ** 2 < 1 && (i + j) % 2 === 0) s.set(Math.round(x) + i, FLOOR + j, hex('#403850'));
  s.stamp(john, Math.round(jx) - f.x, FLOOR - f.y); s.stamp(tom, Math.round(tx) - (f.w - f.x), FLOOR - f.y, true);
  if (t >= 44 && t < 72) { const q = (t - 44) / 28; drawEraser(s, 205 + q * 108, 150 - Math.sin(q * Math.PI) * 24 + q * 8, q * 11); }
  if (t >= 70 && t < 112) { // Chalk cloud: three flat tones of puffs that grow, then break up.
    const q = (t - 70) / 42; for (const [k, c] of [[0, '#8898c0'], [1, '#c8d4e8'], [2, '#f8f8f8']]) for (let i = 0; i < 13; i++) { const a = i * 2.4, d = (8 + i * 2.6) * (0.5 + q), r = (11 - i * 0.35) * Math.sin(Math.min(1, q * 1.6 + 0.25) * Math.PI) - k * 2.4; if (r > 0.6) disc(s, 316 + Math.cos(a) * d - k * 1.6, 158 + Math.sin(a) * d * 0.8 - q * 12 - k * 2, r, hex(c)); }
  }
  if (t >= 144 && t < 178) { const q = (t - 144) / 34, x0 = 306 - q * 160; for (let n = 0; n < 4; n++) { const x = x0 + n * 13, r = 13 + q * 14 - n * 2.4; if (x > 300) continue; for (let a = -62; a <= 62; a++) { const g = a * Math.PI / 180, wob = Math.sin(a * 0.35 + t) * 1.4; for (let w = 0; w < 4; w++) s.set(Math.round(x + r - Math.cos(g) * (r + wob - w)), Math.round(166 + Math.sin(g) * (r + 5)), hex(['#f8f8f8', '#f8d848', '#f07828', '#b02850'][w])); } } }
  for (const [x, y, v] of flakes) { const q = (y + t * v * 270 / 240 / 0.35 | 0) % 270; s.set((x + Math.round(Math.sin((t + x) / 240 * Math.PI * 4) * 3)) % 480, q, hex(v > 0.6 ? '#f8f8f8' : '#b8c8e8')); }
  const card = (x, name, pct, c, lives) => { for (let j = 0; j < 27; j++) for (let i = 0; i < 118; i++) s.set(x + i, 8 + j, hex(i < 1 || j < 1 || i > 116 || j > 25 ? '#100818' : i < 5 ? c : j < 2 ? '#586090' : '#202448')); text(s, name, x + 10, 13, 1, hex('#f8f8f8')); for (let i = 0; i < lives; i++) { disc(s, x + 14 + i * 9, 27, 3, hex('#100818')); disc(s, x + 14 + i * 9, 27, 2, hex(c)); } const p = pct + '%'; text(s, p, x + 112 - p.length * 12, 14, 2, hex(pct > 40 ? '#f8b038' : '#f8f8f8')); };
  card(8, 'JOHN', t >= 168 ? 46 : 39, '#e04848', 3); card(354, 'THOMAS', t >= 72 ? 25 : 18, '#6888f0', 3);
  return s;
}
savePng('artifacts/mock.png', scene(78), 3); savePng('artifacts/mock2.png', scene(158), 3);
const raw = []; for (let t = 0; t < 240; t += 4) { const s = scene(t), b = Buffer.alloc(s.w * s.h * 3); for (let i = 0; i < s.px.length; i++) b.writeUIntBE(Math.max(0, s.px[i]), i * 3, 3); raw.push(b); }
writeFileSync('artifacts/clip.rgb', Buffer.concat(raw));
