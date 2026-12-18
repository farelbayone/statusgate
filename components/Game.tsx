"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { DndContext, PointerSensor, useDroppable, useSensor, useSensors, type DragEndEvent, type DragStartEvent } from "@dnd-kit/core";
import { motion } from "framer-motion";
import { Compass, Award, Settings, CalendarCheck, Skull, Crosshair, BookOpen, Flame, Zap, Snowflake, Bug, Volume2, VolumeX, Trophy, Info, HelpCircle, Library, Share2, Download, RotateCcw, Home, Siren } from "lucide-react";
import { CODES, cat, nameOf, TONE } from "@/lib/codes";
import { SCENARIOS, type Scenario } from "@/lib/scenarios";
import { DEFAULT, load, save, rankOf, shareText, drawCard, dayKey, MODE_LABEL, type Run, type Store } from "@/lib/storage";
import { sfx, type Sfx } from "@/lib/sound";
import RequestCard from "./RequestCard";
import { CheatSheet, Hall, About, Finder, Badges, SettingsPanel } from "./Panels";
import { BADGES, earnedBadges } from "@/lib/badges";
import Signature from "./Signature";
import Tour from "./Tour";

type Mode = "arcade" | "practice" | "boss" | "tutorial" | "daily" | "sudden" | "drill";
type Card = { uid: number; sc: Scenario; opts: number[]; t: number; max: number; gone: number[] };
type Ans = { sid: number; code: number; pick: number; ok: boolean; rt: number };
type Inc = { name: string; tip: string; codes: number[]; left: number };
type GS = { mode: Mode; cards: Card[]; lastOpts: number[]; spawned: number; total: number; score: number; streak: number; best: number; sla: number; charges: number; bar: number; ans: Ans[]; inc: Inc | null; freeze: number; fb: { ok: boolean; msg: string } | null; focus: number; over: boolean; pause: { ok: boolean; why: string; code: number } | null; uid: number; recent: number[]; shake: number; glow: number; tour: number; paused: boolean; dt: number; dp: number; used: boolean; rng: (() => number) | null; drill: number[]; day: string };
type Res = Run & { avgRt: number; fastest: number; newBadges: string[]; review: Ans[]; record: boolean; byCat: Record<string, [number, number]>; misses: [number, number][] };

const CFG = {
  arcade: { total: 20, time: 12, slots: 1, n: 6, wrong: 0.4, out: 0.5, floor: 98, timed: true },
  boss: { total: 24, time: 16, slots: 3, n: 9, wrong: 0.5, out: 0.6, floor: 97, timed: true },
  practice: { total: 10, time: 0, slots: 1, n: 6, wrong: 0, out: 0, floor: 0, timed: false },
  tutorial: { total: 3, time: 0, slots: 1, n: 4, wrong: 0, out: 0, floor: 0, timed: false },
  daily: { total: 10, time: 10, slots: 1, n: 6, wrong: 0.4, out: 0.5, floor: 98, timed: true },
  sudden: { total: 30, time: 10, slots: 1, n: 6, wrong: 5, out: 5, floor: 98, timed: true },
  drill: { total: 10, time: 0, slots: 1, n: 6, wrong: 0, out: 0, floor: 0, timed: false },
} as const;
const INCS = [
  { name: "DDoS Spike", codes: [429], tip: "Banjir request dari satu sumber. Tahan dengan rate limit." },
  { name: "Database Down", codes: [503, 504], tip: "Database tumbang. Layanan tidak tersedia atau upstream timeout." },
  { name: "Expired JWT Wave", codes: [401], tip: "Gelombang token kedaluwarsa. Identitas tidak bisa diverifikasi." },
];
const TUT = [1, 12, 17];
const TUT_TEXT = ["Latihan 1 dari 3: request ini valid dan servernya sehat. Seret kartu ke bucket 200 OK yang menyala.", "Latihan 2 dari 3: tidak ada token sama sekali. Seret kartu ke 401 Unauthorized.", "Latihan 3 dari 3: ID yang diminta tidak ada. Seret kartu ke 404 Not Found."];
const mult = (s: number) => (s >= 10 ? 4 : s >= 6 ? 3 : s >= 3 ? 2 : 1);
const rnd = <T,>(a: T[], r: () => number = Math.random) => a[Math.floor(r() * a.length)];
const shuffle = <T,>(a: T[], r: () => number = Math.random) => [...a].sort(() => r() - 0.5);
const learn = (m: Mode) => m === "practice" || m === "drill";
const DIF = { easy: { t: 1.4, p: 0.6 }, normal: { t: 1, p: 1 }, hard: { t: 0.75, p: 1.4 } };
function seeded(s: string) {
  let h = 1779033703 ^ s.length;
  for (let i = 0; i < s.length; i++) { h = Math.imul(h ^ s.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  let a = h >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const weakCodes = (st: Store["stats"]) => Object.entries(st).filter(([, [ok, n]]) => n > 0 && ok / n < 0.9).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]).slice(0, 5).map(([c]) => +c);

const mk = (mode: Mode, dif: Store["difficulty"] = "normal", day = ""): GS => ({ dt: mode === "daily" || mode === "tutorial" || mode === "sudden" ? 1 : DIF[dif].t, dp: mode === "daily" || mode === "tutorial" || mode === "sudden" ? 1 : DIF[dif].p, used: false, rng: mode === "daily" ? seeded(day) : null, drill: [], day, mode, cards: [], lastOpts: [], spawned: 0, total: CFG[mode].total, score: 0, streak: 0, best: 0, sla: 99.99, charges: 0, bar: 0, ans: [], inc: null, freeze: 0, fb: null, focus: 0, over: false, pause: null, uid: 0, recent: [], shake: 0, glow: 0, tour: 0, paused: false });

function spawn(g: GS) {
  const c = CFG[g.mode]; let sc: Scenario; const R = g.rng ?? Math.random;
  if (g.mode === "tutorial") sc = SCENARIOS.find((s) => s.id === TUT[g.spawned])!;
  else {
    if (g.inc && g.inc.left <= 0) g.inc = null;
    if (!g.inc && !learn(g.mode) && g.spawned > 0 && g.spawned % 6 === 0) g.inc = { ...rnd(INCS, R), left: 3 };
    const ok = (s: Scenario) => (!g.inc || g.inc.codes.includes(s.answer)) && (!g.drill.length || g.drill.includes(s.answer));
    let pool = SCENARIOS.filter((s) => ok(s) && !g.recent.includes(s.id));
    if (!pool.length) pool = SCENARIOS.filter(ok);
    if (!pool.length) pool = SCENARIOS;
    sc = rnd(pool, R); g.recent = [...g.recent, sc.id].slice(-10);
    if (g.inc) g.inc.left--;
  }
  const others = CODES.map((x) => x.code).filter((x) => x !== sc.answer);
  const same = others.filter((x) => cat(x) === cat(sc.answer));
  let opts = [sc.answer];
  if (g.mode === "tutorial") opts = [200, 401, 404, 500];
  else { if (same.length) opts.push(rnd(same, R)); for (const x of shuffle(others, R)) { if (opts.length >= c.n) break; if (!opts.includes(x)) opts.push(x); } }
  opts.sort((a, b) => a - b);
  const t = c.timed ? +(Math.max(6, c.time - Math.floor(g.spawned / 4) * 0.8) * g.dt).toFixed(1) : 0;
  g.uid++; g.spawned++;
  g.cards.push({ uid: g.uid, sc, opts, t, max: t, gone: [] });
  if (!g.cards.some((x) => x.uid === g.focus)) g.focus = g.uid;
}
const fill = (g: GS) => { while (g.cards.length < CFG[g.mode].slots && g.spawned < g.total) spawn(g); };

function Bucket({ code, idx, disabled, hot, onPick }: { code: number; idx: number; disabled: boolean; hot: boolean; onPick: () => void }) {
  const { setNodeRef, isOver } = useDroppable({ id: `b-${code}`, disabled });
  const t = TONE[cat(code)]; const info = CODES.find((c) => c.code === code)!;
  return (
    <button ref={setNodeRef} data-bucket={code} disabled={disabled} onClick={onPick} aria-label={`${code} ${info.name}`}
      className={`relative rounded-xl border p-3 text-left transition ${t.border} ${t.bg} ${isOver ? "scale-105 shadow-lg shadow-cyan-400/30 ring-2 ring-cyan-300" : ""} ${disabled ? "opacity-25" : "hover:brightness-125"} ${hot ? "tour-hot z-[45]" : ""}`}>
      <span className="absolute right-2 top-1.5 font-mono text-[10px] text-slate-500">{idx + 1}</span>
      <span className={`block font-mono text-xl font-bold ${t.text}`}>{code}</span>
      <span className="block text-xs text-slate-300">{info.name}</span>
    </button>
  );
}

export default function Game() {
  const G = useRef<GS | null>(null);
  const [, force] = useState(0);
  const rerender = useCallback(() => force((n) => n + 1), []);
  const [phase, setPhase] = useState<"menu" | "play" | "result">("menu");
  const [store, setStore] = useState<Store>({ ...DEFAULT, tutorialDone: true });
  const SR = useRef(store); SR.current = store;
  const [panel, setPanel] = useState<null | "cheat" | "hall" | "about" | "finder" | "badges" | "settings">(null);
  const [res, setRes] = useState<Res | null>(null);
  const [toast, setToast] = useState("");
  const [focus, setFocus] = useState("");
  const L = useRef<{ answer: (u: number, p: number) => void; timeout: (g: GS, c: Card) => void; next: () => void; cache: () => void; hint: () => void }>(null!);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const update = (p: Partial<Store>) => { const s = { ...SR.current, ...p }; SR.current = s; setStore(s); save(s); };
  const play = (k: Sfx) => { sfx(k, SR.current.sound, SR.current.volume); if (k === "err" && !SR.current.calm && typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(80); };
  const note = (g: GS, ok: boolean, msg: string) => { g.fb = { ok, msg }; setTimeout(() => { if (G.current === g && g.fb?.msg === msg) { g.fb = null; rerender(); } }, 3500); };
  const start = (m: Mode) => {
    const s = SR.current; const today = dayKey();
    if (m === "daily" && s.dailyLast === today) return flash("Daily Challenge hari ini sudah kamu mainkan. Kembali besok!");
    const g = mk(m, s.difficulty, today);
    if (m === "practice" && focus) g.drill = CODES.filter((c) => cat(c.code) === focus).map((c) => c.code);
    if (m === "drill") { g.drill = weakCodes(s.stats); if (!g.drill.length) flash("Belum ada kelemahan tercatat, memakai semua soal."); }
    fill(g); G.current = g; setPhase("play"); rerender();
  };
  const flash = (m: string) => { setToast(m); setTimeout(() => setToast(""), 2500); };

  useEffect(() => { const s = load(); SR.current = s; setStore(s); if (!s.tutorialDone) start("tutorial"); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  const finish = (g: GS, failed: boolean) => {
    g.over = true;
    const n = g.ans.length; const acc = n ? Math.round((g.ans.filter((a) => a.ok).length / n) * 100) : 0;
    const byCat: Res["byCat"] = { "2xx": [0, 0], "3xx": [0, 0], "4xx": [0, 0], "5xx": [0, 0] }; const miss: Record<number, number> = {};
    g.ans.forEach((a) => { const c = byCat[cat(a.code)]; c[1]++; if (a.ok) c[0]++; else miss[a.code] = (miss[a.code] || 0) + 1; });
    const misses = Object.entries(miss).map(([k, v]) => [+k, v] as [number, number]).sort((a, b) => b[1] - a[1]).slice(0, 3);
    const run: Run = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), nick: SR.current.nick || "Anon", mode: g.mode as Run["mode"], score: g.score, acc, uptime: g.sla, rank: rankOf(acc, g.sla, failed), streak: g.best, n, date: Date.now(), failed };
    const prev = Math.max(0, ...SR.current.runs.filter((r) => r.mode === g.mode).map((r) => r.score));
    const rts = g.ans.filter((a) => a.ok && a.rt > 0).map((a) => a.rt);
    const avgRt = rts.length ? rts.reduce((x, y) => x + y, 0) / rts.length : 0; const fastest = rts.length ? Math.min(...rts) : 0;
    const record = !learn(g.mode) && g.score > prev;
    const stats = { ...SR.current.stats };
    g.ans.forEach((a) => { const s = stats[a.code] ?? [0, 0]; stats[a.code] = [s[0] + (a.ok ? 1 : 0), s[1] + 1]; });
    let dailyLast = SR.current.dailyLast; let dailyStreak = SR.current.dailyStreak;
    if (g.mode === "daily") { const y = new Date(); y.setDate(y.getDate() - 1); dailyStreak = dailyLast === dayKey(y) ? dailyStreak + 1 : 1; dailyLast = g.day; }
    const fresh = earnedBadges({ run, used: g.used, stats, dailyStreak, failed }).filter((b) => !SR.current.badges.includes(b));
    update({ runs: [...SR.current.runs, run].slice(-500), stats, xp: SR.current.xp + g.score, dailyLast, dailyStreak, badges: [...SR.current.badges, ...fresh] });
    setRes({ ...run, record, avgRt, fastest, byCat, misses, newBadges: fresh, review: g.ans.filter((a) => !a.ok).slice(0, 10) }); setPhase("result"); rerender();
  };
  const settle = (g: GS) => {
    const c = CFG[g.mode];
    if (c.floor && g.sla < c.floor) return finish(g, true);
    if (learn(g.mode)) return;
    if (g.spawned >= g.total && !g.cards.length) return finish(g, false);
    fill(g);
  };
  const answer = (uid: number, pick: number) => {
    const g = G.current; if (!g || g.over || g.pause || g.paused) return;
    const card = g.cards.find((c) => c.uid === uid); if (!card || card.gone.includes(pick)) return;
    const ok = pick === card.sc.answer; const c = CFG[g.mode];
    if (g.mode === "tutorial" && !ok) { g.shake++; note(g, false, `Belum tepat. Petunjuk: ${card.sc.why}`); play("err"); return rerender(); }
    g.lastOpts = card.opts; g.cards = g.cards.filter((x) => x !== card); g.ans.push({ sid: card.sc.id, code: card.sc.answer, pick, ok, rt: card.max ? +(card.max - card.t).toFixed(1) : 0 });
    if (ok) {
      g.streak++; g.best = Math.max(g.best, g.streak); g.glow++;
      g.score += learn(g.mode) ? 10 : Math.round((100 + card.t * 5) * mult(g.streak));
      g.bar += 25; if (g.bar >= 100) { g.bar = 0; g.charges = Math.min(2, g.charges + 1); }
      play(g.streak >= 3 && g.streak % 3 === 0 ? "combo" : "ok");
    } else { g.streak = 0; g.shake++; g.sla = +Math.max(0, g.sla - c.wrong * g.dp).toFixed(2); play("err"); }
    if (learn(g.mode) || g.mode === "tutorial") g.pause = { ok, why: card.sc.why, code: card.sc.answer };
    else note(g, ok, ok ? `Benar: ${nameOf(card.sc.answer)}` : `Salah. Seharusnya ${nameOf(card.sc.answer)}. ${card.sc.why}`);
    if (g.mode !== "tutorial") settle(g);
    rerender();
  };
  const timeout = (g: GS, c: Card) => {
    g.lastOpts = c.opts; g.cards = g.cards.filter((x) => x !== c); g.ans.push({ sid: c.sc.id, code: c.sc.answer, pick: 0, ok: false, rt: c.max });
    g.streak = 0; g.shake++; g.sla = +Math.max(0, g.sla - CFG[g.mode].out * g.dp).toFixed(2); play("err");
    note(g, false, `Timeout. Seharusnya ${nameOf(c.sc.answer)}. ${c.sc.why}`); settle(g);
  };
  const next = () => {
    const g = G.current; if (!g) return; g.pause = null;
    if (g.mode === "tutorial") {
      if (g.spawned >= g.total) { update({ tutorialDone: true }); G.current = null; setPhase("menu"); return rerender(); }
      g.tour++; g.fb = null; fill(g); return rerender();
    }
    if (g.spawned >= g.total && !g.cards.length) return finish(g, false);
    fill(g); rerender();
  };
  const cache = () => { const g = G.current; if (g && g.charges > 0 && g.freeze <= 0 && CFG[g.mode].timed) { g.charges--; g.freeze = 5; g.used = true; rerender(); } };
  const hint = () => {
    const g = G.current; if (!g || g.charges < 1 || g.mode === "tutorial") return;
    const c = g.cards.find((x) => x.uid === g.focus) ?? g.cards[0]; if (!c) return;
    const wrong = c.opts.filter((o) => o !== c.sc.answer && !c.gone.includes(o)); if (wrong.length < 2) return;
    const cut = shuffle(wrong).slice(0, 2).sort((a, b) => a - b); c.gone.push(...cut); g.charges--; g.used = true;
    note(g, true, `[DEBUG] log server menyingkirkan ${cut.join(" dan ")}: tidak cocok dengan request ini.`); rerender();
  };
  L.current = { answer, timeout, next, cache, hint };

  useEffect(() => {
    if (phase !== "play") return;
    const id = setInterval(() => {
      const g = G.current; if (!g || g.over || g.pause || g.paused || !CFG[g.mode].timed) return;
      if (g.freeze > 0) g.freeze = Math.max(0, g.freeze - 0.1);
      else for (const c of [...g.cards]) { c.t -= 0.1; if (c.t > 0 && c.t <= 3 && Math.abs(c.t - Math.round(c.t)) < 0.05) play("warn"); if (c.t <= 0) L.current.timeout(g, c); }
      rerender();
    }, 100);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      const g = G.current; if (!g || (e.target as HTMLElement).tagName === "INPUT" || (e.target as HTMLElement).tagName === "TEXTAREA") return;
      if (e.key === "p" && CFG[g.mode].timed) { g.paused = !g.paused; rerender(); return; }
      if (g.paused) return;
      if (g.pause) { if (e.key === "Enter") L.current.next(); return; }
      const fc = g.cards.find((c) => c.uid === g.focus) ?? g.cards[0];
      if (/^[1-9]$/.test(e.key) && fc) { const code = fc.opts[+e.key - 1]; if (code) L.current.answer(fc.uid, code); }
      else if (e.key === "c") L.current.cache(); else if (e.key === "h") L.current.hint();
      else if ((e.key === "ArrowRight" || e.key === "ArrowLeft") && g.cards.length > 1) { const i = g.cards.indexOf(fc); g.focus = g.cards[(i + (e.key === "ArrowRight" ? 1 : g.cards.length - 1)) % g.cards.length].uid; rerender(); }
    };
    window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f);
  }, [rerender]);

  useEffect(() => {
    const f = () => { const g = G.current; if (document.hidden && g && !g.over && CFG[g.mode].timed && !g.paused) { g.paused = true; rerender(); } };
    document.addEventListener("visibilitychange", f); return () => document.removeEventListener("visibilitychange", f);
  }, [rerender]);

  const g = G.current;
  const header = (
    <header className="mx-auto flex max-w-5xl flex-wrap items-center gap-2 px-4 pt-4">
      <button onClick={() => { G.current = null; setPhase("menu"); rerender(); }} className="mr-auto flex items-center gap-2 font-mono text-lg font-bold text-slate-100"><Siren className="h-5 w-5 text-cyan-300" aria-hidden />StatusGate<span className="hidden text-sm font-normal text-slate-500 sm:inline">API Flow Challenge</span></button>
      {([["Tutorial", HelpCircle, () => start("tutorial")], ["Cheat sheet", Library, () => setPanel("cheat")], ["Hall of Fame", Trophy, () => setPanel("hall")], ["Pencari kode", Compass, () => setPanel("finder")], ["Lencana", Award, () => setPanel("badges")], ["Pengaturan", Settings, () => setPanel("settings")], ["About", Info, () => setPanel("about")]] as const).map(([l, I, f]) => (
        <button key={l} onClick={f} className="flex items-center gap-1.5 rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs text-slate-300 hover:border-cyan-400/60 hover:text-cyan-200"><I className="h-4 w-4" aria-hidden /><span className="hidden sm:inline">{l}</span><span className="sr-only sm:hidden">{l}</span></button>))}
      <button onClick={() => update({ sound: !store.sound })} aria-label={store.sound ? "Matikan suara" : "Nyalakan suara"} className="rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:border-cyan-400/60">{store.sound ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}</button>
    </header>
  );

  let body: React.ReactNode = null;
  if (phase === "menu") {
    const best = (m: Run["mode"]) => Math.max(0, ...store.runs.filter((r) => r.mode === m).map((r) => r.score));
    const lvl = Math.floor(Math.sqrt(store.xp / 150)) + 1; const lo = 150 * (lvl - 1) ** 2; const hi = 150 * lvl ** 2;
    const done = store.dailyLast === dayKey();
    const modes = [
      { m: "arcade" as const, I: Zap, c: "border-cyan-400/50 text-cyan-300", d: "20 request satu per satu. Combo dan SLA 99.99% yang terus diawasi." },
      { m: "practice" as const, I: BookOpen, c: "border-emerald-400/50 text-emerald-300", d: "10 request tanpa batas waktu, setiap jawaban dijelaskan." },
      { m: "boss" as const, I: Flame, c: "border-rose-400/50 text-rose-300", d: "3 request sekaligus, 9 pilihan status, timer lebih ketat." },
      { m: "daily" as const, I: CalendarCheck, c: "border-amber-400/50 text-amber-300", d: done ? `Sudah dimainkan hari ini. Streak harian: ${store.dailyStreak}.` : "10 request yang sama untuk semua pemain hari ini. Sekali sehari." },
      { m: "sudden" as const, I: Skull, c: "border-rose-400/50 text-rose-300", d: "Satu kesalahan atau timeout dan ronde berakhir. Seberapa jauh kamu bisa?" },
      { m: "drill" as const, I: Crosshair, c: "border-emerald-400/50 text-emerald-300", d: "Latihan khusus untuk status code yang paling sering kamu salah." },
    ];
    body = (
      <main className="mx-auto max-w-5xl px-4 py-10">
        <h1 className="font-mono text-3xl font-bold text-slate-50 sm:text-5xl">Jadilah API Gateway.</h1>
        <p className="mt-3 max-w-xl text-slate-400">Setiap request harus mendarat di status code yang tepat sebelum timer habis. Salah satu, SLA kamu turun.</p>
        <div className="mt-6 flex flex-wrap items-end gap-6">
          <label className="block w-full max-w-xs text-sm text-slate-400">Nickname
            <input value={store.nick} maxLength={16} onChange={(e) => update({ nick: e.target.value })} placeholder="Anon" className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100" /></label>
          <div className="w-full max-w-xs" aria-label={`Level ${lvl}`}><p className="font-mono text-sm text-slate-300">Level {lvl} <span className="text-xs text-slate-500">({store.xp} XP)</span></p><div className="mt-1 h-2 rounded-full bg-slate-800"><div className="h-full rounded-full bg-emerald-400" style={{ width: `${Math.min(100, ((store.xp - lo) / (hi - lo)) * 100)}%` }} /></div></div>
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {modes.map(({ m, I, c, d }) => (
            <button key={m} onClick={() => start(m)} className={`rounded-2xl border bg-slate-900/70 p-5 text-left transition hover:bg-slate-900 ${c.split(" ")[0]}`}>
              <I className={`h-6 w-6 ${c.split(" ")[1]}`} aria-hidden /><p className="mt-3 font-mono text-lg font-semibold text-slate-100">{MODE_LABEL[m]}</p>
              <p className="mt-1 text-sm text-slate-400">{d}</p>
              {m !== "practice" && m !== "drill" && <p className="mt-3 font-mono text-xs text-slate-500">Personal best: {best(m)}</p>}
            </button>))}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs" role="group" aria-label="Fokus kategori untuk Practice"><span className="text-slate-500">Fokus Practice:</span>
          {["", "2xx", "3xx", "4xx", "5xx"].map((k) => <button key={k} aria-pressed={focus === k} onClick={() => setFocus(k)} className={`rounded-md px-2.5 py-1 font-mono ${focus === k ? "bg-emerald-400 font-bold text-slate-950" : "bg-slate-800 text-slate-300 hover:bg-slate-700"}`}>{k || "Semua"}</button>)}</div>
        <h2 className="mt-10 font-mono text-sm font-semibold text-slate-300">Peta penguasaan</h2>
        <p className="text-xs text-slate-500">Akurasi per status code dari semua ronde. Abu-abu berarti belum pernah muncul.</p>
        <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-7">
          {CODES.map((c) => { const [ok, n] = store.stats[c.code] ?? [0, 0]; const acc = n ? ok / n : 0; const cl = !n ? "border-slate-800 text-slate-500" : acc >= 0.85 ? "border-emerald-400/50 bg-emerald-400/10 text-emerald-300" : acc >= 0.6 ? "border-amber-400/50 bg-amber-400/10 text-amber-300" : "border-rose-400/50 bg-rose-400/10 text-rose-300";
            return <div key={c.code} title={`${c.code} ${c.name}`} className={`rounded-lg border p-2 text-center ${cl}`}><p className="font-mono text-sm font-bold">{c.code}</p><p className="text-[11px]">{n ? `${Math.round(acc * 100)}% (${n})` : "belum ada"}</p></div>; })}
        </div>
      </main>);
  } else if (phase === "play" && g) {
    const fc = g.cards.find((c) => c.uid === g.focus) ?? g.cards[0];
    const buckets = fc?.opts ?? g.lastOpts; const cfg = CFG[g.mode]; const tut = g.mode === "tutorial";
    const slaPct = cfg.floor ? Math.max(0, Math.min(100, ((g.sla - cfg.floor) / (99.99 - cfg.floor)) * 100)) : 100;
    const answerCode = tut ? TUT.map((id) => SCENARIOS.find((s) => s.id === id)!.answer)[Math.min(2, Math.max(0, g.tour - 3))] : 0;
    let tour: React.ComponentProps<typeof Tour> | null = null;
    if (tut) {
      const skip = () => { update({ tutorialDone: true }); G.current = null; setPhase("menu"); rerender(); };
      const info = [["[data-tour=card]", "Request masuk", "Kamu adalah API Gateway. Kartu ini adalah request: metode, endpoint, status token, payload, dan kondisi server. Ikon mata dan terminal membuka raw JSON dan cURL."], ["[data-tour=buckets]", "Bucket status code", "Seret kartu ke status code yang tepat, atau klik bucket-nya. Di keyboard, tekan angka 1 sampai 9."], ["[data-tour=hud]", "SLA, combo, dan power-up", "Salah atau timeout menurunkan SLA uptime. Jawaban beruntun menaikkan multiplier dan mengisi bar untuk Auto-Cache (C) atau Hint (H)."]];
      if (g.tour < 3) tour = { target: info[g.tour][0], title: info[g.tour][1], text: info[g.tour][2], action: { label: "Lanjut", onClick: () => { g.tour++; rerender(); } }, onSkip: skip };
      else if (g.pause) tour = { target: "[data-tour=card]", title: "Benar", text: g.pause.why, tone: "ok", action: { label: g.spawned >= g.total ? "Selesai" : "Lanjut", onClick: next }, onSkip: skip };
      else tour = { target: "[data-tour=card]", title: "Latihan", text: g.fb ? g.fb.msg : TUT_TEXT[g.tour - 3], tone: g.fb ? "bad" : "info", onSkip: skip };
    }
    const flashKey = (k: number, c: string) => k > 0 && !store.calm && <motion.div key={k} initial={{ opacity: 0.35 }} animate={{ opacity: 0 }} transition={{ duration: 0.5 }} className={`pointer-events-none fixed inset-0 z-20 ring-8 ring-inset ${c}`} />;
    body = (
      <DndContext sensors={sensors} onDragStart={(e: DragStartEvent) => { g.focus = Number(e.active.id); rerender(); }} onDragEnd={(e: DragEndEvent) => { const o = e.over?.id; if (typeof o === "string" && o.startsWith("b-")) answer(Number(e.active.id), Number(o.slice(2))); }}>
        {flashKey(g.shake, "ring-rose-500/60")}{flashKey(g.glow, "ring-emerald-400/50")}
        <main className="mx-auto max-w-5xl px-4 py-6">
          <section data-tour="hud" className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:grid-cols-4">
            <div><p className="text-xs text-slate-500">Skor</p><p className="font-mono text-2xl font-bold text-slate-50">{g.score}</p></div>
            <div><p className="text-xs text-slate-500">Combo</p><p className={`font-mono text-2xl font-bold ${mult(g.streak) > 1 ? "text-amber-300" : "text-slate-400"}`}>x{mult(g.streak)} <span className="text-sm font-normal text-slate-500">({g.streak})</span></p></div>
            <motion.div key={g.shake} animate={{ x: g.shake && !store.calm ? [0, -8, 8, -5, 5, 0] : 0 }}><p className="text-xs text-slate-500">SLA uptime</p><p className={`font-mono text-2xl font-bold ${slaPct < 35 ? "text-rose-300" : "text-emerald-300"}`}>{cfg.floor ? g.sla.toFixed(2) + "%" : "tidak dihitung"}</p>
              {cfg.floor > 0 && <div className="mt-1 h-1.5 rounded-full bg-slate-800"><div className={`h-full rounded-full ${slaPct < 35 ? "bg-rose-400" : "bg-emerald-400"}`} style={{ width: `${slaPct}%` }} /></div>}</motion.div>
            <div><p className="text-xs text-slate-500">Request {Math.min(g.total, g.ans.length + 1)} dari {g.total}</p>
              <div className="mt-1 h-1.5 rounded-full bg-slate-800"><div className="h-full rounded-full bg-cyan-400" style={{ width: `${(g.bar)}%` }} /></div>
              <div className="mt-2 flex gap-2">
                <button onClick={cache} disabled={!g.charges || !cfg.timed} className="flex items-center gap-1 rounded-md bg-cyan-400/15 px-2 py-1 text-xs text-cyan-200 disabled:opacity-30"><Snowflake className="h-3.5 w-3.5" aria-hidden />Cache (C)</button>
                <button onClick={hint} disabled={!g.charges || tut} className="flex items-center gap-1 rounded-md bg-amber-400/15 px-2 py-1 text-xs text-amber-200 disabled:opacity-30"><Bug className="h-3.5 w-3.5" aria-hidden />Hint (H)</button>
                <span className="self-center font-mono text-xs text-slate-500">x{g.charges}</span>
              </div></div>
          </section>
          {!tut && <div className="mt-3 flex justify-end gap-2 text-xs">
            {cfg.timed && <button onClick={() => { g.paused = true; rerender(); }} className="rounded-lg border border-slate-700 px-3 py-1.5 text-slate-300 hover:border-cyan-400/60">Jeda (P)</button>}
            <button onClick={() => { G.current = null; setPhase("menu"); rerender(); }} className="rounded-lg border border-slate-700 px-3 py-1.5 text-slate-300 hover:border-rose-400/60">Keluar ke menu</button>
          </div>}
          {g.freeze > 0 && <p className="mt-3 rounded-lg bg-cyan-400/10 p-2 text-center font-mono text-sm text-cyan-200">Auto-Cache aktif, timer beku {g.freeze.toFixed(1)}s</p>}
          {g.inc && <p role="alert" className="mt-3 flex items-start gap-2 rounded-lg border border-amber-400/50 bg-amber-400/10 p-3 text-sm text-amber-100"><Siren className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /><span><b className="font-mono">{g.inc.name}</b>. {g.inc.tip}</span></p>}
          {g.fb && !tut && <p role="status" className={`mt-3 rounded-lg p-3 text-sm ${g.fb.ok ? "bg-emerald-400/10 text-emerald-200" : "bg-rose-400/10 text-rose-200"}`}>{g.fb.msg}</p>}
          <section data-tour="card" className={`mt-4 grid min-h-[200px] gap-3 ${cfg.slots > 1 ? "md:grid-cols-3" : "mx-auto max-w-xl"}`}>
            {g.cards.map((c) => <RequestCard key={c.uid} id={c.uid} sc={c.sc} t={c.t} max={c.max} timed={cfg.timed} focused={cfg.slots > 1 && c.uid === g.focus} disabled={!!g.pause} onFocus={() => { g.focus = c.uid; rerender(); }} />)}
          </section>
          {g.pause && !tut && (
            <div className={`mx-auto mt-4 max-w-xl rounded-xl border p-4 ${g.pause.ok ? "border-emerald-400/50 bg-emerald-400/10" : "border-rose-400/50 bg-rose-400/10"}`}>
              <p className="font-mono text-sm font-semibold text-slate-100">{g.pause.ok ? "Benar" : "Kurang tepat"}: {nameOf(g.pause.code)}</p>
              <p className="mt-1 text-sm text-slate-300">{g.pause.why}</p>
              <button onClick={next} className="mt-3 rounded-lg bg-cyan-400 px-4 py-1.5 text-sm font-semibold text-slate-950">{g.spawned >= g.total ? "Lihat hasil" : "Request berikutnya (Enter)"}</button>
            </div>)}
          <section data-tour="buckets" className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
            {buckets.map((code, i) => <Bucket key={code} code={code} idx={i} disabled={!fc || !!g.pause || fc.gone.includes(code)} hot={tut && g.tour >= 3 && code === answerCode} onPick={() => fc && answer(fc.uid, code)} />)}
          </section>
        </main>
        {g.paused && <div role="dialog" aria-label="Game dijeda" className="fixed inset-0 z-30 grid place-items-center bg-slate-950/95"><div className="text-center"><p className="font-mono text-2xl font-bold text-slate-100">Dijeda</p><p className="mt-1 text-sm text-slate-400">Timer berhenti dan request disembunyikan.</p><button autoFocus onClick={() => { g.paused = false; rerender(); }} className="mt-4 rounded-lg bg-cyan-400 px-5 py-2 font-semibold text-slate-950">Lanjutkan (P)</button></div></div>}
        {tour && <Tour {...tour} />}
      </DndContext>);
  } else if (phase === "result" && res) {
    const tips = res.misses.map(([c]) => `${nameOf(c)}: ${CODES.find((x) => x.code === c)!.use}`);
    body = (
      <main className="mx-auto max-w-3xl px-4 py-10">
        <p className="font-mono text-sm text-slate-400">{MODE_LABEL[res.mode]}{res.failed ? ", SLA breach" : ", selesai"}{res.record && <span className="ml-2 rounded bg-amber-400/20 px-2 py-0.5 text-amber-200">Rekor baru</span>}</p>
        <h1 className="mt-1 bg-gradient-to-r from-cyan-300 via-emerald-300 to-amber-300 bg-clip-text font-mono text-3xl font-bold text-transparent sm:text-4xl">{res.rank}</h1>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {([["Skor", res.score], ["Akurasi", res.acc + "%"], ["SLA uptime", res.mode === "practice" || res.mode === "drill" ? "n/a" : res.uptime.toFixed(2) + "%"], ["Combo terbaik", "x" + res.streak]] as const).map(([k, v]) => <div key={k} className="rounded-xl border border-slate-800 bg-slate-900/70 p-3"><p className="text-xs text-slate-500">{k}</p><p className="font-mono text-xl font-bold text-slate-50">{v}</p></div>)}
        </div>
        {res.avgRt > 0 && <p className="mt-3 font-mono text-sm text-slate-400">Rata-rata waktu respons {res.avgRt.toFixed(1)} dtk, jawaban benar tercepat {res.fastest.toFixed(1)} dtk.</p>}
        <h2 className="mt-8 font-mono text-sm font-semibold text-slate-300">Akurasi per kategori</h2>
        <div className="mt-2 space-y-2">{Object.entries(res.byCat).map(([k, [ok, n]]) => <div key={k} className="flex items-center gap-3"><span className={`w-10 font-mono text-sm ${TONE[k].text}`}>{k}</span><div className="h-2 flex-1 rounded-full bg-slate-800"><div className={`h-full rounded-full ${TONE[k].bg.replace("/10", "")}`} style={{ width: n ? `${(ok / n) * 100}%` : 0 }} /></div><span className="w-16 text-right font-mono text-xs text-slate-400">{n ? `${ok}/${n}` : "belum ada"}</span></div>)}</div>
        <h2 className="mt-8 font-mono text-sm font-semibold text-slate-300">Weakness insights</h2>
        {tips.length ? <ul className="mt-2 space-y-2 text-sm text-slate-300">{tips.map((t) => <li key={t} className="rounded-lg bg-slate-900/70 p-3">{t}</li>)}</ul> : <p className="mt-2 text-sm text-emerald-300">Tidak ada status code yang meleset. Coba Boss Rush untuk tantangan berikutnya.</p>}
        {res.newBadges.length > 0 && <div className="mt-8 rounded-xl border border-amber-400/40 bg-amber-400/10 p-4"><p className="font-mono text-sm font-semibold text-amber-200">Lencana baru</p><ul className="mt-2 space-y-1 text-sm text-amber-100">{res.newBadges.map((b) => { const d = BADGES.find((x) => x.id === b)!; return <li key={b}><b>{d.name}</b>: {d.desc}</li>; })}</ul></div>}
        {res.review.length > 0 && <><h2 className="mt-8 font-mono text-sm font-semibold text-slate-300">Tinjau kesalahan</h2><ul className="mt-2 space-y-2 text-sm">{res.review.map((a, i) => { const sc = SCENARIOS.find((s) => s.id === a.sid)!; return <li key={i} className="rounded-lg bg-slate-900/70 p-3"><code className="font-mono text-xs text-slate-200">{sc.method} {sc.path}</code><p className="mt-1 text-slate-400">{a.pick ? `Jawabanmu ${a.pick}` : "Timeout"}, seharusnya <b className="text-emerald-300">{nameOf(a.code)}</b>. {sc.why}</p></li>; })}</ul></>}
        <div className="mt-8 flex flex-wrap gap-2 text-sm">
          <button onClick={() => start(res.mode)} className="flex items-center gap-2 rounded-lg bg-cyan-400 px-4 py-2 font-semibold text-slate-950"><RotateCcw className="h-4 w-4" />Main lagi</button>
          <button onClick={async () => { try { await navigator.clipboard.writeText(shareText(res)); flash("Ringkasan skor tersalin."); } catch { flash("Clipboard diblokir browser."); } }} className="flex items-center gap-2 rounded-lg bg-slate-800 px-4 py-2"><Share2 className="h-4 w-4" />Copy skor</button>
          <button onClick={() => drawCard(res)} className="flex items-center gap-2 rounded-lg bg-slate-800 px-4 py-2"><Download className="h-4 w-4" />Simpan kartu PNG</button>
          <button onClick={() => setPanel("hall")} className="flex items-center gap-2 rounded-lg bg-slate-800 px-4 py-2"><Trophy className="h-4 w-4" />Hall of Fame</button>
          <button onClick={() => { G.current = null; setPhase("menu"); }} className="flex items-center gap-2 rounded-lg bg-slate-800 px-4 py-2"><Home className="h-4 w-4" />Menu</button>
        </div>
      </main>);
  }

  return (
    <div className="flex min-h-screen flex-col">
      {header}<div className="flex-1">{body}</div>
      {toast && <p role="status" className="fixed bottom-16 left-1/2 z-[70] -translate-x-1/2 rounded-lg bg-slate-800 px-4 py-2 text-sm text-slate-100 shadow-lg">{toast}</p>}
      <footer className="border-t border-slate-800/80 py-4 text-center"><Signature /></footer>
      {panel === "cheat" && <CheatSheet onClose={() => setPanel(null)} />}
      {panel === "finder" && <Finder onClose={() => setPanel(null)} />}
      {panel === "badges" && <Badges store={store} onClose={() => setPanel(null)} />}
      {panel === "settings" && <SettingsPanel store={store} onChange={update} onReset={() => update({ ...DEFAULT, tutorialDone: true })} onTutorial={() => { setPanel(null); start("tutorial"); }} onClose={() => setPanel(null)} />}
      {panel === "about" && <About onClose={() => setPanel(null)} />}
      {panel === "hall" && <Hall store={store} onChange={update} onClose={() => setPanel(null)} />}
    </div>
  );
}
