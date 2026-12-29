import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
const read = f => readFileSync(f, 'utf8'), font = (f, w) => readFileSync(`node_modules/@fontsource/${f}/files/${f}-latin-${w}-normal.woff2`).toString('base64');
const licenses = ['three', '@fontsource/alfa-slab-one', '@fontsource/barlow-condensed'].map(p => read(`node_modules/${p}/LICENSE`)).join('\n');
const out = await build({ entryPoints: ['src/main.js'], bundle: true, write: false, minify: true, format: 'iife', target: 'es2021' });
writeFileSync('Valley Brawlers.html', read('src/index.html')
  .replace('/*STYLE*/', () => read('src/style.css').replace('SLAB_FONT', font('alfa-slab-one', 400)).replace('BARLOW_600', font('barlow-condensed', 600)))
  .replace('<!--LICENSES-->', () => `<script type="text/plain" id="licenses">${licenses}</script>`)
  .replace('/*SCRIPT*/', () => out.outputFiles[0].text.replaceAll('</script', '<\\/script')));
