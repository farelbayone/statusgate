export type Sfx = "ok" | "err" | "combo" | "warn";
let ctx: AudioContext | null = null;
const SEQ: Record<Sfx, [number, number][]> = {
  ok: [[660, 0.06], [880, 0.08]],
  err: [[180, 0.12], [120, 0.18]],
  combo: [[660, 0.05], [880, 0.05], [1320, 0.1]],
  warn: [[440, 0.05]],
};
export function sfx(kind: Sfx, on = true, vol = 1) {
  if (!on || typeof window === "undefined") return;
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = ctx ?? new AC();
    let t = ctx.currentTime;
    for (const [f, d] of SEQ[kind]) {
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.type = kind === "err" ? "sawtooth" : "square"; o.frequency.value = f;
      g.gain.setValueAtTime(0.045 * vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + d); t += d;
    }
  } catch { /* audio tidak tersedia */ }
}
