/* Synthesised blips, so there are no audio files to download. Silent until the visitor turns sound on. */
let ctx = null;
let enabled = false;

export function setSound(on) {
  enabled = on;
  if (on) {
    ctx ??= new AudioContext();
    ctx.resume();
  }
}

function tone({ from, to = from, length = 0.09, gain = 0.12, type = "sine", delay = 0 }) {
  if (!enabled || !ctx) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + length);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + length + 0.02);
}

export const pop = (pitch = 1) => tone({ from: 320 * pitch, to: 760 * pitch });
export const thud = () => tone({ from: 160, to: 60, length: 0.16, gain: 0.2 });
export const strain = (p) => tone({ from: 200 + p * 500, length: 0.05, gain: 0.05, type: "triangle" });
export const chime = () => [523, 659, 784].forEach((f, i) => tone({ from: f, length: 0.2, delay: i * 0.08 }));
export const beat = (n) => {
  thud();
  if (n % 2) tone({ from: 900, to: 300, length: 0.05, gain: 0.05, type: "square" });
};
