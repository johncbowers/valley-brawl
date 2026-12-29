// Drives the built game in Chrome: menu, a real fight by keyboard, pause, results.
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import { mkdirSync } from 'node:fs';
mkdirSync('artifacts', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }), errors = [];
page.setDefaultTimeout(20000);
page.on('pageerror', e => { errors.push(e.message); console.error(e.stack); }); page.on('console', m => { if (m.type() === 'error') { errors.push(m.text()); console.log(m.text().slice(0, 700)); } });
const shot = n => page.screenshot({ path: `artifacts/${n}.png` });
try {
  await page.goto(pathToFileURL('Valley Brawlers.html').href); await page.waitForSelector('body[data-state=menu]');
  console.log(await page.evaluate(() => { const g = brawl.view.renderer.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'); return x && g.getParameter(x.UNMASKED_RENDERER_WEBGL); }));
  await page.waitForTimeout(500); await shot('menu');
  await page.click('#how'); await shot('controls'); await page.click('#close');
  await page.click('#fight'); await page.waitForSelector('body[data-state=fight]');
  await page.waitForFunction(() => brawl.match.frame > 5);
  const x0 = await page.evaluate(() => brawl.match.fighters[0].x);
  await page.keyboard.down('KeyD'); await page.waitForTimeout(250); await page.keyboard.up('KeyD');
  assert.ok(await page.evaluate(() => brawl.match.fighters[0].x) > x0, 'D moves right');
  await page.keyboard.press('Space', { delay: 60 }); await page.waitForTimeout(80); await shot('fight');
  const fps = await page.evaluate(() => new Promise(r => { let n = 0; const t = performance.now(), f = () => { n++; const d = performance.now() - t; d < 1500 ? requestAnimationFrame(f) : r(n / d * 1000); }; f(); })); console.log('frames per second', Math.round(fps));
  await page.keyboard.press('Escape'); await page.waitForSelector('body[data-state=paused]'); await shot('paused');
  // Stage each move while paused, and take its picture.
  const pose = async (name, moves) => { await page.evaluate(moves => { const m = brawl.match; m.shots.length = 0; m.fighters.forEach((f, i) => { const [move, t, x, y, face] = moves[i]; Object.assign(f, { x, y, face, vx: 0, vy: 0, ground: y === 0, state: move ? 'attack' : 'free', move: move ? f.spec.moves[move] : null, moveId: move, t, hitstop: 0, invuln: 0 }); }); for (let i = 0; i < 40; i++) brawl.view.match(m, 1 / 30); }, moves); await shot(name); };
  await pose('move-side', [['side', 15, -0.8, 0, 1], ['side', 13, 0.9, 0, -1]]);
  await pose('move-sspecial', [['sspecial', 20, -1.6, 0, 1], ['sspecial', 16, 1.6, 0, -1]]);
  await pose('move-uspecial', [['uspecial', 12, -1.6, 1.5, 1], ['uspecial', 12, 1.6, 1.5, -1]]);
  await pose('move-dspecial', [['dspecial', 20, -1.5, 1.2, 1], ['dspecial', 15, 1.5, 0, -1]]);
  await pose('stand', [[null, 0, -1, 0, 1], [null, 0, 1, 0, -1]]);
  await page.click('#resume');
  // Fast-forward to the final knockout.
  await page.evaluate(() => { const f = brawl.match.fighters[1]; f.stocks = 1; Object.assign(f, { x: 13.6, y: 1, state: 'stun', stun: 90, vx: 30, vy: 3, ground: false, floor: null }); });
  await page.waitForTimeout(250); await shot('ko');
  await page.waitForSelector('body[data-state=results]'); await page.waitForTimeout(1500); await shot('results');
  assert.equal(await page.textContent('#winner'), 'John wins');
  await page.click('#again'); await page.waitForSelector('body[data-state=fight]');
  assert.deepEqual(errors, []);
  console.log('browser checks passed');
} finally { await browser.close(); }
