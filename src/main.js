import { loadArt } from './atlas.js';
import { createMatch, step, DT } from './sim.js';
import { FIGHTERS } from './fighters.js';
import { TAGS } from './sprites.js';
import { createCpu } from './cpu.js';
import { createView } from './view.js';
import { listen, read, pads } from './input.js';
import { wake, play, toggleMute } from './sound.js';

const $ = id => document.getElementById(id), KINDS = Object.keys(FIGHTERS), body = document.body;
const state = () => body.dataset.state, go = s => { body.dataset.state = s; };
const slots = [{ by: 'keys1', kind: 'john' }, { by: 'cpu', kind: 'thomas' }, { by: 'off', kind: 'john' }, { by: 'off', kind: 'thomas' }];
let view, match, brains, picks, clock = 0, left = 0, finish = 0, wonAt = 0, slow = 1, cards = [], tags = [], faces = {}, calls = 0;

// Two players on the same fighter get different outfits.
const chosen = () => slots.map((s, i) => ({ ...s, slot: i })).filter(s => s.by !== 'off').map((s, i, all) => ({ ...s, look: all.slice(0, i).filter(o => o.kind === s.kind).length }));
const label = p => p.by === 'cpu' ? 'CPU' : 'P' + (p.slot + 1);
const face = p => faces[p.kind + p.look] ||= view.portrait(p.kind, p.look);
const tagColor = p => TAGS[p.kind][p.look];

function drawSlots() {
  const on = chosen(), padList = pads();
  $('slots').replaceChildren(...slots.map((s, i) => {
    const el = document.createElement('div'), p = on.find(o => o.slot === i); el.className = 'slot' + (p ? '' : ' off');
    const options = [['keys1', 'Left keys'], ['keys2', 'Right keys'], ...padList.map(g => ['pad' + g.index, 'Gamepad ' + (g.index + 1)]), ['cpu', 'Computer'], ['off', 'Empty']];
    const pick = document.createElement('select'); pick.setAttribute('aria-label', 'Who plays slot ' + (i + 1));
    for (const [v, t] of options) pick.add(new Option(t, v, false, v === s.by));
    pick.onchange = () => { for (const o of slots) if (o !== s && o.by === pick.value && !['cpu', 'off'].includes(pick.value)) o.by = 'cpu'; s.by = pick.value; refresh(); };
    if (p) {
      el.style.setProperty('--tag', tagColor(p));
      const name = document.createElement('b'), row = document.createElement('div'), swap = document.createElement('button');
      name.textContent = FIGHTERS[s.kind].name; swap.textContent = 'Swap'; swap.className = 'quiet'; swap.setAttribute('aria-label', 'Swap fighter in slot ' + (i + 1)); row.className = 'row';
      swap.onclick = () => { s.kind = KINDS[(KINDS.indexOf(s.kind) + 1) % KINDS.length]; play({ type: 'click' }); refresh(); };
      row.append(name, swap); el.append(row, pick);
    } else el.append(pick);
    return el;
  }));
  $('fight').disabled = on.length < 2; $('fight').textContent = on.length < 2 ? 'Need two' : 'Fight';
}
function refresh() { view.setFighters(chosen()); drawSlots(); }
function openMenu() { match = null; go('menu'); refresh(); }

function call(text, hold = 700) { const n = ++calls; $('call').innerHTML = ''; const s = document.createElement('span'); s.textContent = text; $('call').append(s); setTimeout(() => { if (n === calls) $('call').innerHTML = ''; }, hold); }

function startMatch() {
  wake(); picks = chosen(); if (picks.length < 2) return;
  match = createMatch(picks, { stocks: +$('stocks').value }); brains = picks.map(p => p.by === 'cpu' ? createCpu($('level').value) : null);
  view.setFighters(picks); left = 180; finish = 0; slow = 1; clock = 0;
  $('hud').innerHTML = ''; $('tags').innerHTML = '';
  cards = picks.map(p => {
    const el = document.createElement('div'); el.className = 'card'; el.style.setProperty('--tag', tagColor(p));
    el.innerHTML = '<img alt=""><div><div class="pct"></div><div class="who"><span></span><div class="lives"></div></div></div>';
    el.querySelector('img').src = face(p); el.querySelector('span').textContent = FIGHTERS[p.kind].name; $('hud').append(el); return { el, pct: el.querySelector('.pct'), lives: el.querySelector('.lives'), shown: -1, stocks: -1 };
  });
  tags = picks.map(p => { const el = document.createElement('div'); el.className = 'tag'; el.textContent = label(p); el.style.setProperty('--tag', tagColor(p)); $('tags').append(el); return el; });
  go('fight');
}

function hud() {
  match.fighters.forEach((f, i) => {
    const c = cards[i], d = Math.round(f.damage);
    if (d !== c.shown) { if (d > c.shown && c.shown >= 0) { c.el.classList.remove('hurt'); void c.el.offsetWidth; c.el.classList.add('hurt'); } c.shown = d; c.pct.innerHTML = d + '<i>%</i>'; const k = Math.min(1, d / 150); c.pct.style.color = `${k < 0.25 ? '#f8f8f8' : k < 0.5 ? '#f8e070' : k < 0.8 ? '#f89830' : '#f85038'}`; }
    if (f.stocks !== c.stocks) { c.stocks = f.stocks; c.lives.innerHTML = '<i></i>'.repeat(Math.max(0, f.stocks)); c.el.classList.toggle('out', f.stocks <= 0); }
    const [x, y] = view.project(f.x, f.y + 2.42), out = x < 0 || x > view.W || y < 0 || y > view.H; tags[i].style.display = f.state === 'gone' || out ? 'none' : ''; tags[i].style.left = `calc(${x}*var(--u))`; tags[i].style.top = `calc(${Math.max(16, y)}*var(--u))`;
  });
}

function results() {
  go('results'); wonAt = 0; play({ type: 'win' });
  const w = match.winner === null ? null : picks[match.winner]; $('winner').textContent = w ? FIGHTERS[w.kind].name + ' wins' : 'Draw';
  $('table').innerHTML = '<tr><th></th><th>KOs</th><th>Falls</th><th>Damage</th></tr>' + match.fighters.map((f, i) => `<tr><td>${FIGHTERS[f.kind].name} ${label(picks[i])}</td><td>${f.kos}</td><td>${f.falls}</td><td>${Math.round(f.dealt)}%</td></tr>`).join('');
  $('again').focus();
}

function tickFight() {
  if (left > 0) {
    if (left % 60 === 0) { call(String(left / 60)); play({ type: 'count' }); }
    if (--left === 0) { call('Go!', 600); play({ type: 'go' }); }
    return;
  }
  const events = step(match, match.fighters.map((f, i) => brains[i] ? brains[i](match, f) : read(picks[i].by)));
  view.handle(events, match); events.forEach(play);
  if (events.some(e => e.type === 'over')) { finish = 110; slow = 0.35; call('Game!', 1800); }
  if (finish && --finish === 0) results();
}

function pause() { if (state() === 'fight') { go('paused'); $('resume').focus(); } else if (state() === 'paused') go('fight'); }
let last = performance.now(), menuTime = 0, startHeld = false, seenPads = '';
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now; menuTime += dt;
  const list = pads(), start = list.some(p => p.buttons[9]?.pressed), ids = list.map(p => p.index).join();
  if (start && !startHeld) { if (state() === 'menu') startMatch(); else if (state() === 'results') startMatch(); else pause(); } startHeld = start;
  if (ids !== seenPads) {
    // A pad that just joined takes over the first computer or empty slot.
    for (const p of list) if (!slots.some(s => s.by === 'pad' + p.index) && !seenPads.split(',').includes(String(p.index))) { const s = slots.find(x => x.by === 'cpu') || slots.find(x => x.by === 'off'); if (s && state() === 'menu') s.by = 'pad' + p.index; }
    seenPads = ids; if (state() === 'menu') refresh();
  }
  if (state() === 'menu') view.menu(dt, menuTime);
  else if (state() === 'fight') { clock += dt * slow; let n = 0; while (clock >= DT && n++ < 6) { clock -= DT; tickFight(); if (state() !== 'fight') break; } if (n > 6) clock = 0; if (state() === 'fight') { view.match(match, dt * slow); hud(); } }
  else if (state() === 'results') { wonAt += dt; view.win(match, dt, wonAt); }
  else if (state() === 'paused') view.redraw();
  requestAnimationFrame(frame);
}

$('fight').onclick = $('again').onclick = startMatch; $('change').onclick = $('quit').onclick = openMenu; $('resume').onclick = pause;
$('how').onclick = () => { $('controls').hidden = false; $('close').focus(); }; $('close').onclick = () => { $('controls').hidden = true; $('how').focus(); };
$('mute').onclick = () => { $('mute').textContent = 'Sound: ' + (toggleMute() ? 'off' : 'on'); };
$('moves').innerHTML = ['Fighter', 'Special', 'Side', 'Up', 'Down'].map(s => '<b>' + s + '</b>').join('')
  + KINDS.map(k => '<b>' + FIGHTERS[k].name + '</b>' + FIGHTERS[k].specials.map(s => '<div>' + s + '</div>').join('')).join('');
addEventListener('keydown', e => { if (e.code !== 'Escape' || e.repeat) return; if (!$('controls').hidden) $('close').click(); else pause(); });
addEventListener('pointerdown', wake); addEventListener('blur', () => { if (state() === 'fight') pause(); });
listen();
// Scale by a whole number of the display's own pixels, so every game pixel is the same size.
const fit = () => { const d = devicePixelRatio || 1, n = Math.max(1, Math.floor(Math.min(innerWidth * d / 576, innerHeight * d / 324))); document.documentElement.style.setProperty('--u', n / d + 'px'); };
addEventListener('resize', fit); fit();
// Let the loading line paint before the heavy work of drawing the stage.
requestAnimationFrame(() => setTimeout(async () => {
  await loadArt();
  view = createView($('game')); openMenu();
  window.brawl = { view, get match() { return match; }, tickFight, hud };
  requestAnimationFrame(t => { last = t; frame(t); });
}, 30));
