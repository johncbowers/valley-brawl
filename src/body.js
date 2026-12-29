// Bodies: smooth cloth tubes wrapped around one shared skeleton, so knees and elbows bend without seams.
import * as THREE from 'three';
import { buildHead, facePoint } from './head.js';
import { cloth, tweed, knit, twill, paint } from './textures.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const ramp = (v, a, b) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

const REST = {
  hips: [null, 0, 0.94, 0], spine: ['hips', 0, 1.08, 0], chest: ['spine', 0, 1.24, 0], neck: ['chest', 0, 1.5, -0.005], head: ['neck', 0, 1.575, 0.005],
  armL: ['chest', 0.215, 1.43, 0], foreL: ['armL', 0.225, 1.165, 0], handL: ['foreL', 0.225, 0.915, 0],
  armR: ['chest', -0.215, 1.43, 0], foreR: ['armR', -0.225, 1.165, 0], handR: ['foreR', -0.225, 0.915, 0],
  legL: ['hips', 0.095, 0.9, 0], shinL: ['legL', 0.1, 0.49, 0], footL: ['shinL', 0.1, 0.09, 0],
  legR: ['hips', -0.095, 0.9, 0], shinR: ['legR', -0.1, 0.49, 0], footR: ['shinR', -0.1, 0.09, 0],
};
export const JOINTS = Object.keys(REST);
const INDEX = Object.fromEntries(JOINTS.map((j, i) => [j, i]));

function skeleton() {
  const bones = {}, list = [];
  for (const [name, [parent, x, y, z]] of Object.entries(REST)) {
    const b = new THREE.Bone(); b.name = name; bones[name] = b; list.push(b);
    if (parent) { const p = REST[parent]; b.position.set(x - p[1], y - p[2], z - p[3]); bones[parent].add(b); } else b.position.set(x, y, z);
  }
  return { bones, list };
}

// rings: [y, rx, rz, cx, cz]. gap(y) opens the front (a jacket); wrinkle adds folds.
function tube(rings, { weights, seg = 40, rows = 44, gap = null, uv = [1, 1], wrinkle = () => 0, square = 1 }) {
  const pos = [], uvs = [], si = [], sw = [], idx = [], cols = seg + 1;
  const curve = k => new THREE.CatmullRomCurve3(rings.map(r => V(r[0], r[k] || 0, 0)), false, 'centripetal');
  const cs = [1, 2, 3, 4].map(curve);
  for (let i = 0; i <= rows; i++) {
    const t = i / rows, at = cs.map(c => c.getPoint(t)), y = at[0].x, g = gap ? gap(y) : 0;
    for (let j = 0; j <= seg; j++) {
      const a = gap ? g + (Math.PI * 2 - 2 * g) * j / seg : -Math.PI + Math.PI * 2 * j / seg;
      const k = 1 + wrinkle(y, a), s = Math.sin(a), c = Math.cos(a), pw = v => Math.sign(v) * Math.abs(v) ** square;
      const x = at[2].y + pw(s) * at[0].y * k, z = at[3].y + pw(c) * at[1].y * k;
      pos.push(x, y, z); uvs.push(a / (Math.PI * 2) * uv[0], y * uv[1]);
      const w = weights(x, y, z).slice(0, 4); while (w.length < 4) w.push(['hips', 0]);
      const sum = w.reduce((n, e) => n + e[1], 0);
      w.forEach(e => { si.push(INDEX[e[0]]); sw.push(e[1] / sum); });
      if (i < rows && j < seg) { const n = i * cols + j; idx.push(n, n + 1, n + cols, n + 1, n + cols + 1, n + cols); }
    }
  }
  // Rings run top to bottom or bottom to top; keep faces pointing out.
  if (rings[0][0] > rings.at(-1)[0]) for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  geo.setIndex(idx); geo.computeVertexNormals();
  if (!gap) { // Smooth the seam at the back.
    const nn = geo.attributes.normal;
    for (let i = 0; i <= rows; i++) { const a = i * cols, b = a + seg, x = nn.getX(a) + nn.getX(b), y = nn.getY(a) + nn.getY(b), z = nn.getZ(a) + nn.getZ(b), l = Math.hypot(x, y, z) || 1; nn.setXYZ(a, x / l, y / l, z / l); nn.setXYZ(b, x / l, y / l, z / l); }
  }
  return geo;
}
const blend = (a, b, y, at, soft = 0.06) => { const t = ramp(y, at - soft, at + soft); return [[a, t], [b, 1 - t]]; };
const torsoWeights = (x, y) => y > 1.16 ? blend('chest', 'spine', y, 1.22) : blend('spine', 'hips', y, 1.03);
const armWeights = s => (x, y) => y > 1.32 ? (() => { const t = ramp(y, 1.42, 1.52) * 0.55; return [['chest', t], ['arm' + s, 1 - t]]; })() : y > 1.04 ? blend('arm' + s, 'fore' + s, y, 1.165, 0.05) : [['fore' + s, 1]];
const legWeights = s => (x, y) => y > 0.75 ? blend('hips', 'leg' + s, y, 0.92, 0.09) : y > 0.3 ? blend('leg' + s, 'shin' + s, y, 0.49, 0.06) : [['shin' + s, 1]];

function hand(mat, s) {
  // A loose fist: palm, four curled fingers and a thumb.
  const g = new THREE.Group(), cap = (r, l) => new THREE.CapsuleGeometry(r, l, 6, 12);
  const palm = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 16), mat); palm.scale.set(0.025, 0.05, 0.042); palm.position.y = -0.045; g.add(palm);
  for (let i = 0; i < 4; i++) {
    const z = 0.029 - i * 0.0185, a = new THREE.Mesh(cap(0.0112, 0.026), mat), b = new THREE.Mesh(cap(0.0106, 0.024), mat);
    a.position.set(-s * 0.012, -0.088, z); a.rotation.z = -s * 0.7; b.position.set(-s * 0.033, -0.078, z); b.rotation.z = -s * 2.5; g.add(a, b);
  }
  const thumb = new THREE.Mesh(cap(0.0125, 0.036), mat); thumb.position.set(-s * 0.022, -0.05, 0.043); thumb.rotation.set(0.5, 0, -s * 0.5); g.add(thumb);
  g.scale.setScalar(1.18);
  return g;
}
function shoe(color, sole, lace) {
  const g = new THREE.Group(), geo = new THREE.SphereGeometry(1, 28, 20), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const toe = ramp(z, 0, 1); y = Math.max(y, -0.55); p.setXYZ(i, x * 0.05 * (1 + 0.08 * toe), y * (0.066 - 0.022 * toe), z * 0.142);
  }
  geo.computeVertexNormals();
  const top = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, clearcoat: 0.25 })); top.position.set(0, -0.035, 0.052);
  const under = new THREE.Mesh(new THREE.CapsuleGeometry(0.049, 0.155, 6, 20), new THREE.MeshStandardMaterial({ color: sole, roughness: 0.9 })); under.scale.set(1.05, 1, 0.3); under.rotation.x = Math.PI / 2; under.position.set(0, -0.068, 0.05);
  g.add(top, under);
  for (let i = 0; i < 4; i++) { const l = new THREE.Mesh(new THREE.CapsuleGeometry(0.0032, 0.034, 4, 8), new THREE.MeshStandardMaterial({ color: lace })); l.rotation.z = Math.PI / 2; l.position.set(0, 0.026 - i * 0.0055, 0.062 + i * 0.02); g.add(l); }
  g.scale.setScalar(1.08);
  return g;
}

const TORSO = [[0.84, 0.15, 0.11], [0.95, 0.165, 0.118], [1.08, 0.152, 0.108], [1.22, 0.175, 0.12], [1.34, 0.197, 0.128], [1.42, 0.2, 0.115], [1.465, 0.168, 0.095], [1.5, 0.11, 0.078], [1.525, 0.074, 0.07]];
const grow = (rings, x, z, add = 0) => rings.map(([y, rx, rz, cx, cz]) => [y, rx * x + add, rz * z + add, cx, cz]);

// Each outfit is a palette plus a few extras. Index 0 is the default look.
export const LOOKS = {
  john: [
    { tweed: '#9a7750', weave: '#7a5b3a', patch: '#4f3220', sweater: '#651127', trousers: '#39435c', tag: '#c22f3d' },
    { tweed: '#6f7378', weave: '#4c5056', patch: '#2e2a2a', sweater: '#2d5a45', trousers: '#4a4036', tag: '#4f9c72' },
    { tweed: '#46536e', weave: '#303a50', patch: '#5a3a22', sweater: '#b88a3a', trousers: '#54504a', tag: '#d9a441' },
    { tweed: '#7c6a56', weave: '#54463a', patch: '#3a2a20', sweater: '#4b3a72', trousers: '#2f3440', tag: '#8a6cc8' },
  ],
  thomas: [
    { top: '#26262e', trim: '#3d3d49', tee: '#0f0f13', trousers: '#191920', tag: '#e8e8ee' },
    { top: '#2b3140', trim: '#48526a', tee: '#101218', trousers: '#1b1e27', tag: '#6b8fd6' },
    { top: '#3a2529', trim: '#5c3a40', tee: '#120d0e', trousers: '#211a1c', tag: '#d2606c' },
    { top: '#27322b', trim: '#425347', tee: '#0e120f', trousers: '#1a201c', tag: '#79b88a' },
  ],
};
const FACES = {
  john: {
    skin: '#dba183', width: 0.0775, height: 0.113, depth: 0.096, jaw: 0.72, nose: 1.05, smile: 1, teeth: true, eye: '#4a2c1a', brow: '#2c1b12',
    hair: '#35221a', hairLight: '#54392a', hairline: 0.069, part: 0.8, greyHair: 0.6, beard: 0.013, chinBeard: 0.45, beardColor: '#3a261c', greyBeard: 0.5,
  },
  thomas: {
    skin: '#dba487', width: 0.08, height: 0.114, depth: 0.098, jaw: 0.77, nose: 1, smile: 0.15, teeth: false, eye: '#2e1c12', brow: '#141010',
    hair: '#1d1816', hairLight: '#1d1816', hairline: 0.074, part: 0, crop: true, beard: 0.021, chinBeard: 1.0, beardColor: '#17120f', greyBeard: 0,
  },
};

function wayfarers(face) {
  const g = new THREE.Group(), frame = new THREE.MeshPhysicalMaterial({ color: '#08080a', roughness: 0.16, clearcoat: 1 });
  const lens = new THREE.MeshPhysicalMaterial({ color: '#0b0d12', roughness: 0.04, metalness: 0.5, clearcoat: 1, envMapIntensity: 2.2 });
  const outline = (s, k) => { const p = new THREE.Shape(), q = [[-0.027, 0.016], [0.029, 0.019], [0.024, -0.017], [-0.02, -0.0185]].map(([x, y]) => [x * k * s, y * k]); if (s < 0) q.reverse(); const rnd = 0.007 * k;
    q.forEach((c, i) => { const a = q[(i + 3) % 4], b = q[(i + 1) % 4], to = (e) => { const l = Math.hypot(e[0] - c[0], e[1] - c[1]); return [c[0] + (e[0] - c[0]) / l * rnd, c[1] + (e[1] - c[1]) / l * rnd]; }, s1 = to(a), s2 = to(b); i ? p.lineTo(...s1) : p.moveTo(...s1); p.quadraticCurveTo(c[0], c[1], ...s2); }); p.closePath(); return p; };
  const z = facePoint(0, 0.02, face).z + 0.007;
  for (const s of [-1, 1]) {
    const shape = outline(s, 1.14); shape.holes.push(outline(s, 0.9));
    const rim = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.004, bevelEnabled: true, bevelSize: 0.0012, bevelThickness: 0.0012, bevelSegments: 3, curveSegments: 8 }), frame);
    const glass = new THREE.Mesh(new THREE.ShapeGeometry(outline(s, 0.96), 8), lens);
    for (const m of [rim, glass]) { m.position.set(s * 0.034, 0.008, z); m.rotation.y = s * 0.12; g.add(m); } glass.position.z += 0.003;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.0045, 0.0085, 0.1), frame); arm.position.set(s * 0.0745, 0.021, z - 0.05); arm.rotation.y = s * -0.14; g.add(arm);
  }
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.006, 0.005), frame); bridge.position.set(0, 0.017, z + 0.002); g.add(bridge);
  return g;
}

export function cyclingCap(face) {
  const g = new THREE.Group(), w = face.width + 0.01, h = 0.074, d = face.depth + 0.009;
  const map = paint('cap', 256, 256, (c) => {
    c.fillStyle = '#17171c'; c.fillRect(0, 0, 256, 256);
    for (const [x, wide, col] of [[104, 48, '#c8303c'], [110, 36, '#2f63c4'], [115, 26, '#f4f4f4']]) { c.fillStyle = col; c.fillRect(x, 0, wide, 256); }
    c.fillStyle = '#c8303c'; c.fillRect(104, 0, 6, 256);
  });
  const dome = new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), p = dome.attributes.position, uv = dome.attributes.uv;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), band = 1 + 0.02 * Math.sin(Math.atan2(z, x) * 4) * (1 - y); uv.setXY(i, x * 0.5 + 0.5, z * 0.5 + 0.5); p.setXYZ(i, x * w * band, Math.sign(y) * Math.abs(y) ** 0.85 * h, z * d * band); }
  dome.computeVertexNormals();
  const fabric = new THREE.MeshPhysicalMaterial({ map, roughness: 0.85, sheen: 0.6, sheenColor: '#8890a8', side: THREE.DoubleSide });
  g.add(new THREE.Mesh(dome, fabric));
  const band = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.016, 48, 1, true), new THREE.MeshStandardMaterial({ color: '#0f0f13', roughness: 0.9, side: THREE.DoubleSide })); band.scale.set(w * 1.004, 1, d * 1.004); g.add(band);
  const brim = new THREE.PlaneGeometry(1, 1, 28, 8), b = brim.attributes.position;
  for (let i = 0; i < b.count; i++) { const a = b.getX(i) * 2.1, t = b.getY(i) + 0.5, reach = 1 + t * 0.44 * Math.cos(a * 0.74); b.setXYZ(i, Math.sin(a) * w * (1 + t * 0.05), -0.004 - t * 0.012 - 0.012 * a * a * t, Math.cos(a) * d * reach); }
  brim.computeVertexNormals(); g.add(new THREE.Mesh(brim, new THREE.MeshPhysicalMaterial({ color: '#17171c', roughness: 0.8, sheen: 0.6, sheenColor: '#8890a8', side: THREE.DoubleSide })));
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

export function buildFighter(kind, look = 0) {
  const face = FACES[kind], c = LOOKS[kind][look], { bones, list } = skeleton(), root = new THREE.Group();
  root.add(bones.hips); root.updateMatrixWorld(true);
  const skel = new THREE.Skeleton(list), extras = {};
  const wear = (geo, mat) => { const m = new THREE.SkinnedMesh(geo, mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; root.add(m); m.bind(skel, new THREE.Matrix4()); return m; };
  const built = buildHead(face), skin = built.skin; built.head.position.set(0, 0.098, 0.018); built.head.scale.setScalar(1.24); bones.head.add(built.head);
  const throat = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.064, 0.15, 28), skin); throat.position.set(0, 0.035, 0); bones.neck.add(throat);

  const folds = (y, a) => 0.018 * Math.sin(y * 70 + a * 2) * (ramp(0.14 - Math.abs(y - 1.14), 0, 0.1)) + 0.01 * Math.sin(y * 34 - a * 3);
  const knees = (y, a) => 0.022 * Math.sin(y * 64 + a * 2) * (ramp(0.13 - Math.abs(y - 0.5), 0, 0.1) + ramp(0.24 - y, 0, 0.12));
  const john = kind === 'john';
  const pants = cloth(john ? 'wool' : 'denim', twill, [c.trousers], [3, 3]);
  wear(tube([[0.8, 0.12, 0.1], [0.86, 0.156, 0.118], [0.96, 0.162, 0.119], [1.03, 0.153, 0.11]], { weights: () => [['hips', 1]], rows: 14, uv: [2, 5] }), pants);
  for (const s of ['L', 'R']) {
    const k = s === 'L' ? 1 : -1, slim = john ? 1 : 0.9;
    wear(tube(grow([[0.07, 0.056, 0.066, 0.1 * k], [0.2, 0.054, 0.062, 0.1 * k], [0.36, 0.06, 0.07, 0.1 * k], [0.5, 0.062, 0.068, 0.099 * k], [0.7, 0.077, 0.086, 0.092 * k], [0.88, 0.088, 0.104, 0.082 * k], [0.95, 0.075, 0.1, 0.075 * k]], slim, slim), { weights: legWeights(s), uv: [1.6, 5], wrinkle: knees, seg: 32 }), pants);
    bones['foot' + s].add(shoe(john ? '#4b2a18' : '#101013', john ? '#24150d' : '#e4e2dc', john ? '#2a170d' : '#d8d8dc'));
  }
  const ARM = k => [[1.486, 0.002, 0.002, 0.168 * k], [1.476, 0.034, 0.042, 0.176 * k], [1.43, 0.062, 0.074, 0.198 * k], [1.32, 0.061, 0.071, 0.216 * k], [1.17, 0.055, 0.061, 0.225 * k], [1.03, 0.053, 0.056, 0.225 * k], [0.925, 0.046, 0.048, 0.225 * k]];

  if (john) {
    const wool = cloth('tweed', tweed, [c.tweed, c.weave], [1, 1], { sheen: 0.12, sheenColor: new THREE.Color('#d8b48a') }), jumper = cloth('knit', knit, [c.sweater], [1, 1], { sheen: 0.08, sheenColor: new THREE.Color('#ff8090') });
    wear(tube(grow(TORSO, 1.0, 1.02), { weights: torsoWeights, uv: [6, 8] }), jumper);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.069, 0.0125, 12, 36), jumper); collar.rotation.x = Math.PI / 2 - 0.14; collar.position.set(0, 0.012, 0.004); bones.neck.add(collar);
    const open = y => y > 1.1 ? 0.03 + 0.62 * ramp(y, 1.1, 1.48) : 0.03 + 0.34 * ramp(0.99 - y, 0, 0.2);
    const coat = [[0.815, 0.2, 0.152], [0.88, 0.196, 0.148], [0.96, 0.19, 0.142], [1.09, 0.174, 0.13], [1.22, 0.192, 0.14], [1.34, 0.214, 0.148], [1.42, 0.216, 0.133], [1.468, 0.181, 0.112], [1.503, 0.122, 0.092], [1.527, 0.088, 0.084]];
    wear(tube(coat, { weights: torsoWeights, gap: open, uv: [4, 4], seg: 64, rows: 60 }), wool);
    // Lapels: a strip that follows the opening, folded back over the chest.
    for (const side of [1, -1]) {
      const pos = [], uv = [], si = [], sw = [], idx = [], N = 30, prof = k => new THREE.CatmullRomCurve3(coat.map(r => V(r[0], r[k], 0)), false, 'centripetal'), px = prof(1), pz = prof(2);
      const at = y => { let lo = 0, hi = 1; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; px.getPoint(m).x < y ? lo = m : hi = m; } return [px.getPoint(lo).y, pz.getPoint(lo).y]; };
      for (let i = 0; i <= N; i++) {
        const t = i / N, y = 1.11 + t * 0.405, [rx, rz] = at(y), wide = (0.04 + 0.4 * ramp(t, 0, 0.72) * (t > 0.8 ? 0.72 : 1));
        for (let j = 0; j <= 4; j++) {
          const a = open(y) - 0.02 + wide * j / 4, lift = 0.007 + 0.006 * Math.sin(j / 4 * Math.PI);
          pos.push(side * Math.sin(a) * (rx + lift), y - 0.02 * (j / 4) * ramp(t, 0.6, 1), Math.cos(a) * (rz + lift)); uv.push(a * 0.9, y * 4 + a);
          const w = torsoWeights(0, y); si.push(INDEX[w[0][0]], INDEX[w[1][0]], 0, 0); sw.push(w[0][1], w[1][1], 0, 0);
          if (i < N && j < 4) { const n = i * 5 + j; side > 0 ? idx.push(n, n + 1, n + 5, n + 1, n + 6, n + 5) : idx.push(n, n + 5, n + 1, n + 1, n + 5, n + 6); }
        }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(idx); g.computeVertexNormals();
      wear(g, wool);
    }
    // Sleeves carry their own texture so the suede patch bends with the elbow.
    const sleeve = paint('sleeve' + c.tweed, 512, 1024, (g, w, h, r) => {
      const tile = document.createElement('canvas'); tile.width = tile.height = 128; tweed(c.tweed, c.weave)(tile.getContext('2d'), 128, 128, r);
      g.fillStyle = g.createPattern(tile, 'repeat'); g.fillRect(0, 0, w, h);
      for (const x of [0, w]) { g.fillStyle = c.patch; g.beginPath(); g.ellipse(x, h * 0.57, 92, 118, 0, 0, 7); g.fill(); g.setLineDash([9, 7]); g.lineWidth = 4; g.strokeStyle = '#a5805a'; g.beginPath(); g.ellipse(x, h * 0.57, 80, 106, 0, 0, 7); g.stroke(); g.setLineDash([]); }
    });
    const mat = new THREE.MeshPhysicalMaterial({ map: sleeve, bumpMap: wool.bumpMap, bumpScale: 1, roughness: 0.92, sheen: 0.12, sheenColor: '#d8b48a' });
    for (const s of ['L', 'R']) {
      const g = tube(ARM(s === 'L' ? 1 : -1), { weights: armWeights(s), wrinkle: folds, seg: 32 }), p = g.attributes.position, uv = g.attributes.uv;
      for (let i = 0; i < p.count; i++) uv.setXY(i, uv.getX(i) + 0.5, (p.getY(i) - 0.925) / 0.561);
      wear(g, mat); bones['hand' + s].add(hand(skin, s === 'L' ? 1 : -1));
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.043, 0.03, 24, 1, true), jumper); cuff.position.y = 0.0; bones['hand' + s].add(cuff);
    }
    for (const y of [1.075, 0.99]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.0125, 14, 8), new THREE.MeshPhysicalMaterial({ color: '#3a2114', roughness: 0.3, clearcoat: 0.6 })); b.scale.z = 0.4; b.position.set(0.026, y - (y > 1.05 ? 1.08 : 0.94), 0.137); (y > 1.05 ? bones.spine : bones.hips).add(b); }
    // The Valley Ski goggles hang around his neck, off his face.
    const goggles = new THREE.Group(), strap = new THREE.Mesh(new THREE.TorusGeometry(0.104, 0.009, 8, 44), new THREE.MeshStandardMaterial({ color: '#2b2f3a', roughness: 0.8 })); strap.scale.set(1.02, 0.95, 1.6); strap.rotation.x = Math.PI / 2 + 0.42; goggles.add(strap);
    const lensGeo = new THREE.SphereGeometry(1, 32, 16, 0, Math.PI, 0.7, 1.75);
    const rim = new THREE.Mesh(new THREE.CapsuleGeometry(0.031, 0.07, 8, 24), new THREE.MeshStandardMaterial({ color: '#23262f', roughness: 0.6 })); rim.rotation.z = Math.PI / 2; rim.scale.z = 0.62; rim.position.set(0, -0.052, 0.104);
    const glass = new THREE.Mesh(lensGeo, new THREE.MeshPhysicalMaterial({ color: '#ff9a2e', roughness: 0.06, metalness: 0.45, clearcoat: 1 })); glass.scale.set(0.06, 0.026, 0.03); glass.position.set(0, -0.052, 0.112); goggles.add(rim, glass); goggles.position.y = -0.015; bones.neck.add(goggles);
  } else {
    const shirt = cloth('overshirt', twill, [c.top], [1, 1], { sheen: 0.22, sheenColor: new THREE.Color('#9aa3bd'), roughness: 0.8 }), tee = cloth('tee', twill, [c.tee], [1, 1], { sheen: 0.1 });
    wear(tube(grow(TORSO, 1.02, 1.03), { weights: torsoWeights, uv: [6, 8] }), tee);
    const open = y => 0.2 + 0.32 * ramp(y, 1.1, 1.5) + 0.2 * ramp(1.05 - y, 0, 0.25);
    const over = [[0.85, 0.19, 0.144], [0.92, 0.186, 0.14], [1.0, 0.18, 0.134], [1.1, 0.176, 0.13], [1.22, 0.197, 0.14], [1.34, 0.217, 0.148], [1.42, 0.218, 0.133], [1.468, 0.182, 0.112], [1.503, 0.122, 0.092], [1.529, 0.086, 0.082]];
    wear(tube(over, { weights: torsoWeights, gap: open, uv: [4, 5], seg: 64, rows: 50, wrinkle: (y, a) => 0.01 * Math.sin(y * 30 + a * 4) }), shirt);
    const trim = new THREE.MeshPhysicalMaterial({ color: c.trim, roughness: 0.7, sheen: 0.6, side: THREE.DoubleSide });
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.098, 0.046, 40, 1, true, 0.55, Math.PI * 2 - 1.1), trim); collar.position.set(0, 0.018, 0); collar.rotation.x = 0.12; bones.neck.add(collar);
    // Sleeves rolled to the elbow, bare forearms, fingerless cycling gloves.
    for (const s of ['L', 'R']) {
      const k = s === 'L' ? 1 : -1, arm = ARM(k);
      wear(tube(grow(arm.slice(0, 5).concat([[1.12, 0.057, 0.063, 0.225 * k]]), 1.04, 1.04), { weights: armWeights(s), wrinkle: folds, seg: 32 }), shirt);
      wear(tube([[1.2, 0.045, 0.048, 0.225 * k], [1.1, 0.048, 0.051, 0.225 * k], [1.0, 0.041, 0.043, 0.225 * k], [0.9, 0.031, 0.035, 0.225 * k]], { weights: armWeights(s), seg: 28 }), skin);
      const roll = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.0115, 10, 28), trim); roll.scale.set(1, 1.08, 1.7); roll.rotation.x = Math.PI / 2; roll.position.y = -0.045; bones['fore' + s].add(roll);
      const glove = new THREE.MeshPhysicalMaterial({ color: '#0c0c10', roughness: 0.6, sheen: 0.5, sheenColor: '#7c86a0' }), h = hand(skin, k); h.children[0].material = glove; h.children[0].scale.multiplyScalar(1.1); for (let i = 1; i < 9; i += 2) h.children[i].material = glove; bones['hand' + s].add(h);
      const strap = new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.039, 0.032, 24, 1, true), glove); strap.position.y = -0.006; bones['hand' + s].add(strap);
    }
    const cap = cyclingCap(face); cap.position.set(0, 0.052, -0.004); cap.rotation.x = -0.1; built.head.add(cap); extras.cap = cap;
    const shades = wayfarers(face); built.head.add(shades); extras.shades = shades;
  }
  root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return { kind, root, bones, eyes: built.eyes, look: c, ...extras };
}
