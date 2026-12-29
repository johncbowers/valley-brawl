// Draws a match: fighters, props, hit effects and the camera.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { buildFighter, cyclingCap } from './body.js';
import { targetPose, applyPose, restPose, winPose } from './pose.js';
import { buildQuad } from './quad.js';
import { paint } from './textures.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export function createView(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#4a3f58', 34, 130);
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 400);

  // Soft light from a dusk-coloured room: warm low, blue high.
  const env = new THREE.Scene(), dome = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 d;void main(){vec3 c=mix(vec3(.75,.48,.36),vec3(.30,.38,.72),smoothstep(-.1,.7,d.y));c=mix(c,vec3(.24,.24,.3),smoothstep(0.,-.4,d.y));c+=vec3(5.,3.9,2.8)*smoothstep(.93,.99,dot(d,normalize(vec3(-.6,.5,.7))));gl_FragColor=vec4(c,1.);}' })); env.add(dome);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(env, 0.02).texture; scene.environmentIntensity = 0.75;
  const key = new THREE.DirectionalLight('#ffe2bd', 2.7); key.position.set(-6, 10, 9); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -11, right: 11, top: 9, bottom: -7, near: 1, far: 34 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.025; scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#a4bcff', 3.4); rim.position.set(5, 7, -9); scene.add(rim);
  const rim2 = new THREE.DirectionalLight('#c08bff', 1.6); rim2.position.set(-8, 4, -7); scene.add(rim2);
  const quad = buildQuad(); scene.add(quad.world);

  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target); composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.42, 0.55, 0.92); composer.addPass(bloom); composer.addPass(new OutputPass());
  function resize() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75)); renderer.setSize(w, h, false); composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  addEventListener('resize', resize); resize();

  // --- Props ---
  const std = (color, extra) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...extra });
  const paper = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.9, map: paint('essay', 128, 160, (g, w, h, r) => { g.fillStyle = '#f7f4ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#6b7080'; for (let y = 34; y < 148; y += 9) g.fillRect(12, y, 70 + r() * 34, 2.4); g.strokeStyle = '#c8202c'; g.lineWidth = 5; g.font = 'bold 34px Georgia'; g.fillStyle = '#c8202c'; g.fillText('A-', 84, 34); g.beginPath(); g.arc(100, 24, 22, 0, 7); g.stroke(); }) });
  function lectern() {
    const g = new THREE.Group(), wood = std('#6e4526', { roughness: 0.45, bumpMap: paint('grain', 128, 128, (c, w, h, r) => { c.fillStyle = '#888'; c.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { c.fillStyle = r() < 0.5 ? '#666' : '#aaa'; c.fillRect(r() * w, 0, 1 + r() * 2, h); } }, { color: false }), bumpScale: 1 });
    const add = (geo, m, x, y, z, rx = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.x = rx; o.castShadow = true; g.add(o); };
    add(new THREE.BoxGeometry(0.62, 0.86, 0.42), wood, 0, 0.6, 0); add(new THREE.BoxGeometry(0.72, 0.06, 0.52), wood, 0, 1.08, 0, -0.28); add(new THREE.BoxGeometry(0.68, 0.1, 0.5), wood, 0, 0.17, 0); add(new THREE.BoxGeometry(0.4, 0.5, 0.03), std('#7d1530'), 0, 0.64, 0.215); add(new THREE.TorusGeometry(0.11, 0.022, 8, 28), std('#d9a73a', { metalness: 0.8, roughness: 0.3 }), 0, 0.64, 0.235);
    for (const x of [-0.26, 0.26]) for (const z of [-0.18, 0.18]) { const w = new THREE.CylinderGeometry(0.06, 0.06, 0.04, 14); w.rotateZ(Math.PI / 2); add(w, std('#1a1a1d'), x, 0.06, z); }
    return g;
  }
  function wheel() {
    const g = new THREE.Group(), steel = std('#ccd2dc', { metalness: 0.9, roughness: 0.25 });
    g.add(new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.03, 10, 56), std('#111114')), new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.016, 8, 56), std('#c8303c', { metalness: 0.5, roughness: 0.3 })));
    const hub = new THREE.CylinderGeometry(0.045, 0.045, 0.12, 14); hub.rotateX(Math.PI / 2); g.add(new THREE.Mesh(hub, steel));
    for (let i = 0; i < 24; i++) { const s = new THREE.CylinderGeometry(0.0045, 0.0045, 0.56, 4); s.translate(0, 0.3, 0); s.rotateX((i % 2 ? 1 : -1) * 0.07); s.rotateZ(i / 24 * Math.PI * 2); g.add(new THREE.Mesh(s, steel)); }
    g.traverse(o => o.castShadow = true); return g;
  }
  function papers() { const g = new THREE.Group(); for (let i = 0; i < 14; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.36), paper); p.userData.k = i; g.add(p); } return g; }

  // --- Particles, rings, flashes ---
  const MAX = 700, bits = [], inst = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.95 }), MAX), o3 = new THREE.Object3D(), tint = new THREE.Color(); inst.frustumCulled = false; scene.add(inst);
  for (let i = 0; i < MAX; i++) inst.setColorAt(i, tint);
  const spray = (n, x, y, z, color, speed, size, life, { up = 0, dir = 0, g = 9, bright = 1 } = {}) => { for (let i = 0; i < n && bits.length < MAX; i++) { const a = Math.random() * Math.PI * 2, s = speed * (0.3 + Math.random()); bits.push({ x, y, z: z + (Math.random() - 0.5) * 0.4, vx: Math.cos(a) * s + dir * speed * 0.7, vy: Math.sin(a) * s + up, vz: (Math.random() - 0.5) * s * 0.7, g, size: size * (0.5 + Math.random()), life, t: 0, color: new THREE.Color(color).multiplyScalar(bright) }); } };
  const flashes = [], burst = paint('burst', 256, 256, (g, w, h, r) => { g.translate(128, 128); for (let i = 0; i < 22; i++) { g.rotate(Math.PI * 2 / 22 + r() * 0.1); const l = 60 + r() * 66, q = g.createLinearGradient(0, 0, l, 0); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(0, -9); g.lineTo(l, 0); g.lineTo(0, 9); g.fill(); } });
  const ringTex = paint('ring', 256, 256, g => { const q = g.createRadialGradient(128, 128, 84, 128, 128, 126); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(0.75, 'rgba(255,255,255,1)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); });
  const flash = (map, x, y, z, size, color, life, grow = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.position.set(x, y, z); s.material.rotation = Math.random() * 6; scene.add(s); flashes.push({ s, size, life, t: 0, grow }); };

  let actors = [], shotMeshes = new Map(), shake = 0, focus = { x: 0, y: 1.5, d: 13 }, time = 0;
  const cache = new Map();
  const model = (kind, look) => { const id = kind + look, pool = cache.get(id) || []; cache.set(id, pool); return pool.pop() || buildFighter(kind, look); };
  function clear() {
    for (const a of actors) { scene.remove(a.model.root, a.prop, a.shield, a.cloud); a.model.root.rotation.set(0, 0, 0); a.model.pose = null; a.model.root.visible = true; if (a.model.cap) a.model.cap.visible = true; cache.get(a.kind + a.look).push(a.model); }
    for (const m of shotMeshes.values()) scene.remove(m); shotMeshes.clear(); actors = [];
  }
  function setFighters(picks) {
    clear();
    actors = picks.map(({ kind, look }) => {
      const m = model(kind, look), a = { kind, look, model: m, yaw: null, lean: new THREE.Group() };
      a.prop = kind === 'john' ? new THREE.Group().add(lectern(), papers()) : new THREE.Group().add(wheel()); a.prop.visible = false;
      a.shield = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.MeshPhysicalMaterial({ color: m.look.tag, transparent: true, opacity: 0.28, roughness: 0.05, clearcoat: 1, emissive: m.look.tag, emissiveIntensity: 0.25, depthWrite: false })); a.shield.visible = false;
      a.cloud = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.55, 0.14, 6), new THREE.MeshPhysicalMaterial({ color: '#cfe4ff', transparent: true, opacity: 0.75, roughness: 0.1, clearcoat: 1 })); a.cloud.visible = false;
      scene.add(m.root, a.prop, a.shield, a.cloud); return a;
    });
  }

  function handle(events, m) {
    for (const e of events) {
      if (e.type === 'hit') {
        const big = Math.min(1.8, e.power / 11), warm = e.power > 14 ? '#ffb14a' : '#ffe6b0';
        flash(burst, e.x, e.y, 0.7, 1.1 + big * 1.5, warm, 0.16, 1.5); flash(ringTex, e.x, e.y, 0.6, 0.6 + big * 1.4, '#ffffff', 0.24, 2.6);
        spray(8 + big * 16, e.x, e.y, 0.4, warm, 4 + big * 5, 0.035, 0.45, { dir: e.dir, bright: 2.2 }); if (e.power > 9) spray(14, e.x, e.y - 0.4, 0.3, '#eaf2ff', 5, 0.05, 0.6, { up: 2 });
        shake = Math.max(shake, e.dmg > 8 ? 0.09 * big : 0.03);
      } else if (e.type === 'land' && e.speed > 5) spray(Math.min(16, e.speed), e.x, e.y + 0.05, 0.3, '#eaf2ff', 2, 0.045, 0.45, { up: 1.2 });
      else if (e.type === 'jump') { spray(7, e.x, e.y + 0.05, 0.2, '#eaf2ff', 1.8, 0.04, 0.4); if (!m.fighters[e.slot].floor && e.y > 0.1) flash(ringTex, e.x, e.y, 0, 0.9, '#a9c4ff', 0.25, 1.6); }
      else if (e.type === 'slam') { spray(34, e.x, 0.1 + e.y, 0.3, '#eaf2ff', 6, 0.06, 0.6, { up: 2 }); shake = 0.14; }
      else if (e.type === 'block') { flash(ringTex, e.x, e.y, 0.8, 1, '#9fc4ff', 0.2, 1.6); spray(8, e.x, e.y, 0.5, '#bcd4ff', 4, 0.03, 0.3, { bright: 1.8 }); }
      else if (e.type === 'break') { spray(50, e.x, e.y + 1, 0.4, '#cfe0ff', 7, 0.06, 0.8, { bright: 1.6 }); shake = 0.2; }
      else if (e.type === 'counter') { flash(burst, e.x, e.y + 1.62, 0.8, 1.6, '#ffffff', 0.3, 1.3); shake = 0.06; }
      else if (e.type === 'poof') spray(9, e.x, e.y + 0.1, 0.2, '#ffffff', 2, 0.04, 0.4);
      else if (e.type === 'ko') {
        const x = e.x, y = Math.max(-4, Math.min(9, e.y)), inX = -Math.sign(x) * (Math.abs(x) > 10 ? 1 : 0), col = actors[e.slot].model.look.tag;
        for (let i = 0; i < 5; i++) flash(burst, x + inX * i * 1.3, y + (e.y < -4 ? i * 1.3 : e.y > 9 ? -i * 1.2 : 0), 0.5, 5 - i * 0.6, i % 2 ? '#ffffff' : col, 0.5 + i * 0.05, 1.7);
        spray(110, x, y, 0.4, '#f2f7ff', 13, 0.11, 1.1, { up: e.y < -4 ? 9 : 0, bright: 1.4 }); spray(40, x, y, 0.4, col, 11, 0.09, 1, { bright: 2 }); shake = 0.45;
      }
    }
  }

  function drawActor(a, f, dt) {
    const m = a.model, root = m.root; root.visible = f.state !== 'gone'; a.shield.visible = f.state === 'shield'; a.cloud.visible = f.state === 'respawn'; a.prop.visible = false;
    if (!root.visible) return;
    const p = targetPose(f, time); if (!f.hitstop) applyPose(m, p.pose, p.speed, dt);
    const quake = f.hitstop && f.state === 'stun' ? Math.sin(time * 130) * 0.05 : 0, yaw = f.face * (f.state === 'ledge' ? 1.45 : 1.02);
    a.yaw = a.yaw === null ? yaw : a.yaw + (yaw - a.yaw) * (1 - Math.exp(-22 * dt));
    // Tumbles turn around the waist, not the feet.
    root.rotation.set(0, a.yaw + p.spin * f.face, 0); const roll = -p.tilt * f.face, mid = 0.95;
    root.position.set(f.x + quake + Math.sin(roll) * mid, f.y + mid - Math.cos(roll) * mid, 0); root.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), roll));
    const blink = f.invuln > 0 && f.state !== 'ledge' && Math.floor(time * 18) % 3 === 0; root.visible = !blink;
    if (m.cap) m.cap.visible = !a.capOut;
    m.eyes.scale.y = Math.sin(time * 0.9 + f.slot * 2.1) > 0.995 ? 0.2 : 1;
    if (a.shield.visible) { const k = 0.55 + f.shield / 100 * 0.6; a.shield.position.set(f.x, f.y + 0.95, 0); a.shield.scale.set(k * 0.92, k, k * 0.92); }
    if (a.cloud.visible) { a.cloud.position.set(f.x, f.y - 0.08, 0); a.cloud.rotation.y = time; }
    const mv = f.move;
    if (mv && mv.prop && f.t > mv.startup - 5 && f.t < mv.startup + mv.active + 8) {
      a.prop.visible = true; const prop = a.prop;
      if (mv.prop === 'lectern' || mv.prop === 'papers') { prop.children[0].visible = mv.prop === 'lectern'; prop.children[1].visible = mv.prop === 'papers'; }
      if (mv.prop === 'lectern') { prop.position.set(f.x + f.face * 0.72, f.y, 0); prop.rotation.set(0, f.face * 0.9, 0); }
      if (mv.prop === 'papers') { prop.position.set(f.x, f.y, 0); prop.rotation.set(0, 0, 0); for (const s of prop.children[1].children) { const k = s.userData.k, b = time * 13 + k * 1.7; s.position.set(Math.cos(b) * (0.5 + k % 4 * 0.12), (k * 0.17 + time * 4) % 2.1 - 0.2, Math.sin(b) * 0.7); s.rotation.set(b, k, b * 0.7); } }
      if (mv.prop === 'wheel') { const up = f.moveId === 'uspecial'; prop.position.set(f.x + (up ? 0 : f.face * 0.3), f.y + (up ? 0.75 : 0.62), up ? 0.35 : 0.25); prop.rotation.set(0, 0, -f.face * time * 26); prop.scale.setScalar(up ? 1.15 : 1); }
    }
  }

  function drawShots(m, dt) {
    const live = new Set(m.shots);
    for (const [s, mesh] of shotMeshes) if (!live.has(s)) { scene.remove(mesh); shotMeshes.delete(s); }
    for (const a of actors) a.capOut = false;
    for (const s of m.shots) {
      let mesh = shotMeshes.get(s);
      if (!mesh) {
        if (s.type === 'cap') { mesh = cyclingCap({ width: 0.0775, height: 0.114, depth: 0.098 }); mesh.scale.setScalar(1.9); }
        else { mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.26, 14), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#8a94a8', roughness: 1 })); mesh.castShadow = true; }
        scene.add(mesh); shotMeshes.set(s, mesh);
      }
      mesh.position.set(s.x, s.y, 0.1);
      if (s.type === 'cap') { actors[s.owner].capOut = true; mesh.rotation.y += dt * 22; mesh.rotation.x = 0.25; } else { mesh.rotation.z -= dt * 16 * s.dir; if (s.t % 3 === 0) spray(1, s.x, s.y, 0, '#ffffff', 0.4, 0.03, 0.4, { g: 1 }); }
    }
  }

  function effects(dt) {
    for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.t += dt; if (b.t > b.life) { bits.splice(i, 1); continue; } b.vy -= b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.vx *= 0.97; }
    inst.count = bits.length; bits.forEach((b, i) => { o3.position.set(b.x, b.y, b.z); o3.rotation.set(b.t * 9, i, 0); o3.scale.setScalar(b.size * (1 - b.t / b.life)); o3.updateMatrix(); inst.setMatrixAt(i, o3.matrix); inst.setColorAt(i, b.color); }); inst.instanceMatrix.needsUpdate = true; inst.instanceColor.needsUpdate = true;
    for (let i = flashes.length - 1; i >= 0; i--) { const f = flashes[i]; f.t += dt; const k = f.t / f.life; if (k >= 1) { scene.remove(f.s); f.s.material.dispose(); flashes.splice(i, 1); continue; } f.s.scale.setScalar(f.size * (1 + (f.grow - 1) * Math.sqrt(k))); f.s.material.opacity = 1 - k * k; }
  }

  function aim(m, dt) {
    const live = m.fighters.filter(f => f.state !== 'gone'); let x0 = -2.6, x1 = 2.6, y0 = 0, y1 = 2;
    if (live.length) { const xs = live.map(f => f.x), ys = live.map(f => f.y); x0 = Math.min(...xs) - 1.8; x1 = Math.max(...xs) + 1.8; y0 = Math.max(-4.5, Math.min(...ys) - 0.7); y1 = Math.min(9, Math.max(...ys) + 2.5); }
    const half = Math.tan(camera.fov * Math.PI / 360), d = Math.min(21, Math.max(9.2, (y1 - y0 + 1.4) / 2 / half, (x1 - x0) / 2 / half / camera.aspect)), k = 1 - Math.exp(-4.5 * dt);
    focus.x += ((x0 + x1) / 2 * 0.86 - focus.x) * k; focus.y += ((y0 + y1) / 2 - 0.15 - focus.y) * k; focus.d += (d - focus.d) * k;
    shake *= Math.exp(-9 * dt); const s = shake;
    camera.position.set(focus.x * 0.94 + (Math.random() - 0.5) * s, focus.y + 0.9 + (Math.random() - 0.5) * s, focus.d); camera.lookAt(focus.x, focus.y, 0);
  }

  function winner(m, dt, t) {
    const a = actors[m.winner]; if (!a) return;
    actors.forEach((b, i) => { b.model.root.visible = i === m.winner; b.shield.visible = b.prop.visible = b.cloud.visible = false; b.capOut = false; if (b.model.cap) b.model.cap.visible = true; });
    applyPose(a.model, winPose(a.kind), 9, dt); a.model.root.position.set(0, 0, 0); a.model.root.rotation.set(0, 0.12, 0);
    const k = 1 - Math.pow(1 - Math.min(1, t / 1.4), 3); camera.position.set(1.7 - k * 0.6, 1.05 + k * 0.35, 6.2 - k * 1.7); camera.lookAt(0.62, 1.12, 0);
    focus = { x: 0, y: 1.5, d: 13 };
  }

  function menu(dt, t) {
    const n = actors.length;
    actors.forEach((a, i) => { const x = (i - (n - 1) / 2) * 1.35; a.model.root.visible = true; a.model.root.position.set(x, 0, 0.2); a.model.root.rotation.set(0, -x * 0.12, 0); applyPose(a.model, restPose(a.kind, t, i), 8, dt); a.shield.visible = a.prop.visible = a.cloud.visible = false; a.model.eyes.scale.y = Math.sin(t * 0.9 + i * 2.1) > 0.995 ? 0.2 : 1; });
    camera.position.set(Math.sin(t * 0.15) * 0.4, 1.35, 7.4); camera.lookAt(0, 0.88, 0); focus = { x: 0, y: 1.6, d: 15 };
  }

  // Head-and-shoulders pictures for the menu and the score cards.
  function portrait(kind, look) {
    const size = 256, m = model(kind, look), s = new THREE.Scene(); s.environment = scene.environment; s.environmentIntensity = 0.75;
    const k = new THREE.DirectionalLight('#ffe2bd', 2.8), r = new THREE.DirectionalLight('#a4bcff', 4); k.position.set(-2, 2.5, 4); r.position.set(3, 2, -3); s.add(k, r, m.root);
    applyPose(m, restPose(kind, 0), 1e6, 1); m.root.rotation.y = 0.32; m.root.position.set(0, 0, 0); m.root.visible = true;
    const c = new THREE.PerspectiveCamera(20, 1, 0.1, 20); c.position.set(0, 1.72, 2.25); c.lookAt(0, 1.64, 0);
    const rt = new THREE.WebGLRenderTarget(size, size, { samples: 4, colorSpace: THREE.SRGBColorSpace }), clearColor = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha();
    renderer.setClearColor(0, 0); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(s, c);
    const px = new Uint8Array(size * size * 4); renderer.readRenderTargetPixels(rt, 0, 0, size, size, px); renderer.setRenderTarget(null); renderer.setClearColor(clearColor, alpha); rt.dispose();
    const cv = document.createElement('canvas'); cv.width = cv.height = size; const g = cv.getContext('2d'), im = g.createImageData(size, size);
    // Render targets hold linear light; convert to screen values with a gentle shoulder.
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const a = ((size - 1 - y) * size + x) * 4, b = (y * size + x) * 4; for (let i = 0; i < 3; i++) { const v = px[a + i] / 255; im.data[b + i] = 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055); } im.data[b + 3] = px[a + 3]; }
    g.putImageData(im, 0, 0); s.remove(m.root); m.root.rotation.y = 0; m.pose = null; cache.get(kind + look).push(m); return cv.toDataURL();
  }

  // Where a fighter's name tag goes on screen.
  const project = (x, y) => { const p = V(x, y, 0).project(camera); return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight]; };
  const draw = dt => { time += dt; quad.tick(time, dt); effects(dt); composer.render(); };
  return { setFighters, handle, portrait, project, camera, renderer, scene,
    match(m, dt) { drawShots(m, dt); m.fighters.forEach((f, i) => drawActor(actors[i], f, dt)); aim(m, dt); draw(dt); },
    menu(dt, t) { menu(dt, t); draw(dt); }, win(m, dt, t) { winner(m, dt, t); draw(dt); }, redraw() { draw(0); } };
}
