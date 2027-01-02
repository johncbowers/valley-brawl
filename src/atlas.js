import { FIGHTERS, KINDS } from './fighters.js';
import { ARENAS } from './arenas.js';
import { Sheet } from './pixels.js';

// Source PNGs are embedded at build time. No downloads, interpolation or palette
// conversion. Sprite coordinates are in the same pixel grid as the stage.
export const guards = Object.fromEntries(KINDS.map(k => [k,FIGHTERS[k].guard || FIGHTERS[k].name]));
export const directions = ['Left', 'Right'];
export const guardKey = (kind, dir) => 'guard/' + guards[kind] + '-' + directions[+(dir > 0)];
export const files = Object.keys(guards).flatMap(kind => [-1, 1].map(dir => guardKey(kind, dir)));
for (const key of Object.keys(ARENAS)) if (key !== 'quad') files.push('arenas/' + key);
export const sheets = new Map();
export function install(key, w, h, rgba) {
  const s = new Sheet(w, h);
  for (let i = 0, j = 0; i < s.px.length; i++, j += 4)
    if (rgba[j + 3]) s.px[i] = rgba[j] << 16 | rgba[j+1] << 8 | rgba[j+2];
  sheets.set(key, s);
}
export async function loadArt() {
  await Promise.all(Object.entries(BUNDLED_PNGS).map(async ([key, src]) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    const c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = img.width;
    c.height = img.height;
    g.drawImage(img, 0, 0);
    install(key, c.width, c.height, g.getImageData(0, 0, c.width, c.height).data);
  }));
}
export const actionKey = (kind, dir, bare) =>
  'actions/' + kind + '-' + directions[+(dir > 0)] + (bare ? '-bare' : '');
for (const dir of [-1, 1]) {
  for (const kind of Object.keys(guards)) files.push(actionKey(kind, dir));
  files.push(actionKey('thomas', dir, true));
}
files.push('actions/faculty', 'actions/caps', 'actions/sloth', 'actions/espresso', 'actions/tricolor', 'actions/red', 'actions/cardinal', 'actions/trowel', 'actions/pit');
for (const kind of KINDS) if (!FIGHTERS[kind].builtInPortrait) files.push('select/' + kind);

files.push('actions/mail','actions/server','actions/podium');
files.push('actions/cross', 'actions/dyno');

files.push('arenas/note','arenas/blue','arenas/cupola','arenas/vatican');
files.push('arenas/hens','arenas/engine','arenas/gantry');
files.push('arenas/slab','arenas/spike','arenas/cart','arenas/saturn','arenas/plinth');
