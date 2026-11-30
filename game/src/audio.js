// All sound is synthesized with WebAudio: no audio files, nothing fetched. Short blips and
// bursts for chops, pickups, crafting, hits and shrieks; filtered noise for the rain; and a
// slow, quiet pad with a wandering plucked note for the island's ambient music.

/** Make the sound engine. It stays silent until the first user gesture wakes it. */
export function createAudio() {
  let context = null;
  let master = null;
  let rainGain = null;
  let musicTimer = null;
  let musicOn = false;

  function ensure() {
    if (context) {
      if (context.state === 'suspended') void context.resume();
      return true;
    }
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.5;
      master.connect(context.destination);
      startRainLoop();
      startMusic();
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, seconds, type, volume, slideTo) {
    if (!context) return;
    const now = context.currentTime;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + seconds);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + seconds + 0.05);
  }

  function noise(seconds, volume, filterFreq, type = 'lowpass') {
    if (!context) return;
    const now = context.currentTime;
    const length = Math.max(1, Math.floor(context.sampleRate * seconds));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = filterFreq;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(now);
    source.stop(now + seconds);
  }

  function startRainLoop() {
    const length = context.sampleRate * 2;
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1400;
    filter.Q.value = 0.4;
    rainGain = context.createGain();
    rainGain.gain.value = 0;
    source.connect(filter);
    filter.connect(rainGain);
    rainGain.connect(master);
    source.start();
  }

  /** A slow pad under a wandering plucked note: the island at rest. */
  function startMusic() {
    if (musicOn || !context) return;
    musicOn = true;
    const scale = [220, 261.63, 293.66, 329.63, 392, 440];
    let index = 0;
    function pad() {
      if (!context) return;
      tone(110, 6, 'sine', 0.05);
      tone(164.81, 6, 'sine', 0.035);
    }
    function pluck() {
      if (!context) return;
      index = (index + Math.floor(Math.random() * 3) - 1 + scale.length) % scale.length;
      tone(scale[index] * 2, 1.4, 'triangle', 0.06);
      if (Math.random() < 0.3) tone(scale[(index + 2) % scale.length] * 2, 1.1, 'sine', 0.04);
    }
    pad();
    musicTimer = window.setInterval(() => {
      if (context.state === 'suspended') return;
      if (Math.random() < 0.5) pad();
      pluck();
    }, 3400);
  }

  const sounds = {
    chop() {
      noise(0.09, 0.5, 900);
      tone(140, 0.08, 'square', 0.2, 70);
    },
    stoneHit() {
      tone(320, 0.07, 'square', 0.18, 180);
      noise(0.05, 0.25, 2400, 'highpass');
    },
    swing() {
      noise(0.12, 0.2, 1800, 'bandpass');
    },
    hit() {
      tone(180, 0.12, 'sawtooth', 0.3, 60);
      noise(0.08, 0.3, 700);
    },
    hurt() {
      tone(220, 0.25, 'sawtooth', 0.35, 55);
      noise(0.15, 0.3, 500);
    },
    pickup() {
      tone(660, 0.09, 'sine', 0.22, 990);
    },
    craft() {
      tone(523, 0.12, 'triangle', 0.22);
      window.setTimeout(() => tone(784, 0.18, 'triangle', 0.22), 90);
    },
    build() {
      tone(392, 0.1, 'triangle', 0.22);
      window.setTimeout(() => tone(523, 0.14, 'triangle', 0.22), 80);
      window.setTimeout(() => tone(659, 0.2, 'triangle', 0.2), 170);
    },
    shriek() {
      tone(1400, 0.7, 'sawtooth', 0.1, 300);
      tone(1750, 0.5, 'sine', 0.06, 500);
    },
    kill() {
      tone(880, 0.2, 'sine', 0.2, 220);
      noise(0.3, 0.2, 3000, 'highpass');
    },
    splash() {
      noise(0.25, 0.35, 1200);
      tone(300, 0.15, 'sine', 0.15, 90);
    },
    eat() {
      tone(440, 0.08, 'sine', 0.2, 660);
      window.setTimeout(() => tone(550, 0.08, 'sine', 0.18, 700), 90);
    },
    fireOut() {
      noise(0.4, 0.25, 400);
      tone(160, 0.35, 'sawtooth', 0.12, 50);
    },
    rainStart() {
      if (rainGain) rainGain.gain.linearRampToValueAtTime(0.12, context.currentTime + 2);
    },
    rainStop() {
      if (rainGain) rainGain.gain.linearRampToValueAtTime(0, context.currentTime + 2);
    },
    dawn() {
      tone(523, 0.3, 'sine', 0.15);
      window.setTimeout(() => tone(659, 0.3, 'sine', 0.15), 160);
      window.setTimeout(() => tone(784, 0.45, 'sine', 0.15), 320);
    },
    over() {
      tone(392, 0.5, 'sawtooth', 0.2, 98);
      window.setTimeout(() => tone(311, 0.7, 'sawtooth', 0.18, 78), 300);
    },
  };

  return {
    /** Wake the audio on a user gesture; safe to call any time. */
    unlock() {
      ensure();
    },
    /** Play one named sound; silent until unlocked. */
    play(name) {
      if (!ensure()) return;
      const fn = sounds[name];
      if (fn) fn();
    },
    stop() {
      if (musicTimer !== null) window.clearInterval(musicTimer);
      if (context) void context.close();
      context = null;
      musicOn = false;
    },
  };
}
