// Cloth, stone and leather painted onto canvases at load time.
import * as THREE from 'three';

const cache = new Map();
export function rng(seed) { return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; }; }

export function paint(key, w, h, draw, { repeat = [1, 1], color = true } = {}) {
  const id = key + repeat;
  if (cache.has(id)) return cache.get(id);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h, rng(key.length * 7919 + 17));
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = 8;
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  cache.set(id, t);
  return t;
}

const shade = (hex, k) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();

// Herringbone: slanted threads that flip direction every column, with coloured flecks.
export function tweed(base, dark, bump = false) {
  return (g, w, h, r) => {
    g.fillStyle = bump ? '#808080' : base; g.fillRect(0, 0, w, h);
    const col = w / 8;
    for (let c = 0; c < 8; c++) for (let y = -col; y < h + col; y += 6) {
      g.strokeStyle = bump ? '#d8d8d8' : (r() < 0.5 ? dark : shade(dark, 1.25)); g.lineWidth = 2.6;
      g.beginPath(); g.moveTo(c * col, y + (c % 2 ? col : 0)); g.lineTo((c + 1) * col, y + (c % 2 ? 0 : col)); g.stroke();
    }
    if (!bump) for (let i = 0; i < w * h / 90; i++) {
      g.fillStyle = ['#c9a678', '#5d4127', '#8c3f35', '#6d7355', '#e0c79c'][r() * 5 | 0]; g.globalAlpha = 0.5;
      g.fillRect(r() * w, r() * h, 2, 1.5);
    }
    g.globalAlpha = 1;
  };
}
export function knit(base, bump = false) {
  return (g, w, h) => {
    g.fillStyle = bump ? '#505050' : shade(base, 0.72); g.fillRect(0, 0, w, h);
    g.lineCap = 'round'; g.lineWidth = 4.4; g.strokeStyle = bump ? '#f0f0f0' : base;
    for (let y = 0; y <= h; y += 8) for (let x = 0; x < w; x += 16) {
      g.beginPath(); g.moveTo(x + 2, y - 3); g.lineTo(x + 7, y + 4); g.moveTo(x + 14, y - 3); g.lineTo(x + 9, y + 4); g.stroke();
    }
  };
}
export function twill(base, bump = false) {
  return (g, w, h, r) => {
    g.fillStyle = bump ? '#808080' : base; g.fillRect(0, 0, w, h);
    g.lineWidth = 1.2; g.strokeStyle = bump ? '#c8c8c8' : shade(base, 1.35); g.globalAlpha = bump ? 1 : 0.4;
    for (let i = -h; i < w; i += 4) { g.beginPath(); g.moveTo(i, h); g.lineTo(i + h, 0); g.stroke(); }
    g.globalAlpha = 0.035;
    for (let i = 0; i < 900; i++) { g.fillStyle = r() < 0.5 ? '#000' : '#fff'; g.fillRect(r() * w, r() * h, 3, 3); }
    g.globalAlpha = 1;
  };
}
export function cloth(name, kind, args, repeat, extra = {}) {
  const map = paint(name + args.join(), 256, 256, kind(...args), { repeat });
  const bumpMap = paint(name + 'bump', 256, 256, kind(...args, true), { repeat, color: false });
  return new THREE.MeshPhysicalMaterial({ map, bumpMap, bumpScale: 1.2, roughness: 0.92, sheen: 0.35, sheenRoughness: 0.7, side: THREE.DoubleSide, ...extra });
}

export function masonry(base, mortar, rows = 8, bump = false, stones = 5) {
  return (g, w, h, r) => {
    g.fillStyle = bump ? '#303030' : mortar; g.fillRect(0, 0, w, h);
    const rh = h / rows;
    for (let y = 0; y < rows; y++) {
      let x = -r() * w / stones; const first = x;
      while (x < w) {
        const len = w / stones * (0.6 + r() * 0.9), k = 0.78 + r() * 0.42;
        g.fillStyle = bump ? shade('#ffffff', 0.55 + r() * 0.35) : shade(base, k);
        g.beginPath(); g.roundRect(x + 2, y * rh + 2, len - 4, rh - 4, 5); g.fill();
        if (!bump) for (let i = 0; i < 26; i++) {
          g.fillStyle = r() < 0.5 ? 'rgba(20,24,36,.10)' : 'rgba(255,250,235,.08)';
          g.fillRect(x + 3 + r() * (len - 14), y * rh + 3 + r() * (rh - 10), 4 + r() * 10, 2 + r() * 3);
        }
        x += len;
      }
      void first;
    }
  };
}
export function noise(a, b, count = 5000, size = 4) {
  return (g, w, h, r) => {
    g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b;
    for (let i = 0; i < count; i++) { g.globalAlpha = r() * 0.25; const s = r() * size + 1; g.beginPath(); g.arc(r() * w, r() * h, s, 0, 7); g.fill(); }
    g.globalAlpha = 1;
  };
}
