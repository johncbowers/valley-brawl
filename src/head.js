// Heads are sculpted: a sphere pushed into shape by a few soft bumps, then hair and beards made of real strands.
import * as THREE from 'three';
import { rng } from './textures.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const bell = (d, s) => Math.exp(-(d * d) / (2 * s * s));
const ramp = (v, a, b) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// Direction from the head's centre -> point on the skin, in metres.
export function skinPoint(n, p, out = V()) {
  let x = n.x * p.width, y = n.y * p.height, z = n.z * p.depth;
  const front = Math.max(0, n.z), low = Math.max(0, -n.y);
  x *= 1 - (1 - p.jaw) * ramp(low, 0.25, 0.95);
  if (n.z < 0) z *= 1 - 0.32 * ramp(low, 0.2, 0.8);
  z += 0.02 * ramp(low, 0.35, 0.9) * ramp(front, 0, 0.6);
  z -= 0.008 * front ** 6;
  if (n.z > 0.1) {
    const f = ramp(n.z, 0.1, 0.45), ax = Math.abs(x);
    z += f * 0.006 * bell(y - 0.027, 0.008) * bell(ax - 0.026, 0.022);
    z -= f * 0.0125 * bell(y - 0.008, 0.0105) * bell(ax - 0.031, 0.014);
    const nose = ramp(y, -0.031, -0.021) * ramp(-y, -0.03, 0.014), tip = ramp(-y, -0.006, 0.018);
    z += f * nose * (0.009 + 0.021 * tip) * p.nose * bell(x, 0.0058 + 0.0044 * tip);
    z += f * 0.006 * bell(y + 0.02, 0.0055) * bell(ax - 0.0115, 0.0045);
    z += f * 0.006 * bell(y + 0.016, 0.014) * bell(ax - 0.042, 0.014);
    const smile = p.smile * 7 * x * x;
    z += f * 0.0045 * bell(y + 0.041 - smile, 0.0035) * ramp(0.027 - ax, 0, 0.012);
    z += f * 0.0055 * bell(y + 0.0535 - smile * 1.2, 0.0045) * ramp(0.025 - ax, 0, 0.012);
    z -= f * 0.003 * bell(y + 0.047 - smile, 0.002) * ramp(0.028 - ax, 0, 0.01);
    z += f * 0.008 * bell(y + 0.09, 0.015) * bell(x, 0.018);
  }
  return out.set(x, y, z);
}
// Point on the face at a given x and y.
export function facePoint(x, y, p) {
  const n = V(), q = V(); let gx = x, gy = y;
  for (let i = 0; i < 5; i++) {
    const a = gx / p.width, b = gy / p.height;
    n.set(a, b, Math.sqrt(Math.max(0.0004, 1 - a * a - b * b))); skinPoint(n, p, q);
    gx += x - q.x; gy += y - q.y;
  }
  return q;
}
function skinNormal(n, p) {
  const t = Math.abs(n.y) < 0.95 ? V(0, 1, 0) : V(1, 0, 0), u = V().crossVectors(t, n).normalize(), v = V().crossVectors(n, u);
  const e = 0.03, at = (d, k) => skinPoint(n.clone().addScaledVector(d, k).normalize(), p);
  return at(u, e).sub(at(u, -e)).cross(at(v, e).sub(at(v, -e))).normalize();
}

// mask(n, point) -> null, or {len, comb, lift, color, width}
export function strands(p, count, seed, mask, material, tries = 14) {
  const r = rng(seed), pos = [], nor = [], col = [], idx = [], n = V(), q = V(), c = new THREE.Color();
  let made = 0;
  for (let n0 = 0; made < count && n0 < count * tries; n0++) {
    const z = r() * 2 - 1, a = r() * Math.PI * 2, s = Math.sqrt(1 - z * z);
    n.set(s * Math.cos(a), z, s * Math.sin(a)); skinPoint(n, p, q);
    const h = mask(n, q, r); if (!h) continue;
    made++;
    const normal = skinNormal(n, p), comb = h.comb.clone().addScaledVector(normal, -h.comb.dot(normal)).normalize();
    comb.x += (r() - 0.5) * 0.35; comb.y += (r() - 0.5) * 0.2; comb.z += (r() - 0.5) * 0.35;
    const wide = V().crossVectors(comb, normal).normalize(), w = (h.width || 0.0017) * (0.7 + r() * 0.6);
    const base = pos.length / 3, steps = 4, len = h.len * (0.75 + r() * 0.5);
    c.set(h.color).multiplyScalar(0.75 + r() * 0.5);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, up = h.lift * len * (t - 0.42 * t * t) * 1.3;
      const at = q.clone().addScaledVector(comb, len * t);
      if (h.hug) { // Follow the curve of the skull instead of flying off it.
        const d = V(at.x / p.width, at.y / p.height, at.z / p.depth).normalize(), skin = skinPoint(d, p);
        at.copy(skin).addScaledVector(d, h.lift * len * Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.62) + 0.001);
      } else at.addScaledVector(normal, up - 0.0012);
      const half = w * (1 - t * 0.85);
      for (const side of [-1, 1]) {
        const e = at.clone().addScaledVector(wide, half * side); pos.push(e.x, e.y, e.z);
        const nn = normal.clone().addScaledVector(wide, side * 0.7).addScaledVector(comb, 0.25).normalize(); nor.push(nn.x, nn.y, nn.z);
        const dark = 0.55 + 0.45 * t; col.push(c.r * dark, c.g * dark, c.b * dark);
      }
      if (i < steps) { const k = base + i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  const mesh = new THREE.Mesh(g, material || new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide }));
  mesh.castShadow = true;
  return mesh;
}

const mix = (r, a, b, k) => r() < k ? b : a;

export function hairMask(p) {
  return (n, q, r) => {
    const side = Math.abs(q.x), grey = p.greyHair || 0;
    const line = q.z > 0.02 ? p.hairline - 0.022 * ramp(side, 0.03, 0.062) : q.z > -0.02 ? 0.012 : -0.052 + 0.02 * ramp(q.z, -0.09, -0.02);
    if (q.y < line + (r() - 0.5) * 0.006) return null;
    const top = ramp(q.y, 0.045, 0.085) * ramp(0.075 - side, 0, 0.03), fore = ramp(q.z, -0.05, 0.07);
    if (p.crop) return { len: 0.007, comb: V(0, -0.2, -1), lift: 0.35, hug: true, color: p.hair, width: 0.0019 };
    if (top > 0.25) return {
      len: 0.04 + 0.022 * fore, comb: V(p.part * 0.4, 0.5 * fore, -1), lift: 0.2 + 0.3 * fore + r() * 0.12, hug: true,
      color: mix(r, p.hair, p.hairLight, 0.35), width: 0.002,
    };
    return { len: 0.013, comb: V(0, -0.8, -0.8), lift: 0.22, hug: true, color: mix(r, p.hair, '#7d756f', grey * ramp(0.075 - q.y, 0, 0.05)), width: 0.0015 };
  };
}
export function beardMask(p) {
  return (n, q, r) => {
    if (q.z < 0.0 || q.y < -p.height * 0.99) return null;
    const ax = Math.abs(q.x), smile = p.smile * 7 * q.x * q.x;
    // Edge runs from in front of the ear, down the cheek, to the corner of the mouth.
    const edge = q.z < 0.035 ? 0.012 : -0.024 - 0.012 * bell(ax - 0.036, 0.013);
    const lip = ax < 0.036 && q.y < -0.0275 && q.y > -0.0385 + smile;
    if (!lip && q.y > edge) return null;
    if ((q.x / 0.027) ** 2 + ((q.y + 0.0485 - smile) / 0.0115) ** 2 < 1) return null;
    if (ax < 0.011 && q.y > -0.03) return null;
    const chin = ramp(-q.y, 0.05, 0.09) * ramp(0.05 - ax, 0, 0.03);
    return {
      len: p.beard * (lip ? 0.62 : 0.65 + chin * p.chinBeard), comb: lip ? V(Math.sign(q.x) * 1.1, -0.8, 0) : V(q.x * 3, -1, 0.15),
      lift: lip ? 0.35 : 0.6, width: 0.0017,
      color: mix(r, p.beardColor, '#8b827b', (p.greyBeard || 0) * (lip ? 0.15 : 0.35 + chin * 0.65)),
    };
  };
}

export function buildHead(p) {
  const head = new THREE.Group(), n = V(), q = V(), c = new THREE.Color();
  const geo = new THREE.SphereGeometry(1, 150, 120), pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
  const skin = new THREE.Color(p.skin), flush = new THREE.Color('#c9563e'), lips = new THREE.Color('#a9574c'), under = new THREE.Color(p.beardColor), scalp = new THREE.Color(p.hair);
  const still = rng(5), hair = hairMask(p), beard = beardMask(p), mid = () => 0.5;
  for (let i = 0; i < pos.count; i++) {
    n.fromBufferAttribute(pos, i).normalize(); skinPoint(n, p, q); pos.setXYZ(i, q.x, q.y, q.z);
    c.copy(skin);
    if (q.z > 0) {
      const ax = Math.abs(q.x), smile = p.smile * 7 * q.x * q.x;
      c.lerp(flush, 0.2 * bell(ax - 0.042, 0.014) * bell(q.y + 0.014, 0.014) + 0.2 * bell(q.x, 0.012) * bell(q.y + 0.016, 0.008));
      c.multiplyScalar(1 - 0.22 * bell(ax - 0.03, 0.015) * bell(q.y - 0.013, 0.008));
      const onLip = ramp(0.027 - ax, 0, 0.006) * (bell(q.y + 0.041 - smile, 0.0028) + bell(q.y + 0.0535 - smile * 1.2, 0.0036));
      c.lerp(lips, Math.min(0.75, onLip));
    }
    c.multiplyScalar(0.98 + still() * 0.04);
    if (hair(n, q, mid)) c.lerp(scalp, 0.92);
    if (p.beard && beard(n, q, mid)) c.lerp(under, 0.8);
    c.toArray(col, i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
  const skinMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.58, sheen: 0.3, sheenColor: '#ff9d7a', sheenRoughness: 0.5 });
  const plain = new THREE.MeshPhysicalMaterial({ color: p.skin, roughness: 0.6, sheen: 0.3, sheenColor: '#ff9d7a' });
  head.add(new THREE.Mesh(geo, skinMat));

  const eyes = new THREE.Group(); head.add(eyes);
  const white = new THREE.MeshPhysicalMaterial({ color: '#e9e3dc', roughness: 0.18, clearcoat: 1 });
  const iris = new THREE.MeshPhysicalMaterial({ color: p.eye, roughness: 0.2, clearcoat: 1 }), black = new THREE.MeshPhysicalMaterial({ color: '#050404', roughness: 0.1, clearcoat: 1 });
  const cap = (r, a, m) => { const g = new THREE.SphereGeometry(r, 24, 10, 0, 7, 0, a); g.rotateX(Math.PI / 2); return new THREE.Mesh(g, m); };
  for (const s of [-1, 1]) {
    const at = facePoint(s * 0.0305, 0.0075, p), eye = new THREE.Group(); eye.position.set(at.x, at.y, at.z - 0.0062);
    eye.add(new THREE.Mesh(new THREE.SphereGeometry(0.0125, 24, 18), white), cap(0.0127, 0.52, iris), cap(0.0129, 0.24, black));
    const lid = (top, tilt) => { const g = new THREE.SphereGeometry(0.0139, 24, 12, 0, 7, 0, top); g.rotateX(tilt); return new THREE.Mesh(g, plain); };
    const upper = lid(1.1, 0), lower = lid(1.04, Math.PI); upper.rotation.x = -0.02; eye.add(upper, lower); eyes.add(eye);
    const lash = new THREE.Mesh(new THREE.TorusGeometry(0.0125, 0.0009, 6, 24, Math.PI), new THREE.MeshStandardMaterial({ color: '#1a100c' }));
    lash.rotation.set(Math.PI / 2, 0, 0); lash.position.y = 0.0065; eye.add(lash);
    const ear = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 16), plain); ear.scale.set(0.009, 0.027, 0.016); ear.position.set(s * p.width * 0.99, -0.004, -0.008); ear.rotation.set(-0.15, s * 0.45, s * -0.12);
    const bowl = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.0032, 8, 20, 5), plain); bowl.scale.set(0.8, 1.4, 1); bowl.rotation.y = s * 1.25; bowl.position.copy(ear.position).add(V(s * 0.005, 0.002, 0.002));
    head.add(ear, bowl);
  }
  if (p.teeth) {
    const pts = [], ix = [], N = 24;
    for (let i = 0; i <= N; i++) for (let j = 0; j <= 4; j++) {
      const x = (i / N * 2 - 1) * 0.0235, open = 1 - (x / 0.024) ** 2, smile = p.smile * 7 * x * x, y = -0.0428 + smile - j / 4 * 0.0098 * open, f = facePoint(x, y, p);
      pts.push(x, y, f.z + 0.0012);
      if (i < N && j < 4) { const k = i * 5 + j; ix.push(k, k + 1, k + 5, k + 1, k + 6, k + 5); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.setIndex(ix); g.computeVertexNormals();
    head.add(new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: '#efe6d8', roughness: 0.25, clearcoat: 0.6, side: THREE.DoubleSide })));
  }
  if (p.beard) head.add(strands(p, 5200, 11, beard));
  const top = strands(p, p.crop ? 7000 : 8000, 23, hair); head.add(top);
  head.add(strands(p, 620, 31, (n, q) => {
    if (q.z < 0.03) return null;
    const ax = Math.abs(q.x), y = 0.0285 + 0.004 * bell(ax - 0.036, 0.012) - 0.0035 * ramp(ax, 0.042, 0.054);
    return ax > 0.012 && ax < 0.054 && Math.abs(q.y - y) < 0.0036 * (1 - ramp(ax, 0.036, 0.056) * 0.6) ? { len: 0.0085, comb: V(Math.sign(q.x), 0.25 - ax * 8, 0), lift: 0.25, color: p.brow, width: 0.0011 } : null;
  }, undefined, 400));
  return { head, eyes, hair: top, skin: plain };
}
