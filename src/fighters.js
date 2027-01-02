// Fighter stats and moves. Distances in metres, speeds in m/s, times in 60ths of a second.
// A hitbox is [forward, up, radius] from the feet. Launch speed = (base + growth * damage/100) * 100/weight.
const hit = (startup, active, recovery, dmg, angle, base, growth, boxes, extra = {}) =>
  ({ startup, active, recovery, dmg, angle, base, growth, boxes, ...extra });

export const FIGHTERS = {
  john: {
    guard: 'Bowers', builtInPortrait: true, accent: '#f0a030', style: 'power',
    tip: 'Toss a spinning icosahedron. Catch them in the burst.',
    name: 'John', title: 'The Professor', weight: 104, run: 6.4, air: 5.6, jump: 11.6, gravity: 29, fall: 14,
    specials: ['Icosa Toss', 'Cyclocross Charge', 'Platonic Ascension', 'Elbow Patch Drop'],
    moves: {
      jab: hit(4, 3, 9, 4, 60, 4, 2.5, [[0.75, 1.25, 0.38]]),
      side: hit(13, 4, 20, 14, 38, 7, 9, [[0.95, 1.2, 0.52]], { charge: true, lunge: 3 }),
      up: hit(9, 5, 18, 11, 86, 7.5, 9.5, [[0.25, 2.0, 0.6]], { charge: true }),
      down: hit(8, 4, 17, 10, 28, 6, 7.5, [[0.75, 0.3, 0.45], [-0.6, 0.3, 0.4]], { charge: true, spread: true }),
      nair: hit(5, 9, 9, 8, 50, 5, 6, [[0.1, 0.95, 0.75]], { spread: true }),
      fair: hit(9, 4, 14, 11, 42, 6, 8, [[0.75, 1.1, 0.5]]),
      uair: hit(6, 5, 13, 9, 84, 6, 8, [[0.1, 1.95, 0.55]]),
      dair: hit(13, 5, 17, 12, -78, 6, 7, [[0.1, -0.1, 0.5]]),
      nspecial: hit(14, 1, 16, 0, 0, 0, 0, [], { shoot: 'icosahedron', limit: 1 }),
      sspecial: hit(14, 26, 22, 11, 48, 7, 7, [[0.85, 0.8, 0.6]], { dash: 10.5, prop: 'cross', once: true }),
      uspecial: hit(6, 18, 6, 2, 80, 4, 1, [[0, 1.0, 0.95]], { rise: 15, multi: 5, prop: 'platonic', helpless: true }),
      dspecial: hit(12, 60, 18, 13, 62, 6.5, 8, [[0.2, 0.45, 0.62]], { drop: true }),
    },
  },
  thomas: {
    guard: 'Brooklyn', builtInPortrait: true, accent: '#6888f0',
    tip: 'Toss the cap, then move to steer its return through a rival.',
    name: 'Thomas', title: 'All Black Everything', weight: 100, run: 7.5, air: 6.4, jump: 12.2, gravity: 31, fall: 15,
    specials: ['Power Chord', 'Flung Cap', 'The Dyno', 'Over the Wayfarers'],
    moves: {
      jab: hit(3, 3, 8, 3, 60, 4, 2.2, [[0.72, 1.2, 0.36]]),
      side: hit(11, 4, 18, 13, 36, 7, 9, [[1.05, 1.15, 0.48]], { charge: true, lunge: 4 }),
      up: hit(7, 5, 17, 10, 84, 7, 9, [[0.3, 1.9, 0.58]], { charge: true }),
      down: hit(6, 6, 15, 9, 24, 6, 7, [[0.7, 0.25, 0.45], [-0.7, 0.25, 0.45]], { charge: true, spread: true }),
      nair: hit(4, 10, 8, 7, 48, 5, 5.5, [[0.1, 0.9, 0.75]], { spread: true }),
      fair: hit(7, 4, 13, 10, 40, 6, 8, [[0.85, 0.95, 0.48]]),
      uair: hit(5, 5, 12, 8, 82, 6, 7.6, [[0.05, 1.95, 0.55]]),
      dair: hit(11, 6, 16, 10, -74, 6, 6.6, [[0.15, -0.1, 0.48]]),
      nspecial: hit(18, 1, 24, 0, 0, 0, 0, [], { shoot: 'chord', limit: 1 }),
      sspecial: hit(12, 1, 15, 0, 0, 0, 0, [], { shoot: 'cap', limit: 1 }),
      uspecial: hit(5, 20, 6, 2, 82, 4, 1, [[0.1, 1.0, 0.9]], { rise: 15.6, multi: 5, prop: 'dyno', helpless: true }),
      dspecial: hit(5, 26, 22, 0, 0, 0, 0, [], { counter: true }),
      riposte: hit(3, 5, 20, 9, 42, 8, 7.5, [[0.8, 1.1, 0.75]]),
    },
  },
};

// Reuse the existing standard attack timings and boxes for matching poses.
// Specials, movement and weight belong to the individual fighter.
const normals = kind => Object.fromEntries(
  ['jab', 'side', 'up', 'down', 'nair', 'fair', 'uair', 'dair'].map(id => [id, FIGHTERS[kind].moves[id]])
);
Object.assign(FIGHTERS, {
  chris: {
    accent: '#f07450', style: 'power',
    tip: 'Follow a smoke ring with Coney Rush. Drop on rivals from above.',
    name: 'Chris', title: 'Motor City', weight: 112, run: 6, air: 5.2, jump: 11.4, gravity: 30, fall: 14,
    specials: ['Cigar Break', 'Coney Rush', 'Roof Access', 'Vent Drop'],
    moves: {
      ...normals('john'),
      nspecial: hit(16, 1, 22, 0, 0, 0, 0, [], { shoot: 'smoke', limit: 1 }),
      sspecial: hit(12, 20, 21, 12, 42, 6, 7, [[0.65, 1.05, 0.58]], { dash: 9.5, once: true }),
      uspecial: hit(7, 17, 9, 9, 81, 6, 7, [[0.36, 1.98, 0.53]], { rise: 15, helpless: true }),
      dspecial: hit(15, 60, 23, 15, 64, 7, 8, [[0, 0.24, 0.73]], { drop: true }),
    },
  },
  will: {
    accent: '#38c6b8',
    tip: 'Toss Sloth Baby at range. Use the camera flash up close.',
    name: 'Will', title: 'Globetrotter', weight: 98, run: 6.9, air: 6.3, jump: 11.9, gravity: 28, fall: 13,
    specials: ['Photo Finish', 'Sloth Express', 'Spoon Launch', 'Bear Hug'],
    moves: {
      ...normals('thomas'),
      nspecial: hit(11, 3, 22, 7, 55, 5, 6, [[1.25, 1.6, 0.7]], { prop: 'flash' }),
      sspecial: hit(13, 32, 15, 0, 0, 0, 0, [], { shoot: 'sloth', limit: 1 }),
      uspecial: hit(6, 18, 7, 8, 83, 6, 8, [[0.38, 2.18, 0.54]], { rise: 15.4, helpless: true }),
      dspecial: hit(7, 31, 25, 0, 0, 0, 0, [], { counter: true }),
      riposte: hit(4, 5, 21, 9, 54, 7, 7.4, [[0.88, 1.16, 0.6]]),
    },
  },
  maddy: {
    accent: '#b898ff',
    tip: 'Tag them with the beam, then close the gap with Cone Zone.',
    name: 'Maddy', title: 'On Patrol', weight: 102, run: 7.2, air: 6.1, jump: 12, gravity: 30, fall: 14,
    specials: ['Flashlight', 'Cone Zone', 'High Alert', 'Call Backup'],
    moves: {
      ...normals('thomas'),
      nspecial: hit(8, 6, 19, 5, 28, 4, 5, [[1.3, 1.28, 0.51], [1.93, 1.28, 0.42]], { prop: 'beam' }),
      sspecial: hit(10, 18, 19, 10, 38, 6.4, 7, [[0.77, 0.96, 0.54]], { dash: 10, once: true }),
      uspecial: hit(5, 18, 6, 3, 84, 4, 2, [[0.2, 1.61, 0.65]], { rise: 15.6, multi: 6, helpless: true }),
      dspecial: hit(4, 20, 20, 0, 0, 0, 0, [], { counter: true }),
      riposte: hit(3, 5, 17, 9, 42, 7, 7.6, [[0.9, 1.15, 0.61]]),
    },
  },
  phil: {
    name: 'Phil', title: 'The Geometer', accent: '#ce3d53', style: 'power',
    tip: 'Flick espresso up close. Send a circle packing across the stage.',
    weight: 101, run: 6.6, air: 5.85, jump: 11.7, gravity: 29.5, fall: 14,
    specials: ['Espresso Shot', 'Pure Math', 'Steam Lift', 'Tile Press'],
    moves: {
      ...normals('john'),
      nspecial: hit(9, 3, 16, 0, 0, 0, 0, [], { shoot: 'espresso', limit: 1 }),
      sspecial: hit(17, 7, 20, 0, 0, 0, 0, [], { shoot: 'packing', limit: 1 }),
      uspecial: hit(6, 19, 7, 8, 82, 6, 7, [[0.25, 1.85, 0.6]], { rise: 15.3, prop: 'steam', helpless: true }),
      dspecial: hit(14, 7, 24, 12, 72, 6.7, 7.8, [[0, 0.32, 0.51], [-1, 0.24, 0.5], [1, 0.24, 0.5]], { spread: true, prop: 'tiles' }),
    },
  },
  kris: {
    name: 'Kris', title: 'The Birdwatcher', accent: '#f481ae', style: 'power',
    tip: 'Call a cardinal, then rush in. Roundup guards both sides.',
    weight: 96, run: 6.2, air: 5.5, jump: 11.5, gravity: 28, fall: 13.5,
    specials: ['Cardinal Call', 'Pack Rush', 'Double Bound', 'Roundup'],
    moves: {
      jab:  hit(4, 4, 9, 4, 65, 4.3, 2.6, [[0.73, 0.61, 0.4]]),
      side: hit(12, 6, 20, 13, 37, 7, 9, [[1.34, 0.84, 0.51]], { charge: true, pounce: true }),
      up:   hit(10, 6, 19, 11, 86, 7, 9, [[0.54, 1.92, 0.54]], { charge: true }),
      down: hit(8, 5, 16, 10, 26, 6.1, 7.4, [[0.79, 0.29, 0.44], [-0.79, 0.29, 0.44]], { charge: true, spread: true }),
      nair: hit(7, 8, 12, 7, 53, 4.9, 5.6, [[0.79, 0.84, 0.44], [-0.79, 0.84, 0.44]], { spread: true }),
      fair: hit(9, 6, 14, 11, 39, 6, 7.9, [[1.21, 0.96, 0.47]], { pounce: true }),
      uair: hit(7, 5, 15, 8, 83, 5.9, 7.5, [[0.44, 2.07, 0.52]]),
      dair: hit(12, 6, 17, 11, -73, 6, 6.6, [[0.32, -0.15, 0.44]]),
      nspecial: hit(16, 4, 21, 0, 0, 0, 0, [], { shoot: 'cardinal', limit: 1 }),
      sspecial: hit(12, 19, 23, 10, 47, 6, 6.9, [[0.96, 0.59, 0.51]], { dash: 9.8, once: true }),
      uspecial: hit(7, 16, 8, 7, 81, 5, 6, [[0.6, 1.55, 0.47], [-0.6, 1.55, 0.47]], { rise: 15.2, spread: true, helpless: true }),
      dspecial: hit(16, 13, 21, 9, 79, 6, 6.7, [[1.47, 0.55, 0.4], [-1.47, 0.55, 0.4]], { spread: true, converge: true }),
    },
  },
  kellie: {
    name: 'Kellie', title: 'The Archaeologist', accent: '#28c9ca', style: 'power',
    tip: 'Aim for the tip of the whip. Dig under a close rival.',
    weight: 98, run: 7.1, air: 6, jump: 11.9, gravity: 30, fall: 14,
    specials: ['Whip Crack', 'Trowel Toss', 'Rope Ascent', 'Test Pit'],
    moves: {
      jab:  hit(4, 3, 10, 4, 58, 4, 2.3, [[0.8, 1.28, 0.38]]),
      side: hit(11, 5, 18, 13, 38, 7, 9, [[0.66, 1.24, 0.45], [1.24, 1.28, 0.39]], { charge: true, lunge: 2.3 }),
      up:   hit(8, 5, 18, 11, 84, 7, 9, [[0.38, 2.1, 0.54]], { charge: true }),
      down: hit(7, 6, 16, 9, 29, 6, 7.1, [[0.42, 0.3, 0.4], [1, 0.25, 0.34]], { charge: true }),
      nair: hit(6, 8, 10, 8, 52, 5, 5.5, [[0.65, 0.86, 0.44], [-0.65, 0.86, 0.44]], { spread: true }),
      fair: hit(8, 4, 14, 10, 41, 6, 7.5, [[0.93, 1, 0.47]]),
      uair: hit(6, 5, 13, 9, 84, 6, 7.5, [[0.24, 2.04, 0.51]]),
      dair: hit(12, 6, 16, 11, -75, 6, 6.9, [[0.08, -0.09, 0.46]]),
      nspecial: hit(14, 5, 22, 6, 53, 4.8, 4.4,
        [[1.12, 1.4, 0.27], [1.78, 1.45, 0.25], [2.45, 1.48, 0.24], [3.12, 1.49, 0.25]],
        { prop: 'whip', tipHit: { dmg: 12, angle: 34, base: 6.6, growth: 8.1 } }),
      sspecial: hit(13, 7, 18, 0, 0, 0, 0, [], { shoot: 'trowel', limit: 1 }),
      uspecial: hit(7, 18, 7, 7, 82, 5.8, 6, [[0.2, 2.04, 0.47]], { rise: 15.3, helpless: true, prop: 'rope' }),
      dspecial: hit(12, 9, 21, 11, 79, 6.8, 8, [[0.49, 0.3, 0.48], [1.17, 0.56, 0.45]], { prop: 'dig' }),
    },
  },
  michael: {
    faculty:true, name:'Michael', title:'The HCI Chef', accent:'#df7831', style:'power',
    tip:'Flip an egg. Drag & Drop sends it back or pulls a rival in.',
    weight:99, run:6.9, air:5.9, jump:11.85, gravity:29, fall:14,
    specials:['Shared Plate','Drag & Drop','Flambe Lift','Skillet Slam'],
    moves: {
      jab:  hit(3,4,9,4,60,4.1,2.7,[[0.83,1.3,0.35]]),
      side: hit(11,5,17,12,36,7,8.7,[[0.69,1.22,0.41],[1.24,1.2,0.39]],{charge:true,lunge:2.4}),
      up:   hit(9,5,17,11,82,6.6,8.4,[[0.32,1.95,0.53]],{charge:true}),
      down: hit(7,6,15,8,29,5.6,6.4,[[0.48,0.28,0.44],[1.11,0.3,0.39]],{charge:true}),
      nair: hit(5,9,12,7,50,4.8,5.4,[[0.57,0.81,0.47],[-0.55,0.94,0.38]],{spread:true}),
      fair: hit(9,6,12,11,39,6,7.4,[[1.1,0.93,0.47]]),
      uair: hit(7,6,14,9,85,5.8,7.1,[[0.33,2.03,0.48]]),
      dair: hit(11,7,15,10,-72,6,6.8,[[0.1,-0.12,0.43]]),
      nspecial:hit(10,4,12,0,0,0,0,[],{shoot:'egg',limit:1}),
      sspecial:hit(8,7,18,0,0,0,0,[],{shoot:'cursor',limit:2}),
      uspecial:hit(7,18,7,8,78,5.7,7.2,[[0.33,1.96,0.55],[0,0.22,0.5]],{rise:15.1,helpless:true,prop:'flame'}),
      dspecial:hit(13,6,20,14,46,7,9.2,[[0.67,0.55,0.47],[1.23,0.38,0.45]],{prop:'pan'}),
    },
  },
  alvin: {
    faculty:true, name:'Alvin', title:'Insert Coin', accent:'#44af78', style:'power',
    tip:'Bounce a token. The controller hits harder on its way back.',
    weight:97, run:7.45, air:6.15, jump:12.15, gravity:30.5, fall:14.5,
    specials:['Token Toss','Cord Return','Jump Pad','Extra Credit'],
    moves: {
      jab:  hit(3,3,8,3,62,4,2.5,[[0.79,1.31,0.38]]),
      side: hit(9,5,16,12,38,6.95,8.8,[[0.63,1.29,0.42],[1.11,1.26,0.37]],{charge:true,lunge:2.1}),
      up:   hit(7,5,16,10,87,6.4,8.2,[[0.43,1.96,0.49]],{charge:true}),
      down: hit(6,5,15,8,30,5.5,6.3,[[0.41,0.3,0.36],[1.02,0.32,0.38]],{charge:true}),
      nair: hit(4,8,10,6,49,4.7,5.3,[[0.66,0.85,0.42],[-0.55,0.89,0.43]],{spread:true}),
      fair: hit(7,5,12,9,43,6,7.5,[[1,1,0.49]]),
      uair: hit(5,5,12,8,84,5.6,6.9,[[0.33,2,0.52]]),
      dair: hit(9,7,16,10,-70,6,6.4,[[0.08,-0.1,0.43]]),
      nspecial:hit(7,4,14,0,0,0,0,[],{shoot:'token',limit:2}),
      sspecial:hit(9,30,10,0,0,0,0,[],{shoot:'gamepad',limit:1}),
      uspecial:hit(5,17,7,7,84,5.2,6.1,[[0.1,1.74,0.57]],{rise:16.3,helpless:true,prop:'spring'}),
      dspecial:hit(4,15,23,0,0,0,0,[],{counter:true,prop:'parry'}),
      riposte:hit(3,6,16,9,36,7.3,7.8,[[0.82,1.21,0.58],[1.5,1.21,0.37]],{prop:'bonus'}),
    },
  },
  isaac: {
    faculty:true, name:'Isaac', title:'Virtual Architect', accent:'#8052e6', style:'power',
    tip:'Dash behind a voxel. Room Scale sweeps both sides.',
    weight:98, run:7.2, air:6.35, jump:12, gravity:28.8, fall:13.6,
    specials:['Voxel Cast','Ghost Dash','Sky Portal','Room Scale'],
    moves: {
      jab:  hit(4,3,9,4,58,4.1,2.6,[[0.8,1.27,0.39]]),
      side: hit(10,5,17,12,39,6.8,8.7,[[0.61,1.24,0.41],[1.21,1.26,0.39]],{charge:true,lunge:2.6}),
      up:   hit(8,5,17,11,85,6.8,8.2,[[0.39,1.98,0.53]],{charge:true}),
      down: hit(8,6,16,9,28,5.9,6.8,[[0.52,0.31,0.4],[1.12,0.38,0.41]],{charge:true}),
      nair: hit(6,9,10,7,54,4.8,5.5,[[0.6,1,0.47],[-0.58,0.91,0.42]],{spread:true}),
      fair: hit(8,5,13,10,37,6,7.6,[[1.09,0.94,0.47]]),
      uair: hit(6,5,13,8,85,5.8,7.1,[[0.31,2.01,0.52]]),
      dair: hit(10,8,15,11,-75,6,6.8,[[0.18,-0.08,0.45]]),
      nspecial:hit(13,5,16,0,0,0,0,[],{shoot:'voxel',limit:1}),
      sspecial:hit(12,13,21,10,39,6.3,7.3,[[0.68,1.1,0.56]],{dash:15,once:true,prop:'ghost'}),
      uspecial:hit(10,18,7,8,85,5.8,6.5,[[0,1.85,0.6]],{rise:15.6,helpless:true,prop:'portal'}),
      dspecial:hit(15,18,20,11,68,6.5,8.1,[[-2.55,0.54,0.46],[2.55,0.54,0.46]],{spread:true,prop:'room'}),
    },
  },
  kevin: {
    faculty:true, name:'Kevin', title:'Flight Director', accent:'#dd4148', style:'power',
    tip:'Send the bot ahead. Fire from its position or let it aim.',
    weight:105, run:6.15, air:5.4, jump:11.35, gravity:30.5, fall:15,
    specials:['Laser Link','Bot Patrol','Takeoff','Autoland'],
    moves: {
      jab:  hit(5,4,10,5,56,4.4,2.9,[[0.83,1.29,0.39]]),
      side: hit(13,6,21,14,36,7.1,9.1,[[0.7,1.24,0.43],[1.3,1.27,0.41]],{charge:true,lunge:2.5}),
      up:   hit(11,6,20,13,84,7.1,9,[[0.39,2,0.55]],{charge:true}),
      down: hit(9,6,19,10,29,6.3,7.6,[[0.5,0.28,0.4],[1.1,0.31,0.42]],{charge:true}),
      nair: hit(7,9,14,9,52,5.3,5.8,[[0.63,0.97,0.48],[-0.61,0.92,0.44]],{spread:true}),
      fair: hit(10,6,15,12,37,6.5,8,[[1,0.95,0.53]]),
      uair: hit(8,7,15,10,86,6,7.6,[[0.32,2,0.55]]),
      dair: hit(13,8,17,13,-76,6.4,7.4,[[0.21,-0.12,0.5]]),
      nspecial:hit(12,5,19,0,0,0,0,[],{shoot:'laser',limit:2}),
      sspecial:hit(11,7,19,0,0,0,0,[],{shoot:'bot',limit:1}),
      uspecial:hit(7,21,8,9,73,5.9,6.9,[[0.48,1.54,0.55],[0.4,0.42,0.54]],{rise:15.8,helpless:true,prop:'plane'}),
      dspecial:hit(10,35,19,14,57,7.3,9.1,[[0,0.12,0.56],[0.85,0.23,0.4],[-0.85,0.23,0.4]],{drop:true,spread:true,prop:'land'}),
    },
  },
  reece: {
    name:'Reece', title:'The Tour Guide', style:'power', accent:'#2077aa',
    weight:98, run:7, air:6.1, jump:12, gravity:30, fall:14,
    tip:'Once the note appears, jump or shield. The tour goes on!',
    specials:['Freeform Flick','Electric Blue','Note Stack',"That's the Vatican!"],
    moves:{
      ...normals('john'),
      jab:hit(4,3,10,4,60,4,2.5,[[.95,1.4,.37]]),
      side:hit(12,5,18,13,38,7,8,[[1.08,1.24,.49]],{charge:true,lunge:3}),
      down:hit(8,5,17,10,32,6,7,[[.92,.33,.42]],{charge:true}),
      nspecial:hit(12,3,16,0,0,0,0,[],{shoot:'note',limit:2}),
      sspecial:hit(15,3,20,0,0,0,0,[],{shoot:'blue',limit:1}),
      uspecial:hit(7,18,7,8,81,6,6,[[.26,1.84,.51]],{rise:15.5,helpless:true}),
      dspecial:hit(42,14,6,12,77,7.3,8.8,[[-2.35,.38,.45],[2.35,.38,.45]],{spread:true,prop:'tour'}),
    },
  },
  mike: {
    name:'Mike', title:'The A-Dean', style:'power', accent:'#bf2437',
    weight:105,run:6.5,air:5.8,jump:11.9,gravity:29.8,fall:14,
    tip:'Land five specials. Inbox Zero boosts the next one!',
    specials:['Reply All','Campus Commute','Overclock','Parallel Processing'],
    moves:{
      ...normals('john'),
      side:hit(15,6,19,15,39,7,9,[[.72,1.26,.5],[1.36,1.24,.44]],{charge:true,lunge:2.4}),
      nspecial:hit(13,4,17,0,0,0,0,[],{shoot:'mail',limit:2}),
      sspecial:hit(11,23,18,11,40,6.2,7.1,[[.69,.46,.53],[.47,1.13,.46]],{dash:11,once:true}),
      uspecial:hit(8,19,9,8,84,6,6,[[0,.9,.84]],{rise:15.8,helpless:true}),
      dspecial:hit(13,6,14,0,0,0,0,[],{prop:'parallel'}),
    },
  },
  jimmy: {
    name:'Jimmy', title:'King Hall Guardian', style:'power', accent:'#b77938',
    weight:116, run:5.95, air:5.2, jump:11.5, gravity:29, fall:14,
    tip:'Down + Special reflects shots. Right toggles purple and gold.',
    specials:['Federalist Papers','Executive Order','We the People','Checks and Balances'],
    moves:{
      ...normals('john'),
      jab:hit(5,4,10,4,46,4,2,[[.82,1.55,.4],[1.43,1.62,.26]]),
      side:hit(17,6,24,16,42,7.6,9,[[.8,.8,.55],[1.46,.46,.47]],{charge:true,prop:'bill'}),
      nspecial:hit(16,10,21,0,0,0,0,[],{shoot:'paper',limit:1}),
      sspecial:hit(13,18,25,12,48,7.1,7.3,[[.99,.95,.67]],{dash:11,once:true,prop:'seal'}),
      uspecial:hit(7,19,8,2,84,4,1,[[0,1,.95]],{rise:15.3,multi:5,prop:'whirl',helpless:true}),
      dspecial:hit(4,21,17,0,0,0,0,[],{reflect:true}),
    },
  },
});

export const KINDS = Object.keys(FIGHTERS);

// Follow the outgoing pounce and Roundup's return through the hit window.
// Animation and collision sample this same path, even during hitstop.
export function contactBoxes(move, tick) {
  if (!move.converge && !move.pounce && move.prop!=='room' && move.prop!=='tour') return move.boxes;
  const progress = Math.max(0, Math.min(1, (tick - move.startup - 1) / (move.active - 1)));
  if (move.prop==='room' || move.prop==='tour') return move.boxes.map(([x,y,r])=>[x*(0.12+0.88*progress),y,r]);
  if (move.pounce) {
    const [[x, y, r]] = move.boxes;
    return [[0.8 + (x - 0.8) * progress, y + 0.1 * Math.sin(Math.PI * progress), r]];
  }
  return move.boxes.map(([x, y, r]) => [x * (1 - 0.84 * progress), y + 0.26 * Math.sin(Math.PI * progress), r]);
}
