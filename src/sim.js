// The fight itself: one deterministic step per 60th of a second, no graphics.
import { FIGHTERS, contactBoxes } from './fighters.js';

export const workerOffsets=n=>n===4?[-2.3,-1.15,1.15,2.3]:n===2?[-1.15,1.15]:[];
export const DT = 1 / 60;
import { sendTool, stepTool } from './lab.js';
import { stepPack } from './pack.js';
import { grainTrain, rockfall, orbitAt, wagon, ARENAS, STAGE, platformsAt, riverAt, FLOOD, PX } from './arenas.js';
export { STAGE, platformsAt };
export const NO_INPUT = Object.freeze({ x: 0, y: 0, jump: false, attack: false, special: false, shield: false });
const BUTTONS = ['jump', 'attack', 'special', 'shield'];
const BUFFER = 6;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const toward = (v, target, step) => v < target ? Math.min(target, v + step) : Math.max(target, v - step);

export function createMatch(picks, { stocks = 3, arena = 'quad' } = {}) {
  const platforms = platformsAt(0, arena).map(p => ({ ...p, wasX: p.x, wasY: p.y }));
  return {
    platforms, arena, river: arena === 'castle' ? riverAt(0) : null,
    frame: 0, over: false, winner: null, shots: [], events: [],
    fighters: picks.map((pick, i) => ({
      ...(pick.kind==='mike'?{inbox:5,workers:0,idleTicks:0}:{}),
      slot: i, kind: pick.kind, spec: FIGHTERS[pick.kind],
      x: i < 2 && ARENAS[arena].startOnCenter ? platforms[i].x : STAGE.spawns[i],
      y: i < 2 && platforms.length >= 2 ? platforms[i].y : 0, vx: 0, vy: 0, face: STAGE.spawns[i] < 0 ? 1 : -1,
      ground: true, floor: i < 2 && platforms.length >= 2 ? platforms[i] : null, jumps: 1, damage: 0, stocks, state: 'free', t: 0, move: null, moveId: null, charge: 0,
      struck: new Map(), hitstop: 0, stun: 0, invuln: 0, shield: 100, dropping: 0, ledgeWait: 0, spun: false,
      prev: { ...NO_INPUT }, buffer: { jump: 0, attack: 0, special: 0, shield: 0 }, lastHit: null, kos: 0, falls: 0, dealt: 0,
    })),
  };
}

const emit = (m, type, f, extra = {}) => m.events.push({ type, slot: f.slot, x: f.x, y: f.y, ...extra });

function setState(f, state) { f.state = state; f.t = 0; f.move = null; f.moveId = null; f.charge = 0; }

function startMove(m, f, id) {
  let move = f.spec.moves[id];
  if(f.kind==='mike' && id==='dspecial' && f.workers) return false;
  if (move.prop==='tour' && f.pin) return false;
  if (move.shoot && m.shots.filter(s => s.owner === f.slot &&
    (!(f.spec.faculty || f.kind==='jimmy' || f.kind==='reece' || f.kind==='mike') || s.type === move.shoot)).length >= move.limit) return false;
  if(f.kind==='mike') {
    const special=id.endsWith('special'), boost=special && f.inbox===0;
    if(boost) f.inbox=5;
    const copies=id==='dspecial'?0:f.workers;
    f.workers=0;
    move={...move,boost,copies,ticket:special || copies?{paid:false}:null};
    if(boost && move.dash) Object.assign(move,{dash:16,dmg:16});
    if(boost && move.rise) Object.assign(move,{rise:18,dmg:12,boxes:[[0,.9,1.42]]});
  }
  setState(f, 'attack');
  f.move = move; f.moveId = id; f.struck.clear();
  if (move.lunge) f.vx = f.face * move.lunge;
  if (move.drop) f.vy = f.ground ? 9 : 5;
  if (move.drop) f.ground = false;
  emit(m, 'start', f, { move: id });
  return true;
}

function take(f, button) { if (!f.buffer[button]) return false; f.buffer[button] = 0; return true; }

function jump(m, f, power = 1) {
  if (!f.ground) f.jumps--;
  f.vy = f.spec.jump * power; f.ground = false; f.floor = null;
  emit(m, 'jump', f);
}

function moveDirection({x,y}) {
  return {side:Math.abs(x)>0.4 ? Math.sign(x) : 0, up:y>0.5, down:y< -0.5};
}

function act(m, f, inp) {
  if (take(f, 'special')) {
    const {side,up,down} = moveDirection(f.specialAim || inp);
    if (side) f.face = side;
    const id = up ? 'uspecial' : down ? 'dspecial' : side ? 'sspecial' : 'nspecial';
    // One side special per airtime, so it can't be repeated to float home.
    if (!(id === 'sspecial' && !f.ground && f.spun) && startMove(m, f, id)) {
      if (id === 'sspecial' && !f.ground) f.spun = true;
      return true;
    }
  }
  if (take(f, 'attack')) {
    const {side,up,down} = moveDirection(f.attackAim || inp);
    if (f.ground && side) f.face = side;
    const id = f.ground ? (up ? 'up' : down ? 'down' : side ? 'side' : 'jab')
      : up ? 'uair' : down ? 'dair' : side ? 'fair' : 'nair';
    if (id === 'fair') f.face = side;
    return startMove(m, f, id);
  }
  if (f.buffer.jump && (f.ground || f.jumps > 0)) { f.buffer.jump = 0; jump(m, f, f.ground ? 1 : 0.94); return false; }
  if (inp.shield && f.ground && f.shield > 12) { setState(f, 'shield'); return true; }
  if (!f.ground && take(f, 'shield')) {
    setState(f, 'dodge'); f.invuln = 20; f.vx = inp.x * 6; f.vy = inp.y * 5; return true;
  }
  return false;
}

function runMove(m, f, inp) {
  const v = f.move;
  if (v.charge && f.t === v.startup - 3 && inp.attack && f.charge < 45) { f.charge++; return; }
  f.t++;
  if(v.prop==='tour') {
    if(f.t===21) f.pin={x:f.x,y:f.y,slot:f.slot,frame:m.frame+v.startup+1-f.t,struck:new Set()};
    if(f.t>=21 && ((f.buffer.jump && (f.ground || f.jumps>0)) ||
      (inp.shield && (f.ground ? f.shield>12 : f.buffer.shield)))) {
      setState(f,'free');
      f.buffer.attack=f.buffer.special=0;
      act(m,f,inp);
      return;
    }
  }
  const active = f.t > v.startup && f.t <= v.startup + v.active;
  if (f.t === v.startup + 1) {
    emit(m, v.shoot ? 'throw' : 'swing', f, { move: f.moveId, chord: v.shoot === 'chord', projectile:v.shoot });
    if (v.rise) { f.vy = v.rise; f.vx = inp.x * 4.5; f.ground = false; f.floor = null; }
    if(v.prop==='parallel') f.workers=v.boost?4:2;
    if (v.shoot) shoot(m, f, v.shoot);
    if (v.prop === 'whip' || v.prop === 'dig') emit(m, v.prop, f);
    if (v.prop === 'bill' && f.ground) emit(m,'slam',f,{x:f.x+1.25*f.face});
    if (v.prop === 'tiles') emit(m,'slam',f);
  }
  if(v.shoot==='paper' && [5,9].includes(f.t-v.startup)) shoot(m,f,'paper');
  if (v.dash) {
    if (active) { f.vx = f.face * v.dash; if (!f.ground) f.vy = Math.max(f.vy, -1.2); }
    else f.vx *= 0.88;
  }
  if (v.drop) {
    if (f.t === v.startup) f.vy = -17;
    if (f.t > v.startup && f.ground && f.t < v.startup + v.active - 2) { f.t = v.startup + v.active - 2; emit(m, 'slam', f); }
  }
  if (f.t > v.startup + v.active + v.recovery) setState(f, v.helpless && !f.ground ? 'helpless' : 'free');
}

function shoot(m, f, type) {
  const base = { owner: f.slot, type, x: f.x + f.face * 0.7, y: f.y + 1.35, t: 0, dir: f.face, struck: new Map() };
  if (f.spec.faculty) return sendTool(m,f,base);
  if(type==='mail') {
    const {boost,copies,ticket}=f.move;
    const lanes=[0,...workerOffsets(copies)];
    for(const offset of lanes) for(const slope of (boost && !offset?[-3,0,3]:[0])) {
      m.shots.push({...base,x:base.x+offset,vx:f.face*10.4,vy:slope,r:.23,
        dmg:boost?9:7,angle:48,base:5.2,growth:5.3,life:50,ticket});
    }
  }
  if(type==='note') m.shots.push({...base,x:f.x+1.22*f.face,vx:f.face*8,vy:0,
    r:.22,dmg:6,angle:36,base:4.6,growth:4.4,life:65});
  if(type==='blue') m.shots.push({...base,x:f.x+1.13*f.face,y:f.y+1.52,vx:f.face*6.9,vy:3,
    r:.26,dmg:9,angle:61,base:5.5,growth:6.7,life:68});
  if(type==='paper') {
    const i=(f.t-f.move.startup-1)/4;
    m.shots.push({...base,vx:f.face*10,vy:1.2-1.2*i,r:.2,dmg:i===2?5:2,angle:40,
      base:i===2?5:1.4,growth:i===2?5:0,life:48});
  }
  if (type === 'trowel') m.shots.push({
    ...base, x:f.x + f.face * 1.30, y:f.y + 1.42, vx:f.face * 10.8, vy:2.8,
    r:0.23, dmg:7, angle:47, base:5.5, growth:4.8, life:57,
  });
  if (type === 'cardinal') m.shots.push({
    ...base, y: f.y + 2.15, vx: f.face * 8.4, vy: -5.85, life: 64,
    r: 0.26, dmg: 7, angle: 61, base: 5.1, growth: 5,
  });
  // Phil's short pour falls past a low guard. The larger diagram travels
  // at eye level so a crouching opponent can let it pass overhead.
  if (type === 'espresso') m.shots.push({ ...base, x: f.x+f.face*1.04, y:f.y+1.65, vx: f.face*9.8, vy: 0.45, life: 23, r: 0.25, dmg: 8, angle: 65, base: 5.7, growth: 5.1 });
  if (type === 'packing') m.shots.push({ ...base, x: f.x+f.face*1.04, y:f.y+1.82, vx: f.face*8.5, vy: 0, life: 59, r: 0.42, dmg: 10, angle: 37, base: 6.1, growth: 6.1 });
  if (type === 'icosahedron') m.shots.push({ ...base, vx: f.face * 11, vy: 3.8, life: 80, r: 0.25, dmg: 7, angle: 58, base: 5, growth: 4 });
  // The sound wave starts strong and wide, then fades as it travels.
  if (type === 'chord') m.shots.push({ ...base, vx: f.face * 10, vy: 0, y: f.y + 1, life: 34, r: 0.45, dmg: 7, angle: 32, base: 5.5, growth: 3.5 });
  if (type === 'sloth') m.shots.push({ ...base, vx: 0, vy: 0, life: f.move.active + 1, r: 0.33, dmg: 9, angle: 48, base: 6, growth: 7 });
  if (type === 'smoke') m.shots.push({ ...base, vx: f.face * 5.4, vy: 0.42, life: 69, r: 0.23, dmg: 6, angle: 67, base: 4.8, growth: 4.5 });
  if (type === 'cap') m.shots.push({ ...base, vx: f.face * 13, vy: 0, life: 150, dmg: 5, angle: 45, base: 4.5, growth: 2.5 });
}

function stepShots(m) {
  for (const s of m.shots) {
    s.t++;
    const o = m.fighters[s.owner];
    if (s.lab) stepTool(m,o,s,DT);
    if (s.type === 'sloth') {
      // Follow Will's hands at both ends of the toss, even on a moving platform.
      // A hit interrupts the throw. The next drawing has the toy in the pack.
      if (o.move?.shoot !== 'sloth' || o.t > o.move.startup + o.move.active) {
        s.life = 0;
        continue;
      }
      const u = (o.t - o.move.startup - 1) / (o.move.active - 1);
      const arc = 4 * u * (1 - u);
      s.x = o.x + s.dir * (0.84 + 3.3 * arc);
      s.y = o.y + 1.36 + 0.32 * arc - 0.19 * u;
      s.vx = s.dir * (1 - 2 * u) * 24;
    }
    if (s.type === 'smoke') s.r = 0.23 + 0.29 * s.t / s.life;
    if (s.type === 'cardinal') s.vy += 11.2 * DT;
    // Leave the note pinned briefly, then flick it across the lane.
    if(s.type==='note') s.vx=s.dir*(s.t<9?8:s.t<24?0:12);
    if(s.type==='blue') s.vy-=21*DT;
    if (s.type === 'trowel') s.vy -= 17 * DT;
    if (s.type === 'espresso') s.vy -= 24 * DT;
    if (s.type === 'icosahedron') s.vy -= 13 * DT;
    if (s.type === 'chord') { s.r = Math.min(0.85, s.r + 0.02); s.dmg = 7 - s.t * 0.1; }
    if (s.type === 'cap') {
      if (s.t < 30) s.vx *= 0.955;
      else {
        if (s.t === 30) s.struck.clear();
        const dx = o.x - s.x, dy = o.y + 1.3 - s.y, d = Math.hypot(dx, dy) || 1, speed = Math.min(17, (s.t - 28) * 0.7);
        s.vx = dx / d * speed; s.vy = dy / d * speed;
        if (d < 0.6 || o.state === 'gone' || o.state === 'respawn') s.life = 0;
      }
    }
    const wasY = s.y;
    if (!s.lab && s.type !== 'sloth') { s.x += s.vx * DT; s.y += s.vy * DT; }
    if (s.type === 'trowel' && wasY >= 0 && s.y < 0 && Math.abs(s.x) <= STAGE.half) {
      s.life = 0;
      emit(m, 'dig', o, {x:s.x, y:0});
      continue;
    }
    // Reflect free projectiles before floor bursts or ordinary contacts.
    // Returning equipment must stay attached to its original fighter.
    if (!s.passive && s.t<s.life && !['bot','sloth','gamepad','cap'].includes(s.type)) {
      const guard=m.fighters.find(f=>f.slot!==s.owner && f.move?.reflect &&
        f.t>f.move.startup && f.t<=f.move.startup+f.move.active &&
        touches(f,s.x,s.y,(s.r||.2)+.34) && (s.x-f.x)*s.vx<=0);
      if(guard) {
        if(s.ticket) s.ticket=null;
        s.owner=guard.slot; s.dir=-Math.sign(s.vx||s.dir);
        s.vx=-s.vx; s.vy=-s.vy; s.struck.clear();
        s.life=Math.max(s.life,s.t+35);
        emit(m,'counter',guard);
        continue;
      }
    }
    if(s.type==='blue' && [{x:0,y:0,half:STAGE.half},...m.platforms].some(p=>
      wasY>=p.y && s.y<=p.y && Math.abs(s.x-p.x)<=p.half)) {
      for(const f of m.fighters) if(f!==o && touches(f,s.x,s.y,.81))
        strike(m,o,f,s,Math.sign(f.x-s.x)||s.dir,1,s);
      m.events.push({type:'burst',slot:s.owner,x:s.x,y:s.y});
      s.life=0; continue;
    }
    if (s.type === 'icosahedron') {
      const floor = [{ x: 0, y: 0, half: STAGE.half }, ...m.platforms].some(p => wasY >= p.y && s.y <= p.y + 0.05 && Math.abs(s.x - p.x) <= p.half);
      if (floor || m.fighters.some(f => f.slot !== s.owner && touches(f, s.x, s.y, s.r))) { shatter(m, o, s); continue; }
    }
    if (s.t >= s.life || s.passive) continue;
    for (const f of m.fighters) {
      if (f.slot === s.owner || s.struck.has(f.slot) || !touches(f, s.x, s.y, s.r || 0.25)) continue;
      if(s.type==='mail' && s.ticket?.targets?.has(f.slot)) continue;
      s.struck.set(f.slot, s.t);
      strike(m, o, f, s, Math.sign(s.vx) || s.dir, 1, s);
      if(s.type==='mail') {
        if(s.ticket) (s.ticket.targets??=new Set()).add(f.slot);
        if(!s.fragment) for(const vy of [-4,4]) m.shots.push({...s,
          t:0,life:21,fragment:true,vy,vx:s.dir*7,dmg:3,r:.15,struck:new Map(s.struck)});
        s.life=0;break;
      }
      if (s.lab && s.type!=='bot' && s.type!=='gamepad') { s.life=0; break; }
      if (s.type==='note' || s.type==='blue' || s.type === 'paper' || s.type === 'cardinal' || s.type === 'trowel') { s.life = 0; break; }
      if (s.type === 'espresso' || s.type === 'packing') {
        m.events.push({ type:'burst', slot:s.owner, x:s.x, y:s.y, coffee:s.type==='espresso' });
        s.life=0; break;
      }
    }
  }
  m.shots = m.shots.filter(s => s.t < s.life && Math.abs(s.x) < STAGE.blast.x && s.y > STAGE.blast.bottom);
}

// The icosahedron bursts: everyone in the blast is hit and thrown away from its middle.
function shatter(m, owner, s) {
  s.life = 0; m.events.push({ type: 'shatter', slot: s.owner, x: s.x, y: s.y });
  for (const f of m.fighters) if (f.slot !== s.owner && touches(f, s.x, s.y, 1.15)) strike(m, owner, f, s, Math.sign(f.x - s.x) || s.dir, 1, s);
}

function touches(f, x, y, r) {
  if (f.invuln > 0 || f.state === 'gone' || f.state === 'respawn') return false;
  const top = f.state === 'free' && f.crouch ? 0.8 : 1.45;
  return Math.hypot(x - f.x, y - clamp(y, f.y + 0.3, f.y + top)) < r + 0.36;
}

export function launchSpeed(target, h, scale = 1) {
  return (h.base + h.growth * target.damage / 100) * scale * 100 / target.spec.weight;
}

function strike(m, from, f, h, dir, scale, shot = null) {
  const at = { x: (f.x * 2 + (shot ? shot.x : from.x)) / 3, y: shot ? shot.y : f.y + 1.05 };
  if (f.state === 'attack' && f.move.counter && f.t > f.move.startup && f.t <= f.move.startup + f.move.active) {
    const reply = Math.max(9, h.dmg * scale * 1.2);
    f.face = Math.sign(from.x - f.x) || f.face;
    startMove(m, f, 'riposte');
    f.reply = reply; f.invuln = 14;
    if (!shot) from.hitstop = 14;
    emit(m, 'counter', f);
    return;
  }
  const dmg = h.dmg * scale;
  if (f.state === 'shield') {
    f.shield -= dmg * 2.2; f.vx = dir * 3;
    if (!shot) from.hitstop = 4;
    emit(m, 'block', f, at);
    if (f.shield <= 0) { f.shield = 0; setState(f, 'dazed'); f.vy = 7; f.ground = false; f.floor = null; emit(m, 'break', f); }
    return;
  }
  if(from.kind==='mike' && h.ticket && !h.ticket.paid) {
    h.ticket.paid=true;
    from.inbox=Math.max(0,from.inbox-1);
    emit(m,'inbox',from);
  }
  f.damage = Math.min(999, f.damage + dmg);
  from.dealt += dmg; f.lastHit = from.slot;
  const speed = launchSpeed(f, h, scale > 1 ? 1 + (scale - 1) * 0.7 : 1);
  // Holding a direction as you're hit bends the launch by up to 14 degrees.
  const rad = h.angle * Math.PI / 180, bend = (f.prev.y * Math.cos(rad) - f.prev.x * dir * Math.sin(rad)) * 0.24;
  setState(f, 'stun');
  f.vx = Math.cos(rad + bend) * speed * dir; f.vy = Math.sin(rad + bend) * speed;
  if (f.vy < 0 && f.ground) f.vy = -f.vy * 0.75;
  f.stun = Math.round(7 + speed * 1.55); f.launched = speed; f.face = -dir;
  if (f.vy > 1) { f.ground = false; f.floor = null; }
  else if (f.ground) f.vy = 0; // A grazing hit must not lift a grounded fighter past gravity.
  const stop = Math.round(clamp(3 + dmg * 0.55, 3, 13));
  f.hitstop = stop; if (!shot) from.hitstop = stop;
  emit(m, 'hit', f, { ...at, power: speed, dmg, dir });
}

// A pinned Freeform note keeps its own origin, clock and once-per-rival hit list.
function stepTour(m,f) {
  const pin=f.pin, v=f.spec.moves.dspecial, age=m.frame-pin.frame;
  if(age<0) return;
  if(age>=v.active) { f.pin=null; return; }
  if(!age) {
    m.tour={frame:m.frame,slot:f.slot,x:pin.x,y:pin.y};
    emit(m,'basilica',f);
  }
  const boxes=contactBoxes(v,v.startup+1+age);
  for(const o of m.fighters) {
    if(o===f || pin.struck.has(o.slot) ||
       !boxes.some(([dx,dy,r])=>touches(o,pin.x+dx,pin.y+dy,r))) continue;
    pin.struck.add(o.slot);
    strike(m,f,o,v,Math.sign(o.x-pin.x)||f.face,1,pin);
  }
}

function resolveHits(m) {
  // Gather first, so two moves that land on the same frame both count.
  const landed = [];
  for (const f of m.fighters) {
    const v = f.move;
    if (f.state !== 'attack' || v.prop==='tour' || f.hitstop || !v.boxes.length || f.t <= v.startup || f.t > v.startup + v.active) continue;
    const boxes = contactBoxes(v, f.t);
    const origins=v.copies?[0,...workerOffsets(v.copies)]:[0];
    const finishing = v.finish && f.t > v.startup + v.active - 3;
    for (const o of m.fighters) {
      if (o === f) continue;
      const last = f.struck.get(o.slot);
      if (last !== undefined && !(v.multi && f.t - last >= v.multi) && !(finishing && last <= v.startup + v.active - 3)) continue;
      if (!origins.some(dx=>boxes.some(([bx, by, r]) => touches(o, f.x + dx + bx * f.face, f.y + by, r)))) continue;
      f.struck.set(o.slot, f.t);
      let h = finishing ? v.finish : v;
      if (v.tipHit) {
        // Only the last stretch of leather cracks. Inner overlaps count
        // as an ordinary hit until the opponent is at the tip.
        if ((o.x-f.x)*f.face >= boxes.at(-1)[0]-0.27) h = v.tipHit;
      }
      if (f.moveId === 'riposte') h = { ...v, dmg: f.reply || v.dmg };
      landed.push([f, o, h, v.spread ? Math.sign(o.x - f.x) || f.face : f.face, 1 + f.charge / 45 * 0.5]);
    }
  }
  for (const [f, o, h, dir, scale] of landed) strike(m, f, o, h, dir, scale);
}

function physics(m, f, inp) {
  const s = f.spec, wasY = f.y;
  const free = f.state === 'free' || f.state === 'helpless' || (f.state === 'attack' && !f.ground && !f.move.dash);
  f.crouch = f.state === 'free' && f.ground && inp.y < -0.5;
  if (free && f.state !== 'attack' && f.ground) {
    if (Math.abs(inp.x) > 0.25 && !f.crouch) { f.face = Math.sign(inp.x); f.vx = toward(f.vx, inp.x * s.run, 1.1); }
    else f.vx = toward(f.vx, 0, 0.8);
  } else if (free && !f.ground) {
    f.vx = toward(f.vx, inp.x * s.air, Math.abs(inp.x) > 0.2 ? 0.42 : 0.1);
  } else if (f.state === 'stun') f.vx *= f.ground ? 0.9 : 0.985;
  else if (f.ground && !(f.state === 'attack' && f.move.dash) && f.state !== 'roll') f.vx = toward(f.vx, 0, 0.45);

  if (!f.ground) {
    const fast = f.state === 'free' && inp.y < -0.6 && f.vy < 0 ? 1.45 : 1;
    const float = m.arena==='dome' && fast===1 && f.state!=='stun' && !f.move?.rise && !f.move?.drop
      ? orbitAt(m.frame)*clamp((6-f.y)/2,0,1) : 0;
    const g = f.state === 'stun' ? 23 : s.gravity*(1-.4*float);
    f.vy = Math.max(f.vy - g * DT, f.state === 'attack' && f.move.drop ? -19 : -s.fall * fast);
  }
  // Current moves the fighter without adding launch velocity. Leave dashes,
  // rolls and knockback alone. Stop behind downstream bodies and before the lip.
  const current = m.belt || m.river;
  if (current?.speed && f.ground && !f.floor &&
      (f.state === 'free' || f.state === 'shield' || (f.state === 'attack' && !f.move.dash))) {
    const {direction:d, speed} = current;
    const drift = f.crouch ? 0.24 : f.state === 'shield' ? 0.55 : 1;
    let room = STAGE.half - 0.28 - d * f.x;
    for (const other of m.fighters) {
      if (!other.ground || other.floor || other.state === 'roll') continue;
      const gap = d * (other.x-f.x);
      if (gap > 0) room = Math.min(room, gap-0.61);
    }
    f.x += d * Math.min(Math.max(0,room), speed * drift * DT);
  }
  f.x += f.vx * DT; f.y += f.vy * DT;

  if (f.ground) {
    const p = f.floor, off = p ? Math.abs(f.x - p.x) > p.half : Math.abs(f.x) > STAGE.half;
    if (off) {
      // Shields and rolls stop at the edge; everyone else walks off.
      if (f.state === 'shield' || f.state === 'roll') f.x = p ? clamp(f.x, p.x - p.half, p.x + p.half) : clamp(f.x, -STAGE.half, STAGE.half);
      else { f.ground = false; f.floor = null; }
    }
    if (p && f.state === 'free' && inp.y < -0.7 && f.prev.y >= -0.7) { f.ground = false; f.floor = null; f.dropping = 14; }
  } else if (f.vy <= 0) {
    if (wasY >= -0.01 && f.y <= 0 && Math.abs(f.x) <= STAGE.half) land(m, f, null, 0);
    else if (!f.dropping) for (const p of m.platforms) {
      if (wasY >= p.wasY - 0.01 && f.y <= p.y && Math.abs(f.x - p.x) <= p.half) { land(m, f, p, p.y, inp); break; }
    }
  }
  if (f.dropping) f.dropping--;
  // The terrace is solid stone all the way down.
  if (!f.ground && f.y < -0.05 && Math.abs(f.x) < STAGE.half + 0.3) {
    f.x = (Math.sign(f.x) || 1) * (STAGE.half + 0.3); f.vx = 0;
  }
  if (f.ledgeWait) f.ledgeWait--;
  const edge = Math.sign(f.x) * STAGE.half;
  const canGrab = f.state === 'free' || f.state === 'helpless' || (f.state === 'attack' && f.move.rise && f.vy < 6);
  if (canGrab && !f.ground && !f.ledgeWait && f.vy < 6 && inp.y > -0.5 &&
      Math.abs(f.x) > STAGE.half && Math.abs(f.x - edge) < 0.95 && f.y > -2.1 && f.y < -0.5 &&
      !m.fighters.some(o => o.state === 'ledge' && Math.sign(o.x) === Math.sign(edge))) {
    setState(f, 'ledge');
    f.x = edge + Math.sign(edge) * 0.34; f.y = -1.75; f.vx = f.vy = 0; f.face = -Math.sign(edge);
    f.jumps = 1; f.spun = false; f.invuln = 30; emit(m, 'ledge', f);
  }
}

function land(m, f, platform, y, inp) {
  const speed = -f.vy;
  f.y = y; f.jumps = 1; f.spun = false;
  if (f.state === 'stun' && f.stun > 6 && speed > 9) { f.vy = speed * 0.45; f.vx *= 0.8; emit(m, 'land', f, { speed }); return; }
  f.ground = true; f.floor = platform; f.vy = 0;
  emit(m, 'land', f, { speed });
  if(m.arena==='market' && platform && inp.y>-.5 && f.state==='free' && !f.rebounded) {
    platform.spring=m.frame;
    f.rebounded=true;
    jump(m,f,.88);
    return;
  }
  f.rebounded=false;
  if (f.state === 'helpless' || (f.state === 'attack' && !f.move.drop && !f.move.dash && !f.move.shoot && !f.move.counter)) setState(f, 'landing');
  if (f.state === 'dodge') setState(f, 'landing');
}

function lose(m, f) {
  const killer = m.fighters.find(o => o.slot === f.lastHit);
  if (killer) killer.kos++;
  if(f.kind==='mike') { f.workers=0; f.inbox=5; }
  f.pin=null;
  f.falls++; f.stocks--; f.rebounded=false;
  emit(m, 'ko', f, { x: clamp(f.x, -STAGE.blast.x, STAGE.blast.x), y: clamp(f.y, STAGE.blast.bottom, STAGE.blast.top) });
  setState(f, 'gone');
  Object.assign(f, { damage: 0, vx: 0, vy: 0, stun: 0, hitstop: 0, lastHit: null, shield: 100, ground: false, floor: null, spun: false, jumps: 1 });
}

function stepFighter(m, f, inp) {
  if(f.kind==='mike' && f.state==='free' && f.ground && inp.taunt && !f.prev.taunt) f.idleTicks=239;
  if(f.kind==='jimmy' || f.kind==='mike') f.idleTicks=f.state==='free' && f.ground && !inp.x && !inp.y ? (f.idleTicks||0)+1 : 0;
  if(f.kind==='mike' && f.idleTicks%330===244) emit(m,'inbox',f);
  for (const b of BUTTONS) {
    if (inp[b] && !f.prev[b]) {
      f.buffer[b] = BUFFER;
      // Joy-Cons supply press-time aim, so a queued icosahedron can't become a
      // dash while landing. Other inputs still aim on the execution tick.
      if (b === 'special') f.specialAim = inp.aim;
      if (b === 'attack') f.attackAim = inp.aim;
    } else if (f.buffer[b]) f.buffer[b]--;
  }
  if (f.state === 'gone') {
    if (f.stocks > 0 && ++f.t > 70) {
      setState(f, 'respawn'); f.x = STAGE.spawns[f.slot] / 2; f.y = 4.2; f.face = f.x < 0 ? 1 : -1; emit(m, 'respawn', f);
    }
    return;
  }
  if (f.hitstop) { f.hitstop--; return; }
  if (f.invuln) f.invuln--;
  if (f.state !== 'shield') f.shield = Math.min(100, f.shield + 0.14);

  switch (f.state) {
    case 'respawn':
      if (++f.t > 150 || (f.t > 25 && (inp.x || inp.y || inp.jump || inp.attack || inp.special))) { setState(f, 'free'); f.invuln = 100; }
      else return;
      break;
    case 'free': f.t++; act(m, f, inp); break;
    case 'attack': runMove(m, f, inp); break;
    case 'landing': if (++f.t > 7) setState(f, 'free'); break;
    case 'helpless': f.t++; break;
    case 'stun': if (--f.stun <= 0) setState(f, 'free'); break;
    case 'dazed': if (++f.t > 150) { setState(f, 'free'); f.shield = 50; } break;
    case 'dodge': if (++f.t > 32) setState(f, 'free'); break;
    case 'roll': f.t++; f.vx = f.t < 20 ? f.roll * 8 : 0; if (f.t > 27) setState(f, 'free'); break;
    case 'shield':
      f.t++; f.shield -= 0.28;
      if (f.shield <= 0) { f.shield = 0; setState(f, 'dazed'); emit(m, 'break', f); }
      else if (Math.abs(inp.x) > 0.6 && Math.abs(f.prev.x) <= 0.6) { setState(f, 'roll'); f.roll = Math.sign(inp.x); f.invuln = 19; }
      else if (f.buffer.jump) { setState(f, 'free'); f.buffer.jump = 0; jump(m, f); }
      else if (!inp.shield && f.t > 5) setState(f, 'free');
      break;
    case 'ledge': {
      f.t++;
      const inward = -Math.sign(f.x);
      if (f.t > 8 && f.buffer.jump) { f.buffer.jump = 0; setState(f, 'free'); f.ledgeWait = 30; f.jumps = 2; jump(m, f); f.vx = inward * 2; }
      else if (f.t > 8 && (inp.y > 0.5 || inp.x * inward > 0.5 || f.buffer.attack)) {
        setState(f, 'landing'); f.x = inward * -1 * (STAGE.half - 0.5); f.y = 0; f.ground = true; f.floor = null; f.invuln = 12;
      } else if (f.t > 8 && (inp.y < -0.5 || inp.x * inward < -0.5) || f.t > 240) { setState(f, 'free'); f.ledgeWait = 30; }
      f.prev = { ...inp };
      if (f.state === 'ledge') return;
      break;
    }
  }
  physics(m, f, inp);
  const b = STAGE.blast;
  if (Math.abs(f.x) > b.x || f.y < b.bottom || (f.y > b.top && f.state === 'stun')) lose(m, f);
}

export function step(m, inputs) {
  m.events = [];
  m.frame++;
  if(m.tour && m.frame-m.tour.frame>=360) m.tour=null;
  if (m.arena==='mordor') {
    m.belt=grainTrain(m.frame);
    if(m.belt.warning && m.belt.tick%30===0) m.events.push({type:'crossing'});
    if(m.belt.tick===270) m.events.push({type:'horn'});
  }
  if (m.river) {
    m.river = riverAt(m.frame);
    const t = m.frame % FLOOD.period;
    if (t === FLOOD.warn) m.events.push({ type: 'warning' });
    if (t === FLOOD.rise) m.events.push({ type: 'water' });
  }
  if (m.arena === 'court' && m.frame % 425 === 0) m.events.push({ type: 'chime' });
  if (m.arena === 'quad' && m.frame % (STAGE.hold + STAGE.travel) === STAGE.hold - STAGE.warn) m.events.push({ type: 'bell' });
  const layout=platformsAt(m.frame, m.arena);
  // Only the last, temporary cave ledge changes membership.
  if(layout.length<m.platforms.length) {
    const expired=m.platforms.pop();
    for(const f of m.fighters) if(f.floor===expired) { f.ground=false; f.floor=null; }
  }
  layout.forEach((now, i) => {
    if(!m.platforms[i]) m.platforms.push({...now});
    const p = m.platforms[i]; p.wasX = p.x; p.wasY = p.y; p.x = now.x; p.y = now.y;
    for (const f of m.fighters) if (f.ground && f.floor === p) { f.x += p.x - p.wasX; f.y = p.y; }
  });
  m.fighters.forEach((f, i) => { const inp = inputs[i] || NO_INPUT; stepFighter(m, f, inp); f.prev = { ...inp }; });
  // Standing fighters nudge apart instead of overlapping.
  for (const a of m.fighters) for (const b of m.fighters) {
    if (a.slot >= b.slot || !a.ground || !b.ground || a.floor !== b.floor) continue;
    if (a.state === 'roll' || b.state === 'roll') continue;
    const dx = b.x - a.x;
    if (Math.abs(dx) < 0.6) { const push = 0.02 * (dx < 0 ? -1 : 1); a.x -= push; b.x += push; }
  }
  if(m.belt || m.arena==='luray' || m.arena==='market') crossing(m);
  if(m.arena==='dome' && m.frame%1080===420) m.events.push({type:'chime'});
  resolveHits(m);
  for(const f of m.fighters) if(f.pin) stepTour(m,f);
  stepShots(m);
  for (const f of m.fighters) if (f.kind === 'kris') stepPack(f, m.fighters, PX);
  if (!m.over) {
    const left = m.fighters.filter(f => f.stocks > 0);
    if (left.length <= 1) { m.over = true; m.winner = left[0] ? left[0].slot : null; m.events.push({ type: 'over' }); }
  }
  return m.events;
}

// Stage contacts never award damage credit to a fighter. Each pass can
// connect only once per seat, even if a shield is released mid-crossing.
function crossing(m) {
  const cave=m.arena==='luray', h=m.belt || (cave?rockfall(m.frame):wagon(m.frame));
  if(!m.belt && h.tick===(cave?120:210)) m.events.push({type:'warning'});
  if(cave && h.tick===234) m.events.push({type:'slam',x:h.x,y:0});
  if(!(cave?h.falling:h.moving)) return;
  const pass=m.frame-h.tick;
  for(const f of m.fighters) {
    if(f.lastPass===pass || f.hitstop || f.state==='ledge' || Math.abs(f.x)>STAGE.half) continue;
    const y=cave?clamp(f.y+.9,h.tip+.15,h.tip+1.65):.44;
    if(m.belt) {
      if(!h.birds.some(x=>Math.abs(x)<=STAGE.half+.3 && touches(f,x,.24,.23))) continue;
    } else if(!touches(f,h.x,y,cave ? .46 : .42)) continue;
    f.lastPass=pass;
    if(f.state==='shield') { emit(m,'block',f,{x:f.x,y:f.y+.7}); continue; }
    const dir=cave?(f.x<h.x?-1:1):h.dir, dmg=cave?6:m.belt?3:4;
    setState(f,'stun');
    f.damage=Math.min(999,f.damage+dmg);
    Object.assign(f,{vx:dir*(cave?3:4.8),vy:cave?8:6.8,stun:15,launched:8,ground:false,floor:null});
    emit(m,'hit',f,{power:8,dir,dmg,x:f.x,y:f.y+.65});
  }
}
