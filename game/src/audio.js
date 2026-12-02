// Procedural WebAudio sounds — original, no audio files. A tiny synth: short
// sine/triangle blips with a pitch slide, created lazily on first user gesture.
export function createAudio() {
  let ctx = null;
  function ensure() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function blip(freq, dur, type, vol, slideTo) {
    const ac = ensure();
    if (!ac) return;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    gain.gain.setValueAtTime(vol, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(gain); gain.connect(ac.destination);
    osc.start(); osc.stop(ac.currentTime + dur);
  }
  return {
    unlock() { ensure(); },
    plant() { blip(320, 0.12, 'sine', 0.15, 520); },
    water() { blip(900, 0.25, 'sine', 0.08, 400); blip(1200, 0.18, 'sine', 0.05, 600); },
    harvest() { blip(523, 0.1, 'triangle', 0.18); setTimeout(() => blip(784, 0.14, 'triangle', 0.18), 90); },
    coin() { blip(988, 0.1, 'square', 0.08, 1319); },
    weed() { blip(220, 0.12, 'sawtooth', 0.06, 160); },
    season() { [523, 659, 784].forEach((f, i) => setTimeout(() => blip(f, 0.16, 'triangle', 0.14), i * 110)); },
  };
}
