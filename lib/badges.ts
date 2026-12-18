import type { Run } from "./storage";
export type Badge = { id: string; name: string; desc: string };
export const BADGES: Badge[] = [
  { id: "first", name: "Hello, Gateway", desc: "Selesaikan ronde pertamamu." },
  { id: "perfect", name: "Zero Downtime", desc: "Akurasi 100% dalam ronde minimal 10 request." },
  { id: "combo", name: "Combo Breaker", desc: "Capai 10 jawaban benar beruntun." },
  { id: "commander", name: "Incident Commander", desc: "Selesaikan Boss Rush tanpa SLA breach." },
  { id: "pure", name: "Tanpa Contekan", desc: "Akurasi minimal 90% tanpa memakai power-up." },
  { id: "lastman", name: "Nyawa Terakhir", desc: "Jawab 15 request benar di Sudden Death." },
  { id: "hundred", name: "Seratus Request", desc: "Jawab total 100 request." },
  { id: "routine", name: "Rutin Harian", desc: "Main Daily Challenge 3 hari berturut-turut." },
  { id: "master", name: "Penguasa Status", desc: "Akurasi 80% atau lebih di ke-14 status code (minimal 3 percobaan tiap kode)." },
];
const ALL = [200, 201, 204, 301, 400, 401, 403, 404, 422, 429, 500, 502, 503, 504];
export function earnedBadges(x: { run: Run; used: boolean; stats: Record<string, [number, number]>; dailyStreak: number; failed: boolean }) {
  const r = x.run; const out = ["first"];
  const total = Object.values(x.stats).reduce((a, s) => a + s[1], 0);
  const scored = r.mode !== "practice" && r.mode !== "drill";
  if (r.n >= 10 && r.acc === 100) out.push("perfect");
  if (r.streak >= 10) out.push("combo");
  if (r.mode === "boss" && !x.failed) out.push("commander");
  if (scored && !x.used && r.acc >= 90 && r.n >= 10) out.push("pure");
  if (r.mode === "sudden" && r.n >= 16) out.push("lastman");
  if (total >= 100) out.push("hundred");
  if (x.dailyStreak >= 3) out.push("routine");
  if (ALL.every((c) => { const s = x.stats[c]; return s && s[1] >= 3 && s[0] / s[1] >= 0.8; })) out.push("master");
  return out;
}
