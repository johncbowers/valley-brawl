// Draws every pose to artifacts/: node tests/sprites.mjs
import { mkdirSync } from 'node:fs';
import { Sheet } from '../src/pixels.js';
import { drawFrame, LOOPS, MOVES, drawPortrait, drawLectern, drawWheel, drawCap, drawPaper } from '../src/sprites.js';
import { savePng } from './png.mjs';
mkdirSync('artifacts', { recursive: true });
const grid = (file, sheets, cols, cw, ch, ox, oy, scale) => { const out = new Sheet(cols * cw, Math.ceil(sheets.length / cols) * ch); sheets.forEach((s, i) => out.stamp(s, i % cols * cw - ox, Math.floor(i / cols) * ch - oy)); savePng(file, out, scale); };
for (const kind of ['john', 'thomas']) {
  grid(`artifacts/moves-${kind}.png`, Object.values(MOVES[kind]).flatMap(m => [m.w.at(-1), m.h[0], m.h.at(-1)]).map(p => drawFrame(kind, p)), 9, 150, 140, 10, 14, 1);
  grid(`artifacts/loops-${kind}.png`, Object.entries(LOOPS).flatMap(([n, [, set]]) => { const l = Array.isArray(set) ? set : set[kind]; return l.filter((_, i) => i % 2 === 0); }).map(p => drawFrame(kind, p)), 9, 150, 140, 10, 14, 1);
}
grid('artifacts/props.png', [0, 1, 2, 3].map(l => drawPortrait('john', l)).concat([0, 1, 2, 3].map(l => drawPortrait('thomas', l)), [drawLectern(), drawWheel(0), drawWheel(0.3), drawCap(0), drawCap(1), drawCap(2), drawPaper(0), drawPaper(1)]), 8, 62, 62, 0, 0, 2);
