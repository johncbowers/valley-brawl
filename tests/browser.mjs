// Drives the built game in Chrome: menu, a real fight by keyboard, pause, results.
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import { mkdirSync } from 'node:fs';
mkdirSync('artifacts', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1152, height: 648 } }), errors = [];
page.setDefaultTimeout(8000);
page.on('pageerror', e => { errors.push(e.message); console.error(e.stack); }); page.on('console', m => { if (m.type() === 'error') { errors.push(m.text()); console.log(m.text().slice(0, 700)); } });
const shot = n => page.screenshot({ path: `artifacts/${n}.png` }), state = s => page.waitForSelector(`body[data-state=${s}]`, { state: 'attached' }), slot = (n, f) => page.evaluate(([n, f]) => brawl.match.fighters[n][f], [n, f]);
try {
  await page.goto(pathToFileURL('Valley Brawlers.html').href); await state('menu'); await page.waitForTimeout(900); await shot('menu');
  await page.click('#how'); await shot('controls'); await page.keyboard.press('Escape');
  await page.click('#fight'); await state('fight'); await page.waitForFunction(() => brawl.match.frame > 5);
  const x0 = await slot(0, 'x'); await page.keyboard.down('KeyD'); await page.waitForTimeout(250); await page.keyboard.up('KeyD'); assert.ok(await slot(0, 'x') > x0, 'D moves right');
  const y0 = await slot(0, 'y'); await page.keyboard.press('Space', { delay: 60 }); await page.waitForTimeout(120); assert.ok(await slot(0, 'y') > y0, 'Space jumps');
  await page.keyboard.press('Space', { delay: 60 }); assert.equal(await slot(0, 'jumps'), 0, 'second jump in the air'); await shot('fight');
  await page.waitForFunction(() => brawl.match.fighters[0].state === 'free'); await page.keyboard.press('KeyG', { delay: 60 });
  await page.waitForFunction(() => brawl.match.shots.some(s => s.type === 'icosahedron')); await shot('icosahedron');
  const fps = await page.evaluate(() => new Promise(r => { let n = 0; const t = performance.now(), f = () => { n++; const d = performance.now() - t; d < 1200 ? requestAnimationFrame(f) : r(n / d * 1000); }; f(); })); console.log('frames per second', Math.round(fps)); assert.ok(fps > 50);
  await page.keyboard.press('Escape'); await state('paused'); await shot('paused'); await page.addStyleTag({ content: '.posing #pause{display:none!important}' }); await page.evaluate(() => document.body.classList.add('posing'));
  // Stage moves while paused and take their pictures.
  const pose = async (name, moves, frame = 0) => { await page.evaluate(([moves, frame]) => { const m = brawl.match; m.shots.length = 0; brawl.view.handle([], m); m.fighters.forEach((f, i) => { const [move, t, x, y, face, state] = moves[i]; Object.assign(f, { x, y, face, vx: 0, vy: y > 0 ? -1 : 0, ground: y === 0, floor: null, state: move ? 'attack' : state || 'free', move: move ? f.spec.moves[move] : null, moveId: move, t, hitstop: 0, invuln: 0, stun: 20, launched: 14, shield: 90 }); }); for (let i = 0; i < 60; i++) brawl.view.match(m, 1 / 30); }, [moves, frame]); await shot(name); };
  await pose('move-1', [['sspecial', 24, -2.4, 0, 1], ['uspecial', 12, 1.6, 0.6, -1]]);
  await pose('move-2', [['uspecial', 14, -2, 1, 1], ['nspecial', 20, 2, 0, -1]]);
  await pose('move-3', [['dspecial', 24, -2, 1, 1], [null, 0, 2, 0, -1, 'shield']]);
  await pose('move-4', [[null, 0, -5.44, -1.75, 1, 'ledge'], [null, 0, 3.4, 1.6, -1, 'stun']]);
  await pose('move-5', [['side', 16, -1, 0, 1], ['side', 14, 0.9, 0, -1]]);
  await page.evaluate(() => { const m = brawl.match; m.fighters.forEach((f, i) => Object.assign(f, { x: i ? 1.5 : -1.5, y: 0, ground: true, state: 'free', move: null, stun: 0 })); }); await page.evaluate(() => document.body.classList.remove('posing')); await page.click('#resume');
  await page.evaluate(() => { const f = brawl.match.fighters[1]; Object.assign(f, { stocks: 1, x: 10.8, y: 1, state: 'stun', stun: 90, vx: 30, vy: 3, ground: false, floor: null, hitstop: 0 }); });
  await page.waitForTimeout(200); await shot('ko'); await state('results'); await page.waitForTimeout(300); await shot('results');
  assert.equal(await page.textContent('#winner'), 'John wins');
  await page.click('#change'); await state('menu');
  // Two people on one keyboard.
  await page.selectOption('.slot:nth-child(2) .source', 'keys2'); await page.click('#fight'); await state('fight'); await page.waitForFunction(() => brawl.match.frame > 5);
  const x1 = await slot(1, 'x'); await page.keyboard.down('ArrowLeft'); await page.keyboard.down('KeyA'); await page.waitForTimeout(250); await page.keyboard.up('ArrowLeft'); await page.keyboard.up('KeyA'); assert.ok(await slot(1, 'x') < x1, 'left arrow moves player 2');
  await page.waitForTimeout(200); await page.keyboard.press('Period', { delay: 60 }); await page.waitForFunction(() => brawl.match.shots.some(s => s.type === 'chord')); await page.waitForTimeout(120); await shot('chord');
  await page.keyboard.press('Escape'); await state('paused'); await page.click('#quit'); await state('menu'); await page.selectOption('.slot:nth-child(2) .source', 'cpu');
  // Four players, two of each: separate outfits, everyone placed.
  await page.selectOption('.slot:nth-child(3) .source', 'cpu'); await page.selectOption('.slot:nth-child(4) .source', 'cpu'); await page.selectOption('.slot:nth-child(1) .source', 'cpu');
  await page.click('#fight'); await state('fight'); await page.waitForFunction(() => brawl.match.frame > 260, null, { timeout: 12000 }); await shot('four');
  assert.equal(await page.locator('.card').count(), 4); assert.deepEqual(errors, []); console.log('browser checks passed');
} finally { await browser.close(); }
