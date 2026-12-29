import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import { mkdirSync } from 'node:fs';
mkdirSync('artifacts', { recursive: true });
await build({ entryPoints: ['tests/lineup.js'], bundle: true, outfile: 'artifacts/lineup.js', format: 'iife' });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader', '--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
page.on('pageerror', e => { console.error(e.stack); process.exit(1); }); page.on('console', m => { if (m.type() === 'error') console.log(m.text().slice(0, 500)); });
await page.goto(pathToFileURL('tests/lineup.html').href); await page.waitForFunction(() => window.ready, null, { timeout: 25000 });
const views = { full: [0, 1.05, 4.6, 0, 0.95], faces: [0, 1.72, 2.1, 0, 1.66], turn: [0, 1.72, 2.1, 0, 1.66, 0.8], back: [0, 1.1, 4.6, 0, 0.95, 2.6] };
for (const [name, v] of Object.entries(views)) { await page.evaluate(a => shot(...a), v); await page.screenshot({ path: `artifacts/${name}.png` }); }
await page.evaluate(() => shot(0.55, 1.72, 1.3, 0.55, 1.66, 0.3, null, true)); await page.screenshot({ path: 'artifacts/nocap.png' });
await browser.close();
