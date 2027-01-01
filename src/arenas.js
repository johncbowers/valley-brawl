// Arena geometry is sampled in simulation time. Keep each platform's index
// stable for the entire match, including when it changes direction.
export const ARENAS = {
  quad: { name: 'JMU Quad', type: 'Balconies', tip: 'The bell signals a shift in the balconies.' },
  massanutten: { name: 'Massanutten', type: 'Chairlift', tip: 'Ride the lifts uphill or drop onto a passing rival.' },
  western: { name: 'Western Slope', type: 'Open ridge', tip: 'One open ridge. Make every landing count.' },
  oldtown: { name: 'Old Town', type: 'Porches', tip: 'Two fixed porch roofs. A good place to learn.' },
  court: { name: 'Court Square', type: 'Pendulum', tip: 'Ride the swinging clock across the square.' },
  castle: { name: 'Kids Castle', type: 'Blacks Run', tip: 'Flood! Jump to safety or run upstream.' },
  luray: { name:'Luray Caverns', type:'Rockfall', tip:'Dodge the falling stone, then climb the ledge it leaves.', climate:'cave' },
  dome: { name:'JMU Planetarium', type:'Low gravity', tip:'When the planet rises, jumps float. Hold Down to fall faster.', climate:'stars' },
  market: { name:'Farmers Market', type:'Produce run', tip:'Bounce over carts. Hold Down to land on the awning.', climate:'summer' },
  king: { name: 'King Hall', type: 'Bit shift', tip: 'Gold arrows show which steps will rise or fall next.', startOnCenter: true },
  mordor: { name:'Chicken Mordor', type:'Grain train', tip:'Watch the eye. Jump to the gantries or shield the flock.', climate:'sunset' },
};

export const PX = 52; // native sprite pixels per metre
export const STAGE = {
  half: 5.1,
  spawns: [-3.1, 3.1, -1.1, 1.1],
  blast: { x: 11, top: 9.2, bottom: -5 },
  balcony: 1.05, hold: 17 * 60, warn: 90, travel: 200,
  layouts: [[[-3.1, 2.2], [3.1, 2.2]], [[-1.5, 2.1], [1.5, 3.7]], [[-5.5, 1.3], [5.5, 1.3]], [[1.5, 3.7], [-1.5, 2.1]]],
};
const ease = t => t * t * (3 - 2 * t);
const deck = (x, y, half) => ({ x, y, half });
const TAU = Math.PI * 2;

export const FLOOD = { period: 1080, warn: 660, rise: 780, fall: 1008, ramp: 72, surge: 90, low: 3.25, peak: 5.25 };
export function riverAt(frame) {
  const { period, warn, rise, fall, ramp } = FLOOD, t = frame % period;
  const height = ease(Math.max(0, Math.min(1, (t - rise) / ramp, (period - t) / ramp)));
  // Two strong crests, with a lull between them for regaining ground.
  const pulse = (1 + Math.cos(TAU * (t-rise-ramp) / FLOOD.surge)) / 2;
  const speed = height * (FLOOD.low + (FLOOD.peak-FLOOD.low) * pulse);
  return { speed, warning: t >= warn && t < rise, height, direction: Math.floor(frame / period) % 2 ? -1 : 1 };
}

// Two bits of reflected Gray code (outer, inner): 01 → 11 → 10 → 00.
// Only one mirrored pair changes per beat. Both the art and the collisions
// sample this clock, including on the last tick before the cycle repeats.
export const STEPS = { hold: 174, warn: 60, travel: 66, low: 1.07, high: 2.94 };
export function kingSteps(frame) {
  const { hold, warn, travel, low, high } = STEPS;
  const span = hold + travel, beat = Math.floor(frame / span) % 4, tick = frame % span;
  const phase = ease(Math.max(0, tick - hold) / travel);
  const direction = beat === 0 || beat === 3 ? 1 : -1;
  const moving = beat % 2; // 0 outer, 1 inner
  const heights = [beat === 1 || beat === 2 ? high : low, beat < 2 ? high : low];
  heights[moving] += direction * phase * (high - low);
  return { heights, moving, direction, lit: tick >= hold - warn };
}

// Timelines are shared by collision, live art and the arena picker.
export function rockfall(frame) {
  const tick=frame%540, x=[0,-1.15,1.15][Math.floor(frame/540)%3];
  return {tick,x,warning:tick>=120 && tick<210, falling:tick>=210 && tick<234,
    tip:4.3*(1-Math.min(1,Math.max(0,(tick-210)/23))**2),
    ledge:tick>=234 && tick<480};
}
export function orbitAt(frame) {
  const t=frame%1080;
  return ease(Math.max(0,Math.min(1,(t-420)/90,(960-t)/90)));
}
export function wagon(frame) {
  const tick=frame%480, dir=Math.floor(frame/480)%2 ? -1 : 1;
  return {tick,dir,warning:tick>=210 && tick<288, moving:tick>=288 && tick<396,
    x:dir*((tick-288)/108*13.6-6.8)};
}

// The train, belt and birds all follow the same 10-second crossing.
export function grainTrain(frame) {
  const tick=frame%600, dir=Math.floor(frame/600)%2 ? -1 : 1;
  const moving=tick>=270 && tick<450;
  const x=dir*((tick-270)*.08-5.5);
  return {tick,dir,warning:tick>=180 && tick<270,moving,
    speed:moving?2.1:0, direction:dir, birds:[x,x-dir*.73,x-dir*1.52]};
}

export function platformsAt(frame, arena = 'quad') {
  switch (arena) {
    case 'luray': {
      const rock=rockfall(frame);
      const ledges=[deck(-3.4,1.85,.93),deck(3.4,1.85,.93)];
      if(rock.ledge) ledges.push(deck(rock.x,1.03,1.12));
      return ledges;
    }
    case 'dome': return [deck(-3,1.45,1),deck(3,1.45,1),deck(0,2.58,.86)];
    case 'mordor': return [deck(-3.05,1.96,1.12),deck(3.05,1.96,1.12)];
    case 'market': return [deck(-3.15,1.55,1.24),deck(3.15,1.55,1.24)];
    case 'king': {
      const { heights: [outer, inner] } = kingSteps(frame);
      return [deck(-3.67, outer, 0.9), deck(3.67, outer, 0.9),
              deck(-1.72, inner, 0.71), deck(1.72, inner, 0.71)];
    }
    case 'western': return [];
    case 'oldtown': return [deck(-3.25, 1.81, 1.48), deck(3.25, 1.81, 1.48)];
    case 'massanutten': {
      // Separate cables, counterbalanced. Both lifts pass the start marks
      // together and exchange the high ground every 4.5 seconds.
      const u = Math.sin(frame * TAU / 540);
      return [deck(-3.1 + u * 1.85, 2.03 + u * 1.02, 0.94),
              deck(3.1 - u * 1.85, 2.03 - u * 1.02, 0.94)];
    }
    case 'court': {
      const a = 0.86 * Math.sin(frame * TAU / 425);
      return [deck(4.6 * Math.sin(a), 6.08 - 4.6 * Math.cos(a), 1.25)];
    }
    case 'castle': return [deck(-3.23, 2.12, 0.95), deck(3.23, 2.12, 0.95),
      deck(0, 1.06 + riverAt(frame).height * 1.92, 1.48)];
    case 'quad': {
      const span = STAGE.hold + STAGE.travel, n = Math.floor(frame / span), t = ease(Math.max(0, frame % span - STAGE.hold) / STAGE.travel);
      const from = STAGE.layouts[n % STAGE.layouts.length], to = STAGE.layouts[(n + 1) % STAGE.layouts.length];
      return from.map((a, i) => { const b = to[i], s = Math.sin(frame / 150) * (i ? 1 : -1); return deck(a[0] + (b[0] - a[0]) * t + s * 0.3, a[1] + (b[1] - a[1]) * t + s * 0.16, STAGE.balcony); });
    }
    default: throw new RangeError('Unknown arena ' + arena);
  }
}
