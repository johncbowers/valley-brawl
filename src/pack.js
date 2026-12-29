import { STAGE } from './arenas.js';
import { contactBoxes } from './fighters.js';

// The tricolor keeps the left flank, the red dog the right. A turn changes
// who leads without either pet crossing through Kris. Offsets are in pixels
// from her feet. Positive y is down, as on the sprite sheets.
const [STAND, LOOK, BOW, CROUCH, PUSH, STRIDE, LAND, GATHER,
  POUNCE, REACH, DIVE, LOW, TUCK, FALL, BRACE, SIT] = Array.from({length:16}, (_,i)=>i);
const WALK = 16, SNIFF = 20, SCENT = 21, TILT = 22, PAW = 23;
const run = [PUSH, STRIDE, LAND, GATHER];
const bound = n => Math.max(0, Math.min(n, 1));
const mix = (a, b, t) => a + (b - a) * t;

function flank(f, side, time) {
  const lead = side === f.face, airborne = !f.ground;
  const phase = lead ? 0 : 2;
  const home = (pose, x = 33, y = 0, dir = f.face) => ({ pose, x: x * side, y, dir });
  const gallop = (step, dir = f.face, x = 36) => {
    const pose = run[(Math.floor(step) + phase) & 3];
    return home(pose, x, pose === STRIDE ? -7 : pose === GATHER ? -3 : 0, dir);
  };
  switch (f.state) {
    case 'ledge': // Wait just inside the edge looking back at her.
      return home(lead ? BOW : BRACE, lead ? 97 : -45, -91, -f.face);
    case 'respawn': return home(SIT, 19, 0, -side);
    case 'shield': return home(BRACE, 24, 0, side);
    case 'dazed': return home(LOOK, 31, 0, -side);
    case 'roll': return gallop(f.t / 3, f.roll);
    case 'dodge': return home(TUCK, 27, -9);
    case 'landing': return home(f.t < 5 ? CROUCH : BRACE);
    case 'stun': return home(airborne ? TUCK : BRACE, 31, airborne ? -12 : 0);
  }
  if (airborne) return home(f.vy > 3 ? PUSH : f.vy < -2 ? FALL : TUCK, 32, lead ? -3 : -9);
  if (f.crouch) return home(CROUCH);
  if (Math.abs(f.vx) > 0.9) return gallop(f.x * f.face * 2.7);
  // Offset the two cycles so only one dog checks in with Kris at a time.
  const beat = Math.floor(time + (side < 0 ? 103 : 0)) % 211;
  return home(beat < 32 ? LOOK : beat > 162 ? SIT : STAND, 34, 0, beat > 162 ? -side : f.face);
}

// Origin is always the base of the drawing. For a pounce, aim the extended
// forepaws at the actual hit circle. Keep both dogs clear of her face.
function command(f, side, boxes, px) {
  const { move:v, moveId:id, face } = f, lead = side === face;
  const t = f.t - v.startup;
  const rest = flank(f, side, 45);
  if (id === 'nspecial') return { ...rest, pose: f.ground ? LOOK : TUCK, dir: face };
  if (id === 'sspecial' && t > 0 && t <= v.active) {
    const pose = lead && t > v.active - 5 ? POUNCE : run[(Math.floor(t / 3) + (lead ? 0 : 2)) % 4];
    return { pose, x:side * (lead ? 39 : 32), y:pose === STRIDE ? -7 : 0, dir:face };
  }
  if (!lead && boxes.length === 1) {
    return { ...rest, pose: !f.ground ? TUCK : t <= 0 ? BOW : t < v.active + 4 ? LOOK : STAND };
  }

  const [bx, by] = boxes[lead ? 0 : 1];
  const rise = id === 'up' || id === 'uair' || id === 'uspecial';
  const low = id === 'down', dive = id === 'dair';
  const dir = v.converge ? -side : v.spread ? side : face;
  const pose = rise ? REACH : dive ? DIVE : low ? LOW : id === 'jab' ? PUSH : POUNCE;
  const paw = rise ? 51 : dive ? 5 : low ? 9 : pose === PUSH ? 26 : 31;
  const reach = dive ? 3 : low ? 12 : id === 'jab' ? 9 : 14;
  const x = rise ? side * 33 : bx * px * face - dir * reach;
  const y = f.ground ? Math.min(0, paw - by * px) : paw - by * px;

  if (v.converge && t <= 0) {
    const out = bound(f.t / (v.startup - 3));
    return { pose: out === 1 ? CROUCH : run[Math.floor(f.t / 3) % 4],
      x: mix(rest.x, x, out), y: mix(rest.y, 0, out), dir: out === 1 ? dir : side };
  }
  // Charging pauses on a play bow. Spring only when the charge is released.
  if (t <= -3) return { ...rest, pose: !f.ground ? TUCK : t < -6 ? BOW : CROUCH, dir };
  const approach = bound((t + 3) / 4);
  const back = bound((t - v.active) / Math.min(11, v.recovery));
  if (back === 1) return rest;
  const stretch = approach * (1 - back);
  return {
    pose: back > 0.65 ? f.ground ? LAND : TUCK : back > 0.3 ? FALL :
      t <= -1 ? PUSH : pose,
    dir: back > 0.65 ? face : dir,
    x: mix(rest.x, x, stretch), y: mix(rest.y, y, stretch),
  };
}

function formation(f, time, px) {
  const attack = f.state === 'attack';
  const boxes = attack ? contactBoxes(f.move, f.t) : null;
  const dogs = [-1, 1].map(side => attack ? command(f, side, boxes, px) : flank(f, side, time));
  // Stay on the deck as Kris walks to its lip. During a pounce the dogs
  // can leap past the edge, so never clamp an active attack to the floor.
  if (f.ground && (!attack || f.move.shoot)) {
    const center = f.floor?.x ?? 0, width = (f.floor?.half ?? STAGE.half) * px - 13;
    const offset = ((f.x ?? 0) - center) * px;
    const shift = Math.max(-width - dogs[0].x, Math.min(width - dogs[1].x, offset));
    for (const dog of dogs) dog.x += shift - offset;
  }
  return dogs;
}

// Each dog owns a world position, speed, gait phase and attention clock.
// Step once at 60 Hz. Rendering twice, pausing or dropping frames has no
// effect on a dog's next stride. They never enter the player collision list.
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const smooth = t => t*t*(3-2*t);
const homes = [
  // The tricolor keeps watch. The red dog ranges ahead, then checks in.
  [[40,35,STAND], [34,52,TILT], [23,52,PAW], [22,52,SCENT], [38,29,LOOK], [48,29,SIT], [35,42,TILT]],
  [[34,38,PAW], [27,57,SCENT], [23,57,SNIFF], [10,57,SCENT], [14,57,SNIFF],
    [35,31,LOOK], [24,31,TILT], [32,44,STAND]],
];
function patrol(d, i) {
  const routine = homes[i];
  let t = d.clock % routine.reduce((sum, [duration]) => sum + duration, 0);
  for (const [duration, distance, pose] of routine) {
    if (t < duration) return { distance, pose };
    t -= duration;
  }
}

// Bias the pair towards the deck when Kris nears the edge. The interval
// shrinks on lifts. Pounces can leave the deck, passive dogs cannot.
function lane(f, side, px) {
  const center = f.floor?.x ?? 0;
  const radius = (f.floor?.half ?? STAGE.half)*px - 13;
  const shift = clamp((f.x - center)*px, -radius + 32, radius - 32) - (f.x - center)*px;
  return side < 0 ? [Math.max(-radius+(center-f.x)*px,shift-59),shift-22]
                  : [shift+22,Math.min(radius+(center-f.x)*px,shift+59)];
}

function follow(d, f, i, px, rival) {
  const side = i ? 1 : -1, lead = side === f.face;
  const moving = Math.abs(f.vx) > 0.9 || f.state === 'roll';
  const [lo,hi] = f.ground ? lane(f, side, px) : side < 0 ? [-50,-24] : [24,50];
  const idle = patrol(d, i);
  const space = moving ? (lead ? 39 : 31) : f.ground ? idle.distance : 33;
  const goal = clamp(side * space, lo, hi);
  // Carry the dog with its platform but count only actual steps in its gait.
  const lift = f.ground && f.floor ? f.floor.x - f.floor.wasX : 0;
  const x = (d.x + lift - f.x)*px;
  const speed = moving ? 8.7 : 1.4;
  const desired = clamp((goal-x) * (i ? 0.22 : 0.17), -speed, speed);
  d.v += clamp(desired-d.v, -0.86, 0.86);
  // At the outer lip both dogs share the inside lane. Keep the far
  // partner within a short jab's windup even after a full-speed roll.
  const dx = clamp(clamp(x + d.v, lo, hi), -60, 60);
  const travelled = dx-x;
  const slow = Math.abs(travelled) < 3;
  d.stride += Math.abs(travelled)/(slow ? 6 : i ? 16 : 19);
  let dir = Math.abs(travelled)>0.6 ? Math.sign(travelled) : d.dir;
  let pose = idle.pose, y = 0;
  if (!f.ground) {
    // Separate arcs at takeoff and landing, always close enough to respond.
    d.air++;
    const jump = Math.max(0, Math.min(1, (d.air-(i ? 0 : 3))/26));
    y = -(i ? 13 : 7)*Math.sin(Math.PI*jump) - (lead ? 2 : 4);
    pose = f.vy < -3 ? FALL : d.air <= (i ? 5 : 9) ? PUSH : TUCK;
    dir = f.face;
  } else if (Math.abs(travelled)>0.65) {
    const step = Math.floor(d.stride) % 4;
    pose = slow ? WALK+step : run[step];
    y = pose === STRIDE ? -7 : pose === GATHER ? -3 : 0;
  } else if (rival && Math.abs(rival.x - f.x)<2.8) {
    dir = Math.sign(rival.x - d.x) || f.face;
    pose = lead ? BRACE : LOOK;
  } else {
    dir = [SIT,LOOK,PAW].includes(pose) ? -side : moving ? f.face : side;
  }
  return {x:dx, y, pose, dir};
}

export function stepPack(f, fighters, px) {
  if (f.state === 'gone') { f.dogs = null; return; }
  const targets = formation(f, 45, px);
  if (!f.dogs) f.dogs = targets.map(({x,y,pose,dir},i) => ({
    x:f.x+x/px, y:f.y-y/px, pose, dir, v:0, stride:i*2,
    clock:(f.slot*27+i*91), air:0,
  }));
  // Hold both poses through hitstop while a moving platform carries the team.
  if (f.hitstop && f.dogs[0].frozen) {
    for (const d of f.dogs) { d.x = f.x + d.dx; d.y = f.y + d.dy; }
    return;
  }
  let rival = null;
  for (const other of fighters) {
    if (other === f || other.state === 'gone' || other.state === 'respawn') continue;
    if (!rival || Math.abs(other.x-f.x) < Math.abs(rival.x-f.x)) rival = other;
  }
  const attack = f.state === 'attack';
  f.dogs.forEach((d,i)=>{
    if (f.ground) d.air = 0;
    const side = i ? 1 : -1;
    const sent = attack && !f.move.shoot && (side === f.face || f.move.spread || f.move.dash);
    let goal = targets[i];
    if (sent) {
      // Blend from the dog's actual position during startup only. On the
      // first active tick the attack owns the pose at its exact hitbox.
      if (f.t === 0 || !d.start) d.start = {x:(d.x-f.x)*px,y:(f.y-d.y)*px};
      if (f.t < f.move.startup) {
        const u = smooth(f.t/f.move.startup);
        goal.x = mix(d.start.x,goal.x,u);
        goal.y = mix(d.start.y,goal.y,u);
      }
      d.v = 0;
    } else {
      d.start = null;
      if ((f.state === 'free' && !f.crouch) || f.state === 'roll' || attack) {
        goal = follow(d,f,i,px,rival);
        // At the lip an inward jab puts the lead dog's hind paws beside
        // its partner. Sit the waiting dog facing out to keep both readable.
        if (attack && !f.move.shoot && f.ground && side*goal.x < 12) {
          const edge = ((f.floor?.half ?? STAGE.half) - side*(f.x-(f.floor?.x ?? 0)))*px;
          goal = {x:side*Math.min(12,edge-6), y:0, pose:SIT, dir:side};
          d.v = 0;
        }
        if (f.move?.shoot && f.ground && (goal.pose < PUSH || goal.pose >= SNIFF || goal.pose === SIT)) { goal.pose = LOOK; goal.dir = f.face; }
        if (!attack && f.ground && Math.abs(f.vx)<0.9) d.clock++;
      } else d.v = 0;
    }
    d.frozen = !!f.hitstop;
    d.dx = goal.x/px;
    d.dy = -goal.y/px;
    d.x = f.x + d.dx;
    d.y = f.y + d.dy;
    d.pose = goal.pose;
    d.dir = goal.dir;
  });
}

// The lobby and single-frame art previews have no simulation clock.
export function companions(f, time, px) {
  return f.dogs ? f.dogs.map(d => ({
    x:(d.x-f.x)*px, y:(f.y-d.y)*px, pose:d.pose, dir:d.dir,
  })) : formation(f,time,px);
}
