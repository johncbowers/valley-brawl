import { execFileSync } from 'node:child_process';
import { files, install } from '../src/atlas.js';
for (const key of files) {
  const f = 'art/' + key + '.png';
  const [w,h] = execFileSync('magick', ['identify', '-format', '%w %h', f], {encoding:'utf8'}).split(' ').map(Number);
  install(key, w, h, execFileSync('magick', [f, '-depth', '8', 'rgba:-'], {maxBuffer: w * h * 4 + 1024}));
}
