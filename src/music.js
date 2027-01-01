// The shuffle is local to the score. It never consumes the simulation's RNG.
export const titles = {
  rivals: 'Rivals', switchback: 'Switchback', afterglow: 'Afterglow', bach: 'Bach BWV 847',
};

export function createRotation() {
  let thomasMatches = 0, last;
  return (picks, arena) => {
    if (picks.some(p => p.kind === 'thomas') && thomasMatches++ % 3 === 0)
      return last = 'bach';
    const city = ['court', 'oldtown', 'castle', 'king', 'market', 'dome', 'luray'].includes(arena);
    let next = city ? 'afterglow' : 'switchback';
    if (last === next) next = city ? 'switchback' : 'afterglow';
    return last = next;
  };
}

const levels = ['on','low','off'];
const volume = [0.64,0.28,0];
const preference = 'valley-brawlers-music';

function unpack(base64) {
  if (Uint8Array.fromBase64) return Uint8Array.fromBase64(base64);
  const binary = atob(base64), bytes = new Uint8Array(binary.length);
  for (let i=0; i<bytes.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export function createScore(tracks) {
  let ctx, bus, song, voice, offset = 0, level = 0;
  let paused = false, hidden = false, countdown = false;
  // Browsers can deny storage for an offline file.
  try { level = Math.max(0,levels.indexOf(localStorage.getItem(preference))); } catch {}

  function mix() {
    if (bus) bus.gain.setTargetAtTime(volume[level],ctx.currentTime,0.02);
  }
  function stop(seconds) {
    if (!voice) return;
    const {source, gain, start} = voice;
    const t = ctx.currentTime;
    offset = (t-start) % source.buffer.duration;
    gain.gain.setTargetAtTime(0,t,seconds/5);
    source.stop(t+seconds);
    voice = null;
  }
  function update() {
    if (!ctx || !song || paused || hidden || !volume[level]) {
      stop(0.06);
      return;
    }
    if (!song.buffer) {
      if (song.loading) return;
      // Decode the next track during the countdown. A slow decode can finish
      // after a quit or rematch, so only the current song may start a voice.
      const request = song;
      request.loading = true;
      const bytes = unpack(tracks[song.key]);
      ctx.decodeAudioData(bytes.buffer).then(buffer => {
        if (request !== song) return;
        request.buffer = buffer;
        update();
      }).catch(() => {
        if (request === song) console.warn('Could not decode music:', request.key);
      });
      return;
    }
    if (countdown || voice) return;
    const source = ctx.createBufferSource(), gain = ctx.createGain();
    source.buffer = song.buffer;
    source.loop = true;
    source.connect(gain).connect(bus);
    const now = ctx.currentTime;
    gain.gain.value = 0;
    gain.gain.setTargetAtTime(song.key === 'rivals' ? 0.8 : 1, now, 0.012);
    source.start(now,offset);
    voice = {source, gain, start:now-offset};
  }

  return {
    attach(context, output) {
      ctx = context;
      bus = ctx.createGain();
      bus.gain.value = volume[level];
      bus.connect(output);
      update();
    },
    select(key, waitForGo = false) {
      stop(0.18);
      offset = 0;
      paused = false;
      countdown = waitForGo;
      song = tracks[key] ? {key} : null;
      update();
    },
    go() { countdown = false; update(); },
    pause(value) { paused = value; update(); },
    hide(value) { hidden = value; update(); },
    cycle() {
      level = (level+1) % levels.length;
      try { localStorage.setItem(preference,levels[level]); } catch {}
      mix();
      update();
    },
    get key() { return song?.key; },
    get level() { return levels[level]; },
    get title() { return titles[song?.key] || ''; },
  };
}
