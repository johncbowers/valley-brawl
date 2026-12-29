// The JMU Quad on a December evening. The fight happens on a bluestone terrace in front of the lawn.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paint, masonry, noise, rng } from './textures.js';
import { STAGE } from './sim.js';

const GROUND = -4.6;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const place = (g, x, y, z, ry = 0) => { if (ry) g.rotateY(ry); return g.translate(x, y, z); };
const box = (w, h, d, x, y, z, ry) => place(new THREE.BoxGeometry(w, h, d), x, y, z, ry);
const flat = g => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k); return n; };
const merged = (list, mat, shadow = true) => { const m = new THREE.Mesh(mergeGeometries(list.map(flat)), mat); m.castShadow = m.receiveShadow = shadow; return m; };
// World-sized texture coordinates, so stones are the same size on every wall.
const worldUv = (geo, k) => { const g = flat(geo), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)); uv.setXY(i, (ax > 0.6 ? p.getZ(i) : p.getX(i)) * k, (ay > 0.6 ? p.getZ(i) : p.getY(i)) * k); } return g; };

export function buildQuad() {
  const world = new THREE.Group(), r = rng(77), tick = [];
  const stoneMap = paint('bluestone', 1024, 1024, masonry('#8b95a5', '#5d6068', 10)), stoneBump = paint('bluestoneB', 1024, 1024, masonry('#fff', '#000', 10, true), { color: false });
  const stone = new THREE.MeshStandardMaterial({ map: stoneMap, bumpMap: stoneBump, bumpScale: 3, roughness: 0.9 });
  const trim = new THREE.MeshStandardMaterial({ color: '#d9d4c8', roughness: 0.75, bumpMap: paint('limeB', 256, 256, noise('#888', '#333', 1500, 3), { color: false }), bumpScale: 0.6 });
  const snow = new THREE.MeshPhysicalMaterial({ color: '#dfe7f5', roughness: 0.85, bumpMap: paint('snowB', 512, 512, noise('#777', '#fff', 5000, 9), { repeat: [12, 12], color: false }), bumpScale: 2.5, sheen: 0.4, sheenColor: '#c8d8ff' });
  const iron = new THREE.MeshStandardMaterial({ color: '#15171c', roughness: 0.45, metalness: 0.7 });
  const glow = (c, k) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), toneMapped: true });

  // --- The terrace the fighters stand on ---
  const W = STAGE.half * 2, terrace = [], caps = [], drift = [];
  terrace.push(worldUv(box(W - 0.24, 5, 3.9, 0, -2.72, -0.55), 0.3));
  for (const x of [-1, 1]) terrace.push(worldUv(box(0.9, 4.6, 0.3, x * (W / 2 - 0.65), -2.5, 1.5), 0.3), worldUv(box(0.9, 4.6, 0.3, x * 2.1, -2.5, 1.5), 0.3));
  world.add(merged(terrace, stone));
  const paving = new THREE.Mesh(new THREE.BoxGeometry(W, 0.22, 4.2), [trim, trim, new THREE.MeshStandardMaterial({ map: paint('paving', 1024, 512, masonry('#a3a8b1', '#6d7077', 4, false, 6), { repeat: [3, 1] }), bumpMap: paint('pavingB', 1024, 512, masonry('#fff', '#000', 4, true, 6), { repeat: [3, 1], color: false }), roughness: 0.55, bumpScale: 1.5 }), trim, trim, trim]);
  paving.position.set(0, -0.11, -0.55); paving.receiveShadow = paving.castShadow = true; world.add(paving);
  caps.push(box(W + 0.1, 0.14, 0.12, 0, -0.32, 1.6));
  // Balustrade behind the fighters.
  caps.push(box(W - 0.4, 0.12, 0.34, 0, 0.92, -2.35), box(W - 0.4, 0.1, 0.34, 0, 0.08, -2.35));
  for (let x = -W / 2 + 0.5; x < W / 2 - 0.4; x += 0.42) caps.push(place(new THREE.LatheGeometry([[0.05, 0], [0.09, 0.1], [0.1, 0.24], [0.05, 0.5], [0.07, 0.68], [0.08, 0.76]].map(p => new THREE.Vector2(...p)), 10), x, 0.12, -2.35));
  world.add(merged(caps, trim));
  for (let i = 0; i < 60; i++) { const g = new THREE.SphereGeometry(1, 10, 6); g.scale(0.25 + r() * 0.4, 0.05 + r() * 0.05, 0.12 + r() * 0.08); drift.push(place(g, (r() - 0.5) * (W - 1), 0.98, -2.35)); }
  for (let i = 0; i < 70; i++) { const g = new THREE.SphereGeometry(1, 10, 6); g.scale(0.3 + r() * 0.5, 0.06 + r() * 0.1, 0.15 + r() * 0.15); drift.push(place(g, (r() - 0.5) * (W - 0.8), 0, -2.05 - r() * 0.15)); }

  // --- Two stone balconies hung from lamp posts ---
  const metal = [], bulbs = [], slabs = [];
  const lamp = (x, y, z, h) => {
    metal.push(place(new THREE.CylinderGeometry(0.055, 0.085, h, 12), x, y + h / 2, z), place(new THREE.CylinderGeometry(0.15, 0.2, 0.35, 12), x, y + 0.17, z), place(new THREE.ConeGeometry(0.24, 0.2, 12), x, y + h + 0.56, z));
    bulbs.push(place(new THREE.SphereGeometry(0.19, 16, 12), x, y + h + 0.26, z));
  };
  for (const p of STAGE.platforms) {
    slabs.push(box(p.half * 2, 0.16, 1.7, p.x, p.y - 0.08, -0.35));
    lamp(p.x, 0, -1.55, 4.2);
    for (const s of [-1, 1]) {
      const bracket = new THREE.TorusGeometry(0.75, 0.035, 8, 20, Math.PI / 2); bracket.rotateZ(s > 0 ? 0 : Math.PI / 2); metal.push(place(bracket, p.x, p.y - 0.95, -1.25));
      metal.push(box(0.05, 0.05, 1.4, p.x + s * 0.7, p.y - 0.18, -0.6));
      metal.push(place(new THREE.TorusGeometry(0.16, 0.022, 6, 18), p.x + s * 0.35, p.y - 0.42, -1.25));
    }
    for (let i = 0; i < 9; i++) { const g = new THREE.SphereGeometry(1, 10, 6); g.scale(0.2 + r() * 0.25, 0.05, 0.1); drift.push(place(g, p.x + (r() - 0.5) * p.half * 1.7, p.y, -1.05)); }
  }
  world.add(merged(slabs, trim));

  // --- Lawn, paths and halls ---
  const lawn = new THREE.PlaneGeometry(220, 160, 90, 60), lp = lawn.attributes.position;
  for (let i = 0; i < lp.count; i++) { const x = lp.getX(i), y = lp.getY(i); lp.setZ(i, Math.sin(x * 0.23) * Math.cos(y * 0.19) * 0.22 * Math.min(1, Math.abs(x) / 9)); }
  lawn.rotateX(-Math.PI / 2); lawn.computeVertexNormals(); const ground = new THREE.Mesh(lawn, snow); ground.position.set(0, GROUND, -40); ground.receiveShadow = true; world.add(ground);
  const brick = new THREE.MeshStandardMaterial({ map: paint('brick', 512, 512, masonry('#8a4a3c', '#5b4640', 16, false, 6), { repeat: [1, 14] }), roughness: 0.8 });
  for (const [w, l, x, z, a] of [[4, 64, 0, -38, 0], [2.6, 40, -13, -36, 0.62], [2.6, 40, 13, -36, -0.62], [2.6, 60, 0, -30, Math.PI / 2]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, l), brick); p.rotation.set(-Math.PI / 2, 0, a); p.position.set(x, GROUND + 0.26 + (a ? 0.01 * a : 0), z); p.receiveShadow = true; world.add(p); }

  const walls = [], stoneTrim = [], roofs = [], lit = [], dim = [], snowy = [];
  const roof = (w, h, d, x, y, z, ry = 0) => { const s = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, h)]), g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2); g.rotateY(Math.PI / 2 + ry); return g.translate(x, y, z); };
  const windowRow = (n, x0, dx, y, z, ry, place3) => { for (let i = 0; i < n; i++) for (let f = 0; f < 3; f++) { const [x, zz] = place3(x0 + i * dx, z); (r() < 0.62 ? lit : dim).push(box(1.05, 1.7, 0.1, x, y + f * 3.1, zz, ry)); stoneTrim.push(box(1.4, 0.18, 0.24, x, y + f * 3.1 - 0.95, zz, ry), box(1.4, 0.24, 0.22, x, y + f * 3.1 + 0.98, zz, ry)); } };
  for (const s of [-1, 1]) for (let k = 0; k < 2; k++) {
    const x = s * 27, z = -24 - k * 25;
    walls.push(worldUv(box(9, 10.4, 20, x, GROUND + 5.2, z), 0.16)); snowy.push(roof(21, 4.2, 10.4, x, GROUND + 10.4, z, Math.PI / 2)); stoneTrim.push(box(9.5, 0.4, 20.5, x, GROUND + 10.4, z));
    windowRow(6, -8, 3.2, GROUND + 2.2, x - s * 4.5, Math.PI / 2, (a, b) => [b, z + a]);
    for (const c of [-5, 5]) roofs.push(box(1.1, 3.4, 1.1, x, GROUND + 14.6, z + c));
  }
  // Wilson Hall: bluestone, white portico, cupola with a clock and a gold dome.
  const wz = -62, base = GROUND;
  walls.push(worldUv(box(40, 12, 11, 0, base + 6.6, wz), 0.16)); snowy.push(roof(41, 5, 12.4, 0, base + 12.6, wz)); stoneTrim.push(box(41, 0.6, 12, 0, base + 12.5, wz));
  windowRow(4, -18, 3.3, base + 3.2, wz + 5.52, 0, (a, b) => [a, b]); windowRow(4, 8.1, 3.3, base + 3.2, wz + 5.52, 0, (a, b) => [a, b]);
  for (let i = 0; i < 9; i++) stoneTrim.push(box(15.5 - i * 0.2, 0.26, 7 - i * 0.55, 0, base + 0.2 + i * 0.24, wz + 9.6 - i * 0.28));
  for (let i = 0; i < 6; i++) { const x = -6 + i * 2.4; stoneTrim.push(place(new THREE.CylinderGeometry(0.42, 0.52, 9.4, 20), x, base + 7, wz + 8.6), box(1.3, 0.35, 1.3, x, base + 2.4, wz + 8.6), box(1.3, 0.4, 1.3, x, base + 11.8, wz + 8.6)); }
  stoneTrim.push(box(14.6, 1.1, 4.4, 0, base + 12.5, wz + 7.4));
  const ped = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-7.6, 0), new THREE.Vector2(7.6, 0), new THREE.Vector2(0, 3.4)]), { depth: 4.4, bevelEnabled: false }); stoneTrim.push(ped.translate(0, base + 13.05, wz + 5.2));
  for (const x of [-3.6, 0, 3.6]) lit.push(box(1.7, 3.8, 0.1, x, base + 4.6, wz + 5.56));
  stoneTrim.push(box(4.6, 3, 4.6, 0, base + 18.2, wz), box(5.1, 0.35, 5.1, 0, base + 19.8, wz));
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.39; stoneTrim.push(place(new THREE.CylinderGeometry(0.17, 0.17, 3, 10), Math.cos(a) * 1.75, base + 21.4, wz + Math.sin(a) * 1.75)); }
  lit.push(place(new THREE.CylinderGeometry(1.25, 1.25, 2.8, 8), 0, base + 21.4, wz)); stoneTrim.push(place(new THREE.CylinderGeometry(2.2, 2.2, 0.35, 24), 0, base + 23, wz));
  const gold = new THREE.MeshStandardMaterial({ color: '#d9a73a', metalness: 0.9, roughness: 0.3, emissive: '#5a3c08', emissiveIntensity: 0.6 });
  const dome = new THREE.Mesh(mergeGeometries([place(new THREE.SphereGeometry(1.95, 32, 16, 0, 7, 0, Math.PI / 2), 0, base + 23.1, wz), place(new THREE.CylinderGeometry(0.12, 0.3, 1.6, 10), 0, base + 25.7, wz), place(new THREE.SphereGeometry(0.28, 12, 10), 0, base + 26.6, wz)].map(flat)), gold); world.add(dome);
  const clock = new THREE.Mesh(new THREE.CircleGeometry(1.2, 40), new THREE.MeshBasicMaterial({ map: paint('clock', 256, 256, g => { g.fillStyle = '#fff6da'; g.fillRect(0, 0, 256, 256); g.translate(128, 128); g.strokeStyle = '#1d1a18'; g.lineCap = 'round'; for (let i = 0; i < 12; i++) { g.lineWidth = i % 3 ? 5 : 10; g.beginPath(); g.moveTo(0, -112); g.lineTo(0, -94); g.stroke(); g.rotate(Math.PI / 6); } g.lineWidth = 11; g.beginPath(); g.moveTo(0, 0); g.lineTo(46, 26); g.stroke(); g.lineWidth = 7; g.beginPath(); g.moveTo(0, 0); g.lineTo(-20, -84); g.stroke(); }) })); clock.position.set(0, base + 18.3, wz + 2.36); world.add(clock);
  world.add(merged(walls, stone), merged(stoneTrim, trim), merged(roofs, stone), merged(snowy, snow));
  world.add(merged(lit, glow('#ffc879', 1.25), false), merged(dim, new THREE.MeshStandardMaterial({ color: '#1b2433', roughness: 0.15, metalness: 0.6 }), false));
  for (const x of [-7.5, 7.5]) for (const z of [-14, -25, -36, -47]) lamp(x, GROUND, z, 3.6);

  // --- The purple and gold tree ---
  const tree = new THREE.Group(); tree.position.set(5.6, GROUND + 0.2, -21); world.add(tree);
  const H = 15, sprig = new THREE.ConeGeometry(0.34, 1.7, 5); sprig.rotateX(Math.PI / 2); sprig.translate(0, 0, 0.6);
  const needles = new THREE.InstancedMesh(sprig, new THREE.MeshStandardMaterial({ roughness: 0.95 }), 2600), o = new THREE.Object3D(), c = new THREE.Color();
  for (let i = 0; i < 2600; i++) {
    const t = Math.pow(r(), 1.5), a = r() * 7, tier = 0.82 + 0.18 * Math.sin(t * 58), R = (1 - t) * 4.5 * tier * (0.75 + r() * 0.28);
    o.position.set(Math.cos(a) * R, 0.9 + t * H, Math.sin(a) * R); o.rotation.set(0.35 + r() * 0.4, Math.PI / 2 - a + (r() - 0.5) * 0.7, 0, 'YXZ'); o.scale.setScalar(0.45 + (1 - t) * 0.75); o.updateMatrix(); needles.setMatrixAt(i, o.matrix);
    c.set(r() < 0.2 ? '#93a99f' : '#1f4a34').multiplyScalar(0.6 + r() * 0.6); needles.setColorAt(i, c);
  }
  needles.castShadow = true; tree.add(needles);
  const lights = ['#8d3bff', '#ffbe3d'].map((hex, k) => { const m = new THREE.InstancedMesh(new THREE.SphereGeometry(0.095, 8, 6), glow(hex, 3.2), 420); for (let i = 0; i < 420; i++) { const t = Math.pow(i / 420, 1.25), a = i * 0.27 + k * Math.PI, R = (1 - t) * 4.75 + 0.12; o.position.set(Math.cos(a) * R, 1 + t * (H + 0.2), Math.sin(a) * R); o.rotation.set(0, 0, 0); o.scale.setScalar(0.7 + r() * 0.6); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } tree.add(m); return m; });
  const star = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, R = i % 2 ? 0.42 : 1; star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * R, Math.sin(a) * R); }
  const topper = new THREE.Mesh(new THREE.ExtrudeGeometry(star, { depth: 0.16, bevelSize: 0.08, bevelThickness: 0.08 }), glow('#ffcf5a', 2.4)); topper.position.y = H + 1.9; tree.add(topper);
  const treeLight = new THREE.PointLight('#b679ff', 260, 34, 1.8); treeLight.position.set(5.6, 1.5, -13.5); world.add(treeLight);
  tick.push(t => { lights[0].material.color.set('#8d3bff').multiplyScalar(2.9 + Math.sin(t * 1.7)); lights[1].material.color.set('#ffbe3d').multiplyScalar(2.9 - Math.sin(t * 1.7)); topper.rotation.y = Math.sin(t * 0.5) * 0.5; });

  // --- Bare trees and a small bronze James Madison ---
  const wood = [];
  const branch = (from, dir, len, rad, depth) => {
    const to = from.clone().addScaledVector(dir, len), g = new THREE.CylinderGeometry(rad * 0.62, rad, len, 6); g.translate(0, len / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir)); g.translate(from.x, from.y, from.z); wood.push(g);
    if (depth) for (let i = 0; i < 3; i++) branch(to, dir.clone().add(V(r() - 0.5, r() * 0.5, r() - 0.5).multiplyScalar(1.5)).normalize(), len * (0.62 + r() * 0.16), rad * 0.6, depth - 1);
  };
  for (const [x, z] of [[-16, -16], [17.5, -14], [-18, -34], [18, -37], [-12, -50], [13, -51]]) branch(V(x, GROUND, z), V((r() - 0.5) * 0.15, 1, 0).normalize(), 2.9, 0.3, 4);
  world.add(merged(wood, new THREE.MeshStandardMaterial({ color: '#4a4038', roughness: 1 })));
  const bronze = [box(1.5, 1.5, 1.5, 0, 0.75, 0), place(new THREE.CylinderGeometry(0.17, 0.3, 0.85, 14), 0, 2.45, 0), place(new THREE.SphereGeometry(0.18, 16, 14), 0, 3.07, 0), place(new THREE.SphereGeometry(0.13, 12, 10), 0, 3.05, -0.13)];
  for (const s of [-1, 1]) { bronze.push(place(new THREE.CylinderGeometry(0.085, 0.07, 0.75, 10), s * 0.1, 1.87, 0)); const a = new THREE.CapsuleGeometry(0.065, 0.5, 4, 10); a.rotateZ(s * 0.28); bronze.push(place(a, s * 0.27, 2.45, 0.05)); }
  const jimmy = merged(bronze, new THREE.MeshStandardMaterial({ color: '#7d5a34', metalness: 0.75, roughness: 0.42 })); jimmy.position.set(-6.2, GROUND + 0.2, -11.5); jimmy.rotation.y = 0.35; jimmy.scale.setScalar(1.25); world.add(jimmy);

  world.add(merged(metal, iron), merged(bulbs, glow('#ffdf9e', 2.6), false), merged(drift, snow));

  // --- Sky, moonlight and falling snow ---
  const sky = new THREE.Mesh(new THREE.SphereGeometry(180, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 d;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}void main(){float y=max(d.y,0.);vec3 c=mix(vec3(.62,.30,.24),vec3(.16,.16,.33),smoothstep(0.,.2,y));c=mix(c,vec3(.022,.032,.09),smoothstep(.14,.62,y));vec2 g=floor(d.xy/max(.2,abs(d.z))*150.);c+=step(.9965,h(g))*smoothstep(.2,.5,y)*.7;gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' }));
  world.add(sky);
  const N = 1100, flakes = new Float32Array(N * 3); for (let i = 0; i < N; i++) flakes.set([(r() - 0.5) * 44, r() * 24 - 6, r() * -26 + 7], i * 3);
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(flakes, 3));
  const dot = paint('flake', 32, 32, g => { const q = g.createRadialGradient(16, 16, 0, 16, 16, 16); q.addColorStop(0, '#fff'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 32, 32); });
  const fall = new THREE.Points(fg, new THREE.PointsMaterial({ map: dot, size: 0.11, transparent: true, depthWrite: false, opacity: 0.75 })); fall.frustumCulled = false; world.add(fall);
  tick.push((t, dt) => { for (let i = 0; i < N; i++) { flakes[i * 3 + 1] -= dt * (0.7 + (i % 7) * 0.13); flakes[i * 3] += Math.sin(t * 0.7 + i) * dt * 0.3; if (flakes[i * 3 + 1] < -6) flakes[i * 3 + 1] = 18; } fg.attributes.position.needsUpdate = true; });
  return { world, tick: (t, dt) => tick.forEach(f => f(t, dt)) };
}
