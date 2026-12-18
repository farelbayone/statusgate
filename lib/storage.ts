export type Run = { id: string; nick: string; mode: "arcade" | "boss" | "practice" | "daily" | "sudden" | "drill"; score: number; acc: number; uptime: number; rank: string; streak: number; n: number; date: number; failed: boolean };
export type Store = { nick: string; runs: Run[]; sound: boolean; tutorialDone: boolean; stats: Record<string, [number, number]>; badges: string[]; xp: number; difficulty: "easy" | "normal" | "hard"; volume: number; calm: boolean; dailyLast: string; dailyStreak: number };
export const dayKey = (d = new Date()) => d.toLocaleDateString("en-CA");
const KEY = "statusgate:v1";
export const DEFAULT: Store = { nick: "", runs: [], sound: true, tutorialDone: false, stats: {}, badges: [], xp: 0, difficulty: "normal", volume: 0.8, calm: false, dailyLast: "", dailyStreak: 0 };

export function load(): Store {
  try { const r = localStorage.getItem(KEY); return r ? { ...DEFAULT, ...JSON.parse(r) } : { ...DEFAULT }; } catch { return { ...DEFAULT }; }
}
export function save(s: Store) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* penuh atau diblokir */ } }

export function rankOf(acc: number, uptime: number, failed: boolean) {
  if (failed) return "Pager Duty Survivor";
  if (acc >= 95 && uptime >= 99) return "Principal Reliability Engineer";
  if (acc >= 85) return "Senior Gateway Architect";
  if (acc >= 65) return "Backend Engineer";
  return "Junior Packet Pusher";
}
export const MODE_LABEL = { arcade: "Arcade", boss: "Boss Rush", practice: "Practice", daily: "Daily Challenge", sudden: "Sudden Death", drill: "Weakness Drill" } as const;

export const shareText = (r: Run) =>
  `StatusGate: API Flow Challenge\n${r.rank} (${r.nick})\nMode ${MODE_LABEL[r.mode]}, skor ${r.score}, akurasi ${r.acc}%, SLA uptime ${r.uptime.toFixed(2)}%, combo terbaik x${r.streak}\nhttps://github.com/farelbayone`;

const enc = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s)));
const dec = (s: string) => new TextDecoder().decode(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)));
export const shareCode = (r: Run) => "SG1." + enc(JSON.stringify(r));

const isRun = (x: unknown): x is Run => {
  const r = x as Run;
  return !!r && typeof r.id === "string" && typeof r.nick === "string" && typeof r.rank === "string" && ["arcade", "boss", "practice", "daily", "sudden", "drill"].includes(r.mode) && [r.score, r.acc, r.uptime, r.streak, r.n, r.date].every((v) => typeof v === "number" && Number.isFinite(v));
};
export function parseImport(text: string): Run[] | null {
  try {
    const t = text.trim();
    const j: unknown = t.startsWith("SG1.") ? JSON.parse(dec(t.slice(4))) : JSON.parse(t);
    const arr = Array.isArray(j) ? j : Array.isArray((j as { runs?: unknown }).runs) ? (j as { runs: unknown[] }).runs : [j];
    const ok = arr.filter(isRun);
    return ok.length ? ok : null;
  } catch { return null; }
}
export function parseBackup(text: string): Partial<Store> | null {
  try {
    const j = JSON.parse(text.trim());
    if (!j || Array.isArray(j) || typeof j !== "object" || !("stats" in j || "badges" in j || "xp" in j)) return null;
    const o: Partial<Store> = {}; const num = (v: unknown) => typeof v === "number" && Number.isFinite(v) && v >= 0;
    if (j.stats && typeof j.stats === "object") { const st: Store["stats"] = {}; for (const [k, v] of Object.entries(j.stats)) { if (/^\d{3}$/.test(k) && Array.isArray(v) && v.length === 2 && num(v[0]) && num(v[1])) st[k] = [v[0], v[1]]; } o.stats = st; }
    if (Array.isArray(j.badges)) o.badges = j.badges.filter((b: unknown) => typeof b === "string");
    if (num(j.xp)) o.xp = j.xp; if (num(j.dailyStreak)) o.dailyStreak = j.dailyStreak;
    if (typeof j.dailyLast === "string") o.dailyLast = j.dailyLast;
    return o;
  } catch { return null; }
}
export const mergeRuns = (a: Run[], b: Run[]) => { const ids = new Set(a.map((r) => r.id)); return [...a, ...b.filter((r) => !ids.has(r.id))].slice(-500); };

export function drawCard(r: Run) {
  const c = document.createElement("canvas"); c.width = 1200; c.height = 630;
  const x = c.getContext("2d")!;
  x.fillStyle = "#0b1120"; x.fillRect(0, 0, 1200, 630);
  const g = x.createLinearGradient(0, 0, 1200, 0); g.addColorStop(0, "#22d3ee"); g.addColorStop(0.5, "#34d399"); g.addColorStop(1, "#fbbf24");
  x.fillStyle = g; x.fillRect(0, 0, 1200, 8);
  x.fillStyle = "#94a3b8"; x.font = "28px monospace"; x.fillText("StatusGate: API Flow Challenge", 70, 90);
  x.fillStyle = "#f8fafc"; x.font = "bold 62px monospace"; x.fillText(r.rank, 70, 200);
  x.fillStyle = "#22d3ee"; x.font = "34px monospace"; x.fillText(`${r.nick}, mode ${MODE_LABEL[r.mode]}`, 70, 260);
  const st: [string, string][] = [["Skor", String(r.score)], ["Akurasi", `${r.acc}%`], ["SLA uptime", `${r.uptime.toFixed(2)}%`], ["Combo", `x${r.streak}`]];
  st.forEach(([k, v], i) => { const px = 70 + i * 280; x.fillStyle = "#94a3b8"; x.font = "26px monospace"; x.fillText(k, px, 380); x.fillStyle = "#34d399"; x.font = "bold 56px monospace"; x.fillText(v, px, 450); });
  x.fillStyle = "#64748b"; x.font = "26px monospace"; x.fillText("Built with ♥ by Farel Bayone Meijabar, github.com/farelbayone", 70, 570);
  const a = document.createElement("a"); a.href = c.toDataURL("image/png"); a.download = `statusgate-${r.id}.png`; a.click();
}
export function download(name: string, text: string) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: "application/json" })); a.download = name; a.click(); URL.revokeObjectURL(a.href);
}
