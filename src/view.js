import { workerOffsets } from './sim.js';
import { MOVES } from './sprites.js';
import { contactBoxes } from './fighters.js';
import { solidFrame, shatter } from './icosahedron.js';
// Draws everything onto one small canvas of real pixels, which the page then scales by a whole number.
import { drawFrame, poseFor, loopPose, allPoses, drawPortrait, drawRider, drawDyno, drawCap, drawSloth, selectArt, FRAME } from './sprites.js';
import { paintQuad, paintBalcony, FLOOR, ORIGIN } from './quad2d.js';
import { Sheet, hex } from './pixels.js';
import { ARENAS, STAGE, platformsAt, riverAt, PX } from './arenas.js';
import { tagColor } from './seats.js';
import { sheets } from './atlas.js';
import { labArt } from './lab-art.js';
import { fieldKit } from './field.js';
import { companions } from './pack.js';
import { mathEffects } from './geometry.js';
import { landscape } from './landscape.js';

export const W = 576, H = 324;
export { PX };
const GROUND = 262, FAR = 0.45;
const css = n => '#' + n.toString(16).padStart(6, '0'), snap = c => css(hex(c));

function picture(sheet) {
  const c = document.createElement('canvas'); c.width = sheet.w; c.height = sheet.h;
  const g = c.getContext('2d'), im = g.createImageData(sheet.w, sheet.h), d = new Uint32Array(im.data.buffer);
  for (let i = 0; i < sheet.px.length; i++) { const v = sheet.px[i]; if (v >= 0) d[i] = 0xff000000 | (v & 255) << 16 | v & 0xff00 | v >> 16; }
  g.putImageData(im, 0, 0); return c;
}

export function createView(canvas) {
  canvas.width = W; canvas.height = H;
  const g = canvas.getContext('2d'); g.imageSmoothingEnabled = false;
  const quad = paintQuad(), back = picture(quad.back), front = picture(quad.front), balcony = picture(paintBalcony(Math.round(STAGE.balcony * 2 * PX)));
  const caps = [0, 1, 2, 1].map(n => picture(drawCap(n)));
  const sloths = [0, 1, 2].map(i => picture(drawSloth(i)));
  const solids = Array.from({length:36},(_,i)=>picture(solidFrame(i*Math.PI/18)));
  const orbit = [0,1,2,3].map(i=>solids.map((_,j)=>picture(solidFrame(j*Math.PI/18,i))));
  orbit.push(solids);
  const climbers = new Map();
  function dyno(f,look,bare,x,y) {
    const key=look*2+Number(bare);
    if (!climbers.has(key)) climbers.set(key,Array.from({length:6},(_,n)=>picture(drawDyno(n,bare,look))));
    const t=f.t-f.move.startup, dir=f.face;
    const n=t<-1?0:t<3?1:t<11?2:t<15?3:t<19?4:5;
    const img=climbers.get(key)[n];
    if(n<3) put(img,x-72,y-124,dir<0);
    if(t>=3) {
      // Undo the launch's discrete vertical displacement to plant the grip
      // at one world height. Register each fist on the same orange jug.
      const travel=t*(f.move.rise-f.spec.gravity*(t+1)/120)/60;
      const hx=x+dir*25, hy=y+Math.round(travel*PX)-248;

      g.save();
      g.shadowColor='#ff9c18'; g.shadowBlur=10;
      star(hx,hy,n===3?17:10,'#ffee82',6,t*.09);
      if(n===2) {
        disc(hx,hy,6,'#541d12');
        disc(hx,hy,5,'#ff7a0c');
        rect(hx-2,hy-3,4,2,'#fff2a3');
      }
      g.restore();
      if(n>=3) {
        const [u,v]=[[95,13],[76,17],[73,24]][n-3];
        put(img,hx-(dir<0?144-u:u),hy-v,dir<0);
      }
      if(n===3) star(hx+dir*6,hy-4,5,'#fffced',4);
    }
    // Powder expands from the clap, then falls behind the rising hands.
    const age=t+5;
    if(age<21) for(let j=0;j<24;j++) {
      const a=j*2.4, r=(age+2)*(.7+(j%5)*.24);
      const u=x+dir*(17+Math.cos(a)*r), v=y-53+Math.max(0,t)*9+Math.sin(a)*r;
      const size=age<12 && j%3===0?3:2;
      if(age+(j%7)<22) rect(u,v,size,size,j%2?'#fffffd':'#c8edff');
    }
  }
  const riders = new Map();
  function ride(f,look,x,y) {
    if (!riders.has(look)) riders.set(look,Array.from({length:6},(_,n)=>picture(drawRider(n,look))));
    const t=f.t-f.move.startup;
    const frame=t<0 || t>=f.move.active ? 0 : Math.floor(t/3)%6;
    put(riders.get(look)[frame],x-72,y-140,f.face<0);
  }
  function ascend(f,x,y,front) {
    const t=f.t, envelope=Math.min(1,t/6,(f.move.startup+f.move.active+6-t)/6);
    if (envelope<=0) return;
    for (let i=0;i<5;i++) {
      const angle=2*Math.PI*i/5+t*.23, depth=Math.sin(angle);
      if ((depth>=0)!==front) continue;
      const u=x+f.face*Math.cos(angle)*54*envelope;
      const v=y-20-t*2+depth*29*envelope;
      const img=orbit[i][(t*(i%2?3:2)+7*i)%36];
      const size=Math.round((31+depth*4)*envelope);
      g.save();
      g.shadowColor=['#ff4927','#24ff91','#ffdf32','#fc5dff','#2feaff'][i];
      g.shadowBlur=6;
      g.drawImage(img,Math.round(u-size/2),Math.round(v-size/2),size,size);
      g.restore();
    }
  }
  const flakes = Array.from({ length: 90 }, (_, i) => ({ x: i * 97 % W, y: i * 53 % H, v: 0.3 + i % 4 * 0.16 }));

  // Each drawing is made once, the first time it is needed; warm() gets ahead of that while the menu is up.
  const store = new Map(), waiting = [], capless = new Map();
  const sprite = (kind, look, pose, face = 1) => { const dir = face, id = kind + look + dir; if (!store.has(id)) store.set(id, new Map()); const m = store.get(id); if (!m.has(pose)) m.set(pose, picture(drawFrame(kind, pose, look, dir))); return m.get(pose); };
  const warm = ms => { const t = performance.now(); while (waiting.length && performance.now() - t < ms) sprite(...waiting.shift()); };
  const faces = new Map(), face = (kind, look) => { const id = kind + look; if (!faces.has(id)) faces.set(id, picture(drawPortrait(kind, look))); return faces.get(id); };
  const arts = new Map(), art = (kind, look) => { const id = kind + look; if (!arts.has(id)) { const a = selectArt(kind, look); arts.set(id, picture(a)); } return arts.get(id); };

  let actors = [], cam = { x: 0, y: 0 }, shake = 0, time = 0, fx = [], bits = [], ox = 0, oy = 0;
  const X = x => Math.round(W / 2 + x * PX - cam.x + ox), Y = y => Math.round(GROUND - y * PX + cam.y + oy);
  const rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const disc = (x, y, r, c, hole = 0) => { g.fillStyle = c; x = Math.round(x); y = Math.round(y); for (let j = -Math.ceil(r); j <= r; j++) { const w = Math.floor(Math.sqrt(Math.max(0, r * r - j * j))); if (Math.abs(j) > r) continue; const i = hole > Math.abs(j) ? Math.floor(Math.sqrt(hole * hole - j * j)) : -1; if (i < 0) g.fillRect(x - w, y + j, w * 2 + 1, 1); else { g.fillRect(x - w, y + j, w - i, 1); g.fillRect(x + i + 1, y + j, w - i, 1); } } };
  const put = (img, x, y, flip = false) => { x = Math.round(x); y = Math.round(y); if (flip) { g.save(); g.translate(x + img.width, y); g.scale(-1, 1); g.drawImage(img, 0, 0); g.restore(); } else g.drawImage(img, x, y); };
  const body = (img, sx, sy) => put(img, sx - FRAME.x, sy - FRAME.y);

  const dogs = ['tricolor', 'red'].map(id => picture(sheets.get('actions/' + id)));
  const cardinal = picture(sheets.get('actions/cardinal'));
  function pack(g, f, x, y) {
    companions(f, time, PX).forEach(({ pose, x:dx, y:dy, dir }, i) => {
      g.save();
      g.translate(Math.round(x + dx), Math.round(y + dy));
      g.scale(dir, 1);
      g.drawImage(dogs[i], pose % 4 * 80, (pose >> 2) * 80, 80, 80, -40, -76, 80, 80);
      g.restore();
    });
  }

  const lab=labArt({g,atlas:picture(sheets.get('actions/faculty')),X,Y,rect,body});
  const kit = fieldKit({ g, rect, star, tools: picture(sheets.get('actions/trowel')), soil: picture(sheets.get('actions/pit')) });
  const math = mathEffects({disc,rect});
  const coffee = picture(sheets.get('actions/espresso'));
  const puff = (x,y,i) => g.drawImage(coffee,i*64,64,64,64,Math.round(x)-32,Math.round(y)-60,64,64);
  const land = landscape({g, W, H, PX, X, Y, rect, disc, picture});
  function scenery(key = 'quad',frame=0,tourAge=-1) {
    if (key !== 'quad') { land.back(key, cam, ox, oy, actors.some(a=>a.kind==='jimmy'),frame,tourAge); return; }
    const bx = Math.round(W / 2 - 240 - cam.x * FAR + ox), by = Math.round(GROUND - FLOOR + cam.y * FAR + oy);
    g.drawImage(back, bx - ORIGIN.x, by - ORIGIN.y);
    for (const [x, y, k] of quad.lights) { const on = (Math.floor(time / 22) + k) % 2; rect(bx + x, by + y, 2, 2, k ? (on ? '#f8d848' : '#b07820') : on ? '#c070f8' : '#6830a8'); if (on) rect(bx + x, by + y, 1, 1, '#f8f0f8'); }
    g.drawImage(front, X(0) - 240 - ORIGIN.x, Y(0) - FLOOR - ORIGIN.y);
  }
  function balconies(list, ring = 0) {
    for (const p of list) {
      const x = X(p.x), y = Y(p.y), half = balcony.width / 2, jig = ring ? Math.round(Math.sin(time * 0.9)) : 0;
      for (const q of [x - half + 9, x + half - 11]) for (let j = y - 1; j >= 0; j -= 4) { const o = (y - j >> 2) & 1; rect(q + o + jig, j - 2, 2, 3, '#101018'); rect(q + o + jig, j - 2, 1, 2, '#687898'); }
      g.drawImage(balcony, Math.round(x - half), y - 1);
    }
  }
  function stage(m) {
    const age=m.tour?m.frame-m.tour.frame:-1;
    scenery(m.arena,m.frame,age);
    if(age>=0 && age<100 && m.arena!=='court') {
      const guide=m.tour, dome=land.image('cupola');
      g.save();g.globalAlpha=.85*Math.min(1,(age+1)/10,(100-age)/32);
      g.drawImage(dome,X(guide.x)-Math.floor(dome.width/2),Math.max(32,Y(guide.y)-205));
      g.restore();
    }
    if (m.arena === 'quad') balconies(m.platforms, fx.some(e => e.type === 'bell'));
    else { land.platforms(m); land.terrain(m); }
  }
  // Bake the thumbnails from actual collision layouts. No separate
  // preview art to go stale if a platform moves.
  function demo(arena, frame) {
    still();
    const m = { arena, frame, platforms: platformsAt(frame, arena), river: riverAt(frame) };
    stage(m);
    land.crossings(m);
    if (arena === 'castle') land.water(m);
  }
  function preview(arena) {
    demo(arena, arena==='mordor'?350:arena==='dome'?640:arena==='market'?342:arena==='luray'?228:arena === 'massanutten' ? 68 : arena === 'court' ? 80 : 0);
    const c = document.createElement('canvas');
    c.width = 288; c.height = 162; c.getContext('2d').drawImage(canvas,0,0,288,162);
    return c.toDataURL();
  }
  const snowfall = arena => { if(ARENAS[arena]?.climate) return; for (const f of flakes) { const y = (f.y + time * f.v + cam.y) % H, x = (f.x + Math.sin((time + f.x * 9) / 70) * 5 - cam.x * 0.8 + W * 4) % W; rect(x, (y + H) % H, 1, 1, f.v > 0.6 ? '#f8f8f8' : '#a8b8e0'); } };

  // --- Effects: flat colours, few frames ---
  const add = (type, x, y, life, extra = {}) => fx.push({ type, x, y, t: 0, life, ...extra });
  const spray = (n, x, y, colors, speed, life, { dir = 0, up = 0, size = 2, fall = 0.16 } = {}) => { for (let i = 0; i < n && bits.length < 500; i++) { const a = Math.random() * 6.283, v = speed * (0.35 + Math.random() * 0.8); bits.push({ x: x * PX, y: y * PX, vx: Math.cos(a) * v + dir * speed * 0.7, vy: Math.sin(a) * v + up, t: 0, life: life * (0.6 + Math.random() * 0.6), c: colors[i % colors.length], size, fall }); } };
  const SNOW = ['#f8f8f8', '#b8c8e8'], FIRE = ['#f8f8f8', '#f8e070', '#f89830'];
  function handle(events, m) {
    for (const e of events) {
      const f = m.fighters[e.slot];
      if (e.type === 'burst') spray(14,e.x,e.y,e.coffee ? ['#733318','#ffa12e','#fff0be'] : ['#ffc14f','#36f4df','#fff2c5'],2.8,15,{up:0.8});
      if (e.type === 'hit') { const k = Math.min(2, e.power / 9); add('spark', e.x, e.y, 9 + k * 3, { size: 9 + k * 10 }); spray(5 + k * 8, e.x, e.y, FIRE, 1.6 + k * 1.3, 20, { dir: e.dir }); shake = Math.max(shake, e.dmg > 8 ? 2 + k * 2 : 1); }
      else if (e.type === 'shatter') { add('shatter',e.x,e.y,23); spray(16,e.x,e.y,['#68ffff','#ffe35b'],3,16); shake=Math.max(shake,3); }
      else if (e.type === 'land' && e.speed > 5) spray(8, e.x, e.y + 0.03, SNOW, 1.2, 16, { up: 0.8 });
      else if (e.type === 'jump') { spray(6, e.x, e.y + 0.03, SNOW, 1, 14); if (f && f.jumps === 0) add('ring', e.x, e.y + 0.1, 12); }
      else if (e.type === 'slam') { spray(26, e.x, e.y + 0.05, SNOW, 3, 26, { up: 1.6 }); shake = 5; }
      else if (e.type === 'block') { add('spark', e.x, e.y, 8, { size: 9, cool: true }); }
      else if (e.type === 'break') { spray(34, e.x, e.y + 1, ['#f8f8f8', tagColor(actors[e.slot])], 3.4, 34, { size: 3 }); shake = 6; }
      else if (e.type === 'counter') { add('glint', e.x + f.face * 0.2, e.y + 1.75, 18); shake = 2; }
      else if (e.type === 'swing' && e.move === 'down') spray(8, e.x, e.y + 0.04, SNOW, 1.8, 16, { up: 0.7 });
      else if (e.type === 'ko') { const side = Math.abs(e.x) > STAGE.blast.x - 0.5; add('ko', e.x, e.y, 40, { dx: side ? -Math.sign(e.x) : 0, dy: side ? 0 : e.y < 0 ? 1 : -1, c: tagColor(actors[e.slot]) }); shake = 9; }
      else if (e.type === 'bell') add('bell', 0, 0, 90);
    }
  }
  function star(x, y, r, c, n = 8, turn = 0) { g.fillStyle = c; for (let j = -Math.ceil(r); j <= r; j++) for (let i = -Math.ceil(r); i <= r; i++) { const d = Math.hypot(i, j), a = Math.abs(((Math.atan2(j, i) + turn) / 6.2832 * n % 1 + 1.5) % 1 - 0.5) * 2; if (d < r * (0.32 + 0.68 * (1 - Math.min(1, a * 1.7)))) g.fillRect(Math.round(x) + i, Math.round(y) + j, 1, 1); } }
  function effects(ticks) {
    for (const b of bits) { b.t += ticks; b.x += b.vx * ticks; b.y += b.vy * ticks; b.vy -= b.fall * ticks; if (b.t < b.life) { const s = b.t > b.life * 0.7 ? 1 : b.size; rect(X(b.x / PX), Y(b.y / PX), s, s, b.c); } }
    bits = bits.filter(b => b.t < b.life);
    for (const e of fx) {
      e.t += ticks; const k = Math.min(1, e.t / e.life), x = X(e.x), y = Y(e.y);
      if (e.type === 'spark') { const n = Math.floor(k * 4), r = e.size * [0.7, 1.15, 1, 0.6][Math.min(3, n)], c = e.cool ? ['#f8f8f8', '#a8d0f8', '#4878d8'] : ['#f8f8f8', '#f8e070', '#f07820']; star(x, y, r, c[2], 8, n * 0.3); star(x, y, r * 0.72, c[1], 8, n * 0.3); if (n < 3) star(x, y, r * 0.42, c[0], 8, n * 0.3); }
      else if (e.type === 'ring') disc(x, y, 5 + k * 12, k > 0.6 ? '#7888b8' : '#d8e8f8', 4 + k * 12);
      else if (e.type === 'glint') { const r = 10 * Math.sin(k * Math.PI); rect(x - r, y, r * 2 + 1, 1, '#f8f8f8'); rect(x, y - r, 1, r * 2 + 1, '#f8f8f8'); rect(x - 1, y - 1, 3, 3, '#f8f8f8'); }
      else if (e.type === 'shatter') shatter(g,x,y,k,1.15*PX);
      else if (e.type === 'ko') { // A beam of flat bands shooting in from where they left.
        const bx = Math.max(0, Math.min(W, x)), by = Math.max(0, Math.min(H, y)), len = 190 * Math.min(1, k * 3); [[26, e.c], [17, '#f8e070'], [8, '#f8f8f8']].forEach(([w, c]) => { const h = w * (1 - k); g.fillStyle = c; for (let i = 0; i < len; i += 2) { const t = h * (1 - i / 200) + (i >> 1) % 3; if (e.dx) g.fillRect(bx + e.dx * i - (e.dx < 0 ? 2 : 0), Math.round(by - t), 2, Math.round(t * 2)); else g.fillRect(Math.round(bx - t), by - e.dy * i - (e.dy > 0 ? 2 : 0), Math.round(t * 2), 2); } }); }
      else if (e.type === 'bell') { const bx = W / 2 - cam.x * FAR + ox, by = GROUND - FLOOR + 67 + cam.y * FAR; for (let i = 0; i < 3; i++) { const r = (e.t * 0.8 + i * 14) % 42 + 8; if (r < 44) disc(bx, by, r, '#f8d070', r - 1); } }
    }
    fx = fx.filter(e => e.t < e.life);
  }

  function setFighters(picks) {
    actors = picks.map(p => ({ kind: p.kind, look: p.look, slot: p.slot })); fx = []; bits = []; shake = 0; cam = { x: 0, y: 0 };
    waiting.length = 0; for (const a of actors) for (const p of allPoses(a.kind)) for (const dir of [1, -1]) if (!store.get(a.kind + a.look + dir)?.has(p)) waiting.push([a.kind, a.look, p, dir]);
  }

  const [mail,server,podium]=['mail','server','podium'].map(k=>picture(sheets.get('actions/'+k)));
  function dean(f,img,x,y) {
    const v=f.move;
    g.save();
    for(const dx of workerOffsets(v?.copies||f.workers)) {
      g.save();g.globalAlpha=v?.copies ? .54 : .29;
      g.filter='brightness(1.5) hue-rotate(173deg)';
      body(img,X(f.x+dx),y);g.restore();
    }
    if(v?.dash && f.t>v.startup && f.t<=v.startup+v.active) {
      for(let j=0;j<(v.boost?6:2);j++) {
        const u=x-f.face*(48+(j*21+f.t*7)%50);
        rect(u,y-12-9*j,21,2,v.boost?'#ffea55':'#82efff');
        if(v.boost) star(u,y-12-9*j,6,'#e0ffff',4);
      }
    }
    if(v?.rise) {
      const t=f.t-v.startup,w=v.boost?78:44;
      g.drawImage(server,x-31,y-12,62,68);
      for(let i=0;i<4;i++) {
        const b=y-((Math.max(t,0)*6+25*i)%104);
        g.strokeStyle=i%2?'#6bfaff':'#edffff';g.lineWidth=v.boost?4:2;
        g.beginPath();g.ellipse(x,b,w,9,t*.07+i*.05,0,Math.PI*1.64);g.stroke();
      }
    }
    if(f.idleTicks%330>=295 && f.state==='free') {
      const u=Math.max(3,Math.min(W-130,x-64)), b=Math.max(4,y-154);
      rect(u,b,128,17,'#141630');g.font='7px Pixel,monospace';g.fillStyle='#86fffd';
      g.fillText('Already handled.',u+8,b+12);
    }
    g.restore();
  }
  function drawActor(a, f, m) {
    if (f.state === 'gone') return;
    const x = X(f.x), y = Y(f.y), tag = tagColor(a), v = f.move;
    const under = f.ground ? f.y : Math.abs(f.x) < STAGE.half ? Math.max(0, ...m.platforms.filter(p => Math.abs(f.x - p.x) < p.half && p.y <= f.y + 0.05).map(p => p.y)) : null;
    if (under !== null) { const w = Math.round(28 - Math.min(16, (f.y - under) * 6)), sy = Y(under); g.fillStyle = '#403850'; for (let j = -2; j <= 2; j++) for (let i = -w; i <= w; i++) if ((i / w) ** 2 + (j / 2.5) ** 2 < 1 && (i + j & 1) === 0) g.fillRect(x + i, sy + j, 1, 1); }
    if (f.state === 'respawn') { rect(x - 30, y, 60, 7, '#101018'); rect(x - 29, y + 1, 58, 3, '#f8f8f8'); rect(x - 29, y + 4, 58, 2, tag); }
    const blink = f.invuln > 0 && f.state !== 'ledge' && f.state !== 'attack' && Math.floor(time / 3) % 2;
    if (blink && a.kind !== 'kris') return;
    let pose = poseFor(f, time); const jolt = f.hitstop && f.state === 'stun' ? (f.hitstop & 1 ? 2 : -2) : v && f.charge && f.t < v.startup ? Math.floor(time) & 1 : 0;
    const on = v && v.prop && f.t > v.startup - 3 && f.t < v.startup + v.active + 6;
    if (v?.prop === 'platonic') ascend(f,x,y,false);
    if(on && v.prop==='whirl') for(let i=0;i<6;i++) {
      const angle=f.t*.28+i*Math.PI/3;
      parchment(x+47*Math.cos(angle),y-((f.t*5+i*21)%126),f.t+i*5);
    }
    if (on && v.prop === 'steam') {
      const t=f.t-v.startup;
      if(t>0) {
        puff(x,y+Math.min(32,t*3),Math.min(2,Math.floor(t/4)));
        if(t>7 && t<19) puff(x-f.face*16,y+Math.min(64,t*5),Math.floor((t-7)/4));
      }
    }
    const capOut = a.kind === 'thomas' && m.shots.some(s => s.type === 'cap' && s.owner === f.slot);
    if (capOut && !pose.bare) {
      if (!capless.has(pose)) capless.set(pose, { ...pose, bare: true });
      pose = capless.get(pose);
    }
    // On the ledge, hang by the hands rather than standing at the feet.
    if (blink) g.globalAlpha = 0.58;
    const img=sprite(a.kind, a.look, pose, f.face);
    if(a.kind==='mike') dean(f,img,x,y);
    if(f.spec.faculty) lab.behind(f,x,y,img);
    if (v?.prop === 'dyno' && f.t<=v.startup+v.active+4) dyno(f,a.look,capOut,x,y);
    else if (v?.prop === 'cross' && f.t >= v.startup-6 && f.t < v.startup+v.active+9) ride(f,a.look,x,y);
    else if (v?.prop==='dyno' || (a.kind==='thomas' && f.state==='helpless' && f.t<14)) {
      // Open the tucked legs gradually as the hold disappears.
      const age=v ? 0 : f.t;
      body(img,x,y+Math.round(32*(1-(age/14)**2)));
    }
    else body(img, x + jolt, y + (f.state === 'ledge' ? 32 : 0));
    if(v?.shoot==='blue' && f.t<=v.startup) {
      const u=x+f.face*23;
      for(let j=0;j<3;j++) {
        const phase=(f.t+5*j)%15;
        disc(u+(j-1)*6,y-95-phase,1,'#7ffcff');
        disc(u+(j-1)*6,y-73+phase,1,'#ff386a');
      }
    }
    if(v?.shoot==='icosahedron' && f.t<=v.startup) put(solids[f.t%36],x-28*f.face-18,y-122,f.face<0);
    if(f.spec.faculty) lab.front(f,m,x,y);
    if (a.kind === 'kellie' && v?.prop) kit.effect(f, pose, x + jolt, y);
    if (a.kind === 'kris') pack(g, f, x + jolt, y);
    if (blink) g.globalAlpha = 1;
    if (v?.shoot==='packing' && f.t<=v.startup) {
      const t=f.t/v.startup;
      if (t>0.35) math.diagram(x+f.face*(18+12*t),y-97,f.t,Math.round(2+7*t));
    }
    if (on && v.prop === 'tiles' && f.t>v.startup) math.wave(x,y,f.t-v.startup);
    if (v?.prop === 'platonic') ascend(f,x,y,true);
    if(v?.reflect && f.t>v.startup && f.t<=v.startup+v.active)
      for(let i=0;i<8;i++) {
        const u=f.t*.16+i*Math.PI/4;
        star(x+Math.cos(u)*57,y-58+Math.sin(u)*60,4,'#ffdd65',4);
      }
    if (on && f.t > v.startup && f.t <= v.startup + v.active) {
      if (v.prop === 'flash') {
        star(x + f.face * 45, y - 90, 34, '#f8d058');
        star(x + f.face * 45, y - 90, 25, '#fffaf0');
      } else if (v.prop === 'beam') {
        for (let i = 36; i < 120; i++) {
          const width = Math.round((i - 32) * 0.22);
          for (let j = -width; j <= width; j++) {
            if (Math.abs(j) === width || (i + j + f.t & 3) === 0)
              rect(x + f.face * i, y - 76 + j, 1, 1, Math.abs(j) === width ? '#fff078' : '#fff8d0');
          }
        }
      }
    }
    if (f.state==='shield' && f.kind==='mike') {
      const w=Math.round(65+f.shield*.63);
      g.save();g.globalAlpha=.6;g.drawImage(mail,x-Math.round(w/2),y-54-Math.round(w*.38),w,Math.round(w*.76));g.restore();
    } else if (f.state === 'shield') { const r = 30 + f.shield * 0.32, cy = y - 54; disc(x, cy, r, tag, r - 2); disc(x, cy, r - 3, '#f8f8f8', r - 4); g.fillStyle = tag; for (let j = -r | 0; j < r; j += 2) for (let i = -r | 0; i < r; i += 2) if (i * i + j * j < (r - 4) ** 2 && (i + j & 3) === 0) g.fillRect(x + i, cy + j, 1, 1); }
    if (f.state === 'dazed') for (let i = 0; i < 3; i++) { const b = time * 0.12 + i * 2.1; star(x + Math.cos(b) * 20, y - 118 + Math.sin(b) * 5, 4, '#f8d848', 5); }
  }
  function parchment(x,y,t) {
    g.save(); g.translate(Math.round(x),Math.round(y)); g.rotate(t*.17);
    rect(-12,-8,24,17,'#351530'); rect(-11,-7,22,15,'#ffdda0');
    rect(-10,-6,19,12,'#fff3cf');
    for(let i=0;i<3;i++) rect(-8,-4+i*3,14-i*2,1,'#a66b3e');
    disc(6,4,3,'#cd2c33');g.restore();
  }
  const landmarks={
    court:'Note the four clock faces...',quad:'Those limestone arches...',
    massanutten:'That alpine chairlift...',western:'That ridge to the west...',
    oldtown:'Those historic porches...',castle:'See the drawbridge?',
    luray:'Those stalactites...',dome:'That celestial dome...',
    market:'Those timber trusses...',king:'That statue with the quill...',
    mordor:'The flaming chicken eye...'
  };
  function tourText(m) {
    let speaker;
    for(const f of m.fighters) {
      if(!f.pin) {
        if(f.move?.prop==='tour' && f.t<21) speaker=f;
        continue;
      }
      const {x,y,frame}=f.pin, age=m.frame-frame, v=f.spec.moves.dspecial;
      if(age<0) {
        speaker=f.pin;
        g.drawImage(land.image('note'),X(x)-12,Y(y)-48);
        rect(X(x)-12,Y(y)-22,24,3,'#171639');
        rect(X(x)-12,Y(y)-22,-age*24/22,3,'#ffcf45');
      } else for(const [dx,dy,r] of contactBoxes(v,v.startup+1+age)) {
        const u=X(x+dx), b=Y(y+dy);
        disc(u,b,r*PX,'#ffae27',r*PX-5);
        disc(u,b,r*PX-4,'#fffacf',r*PX-7);
        star(u,b,11,'#ffe277',6,age*.2);
      }
    }
    const reveal=m.tour && m.frame-m.tour.frame<88;
    if(!speaker && !reveal) return;
    const f=speaker || m.tour;
    const line=speaker ? landmarks[m.arena] || 'Notice the architecture...' : "That's the Vatican!";
    const w=line.length*8+14;
    const x=Math.max(3,Math.min(W-w-3,X(f.x)-w/2));
    const height=reveal && m.arena!=='court'?234:155;
    const y=Math.max(5,Math.min(H-75,Y(f.y)-height));
    g.save();g.font='8px Pixel,monospace';g.textBaseline='top';
    rect(x-2,y-2,w+4,22,'#130f27');rect(x,y,w,18,speaker?'#f9fdff':'#ffcf45');
    g.fillStyle='#130f27';g.fillText(line,x+7,y+5);g.restore();
  }
  function drawShots(m) {
    for (const s of m.shots) {
      const x = X(s.x), y = Y(s.y);
      if(s.type==='mail') {
        const w=s.fragment?18:32;
        g.drawImage(mail,x-w/2,y-Math.round(w*.38),w,Math.round(w*.76));
      } else if(s.type==='note' || s.type==='blue') {
        const art=land.image(s.type);
        g.save();g.translate(x,y);g.scale(s.dir,1);
        if(s.type==='blue') {
          for(let i=1;i<5;i++) disc(-i*6,i*s.vy*.75,5-i,i%2?'#117aff':'#5ffaff');
          g.rotate(s.t*.17);
        } else g.rotate(s.vx ? .24 : .1*Math.sin(s.t*.5));
        g.drawImage(art,-Math.floor(art.width/2),-Math.floor(art.height/2));g.restore();
      }
      else if(s.type==='paper') parchment(x,y,s.t*s.dir);
      else if (s.lab) lab.projectile(s,m.fighters[s.owner],x,y);
      else if (s.type === 'trowel') kit.toss(s, x, y);
      else if (s.type === 'packing') math.flight(x,y,s);
      else if (s.type === 'cardinal') {
        g.save();
        g.translate(x, y);
        g.scale(s.dir, 1);
        g.drawImage(cardinal, Math.floor(s.t / 2) % 6 * 48, 0, 48, 64, -31, -32, 48, 64);
        g.restore();
      }
      else if(s.type === 'espresso') {
        g.save(); g.translate(x,y); g.scale(s.dir,1);
        g.drawImage(coffee,64*(Math.floor(s.t/3)%3),0,64,64,-46,-32,64,64); g.restore();
      }
      else if (s.type === 'icosahedron') {
        for (let j=Math.min(5,s.t);j>0;j--) {
          const u=x-j*s.dir*8, v=y+j*s.vy*.8;
          star(u,v,8-j,j%2?'#ffb428':'#64ffff',4,j*.6);
        }
        put(solids[(s.t+14)%36],x-18,y-18,s.dir<0);
      }
      else if (s.type === 'sloth') {
        const frame = s.t <= 5 ? 0 : s.t <= 23 ? 1 : 2;
        put(sloths[frame], x - 24, y - 22, s.vx < 0);
      }
      else if (s.type === 'smoke') {
        const r = s.r * PX;
        disc(x, y, r, '#534969', r - 5);
        disc(x, y, r - 1, '#d7dbf0', r - 4);
        for (let i = 0; i < 8; i++) {
          const a = i * Math.PI / 4 + s.t * 0.06;
          disc(x + Math.cos(a) * (r - 2), y + Math.sin(a) * (r - 2), 2, '#fff5e4');
        }
      }
      else if (s.type === 'cap') put(caps[(s.t >> 1) % 4], x - 20, y - 16);
      else { const fade = s.t / s.life, colors = ['#f8f8f8', '#f8d848', '#f07828', '#b02850']; for (let n = 0; n < 4; n++) { const r = s.r * PX * (1.05 - n * 0.16), cx = x - s.dir * n * 12; if (fade > 0.75 && n > 1) continue; for (let a = -60; a <= 60; a++) { const q = a * Math.PI / 180, wob = Math.sin(a * 0.35 + s.t) * 1.6; colors.forEach((c, w) => rect(cx + s.dir * (Math.cos(q) * r - r + wob - w), y + Math.sin(q) * r * 1.15, 1, 1, c)); } } }
    }
  }
  // Someone off screen gets their face in a marker at the edge.
  function markers(m) {
    m.fighters.forEach((f, i) => {
      if (f.state === 'gone') return; const x = X(f.x), y = Y(f.y + 1); if (x > -14 && x < W + 14 && y > -30 && y < H + 24) return;
      const cx = Math.max(24, Math.min(W - 24, x)), cy = Math.max(24, Math.min(H - 70, y)), a = actors[i]; disc(cx, cy, 21, '#101018'); disc(cx, cy, 19, tagColor(a)); disc(cx, cy, 17, '#384060');
      g.save(); g.beginPath(); g.arc(cx, cy, 17, 0, 7); g.clip(); put(face(a.kind, a.look), cx - 22, cy - 25); g.restore();
    });
  }
  function aim(m, ticks) {
    const live = m.fighters.filter(f => f.state !== 'gone'); let x = 0, y = 0;
    if (live.length) { const xs = live.map(f => f.x), ys = live.map(f => f.y); x = (Math.min(...xs) + Math.max(...xs)) / 2 * PX; const hi = Math.max(...ys), lo = Math.min(...ys); y = Math.max(0, hi * PX + 122 - (GROUND - 40)) + Math.min(0, lo * PX + 30); }
    // Never pan so high that the score cards cover whoever is lowest; markers show anyone above the frame.
    if (live.length) y = Math.min(y, Math.max(0, Math.min(...live.map(f => f.y)) * PX) + 26);
    const k = 1 - Math.pow(0.92, ticks); cam.x += (Math.max(-115, Math.min(115, x * 0.8)) - cam.x) * k; cam.y += (Math.max(-58, Math.min(95, y)) - cam.y) * k;
    shake = Math.max(0, shake - 0.45 * ticks); ox = shake ? Math.round((Math.random() - 0.5) * shake) : 0; oy = shake ? Math.round((Math.random() - 0.5) * shake) : 0;
  }

  // John's picture faces right and can be turned; Thomas's faces left and is never flipped, because of the lettering.
  const big = (a, x, base, flip) => { const p = art(a.kind, a.look); put(p, x - p.width / 2, base - p.height, flip && ['john', 'will'].includes(a.kind)); };
  const still = () => { cam = { x: 0, y: 0 }; ox = oy = 0; };
  return {
    setFighters, handle, W, H, warm, preview,
    stance(kind, look) {
      const c = document.createElement('canvas');
      c.width = 142; c.height = 128;
      const ctx = c.getContext('2d');
      ctx.drawImage(sprite(kind, look, loopPose(kind, 'idle', 0)), 71 - FRAME.x, 125 - FRAME.y);
      if (kind === 'kris') pack(ctx, { state:'free', ground:true, face:1 }, 71, 125);
      return c.toDataURL();
    },
    artwork: (kind,look) => art(kind,look).toDataURL(),
    portrait: (kind, look) => face(kind, look).toDataURL(),
    // Screen position in canvas pixels, for name tags.
    project: (x, y) => [X(x), Y(y)],
    match(m, dt) {
      const ticks = dt * 60; time += ticks; aim(m, ticks); stage(m);
      const order = m.fighters.map((f, i) => [f, i]).sort((a, b) => (a[0].state === 'attack') - (b[0].state === 'attack')); for (const [f, i] of order) drawActor(actors[i], f, m);
      land.crossings(m); drawShots(m); if (m.river) land.water(m); effects(ticks); snowfall(m.arena); markers(m); tourText(m); warm(3);
    },
    menu(dt, arena, tile) {
      time += dt * 60;
      if (tile) {
        // Preview the same routes as play, with long waits shortened.
        const frame = Math.floor(time * (arena === 'quad' ? 2.5 : 1));
        const cycle = arena === 'quad' ? Math.floor(frame/360)*1220 + 860 + frame%360 :
          arena === 'mordor' ? 150 + frame%330 : arena === 'castle' ? 600 + frame%480 : arena==='dome'?360+frame%660:frame;
        demo(arena,cycle); snowfall(arena);
        tile.getContext('2d').drawImage(canvas,0,0,288,162);
      } else { still(); scenery(arena); snowfall(arena); }
      warm(6);
    },
    win(m, dt, elapsed) { time += dt * 60; still(); scenery(m.arena); if(m.reveal && elapsed>=1.45) {
        land.back('king',cam,0,0,true);
        rect(0,0,W,H,'#0d0822b0');
        big({kind:'jimmy',look:0},130,H-14,false);
        return;
      }
      const a = actors[m.winner];
      if(a?.kind==='mike') {
        const t=elapsed%5, seq=MOVES.mike.nspecial;
        const pose=t<1.2||t>3.5?MOVES.mike.dspecial.h[0]:t<1.45?seq.w[0]:t<2.8?seq.w[1]:t<3.25?seq.h[0]:seq.r[0];
        g.save();
        rect(12,10,230,39,'#091b47');rect(12,47,230,2,'#65ffff');
        g.fillStyle='#81faff';g.font='12px Pixel,monospace';
        g.fillText('SC / KEYNOTE',54,34);
        g.drawImage(sprite(a.kind,a.look,pose,1),-48,6,352,336);
        g.drawImage(podium,68,181,119,154);
        if(t>=1.2 && t<2.8) g.drawImage(mail,195,66,33,25);
        if(t>=2.8 && t<3.5) {
          g.fillStyle='#ffffb2';g.font='8px Pixel,monospace';g.fillText('SENT',193,84);
        }
        g.restore();return;
      }
      if (a) big(a, 130, H - 14, false); snowfall(m.arena); },
    redraw() {},
  };
}
