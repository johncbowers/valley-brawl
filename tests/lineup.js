// A plain studio for checking models: node tests/lineup.mjs
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildFighter } from '../src/body.js';
import { applyPose, restPose } from '../src/pose.js';
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); renderer.setSize(innerWidth, innerHeight); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; document.body.append(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#5d6470'); scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.45;
const key = new THREE.DirectionalLight('#fff0dc', 2.6); key.position.set(-2, 4, 4); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.camera.left = key.shadow.camera.bottom = -3; key.shadow.camera.right = key.shadow.camera.top = 3; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.01; scene.add(key);
const rim = new THREE.DirectionalLight('#a9c4ff', 3); rim.position.set(3, 3, -4); scene.add(rim);
const models = ['john', 'thomas'].map((k, i) => { const m = buildFighter(k); m.root.position.x = i ? 0.55 : -0.55; scene.add(m.root); return m; });
const cam = new THREE.PerspectiveCamera(28, innerWidth / innerHeight, 0.05, 50);
window.shot = (x, y, z, tx, ty, yaw = 0, fn = null, noCap = false) => { models.forEach(m => { m.root.rotation.y = yaw; applyPose(m, fn ? fn(m.kind) : restPose(m.kind, 0), 1e6, 1); if (m.cap) m.cap.visible = m.shades.visible = !noCap; }); cam.position.set(x, y, z); cam.lookAt(tx, ty, 0); renderer.render(scene, cam); };
window.ready = true;
