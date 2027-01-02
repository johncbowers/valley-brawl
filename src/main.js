import { loadArt } from './atlas.js';
import { createMatch, step, DT } from './sim.js';
import { FIGHTERS, KINDS } from './fighters.js';
import { PAGE, pages } from './roster.js';
import { createLobby } from './lobby.js';
import { label, tagColor } from './seats.js';
import { ARENAS } from './arenas.js';
import { createCpu } from './cpu.js';
import { createView } from './view.js';
import { listen, read, pads, joyLink } from './input.js';
import { createRotation } from './music.js';
import { wake, play, toggleMute, score } from './sound.js';

const $ = id => document.getElementById(id), body = document.body;
const state = () => body.dataset.state, go = s => { body.dataset.state = s; };
const nextTrack = createRotation();
const unlockKey='valley-brawlers.jimmy.v1';
let unlocked=false, challenger=null;
try { unlocked=localStorage.getItem(unlockKey)==='won'; } catch {}
let lobby;
let view, match, brains, picks, clock = 0, left = 0, finish = 0, wonAt = 0, slow = 1, cards = [], tags = [], faces = {}, calls = 0;

const face = p => faces[p.kind + p.look] ||= view.portrait(p.kind, p.look);
function openMenu() {
  clearChoice(); $('resume').disabled=false; $('unplugged').hidden=true; $('retryJoy').hidden=true;
  challenger=null; match = null; go('menu'); lobby.open();
  if (score.key !== 'rivals') score.select('rivals');
  $('call').replaceChildren(); $('warning').hidden = true; calls++;
}

function call(text, hold = 700) { const n = ++calls; $('call').innerHTML = ''; const s = document.createElement('span'); s.textContent = text; $('call').append(s); setTimeout(() => { if (n === calls) $('call').innerHTML = ''; }, hold); }

function startMatch() {
  if (!lobby || lobby.modal || !['menu','results'].includes(state())) return;
  wake(); clearChoice(); document.activeElement.blur(); const duel=state()==='results' && challenger;
  picks = duel ? [{...challenger},{slot:challenger.slot===1?0:1,kind:'jimmy',by:'cpu',level:'Medium',look:0}] : lobby.chosen(); if (picks.length < 2) return;
  match = createMatch(picks, { stocks:duel?1:+$('stocks').value, arena:duel?'king':lobby.arena });
  match.challenge=!!duel;
  score.select(nextTrack(picks,match.arena),true);
  $('track').textContent = score.title;
  brains = picks.map(p => p.by === 'cpu' ? createCpu(p.level) : null);
  $('pauseArena').textContent = ARENAS[match.arena].name;
  $('warning').hidden=true;
  view.setFighters(picks); left = 180; finish = 0; slow = 1; clock = 0;
  $('hud').innerHTML = ''; $('tags').innerHTML = '';
  cards = picks.map(p => {
    const el = document.createElement('div'); el.className = 'card'; el.style.setProperty('--tag', tagColor(p));
    el.innerHTML = '<img alt=""><b class="seat"></b><div><div class="pct"></div><div class="who"><span></span><div class="lives"></div></div></div>';
    if(p.kind==='mike') {
      const meter=document.createElement('div');meter.className='inbox';el.append(meter);
    }
    el.querySelector('img').src = face(p); el.querySelector('.seat').textContent=label(p); el.querySelector('span').textContent = FIGHTERS[p.kind].name; $('hud').append(el); return { el, pct: el.querySelector('.pct'), lives: el.querySelector('.lives'), shown: -1, stocks: -1 };
  });
  tags = picks.map(p => { const el = document.createElement('div'); el.className = 'tag'; el.textContent = label(p); el.style.setProperty('--tag', tagColor(p)); $('tags').append(el); return el; });
  go('fight');
}

function hud() {
  $('warning').hidden = !match.river?.warning;
  match.fighters.forEach((f, i) => {
    const c = cards[i], d = Math.round(f.damage);
    if(f.kind==='mike' && c.inbox!==f.inbox) {
      c.inbox=f.inbox;
      const meter=c.el.querySelector('.inbox');
      meter.textContent=f.inbox?'INBOX '+f.inbox:'INBOX ZERO';
      meter.classList.toggle('charged',!f.inbox);
    }
    if (d !== c.shown) { if (d > c.shown && c.shown >= 0) { c.el.classList.remove('hurt'); void c.el.offsetWidth; c.el.classList.add('hurt'); } c.shown = d; c.pct.innerHTML = d + '<i>%</i>'; const k = Math.min(1, d / 150); c.pct.style.color = `${k < 0.25 ? '#f8f8f8' : k < 0.5 ? '#f8e070' : k < 0.8 ? '#f89830' : '#f85038'}`; }
    if (f.stocks !== c.stocks) { c.stocks = f.stocks; c.lives.innerHTML = '<i></i>'.repeat(Math.max(0, f.stocks)); c.el.classList.toggle('out', f.stocks <= 0); }
    const [x, y] = view.project(f.x, f.y + 2.42), out = x < 0 || x > view.W || y < 0 || y > view.H; tags[i].style.display = f.state === 'gone' || out ? 'none' : ''; tags[i].style.left = `calc(${x}*var(--u))`; tags[i].style.top = `calc(${Math.max(16, y)}*var(--u))`;
  });
}

function results() {
  score.select(null);
  go('results'); wonAt = 0; play({ type: 'win' });
  const w = match.winner === null ? null : picks[match.winner];
  const duplicate = w && picks.some(p=>p!==w && p.kind===w.kind);
  $('winner').textContent = w ? FIGHTERS[w.kind].name + (duplicate?' '+label(w):'') + ' wins' : 'Draw';
  $('table').innerHTML = '<tr><th></th><th>KOs</th><th>Falls</th><th>Damage</th></tr>' + match.fighters.map((f, i) => `<tr><td>${FIGHTERS[f.kind].name} ${label(picks[i])}</td><td>${f.kos}</td><td>${f.falls}</td><td>${Math.round(f.dealt)}%</td></tr>`).join('');
  $('results').classList.remove('reveal');
  $('table').hidden=false;
  $('ratify').hidden=true;
  $('again').textContent='Rematch';
  if(match.challenge && match.winner===0) {
    challenger=null;
    unlocked=true;
    lobby.unlock();
    let saved=false;
    try { localStorage.setItem(unlockKey,'won'); saved=true; } catch {}
    $('winner').textContent='Jimmy unlocked!';
    $('ratify').textContent='Choose Jimmy on page 3.'+(saved?'':' Available for this session.');
    $('ratify').hidden=false;
    $('change').focus();
    return;
  }
  if(!unlocked && match.arena==='king' && (match.challenge || (w && w.by!=='cpu'))) {
    if(!match.challenge) challenger={...w};
    match.reveal=true;
    $('again').textContent=match.challenge?'Try again':'Face Jimmy';
  }
  $('again').focus();
}

function reveal() {
  $('results').classList.add('reveal');
  $('table').hidden=true;
  $('winner').textContent=match.challenge?'Jimmy holds the hall':'A NEW CHALLENGER HAS BEEN RATIFIED';
  $('ratify').textContent=FIGHTERS[challenger.kind].name+' vs. Big Jimmy • One stock. Beat him to unlock Jimmy.';
  $('ratify').hidden=false;
  play({type:'bell'});
}

function tickFight(list) {
  if (left > 0) {
    if (left % 60 === 0) { call(String(left / 60)); play({ type: 'count' }); }
    if (--left === 0) { call('Go!', 600); play({ type: 'go' }); score.go(); }
    return;
  }
  const events = step(match, match.fighters.map((f, i) => brains[i] ? brains[i](match, f) : read(picks[i].by,list)));
  view.handle(events, match); events.forEach(play);
  if (events.some(e => e.type === 'over')) { finish = 110; slow = 0.35; call('Game!', 1800); }
  if (finish && --finish === 0) results();
}

function clearChoice() {
  for (const el of document.querySelectorAll('.padChoice')) el.classList.remove('padChoice');
}
function pause() {
  if (state() === 'fight') { go('paused'); score.pause(true); $('resume').focus(); }
  else if (state() === 'paused' && !$('resume').disabled) { clearChoice(); go('fight'); score.pause(false); }
}
function padCommand(cmd,index) {
  const screen=state();
  if(screen==='menu') { startMatch(); return true; }
  if(screen==='fight') {
    if(cmd!=='start' || !picks.some(p=>p.by==='pad'+index)) return false;
    pause(); return true;
  }
  if(screen!=='results' && screen!=='paused') return false;
  const paused=screen==='paused';
  if(paused && $('resume').disabled && !picks.some(p=>p.by==='pad'+index)) return false;
  const choices=(paused?['resume','pauseMusic','mute','quit']:['again','change']).map($).filter(b=>!b.disabled);
  let i=choices.indexOf(document.activeElement);
  clearChoice();
  if(typeof cmd==='number') {
    i=i<0?0:(i+choices.length+cmd)%choices.length;
    choices[i].focus(); choices[i].classList.add('padChoice'); play({type:'click'});
  } else if(cmd==='go') choices[Math.max(0,i)].click();
  else if(cmd==='back') { if(paused) pause(); else openMenu(); }
  else if(cmd==='start') { if(paused) pause(); else startMatch(); }
  return true;
}
function checkPads(list) {
  if(!match || (state()!=='fight' && state()!=='paused')) return;
  const lost=picks.find(p=>p.by.startsWith('pad') && !list.some(g=>'pad'+g.index===p.by));
  if(lost && state()==='fight') pause();
  const retry=!!lost && lost.by.startsWith('padjoy') && joyLink.available;
  $('retryJoy').hidden=!retry;
  $('retryJoy').disabled=joyLink.busy;
  const warning=lost ? label(lost)+' disconnected. '+(retry?'Tap a face button.':'Reconnect or leave fight.') : '';
  if (!!lost === $('resume').disabled && (!lost || $('unplugged').textContent===warning)) return;
  $('resume').disabled=!!lost;
  $('unplugged').hidden=!lost;
  if(lost) {
    $('unplugged').textContent=warning;
    // An attack held through a disconnect must not select Leave fight.
    $('pauseMusic').focus();
  } else $('resume').focus();
}
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  const list = pads(match ? picks : []);
  checkPads(list);
  lobby.controllers(list,padCommand);
  if (state() === 'menu') lobby.animate(dt);
  else if (state() === 'fight') { clock += dt * slow; let n = 0; while (clock >= DT && n++ < 6) { clock -= DT; tickFight(list); if (state() !== 'fight') break; } if (n > 6) clock = 0; if (state() === 'fight') { view.match(match, dt * slow); hud(); } }
  else if (state() === 'results') {
    if (wonAt < 1.45 && wonAt + dt >= 1.45) {
      score.select('rivals');
      if(match.reveal) reveal();
    }
    if(picks[match.winner]?.kind==='mike' && !match.reveal && wonAt%5<1.2 && wonAt%5+dt>=1.2) play({type:'inbox'});
    wonAt += dt; view.win(match, dt, wonAt);
  }
  else if (state() === 'paused') view.redraw();
  requestAnimationFrame(frame);
}

$('retryJoy').onclick=()=>joyLink.connect();
$('fight').onclick = $('again').onclick = startMatch; $('change').onclick = $('quit').onclick = openMenu; $('resume').onclick = pause;
$('how').onclick = () => { movePage(lobby.page); $('controls').hidden = false; $('menu').inert=true; $('close').focus(); }; $('close').onclick = () => { $('controls').hidden = true; $('menu').inert=false; $('how').blur(); };
let silent = false;
function soundLabels() {
  $('mute').textContent = 'All sound: ' + (silent ? 'off' : 'on');
  $('pauseMusic').textContent = 'Music: ' + score.level;
  $('music').textContent = silent ? 'Sound: off' : $('pauseMusic').textContent;
}
$('music').onclick = () => {
  if (silent) silent = toggleMute();
  else score.cycle();
  soundLabels();
};
$('pauseMusic').onclick = () => { score.cycle(); soundLabels(); };
$('mute').onclick = () => { silent = toggleMute(); soundLabels(); };
soundLabels();
document.addEventListener('visibilitychange', () => {
  if (document.hidden && state()==='fight') pause();
  score.hide(document.hidden);
});
let showing=0;
function movePage(index) {
  const available=lobby?.kinds || KINDS.filter(k=>k!=='jimmy'||unlocked);
  const count=pages(available.length);
  showing=(index+count)%count;
  $('moveNav').hidden=count===1;
  $('moveNo').textContent=(showing+1)+'/'+count;
  $('moves').innerHTML = ['Fighter','Special','Side','Up','Down'].map(s=>'<b>'+s+'</b>').join('')
    + available.slice(showing*PAGE,(showing+1)*PAGE).map(k=>'<b>'+FIGHTERS[k].name+'</b>'
      + FIGHTERS[k].specials.map(s=>'<div>'+s+'</div>').join('')).join('');
}
$('prevMoves').onclick=()=>movePage(showing-1);
$('nextMoves').onclick=()=>movePage(showing+1);
movePage(0);
addEventListener('keydown', e => { if (e.code !== 'Escape' || e.repeat) return; if (!$('joyPanel').hidden) $('closeJoy').click(); else if (!$('controls').hidden) $('close').click(); else pause(); });
addEventListener('pointerdown', wake); addEventListener('blur', () => { if (state() === 'fight') pause(); });
listen();
// Scale by a whole number of the display's own pixels, so every game pixel is the same size.
const fit = () => { const d = devicePixelRatio || 1, n = Math.max(1, Math.floor(Math.min(innerWidth * d / 576, innerHeight * d / 324))); document.documentElement.style.setProperty('--u', n / d + 'px'); };
addEventListener('resize', fit); fit();
// Let the loading line paint before the heavy work of drawing the stage.
requestAnimationFrame(() => setTimeout(async () => {
  await loadArt();
  view = createView($('game')); lobby = createLobby(view,face,startMatch,unlocked); openMenu();
  window.brawl = { view, get match() { return match; }, get lineup() { return picks; }, tickFight, hud };
  requestAnimationFrame(t => { last = t; frame(t); });
}, 30));
