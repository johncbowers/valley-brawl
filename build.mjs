import { titles } from './src/music.js';
import { files } from './src/atlas.js';
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
const read = f => readFileSync(f, 'utf8'), font = 'node_modules/@fontsource/press-start-2p/';
const pngs = Object.fromEntries(files.map(key => [key, 'data:image/png;base64,' + readFileSync('art/' + key + '.png').toString('base64')]));
const music = Object.fromEntries(Object.keys(titles).map(key => [key, readFileSync('audio/'+key+'.mp3').toString('base64')]));
const out = await build({ define: { BUNDLED_PNGS: JSON.stringify(pngs), BUNDLED_MUSIC: JSON.stringify(music) }, entryPoints: ['src/main.js'], bundle: true, write: false, minify: true, format: 'iife', target: 'es2021' });
const game = read('src/index.html')
  .replace('/*STYLE*/', () => read('src/style.css').replace('PIXEL_FONT', readFileSync(font + 'files/press-start-2p-latin-400-normal.woff2').toString('base64')))
  .replace('<!--LICENSES-->', () => `<script type="text/plain" id="licenses">${read(font + 'LICENSE')}</script>`)
  .replace('/*SCRIPT*/', () => out.outputFiles[0].text.replaceAll('</script', '<\\/script'));

// Publish the same self-contained game at the site root and as a local download.
for (const path of ['index.html', 'Valley Brawlers.html']) writeFileSync(path, game);
