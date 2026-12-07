// Small synthesized soundscape: no audio files, just oscillators.
// Everything starts on the first user gesture, as browsers require.

export function createAudio() {
  let ctx = null;
  let master = null;
  let thrustGain = null;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.16;
    master.connect(ctx.destination);

    // A low ship hum under everything.
    const hum = ctx.createOscillator();
    hum.type = 'sine';
    hum.frequency.value = 55;
    const humGain = ctx.createGain();
    humGain.gain.value = 0.05;
    hum.connect(humGain).connect(master);
    hum.start();

    // Filtered noise for the engine, gain driven by thrust.
    const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    thrustGain = ctx.createGain();
    thrustGain.gain.value = 0;
    noise.connect(filter).connect(thrustGain).connect(master);
    noise.start();
    return true;
  }

  function tone(freq, seconds, type = 'sine', gain = 0.5, slideTo = null) {
    if (!ensure()) return;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    const now = ctx.currentTime;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
    env.gain.setValueAtTime(gain, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    osc.connect(env).connect(master);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }

  return {
    unlock: ensure,
    setThrust(level) {
      if (!ctx || !thrustGain) return;
      thrustGain.gain.setTargetAtTime(level * 0.5, ctx.currentTime, 0.08);
    },
    scanTick(step) { tone(520 + step * 90, 0.09, 'sine', 0.25); },
    discovery() {
      tone(523, 0.35, 'sine', 0.4);
      setTimeout(() => tone(784, 0.45, 'sine', 0.4), 110);
      setTimeout(() => tone(1046, 0.6, 'triangle', 0.35), 230);
    },
    dock() { tone(196, 0.4, 'triangle', 0.5, 147); },
    alarm() { tone(880, 0.18, 'square', 0.12, 660); },
    upgrade() { tone(392, 0.3, 'triangle', 0.4, 587); },
    gate() { tone(262, 1.4, 'sine', 0.5, 1046); },
    lost() { tone(330, 1.6, 'sine', 0.45, 82); },
  };
}
