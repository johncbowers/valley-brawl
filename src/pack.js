import { STAGE } from './arenas.js';
import { contactBoxes } from './fighters.js';

// The tricolor keeps the left flank, the red dog the right. A turn changes
// who leads without either pet crossing through Kris. Offsets are in pixels
// from her feet. Positive y is down, as on the sprite sheets.
const [STAND, LOOK, BOW, CROUCH, PUSH, STRIDE, LAND, GATHER,
  POUNCE, REACH, DIVE, LOW, TUCK, FALL, BRACE, SIT] = Array.from({length:16}, (_,i)=>i);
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

export function companions(f, time, px) {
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
