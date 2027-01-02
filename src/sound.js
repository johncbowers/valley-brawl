import { createScore } from './music.js';
export const score = createScore(typeof BUNDLED_MUSIC === 'undefined' ? {} : BUNDLED_MUSIC);

// Effects have their own compressor. The master gain controls both buses.
let ctx, out, master, noiseBuf, muted = false;
export function wake() {
  if (ctx) { ctx.resume(); return; }
  ctx = new AudioContext();
  out = ctx.createDynamicsCompressor();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  out.connect(master).connect(ctx.destination);
  score.attach(ctx,master);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
export function toggleMute() {
  muted = !muted;
  master?.gain.setTargetAtTime(muted ? 0 : 0.5,ctx.currentTime,0.01);
  return muted;
}
function env(vol, len, at = 0) { const g = ctx.createGain(), t = ctx.currentTime + at; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0005, t + len); g.connect(out); return g; }
function noise(vol, len, freq, type = 'bandpass', q = 1, to = freq) { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), t = ctx.currentTime; s.buffer = noiseBuf; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(to, t + len); s.connect(f).connect(env(vol, len)); s.start(t, Math.random() * 0.5, len); }
function tone(vol, len, from, to, type = 'sine', at = 0) { const o = ctx.createOscillator(), t = ctx.currentTime + at; o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + len); o.connect(env(vol, len, at)); o.start(t); o.stop(t + len); }
export function play(e) {
  if (!ctx || muted) return;
  switch (e.type) {
    case 'hit': { const p = Math.min(1, e.power / 18); noise(0.5 + p * 0.5, 0.08 + p * 0.12, 1800 - p * 900, 'lowpass', 1, 200); tone(0.5 + p * 0.6, 0.12 + p * 0.22, 190 - p * 60, 42); if (p > 0.7) noise(0.35, 0.4, 3000, 'highpass', 1, 700); break; }
    case 'swing': noise(0.16, 0.13, 700, 'bandpass', 1.4, 2200); break;
    case 'whip':
      noise(0.7, 0.065, 5300, 'highpass', 1.3, 1100);
      tone(0.32, 0.057, 780, 115, 'triangle');
      break;
    case 'dig': noise(0.42, 0.24, 650, 'lowpass', 1.3, 155); break;
    case 'throw':
      if(e.projectile==='egg') {noise(.13,.17,3600,'highpass',1.4,7400);tone(.14,.13,360,820);break;}
      if(e.projectile==='cursor') {noise(.31,.04,1200,'bandpass',1.2,2300);tone(.13,.12,1400,700);break;}
      if(e.projectile==='token') {tone(.13,.12,1020,1350,'square');tone(.1,.19,2010,1960,'sine',.065);break;}
      if(e.projectile==='gamepad') {tone(.16,.23,190,840,'triangle');tone(.15,.22,840,190,'triangle',.26);break;}
      if(e.projectile==='voxel') {tone(.12,.26,260,1670);tone(.09,.22,450,1950,'triangle',.05);break;}
      if(e.projectile==='laser') {tone(.13,.17,1570,85,'sawtooth');tone(.08,.19,2240,100);break;}
      if(e.projectile==='bot') {noise(.23,.32,230,'bandpass',1.8,810);tone(.09,.21,210,530,'triangle');break;}
      if (e.projectile === 'cardinal') {
        tone(0.10, 0.15, 1700, 3250);
        tone(0.09, 0.19, 3100, 1550, 'sine', 0.12);
        break;
      }
      if(e.projectile==='espresso') { noise(0.24,0.18,3300,'bandpass',1.8,540); tone(0.17,0.13,290,90); break; }
      if(e.projectile==='packing') { tone(0.16,0.4,315,1220,'sine'); tone(0.08,0.25,640,1900,'triangle',0.06); break; }
      if (e.chord) { for (const f of [110, 165, 220, 277]) { tone(0.2, 0.7, f, f * 0.99, 'sawtooth'); tone(0.12, 0.6, f * 1.005, f, 'square'); } break; } noise(0.2, 0.2, 1200, 'bandpass', 2, 3200); break;
    case 'jump': tone(0.1, 0.12, 210, 420, 'triangle'); break;
    case 'land': if (e.speed > 5) noise(0.16, 0.09, 420, 'lowpass', 1, 120); break;
    case 'block': tone(0.25, 0.12, 700, 420, 'triangle'); noise(0.2, 0.06, 2600); break;
    case 'shatter': noise(.37,.17,3600,'highpass',1,900); tone(.26,.19,1130,350,'triangle'); tone(.23,.15,168,67); break;
    case 'water': noise(0.22, 1.2, 750, 'lowpass', 1.3, 2400); break;
    case 'crossing': for(const f of [780,1560,2110]) tone(.085,.43,f,f*.997); break;
    case 'horn': for(const f of [146,185,220]) tone(.07,.78,f,f*.96,'triangle'); break;
    case 'warning': tone(0.2, 0.32, 520, 680, 'triangle'); tone(0.2, 0.32, 520, 680, 'triangle', 0.42); break;
    case 'chime': tone(0.1, 1.7, 220, 216); tone(0.06, 1.1, 550, 549); break;
    case 'inbox': tone(.10,.08,870,900);tone(.09,.18,1270,1270,'sine',.065);break;
    case 'basilica': for(const f of [220,441,648,932,1310]) tone(.12,1.7,f,f*.994); break;
    case 'bell': for (const f of [330, 660, 990, 1386]) tone(0.16, 1.8, f, f * 0.998); break;
    case 'break': noise(0.6, 0.5, 5000, 'highpass', 1, 1200); tone(0.4, 0.5, 900, 90, 'sawtooth'); break;
    case 'slam': noise(0.6, 0.22, 500, 'lowpass', 1, 80); tone(0.6, 0.28, 120, 38); break;
    case 'counter': tone(0.3, 0.5, 1320, 1310, 'sine'); tone(0.2, 0.5, 1980, 1970, 'sine'); break;
    case 'ledge': noise(0.14, 0.05, 900); break;
    case 'ko': noise(1, 0.9, 1400, 'lowpass', 1, 60); tone(0.9, 0.9, 170, 28); break;
    case 'count': tone(0.3, 0.16, 523, 520, 'triangle'); break;
    case 'go': for (const f of [523, 659, 784]) tone(0.22, 0.5, f, f * 0.995, 'triangle'); break;
    case 'win': [392, 523, 659, 784, 1047].forEach((f, i) => tone(0.25, i === 4 ? 0.9 : 0.22, f, f * 0.998, 'triangle', i * 0.13)); break;
    case 'click': tone(0.12, 0.06, 620, 500, 'triangle'); break;
  }
}
