// Computer opponents press the same buttons a person does.
import { STAGE } from './sim.js';

// Only decision-making changes. A Beginner can still recover from a hit,
// but pauses before committing, leaves big openings and rarely defends.
export const LEVELS = {
  Beginner: { think: 46, aim: 0.31, guard: 0, rest: 0.27, walk: 0.5 },
  Easy:     { think: 27, aim: 0.51, guard: 0.05, rest: 0.12, walk: 0.74 },
  Medium:   { think: 14, aim: 0.72, guard: 0.25, rest: 0, walk: 1 },
  Hard:     { think: 7, aim: 0.95, guard: 0.50, rest: 0, walk: 1 },
};

// Only choose a special when its actual path can reach the rival.
// Horizontal moves can turn on startup, neutral ones cannot.
function signature(me, foe, dir, dist, dy, shots, r) {
  const facing = me.face === dir;
  const dash = me.ground && Math.abs(me.x + dir * (me.kind === 'john' ? 4.9 : 3.6)) < STAGE.half;
  const active = type => shots.some(s => s.owner === me.slot && s.type === type);
  if (Math.abs(dy) > 0.95) return;
  switch (me.kind) {
    case 'michael':
      if(active('egg') && dist>2.1 && dist<7) return {x:dir};
      if(facing && dist>2.2 && dist<6 && r<0.61) return {};
      if(dist>2.2 && dist<5.1 && r<0.8) return {x:dir};
      if(facing && dist<1.7 && me.ground && r<0.28) return {y:-1};
      break;
    case 'alvin':
      if(dist>2.35 && dist<4.55 && r<0.48) return {x:dir};
      if(facing && dist>2.4 && dist<8 && r<0.76) return {};
      break;
    case 'isaac':
      if(me.ground && dist>1.15 && dist<2.75 && r<0.24) return {y:-1};
      if(dash && dist>1.7 && dist<4.3 && r<0.5) return {x:dir};
      if(facing && dist>3 && dist<7.6 && r<0.74 && !active('voxel')) return {};
      break;
    case 'kevin':
      if(me.ground && dist>2.3 && dist<5.4 && !active('bot') && r<0.41) return {x:dir};
      if(facing && dist>2.2 && dist<7.6 && r<0.53) return {};
      break;
    case 'mike':
      if(me.ground && dist>4 && !me.workers && r<.18) return {y:-1};
      if(dash && dist>1.9 && dist<4.8 && r<.57) return {x:dir};
      if(facing && dist>2.4 && dist<8 && r<.84) return {};
      break;
    case 'reece':
      // Give the long explanation from outside jab range.
      if(me.ground && dist>1.6 && dist<3.1 && foe.state!=='attack' && r<.24) return {y:-1};
      if(dist>1.9 && dist<4.6 && !active('blue') && r<.57) return {x:dir};
      if(facing && dist>3 && dist<7.7 && r<.81) return {};
      break;
    case 'jimmy':
      if(shots.some(s=>s.owner!==me.slot && Math.abs(s.x-me.x)<3 && (me.x-s.x)*s.vx>0)) return {y:-1};
      if (dist>3.4 && facing && r<.66) return {};
      if (dash && dist>1.6 && dist<4 && r<.65) return {x:dir};
      break;
    case 'john':
      if (dist > 2.6 && dist < 8.8 && facing && r < 0.36 && !active('icosahedron')) return {};
      if (dist > 2 && dist < 4.8 && dash && r < 0.5) return { x: dir };
      break;
    case 'thomas':
      if (dist > 1.6 && dist < 4.4 && r < 0.32 && !active('cap')) return { x: dir };
      if (dist > 1.1 && dist < 5.5 && facing && r < 0.48 && !active('chord')) return {};
      break;
    case 'chris':
      if (dist > 3.2 && dist < 7 && facing && r < 0.35 && !active('smoke')) return {};
      if (dist > 1.55 && dist < 3.95 && dash && (r < 0.43 || active('smoke'))) return { x: dir };
      break;
    case 'will':
      if (dist > 2.05 && dist < 4.55 && r < 0.43 && !active('sloth')) return { x: dir };
      if (dist > 0.8 && dist <= 2.05 && facing && r < 0.3) return {};
      break;
    case 'kellie': {
      // Lead the opponent by one whip windup. Running straight into
      // Kellie should prompt a short trowel strike instead.
      const landing = dist + dir * foe.vx * me.spec.moves.nspecial.startup / 60;
      if (facing && landing > 2.15 && landing < 3.69 && !foe.crouch && r < 0.67) return {};
      if (dist > 3.7 && dist < 8.3 && r < 0.36 && !active('trowel')) return { x: dir };
      if (facing && me.ground && dist > 0.6 && dist < 1.63 && r < 0.17) return { y: -1 };
      break;
    }
    case 'kris':
      if (dist > 0.95 && dist < 2 && me.ground && r < 0.17) return { y: -1 };
      if (dist > 1.8 && dist < 3.85 && dash && (r < 0.37 || active('cardinal'))) return { x: dir };
      if (dist > 3.6 && dist < 8 && facing && r < 0.48 && !active('cardinal')) return {};
      break;
    case 'phil':
      if (dist < 1.3 && me.ground && foe.ground && r < 0.21) return { y: -1 };
      if (dist < 3.9 && dist > 1 && facing && r < 0.47 && !active('espresso')) return {};
      if (dist > 3.8 && dist < 8.5 && !foe.crouch && r < 0.44 && !active('packing')) return { x: dir };
      break;
    case 'maddy':
      if (dist > 1.3 && dist < 2.55 && facing && r < 0.45) return {};
      if (dist > 2.25 && dist < 3.9 && dash && (r < 0.35 || foe.state === 'stun')) return { x: dir };
      break;
  }
}

export function createCpu(level = 'Easy', random = Math.random) {
  const skill = LEVELS[level];
  let wait = 0, plan = {}, release = 0, ready = 0;
  return function think(m, me) {
    const out = { x: 0, y: 0, jump: false, attack: false, special: false, shield: false };
    if (me.state === 'gone' || me.state === 'respawn') {
      plan = {}; release = wait = 0;
      if (me.state === 'respawn' && me.t > 24 + skill.think) out.y = -1;
      return out;
    }
    const inward = -Math.sign(me.x) || 1;
    if (me.state === 'ledge') { if (me.t > 14 + skill.think) out.y = 1; return out; }
    // Getting home beats everything else.
    if (!me.ground && Math.abs(me.x) > STAGE.half - 0.1) {
      out.x = inward;
      if (me.state === 'free' && me.vy < 0) {
        if (me.jumps > 0 && me.y < 0.6) out.jump = m.frame % 4 === 0;
        else if (me.y < -0.9 && me.jumps <= 0) { out.y = 1; out.special = m.frame % 4 === 0; }
      }
      return out;
    }
    const foes = m.fighters.filter(f => f !== me && f.stocks > 0 && f.state !== 'gone' && f.state !== 'respawn');
    if (!foes.length) return out;
    const foe = foes.sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0];
    const dx = foe.x - me.x, dy = foe.y - me.y, dir = Math.sign(dx) || 1, dist = Math.abs(dx);
    if (release > 0) { release--; return { ...out, ...plan, attack: false, special: false, jump: false }; }
    if (--wait > 0) {
      // Stop a long approach when the target passes or the ledge is near.
      if (plan.x && (plan.x * dx < 0.56 || me.x * Math.sign(plan.x) > STAGE.half - 0.45)) plan = {};
      return { ...out, ...plan };
    }
    wait = Math.round(skill.think * (0.6 + random() * 0.8));
    plan = {};
    const tap = keys => { plan = {}; release = 3; return { ...out, ...keys }; };
    if (skill.rest && me.ground && random() < skill.rest) return out;
    if (level === 'Hard' && (me.state === 'attack' || me.state === 'stun' || me.hitstop)) {
      // Avoid starting the next input in the middle of a committed move.
      wait = 2; return out;
    }
    const threatened = foe.state === 'attack' && dist < 2 && Math.abs(dy) < 1.6;
    if (threatened && me.ground && random() < skill.guard) {
      if (me.spec.moves.dspecial.counter && foe.move && foe.t <= foe.move.startup && random() < 0.48)
        return tap({ y: -1, special: true });
      plan = { shield: true }; wait = 16; return { ...out, ...plan }; }
    const sure = random() < skill.aim;
    if (sure && me.state === 'free' && m.frame >= ready) {
      // A heavy can threaten a landing with a slam. Counter fighters
      // instead wait for an attack (above). Space out repeated specials.
      if (me.spec.moves.dspecial.drop && !me.ground && dy < -1 && dist < 0.9 && Math.abs(me.x) < STAGE.half - 1 && random() < 0.55)
        return tap({ y: -1, special: true });
      const move = signature(me, foe, dir, dist, dy, m.shots, random());
      if (move) {
        // Let the chef follow a toss while it is still in flight.
        ready = m.frame + (me.kind==='michael' && !move.x && !move.y ? 27 :
          me.kind === 'chris' && !move.x ? 40 : 68);
        return tap({ ...move, special: true });
      }
    }
    if (sure && me.kind === 'kellie' && me.ground && Math.abs(dy)<0.9) {
      if (dist > 1.1 && dist < 1.92) return tap({ x: dir, attack: true });
      if (dist < 0.8 && me.face !== dir) return tap({ x: dir, y: -1, attack: true });
    }
    // Kris can commit earlier at the edge of a pounce. Catch roll-throughs
    // with her two-sided low attack instead of pointing the wrong way.
    if (sure && me.kind === 'kris' && me.ground && Math.abs(dy) < 0.85) {
      if (dist < 0.78 && (me.face !== dir || random() < 0.45)) return tap({ y: -1, attack: true });
      if (dist >= 1.2 && dist < 1.95) return tap({ x: dir, attack: true });
    }
    if (sure && dist < 1.5 && Math.abs(dy) < 1.1) {
      const r = random();
      if (!me.ground) return tap({ x: r < 0.6 ? dir : 0, attack: true });
      if (level === 'Hard' && (dist > 0.96 || me.face !== dir || foe.damage >= 60 || r < 0.33))
        return tap({ x: dir, attack: true });
      if (foe.damage > 80 && r < 0.6) return tap({ x: dir, attack: true });
      if (r < 0.35) return tap({ attack: true });
      if (r < 0.6) return tap({ x: dir, attack: true });
      if (r < 0.75) return tap({ y: -1, attack: true });
      return tap({ y: 1, attack: true });
    }
    if (sure && dist < 1.1 && dy > 0.8 && dy < 3) return tap(random() < 0.5 && me.ground ? { jump: true } : { y: 1, attack: true });
    if (sure && !me.ground && dist < 0.8 && dy < -0.8 && Math.abs(me.x) < STAGE.half - 1) return tap({ y: -1, attack: true });
    if (me.ground && me.floor && dy < -1 && me.prev.y >= -0.7) return tap({ y: -1 });
    if (dy > 1.3 && me.ground && random() < 0.6) return tap({ x: dir * 0.6, jump: true });
    // Follow, but don't walk off the terrace after someone.
    const ahead = me.x + dir * 0.44;
    plan = Math.abs(ahead) > STAGE.half ? {} : dist > 0.9 || (dist > 0.35 && me.face !== dir) ? { x: dir * skill.walk } : {};
    return { ...out, ...plan };
  };
}
