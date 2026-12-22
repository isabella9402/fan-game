// Countdown beeps only. iOS allows sound only for a context made inside a tap.
import { prefs } from './prefs';

let ctx: AudioContext | undefined;
let out: GainNode | undefined;

/** Call from the Start / Continue click, never earlier. */
export function unlockAudio() {
  try {
    if (!ctx) {
      ctx = new AudioContext();
      out = ctx.createGain();
      out.gain.value = prefs.getState().muted ? 0 : 1;
      out.connect(ctx.destination);
      // A call or Siri leaves the context "interrupted"; the next tap wakes it.
      document.addEventListener('click', () => {
        if (ctx && ctx.state !== 'running') void ctx.resume();
      });
    }
    if (ctx.state !== 'running') void ctx.resume();
  } catch {
    // No sound is fine: the ring and digits carry the countdown.
  }
}

prefs.subscribe((p) => {
  if (out) out.gain.value = p.muted ? 0 : 1;
});

/** Ticks each second, higher for the last three, a long tone at zero. Returns a cancel. */
export function scheduleCountdown(msToZero: number): () => void {
  if (!ctx || !out) return () => {};
  const nodes: OscillatorNode[] = [];
  const zero = ctx.currentTime + msToZero / 1000;
  const beep = (at: number, frequency: number, length: number) => {
    const osc = ctx!.createOscillator();
    const env = ctx!.createGain();
    osc.frequency.value = frequency;
    env.gain.setValueAtTime(0.25, at);
    env.gain.exponentialRampToValueAtTime(0.001, at + length);
    osc.connect(env).connect(out!);
    osc.start(at);
    osc.stop(at + length);
    nodes.push(osc);
  };
  for (let s = Math.floor(msToZero / 1000); s >= 1; s--) beep(zero - s, s <= 3 ? 880 : 440, 0.09);
  beep(zero, 1320, 0.5);
  return () => {
    // A press just before zero still gets its zero tone; an earlier exit goes quiet.
    if (zero - ctx!.currentTime > 1) nodes.forEach((n) => n.stop());
  };
}
