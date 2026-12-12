// Synthesized WebAudio: furnace drone that climbs with heat + small effects.
let ctx = null, droneOsc = null, droneGain = null, muted = false;
export function isMuted() { return muted; }
export function toggleMute() {
  muted = !muted;
  if (droneGain) droneGain.gain.value = muted ? 0 : 0.035;
  return muted;
}
function ensure() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  droneOsc = ctx.createOscillator();
  droneOsc.type = 'sawtooth';
  droneOsc.frequency.value = 55;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 220;
  droneGain = ctx.createGain();
  droneGain.gain.value = muted ? 0 : 0.035;
  droneOsc.connect(filter).connect(droneGain).connect(ctx.destination);
  droneOsc.start();
  return ctx;
}
export function setHeat(heat) {
  if (!ctx || !droneOsc) return;
  droneOsc.frequency.setTargetAtTime(55 + heat * 9, ctx.currentTime, 0.2);
}
function blip(freq, dur, type = 'triangle', vol = 0.12, slide = 0) {
  if (muted || !ensure()) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), ctx.currentTime + dur);
  g.gain.setValueAtTime(vol, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  o.connect(g).connect(ctx.destination);
  o.start(); o.stop(ctx.currentTime + dur);
}
export const sfx = {
  play: () => blip(320, 0.12, 'triangle', 0.1, 140),
  hit: () => blip(140, 0.16, 'square', 0.12, -70),
  block: () => blip(520, 0.1, 'sine', 0.1),
  vent: () => blip(900, 0.3, 'sine', 0.08, -650),
  stoke: () => blip(90, 0.25, 'sawtooth', 0.1, 60),
  hurt: () => blip(200, 0.2, 'sawtooth', 0.13, -110),
  gold: () => { blip(880, 0.09, 'sine', 0.1); setTimeout(() => blip(1320, 0.12, 'sine', 0.1), 70); },
  win: () => [523, 659, 784].forEach((f, i) => setTimeout(() => blip(f, 0.22, 'triangle', 0.12), i * 110)),
  lose: () => [392, 311, 233].forEach((f, i) => setTimeout(() => blip(f, 0.3, 'triangle', 0.12), i * 160)),
  click: () => blip(660, 0.05, 'sine', 0.06),
};
export function warmUp() { ensure(); }
