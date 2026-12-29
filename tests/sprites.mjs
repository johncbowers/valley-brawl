// Draws every animation frame to artifacts/: node tests/sprites.mjs
import { mkdirSync } from 'node:fs';
import { Sheet } from '../src/pixels.js';
import { frames, FRAME, ANIMS } from '../src/sprites.js';
import { savePng } from './png.mjs';
mkdirSync('artifacts', { recursive: true });
const pair = new Sheet(230, 132); pair.stamp(frames('john', 'idle')[0].sheet, -8, 0); pair.stamp(frames('thomas', 'idle')[0].sheet, 88, 0, true); savePng('artifacts/pair.png', pair, 5);
for (const kind of ['john', 'thomas']) {
  const all = Object.keys(ANIMS).flatMap(n => frames(kind, n)), cols = 7, cw = 122, ch = 126, out = new Sheet(cols * cw, Math.ceil(all.length / cols) * ch);
  all.forEach((f, i) => out.stamp(f.sheet, i % cols * cw - 14, Math.floor(i / cols) * ch - 4)); savePng(`artifacts/sheet-${kind}.png`, out, 2);
}
