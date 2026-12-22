// Tiny WebAudio synth: engine hum, item jingle, boost whoosh, spin whistle,
// finish fanfare. No audio files, everything generated.
let ctx = null, engineOsc = null, engineGain = null, muted = false;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    engineOsc = ctx.createOscillator(); engineOsc.type = 'sawtooth';
    const filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 700;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engineOsc.connect(filt).connect(engineGain).connect(ctx.destination);
    engineOsc.start();
  } catch { ctx = null; }
}
export function setMuted(m) { muted = m; if (engineGain) engineGain.gain.value = 0; }
export function engine(speedPct, racing) {
  if (!ctx || muted) return;
  engineOsc.frequency.value = 55 + speedPct * 165;
  engineGain.gain.value = racing ? 0.028 + speedPct * 0.03 : 0;
}
function tone(freq, dur, type = 'square', vol = 0.08, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur);
}
export const sfx = {
  count: (go) => tone(go ? 880 : 440, go ? 0.45 : 0.18, 'square', 0.1),
  pickup: () => { tone(660, 0.09); tone(990, 0.12, 'square', 0.08, null, 0.08); },
  boost: () => tone(300, 0.5, 'sawtooth', 0.09, 1200),
  spin: () => tone(900, 0.6, 'triangle', 0.1, 200),
  bump: () => tone(120, 0.15, 'square', 0.1, 60),
  rocket: () => tone(500, 0.4, 'sawtooth', 0.07, 1600),
  lap: () => { tone(784, 0.12); tone(1047, 0.2, 'square', 0.08, null, 0.12); },
  fanfare: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.28, 'square', 0.09, null, i * 0.16)),
};
