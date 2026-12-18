"use client";
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { CODES, cat, TONE } from "@/lib/codes";
import { BADGES } from "@/lib/badges";
import { TREE, type TNode } from "@/lib/tree";
import { MODE_LABEL, download, mergeRuns, parseBackup, parseImport, shareCode, type Run, type Store } from "@/lib/storage";
import Signature from "./Signature";

function Shell({ title, onClose, side, children }: { title: string; onClose: () => void; side?: boolean; children: React.ReactNode }) {
  useEffect(() => { const f = (e: KeyboardEvent) => e.key === "Escape" && onClose(); window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f); }, [onClose]);
  return (
    <div className="fixed inset-0 z-[60] flex bg-slate-950/70 backdrop-blur-sm" onClick={onClose}>
      <div role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}
        className={`flex max-h-full flex-col border-slate-700 bg-slate-900 ${side ? "ml-auto h-full w-full max-w-md border-l" : "m-auto w-full max-w-2xl rounded-2xl border"}`}>
        <div className="flex items-center justify-between border-b border-slate-800 p-4">
          <h2 className="font-mono text-base font-semibold text-slate-100">{title}</h2>
          <button aria-label="Tutup" onClick={onClose} className="rounded p-1 text-slate-400 hover:bg-slate-800"><X className="h-5 w-5" /></button>
        </div>
        <div className="overflow-y-auto p-4">{children}</div>
      </div>
    </div>
  );
}

export function CheatSheet({ onClose }: { onClose: () => void }) {
  return (
    <Shell title="HTTP status code cheat sheet" onClose={onClose} side>
      <ul className="space-y-3">
        {CODES.map((c) => { const t = TONE[cat(c.code)]; return (
          <li key={c.code} className={`rounded-xl border ${t.border} ${t.bg} p-3`}>
            <p className={`font-mono text-sm font-bold ${t.text}`}>{c.code} {c.name}</p>
            <p className="mt-1 text-sm text-slate-200">{c.desc}</p>
            <p className="mt-1 text-xs text-slate-400">Contoh: {c.use}</p>
          </li>); })}
      </ul>
    </Shell>
  );
}

export function About({ onClose }: { onClose: () => void }) {
  return (
    <Shell title="Tentang StatusGate" onClose={onClose}>
      <p className="text-sm leading-relaxed text-slate-300">StatusGate melatih intuisi HTTP status code lewat permainan. Kamu menjadi API Gateway: setiap request harus masuk ke status code yang benar sebelum waktu habis. Semua data tersimpan di browser kamu lewat localStorage, tanpa server dan tanpa akun.</p>
      <p className="mt-3 text-sm text-slate-400">Dibuat dengan Next.js, TypeScript, Tailwind CSS, Framer Motion, dnd-kit, dan Lucide.</p>
      <div className="mt-6 rounded-xl border border-slate-700 bg-slate-950/60 p-4"><Signature big /></div>
    </Shell>
  );
}

type Tab = "all" | "arcade" | "boss" | "daily" | "sudden" | "log";
function Spark({ vals }: { vals: number[] }) {
  const W = 300, H = 56;
  const pts = vals.map((v, i) => `${(i / (vals.length - 1)) * W},${H - (v / 100) * (H - 8) - 4}`).join(" ");
  return <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="mt-3 h-14 w-full rounded-lg bg-slate-950/60" role="img" aria-label={`Tren akurasi ${vals.length} ronde terakhir, dari ${vals[0]} persen ke ${vals[vals.length - 1]} persen`}><polyline points={pts} fill="none" stroke="#34d399" strokeWidth="2" vectorEffect="non-scaling-stroke" /></svg>;
}

export function Hall({ store, onChange, onClose }: { store: Store; onChange: (p: Partial<Store>) => void; onClose: () => void }) {
  const [tab, setTab] = useState<Tab>("all");
  const [text, setText] = useState("");
  const [msg, setMsg] = useState("");
  const [sure, setSure] = useState(false);
  const [who, setWho] = useState("");
  const scored = store.runs.filter((r) => r.mode !== "practice" && r.mode !== "drill" && (!who || r.nick === who));
  const rows = (tab === "log" ? store.runs.filter((r) => !who || r.nick === who).sort((a, b) => b.date - a.date) : scored.filter((r) => tab === "all" || r.mode === tab).sort((a, b) => b.score - a.score)).slice(0, 25);
  const trend = store.runs.filter((r) => !who || r.nick === who).sort((a, b) => a.date - b.date).slice(-20).map((r) => r.acc);
  const best = [...scored].sort((a, b) => b.score - a.score)[0];
  const doImport = () => {
    const r = parseImport(text); const b = parseBackup(text);
    if (!r && !b) return setMsg("Format tidak dikenali. Tempel JSON backup atau kode yang diawali SG1.");
    const patch: Partial<Store> = {}; let added = 0;
    if (r) { const merged = mergeRuns(store.runs, r); added = merged.length - store.runs.length; patch.runs = merged; }
    if (b) {
      const stats = { ...store.stats };
      for (const [k, v] of Object.entries(b.stats ?? {})) { const c = stats[k]; if (!c || v[1] > c[1]) stats[k] = v; }
      patch.stats = stats; patch.badges = [...new Set([...store.badges, ...(b.badges ?? [])])]; patch.xp = Math.max(store.xp, b.xp ?? 0);
      patch.dailyStreak = Math.max(store.dailyStreak, b.dailyStreak ?? 0); if (b.dailyLast && b.dailyLast > store.dailyLast) patch.dailyLast = b.dailyLast;
    }
    onChange(patch); setMsg(`${added} skor baru diimpor${b ? ", statistik dan lencana digabungkan" : ""}.`); setText("");
  };
  const copy = async (s: string, ok: string) => { try { await navigator.clipboard.writeText(s); setMsg(ok); } catch { setMsg("Clipboard diblokir browser. Salin manual dari kotak impor."); } };
  const tabs: [Tab, string][] = [["all", "All"], ["arcade", "Arcade"], ["boss", "Boss Rush"], ["daily", "Daily"], ["sudden", "Sudden Death"], ["log", "Riwayat"]];
  return (
    <Shell title="Local Hall of Fame" onClose={onClose}>
      <div className="flex flex-wrap gap-2" role="tablist">
        {tabs.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`rounded-lg px-3 py-1.5 text-sm ${tab === k ? "bg-cyan-400 font-semibold text-slate-950" : "bg-slate-800 text-slate-300 hover:bg-slate-700"}`}>{l}</button>)}
      </div>
      {trend.length >= 2 && <div className="mt-4"><p className="text-xs text-slate-400">Tren akurasi {trend.length} ronde terakhir</p><Spark vals={trend} /></div>}
      {new Set(store.runs.map((r) => r.nick)).size > 1 && <label className="mt-3 block text-xs text-slate-400">Profil
        <select value={who} onChange={(e) => setWho(e.target.value)} className="ml-2 rounded-md border border-slate-700 bg-slate-950 px-2 py-1 text-slate-200"><option value="">Semua nickname</option>{[...new Set(store.runs.map((r) => r.nick))].map((n) => <option key={n} value={n}>{n}</option>)}</select></label>}
      {rows.length === 0 ? <p className="mt-4 rounded-lg border border-dashed border-slate-700 p-6 text-center text-sm text-slate-400">Belum ada skor di sini. Main satu ronde Arcade atau Boss Rush untuk mengisi papan.</p> : (
        <div className="mt-4 overflow-x-auto"><table className="w-full text-left text-sm"><thead className="text-xs text-slate-500"><tr><th className="py-1 pr-2">#</th><th>Nickname</th><th>Mode</th><th className="text-right">Skor</th><th className="text-right">Uptime</th><th className="pl-3">Rank</th></tr></thead>
          <tbody>{rows.map((r, i) => <tr key={r.id} className="border-t border-slate-800 text-slate-200"><td className="py-1.5 pr-2 text-slate-500">{i + 1}</td><td>{r.nick}</td><td>{MODE_LABEL[r.mode]}</td><td className="text-right font-mono">{r.score}</td><td className="text-right font-mono">{r.uptime.toFixed(2)}%</td><td className="pl-3 text-xs text-slate-400">{r.rank}</td></tr>)}</tbody></table></div>)}
      <div className="mt-5 flex flex-wrap gap-2 text-sm">
        <button onClick={() => download("statusgate-backup.json", JSON.stringify({ version: 2, nick: store.nick, runs: store.runs, stats: store.stats, badges: store.badges, xp: store.xp, dailyLast: store.dailyLast, dailyStreak: store.dailyStreak }, null, 2))} className="rounded-lg bg-slate-800 px-3 py-1.5 hover:bg-slate-700">Export backup lengkap</button>
        <button disabled={!best} onClick={() => best && copy(shareCode(best), "Kode skor terbaik tersalin.")} className="rounded-lg bg-slate-800 px-3 py-1.5 hover:bg-slate-700 disabled:opacity-40">Copy shareable code</button>
        <button onClick={() => (sure ? (onChange({ runs: [] }), setSure(false), setMsg("Semua skor dihapus.")) : setSure(true))} className="rounded-lg bg-rose-500/20 px-3 py-1.5 text-rose-200 hover:bg-rose-500/30">{sure ? "Klik lagi untuk hapus semua skor" : "Reset Scores"}</button>
      </div>
      <label className="mt-4 block text-xs text-slate-400">Import dari JSON backup atau kode SG1
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 p-2 font-mono text-xs text-slate-200" placeholder='{"runs":[...]} atau SG1.xxxx' /></label>
      <button disabled={!text.trim()} onClick={doImport} className="mt-2 rounded-lg bg-cyan-400 px-3 py-1.5 text-sm font-semibold text-slate-950 disabled:opacity-40">Import skor</button>
      {msg && <p role="status" className="mt-3 text-sm text-emerald-300">{msg}</p>}
    </Shell>
  );
}

export function Finder({ onClose }: { onClose: () => void }) {
  const [stack, setStack] = useState<TNode[]>([TREE]);
  const [code, setCode] = useState<number | null>(null);
  const node = stack[stack.length - 1];
  const info = CODES.find((c) => c.code === code);
  return (
    <Shell title="Pencari status code" onClose={onClose}>
      {info ? (
        <div className={`rounded-xl border p-4 ${TONE[cat(info.code)].border} ${TONE[cat(info.code)].bg}`}>
          <p className={`font-mono text-2xl font-bold ${TONE[cat(info.code)].text}`}>{info.code} {info.name}</p>
          <p className="mt-2 text-sm text-slate-200">{info.desc}</p>
          <p className="mt-1 text-xs text-slate-400">Contoh: {info.use}</p>
          <button onClick={() => { setStack([TREE]); setCode(null); }} className="mt-4 rounded-lg bg-slate-800 px-3 py-1.5 text-sm hover:bg-slate-700">Mulai lagi</button>
        </div>
      ) : (
        <>
          <p className="font-mono text-base text-slate-100">{node.q}</p>
          <div className="mt-3 grid gap-2">{node.opts.map((o) => <button key={o.l} onClick={() => (typeof o.n === "number" ? setCode(o.n) : setStack([...stack, o.n]))} className="rounded-lg border border-slate-700 bg-slate-800/60 px-3 py-2 text-left text-sm text-slate-200 hover:border-cyan-400/60">{o.l}</button>)}</div>
          {stack.length > 1 && <button onClick={() => setStack(stack.slice(0, -1))} className="mt-3 text-xs text-slate-400 underline">Kembali</button>}
        </>
      )}
    </Shell>
  );
}

export function Badges({ store, onClose }: { store: Store; onClose: () => void }) {
  return (
    <Shell title={`Lencana (${store.badges.length}/${BADGES.length})`} onClose={onClose}>
      <ul className="grid gap-2 sm:grid-cols-2">{BADGES.map((b) => { const on = store.badges.includes(b.id); return (
        <li key={b.id} className={`rounded-xl border p-3 ${on ? "border-amber-400/50 bg-amber-400/10" : "border-slate-800 bg-slate-950/50 opacity-60"}`}>
          <p className={`font-mono text-sm font-semibold ${on ? "text-amber-200" : "text-slate-300"}`}>{on ? "★ " : ""}{b.name}</p>
          <p className="mt-1 text-xs text-slate-400">{b.desc}</p>
        </li>); })}</ul>
    </Shell>
  );
}

export function SettingsPanel({ store, onChange, onTutorial, onReset, onClose }: { store: Store; onChange: (p: Partial<Store>) => void; onTutorial: () => void; onReset: () => void; onClose: () => void }) {
  const [sure, setSure] = useState(false);
  const D: [Store["difficulty"], string, string][] = [["easy", "Easy", "waktu lebih lama, penalti ringan"], ["normal", "Normal", "standar"], ["hard", "Hard", "waktu lebih singkat, penalti berat"]];
  return (
    <Shell title="Pengaturan" onClose={onClose}>
      <p className="text-sm font-semibold text-slate-200">Kesulitan (Arcade dan Boss Rush)</p>
      <div className="mt-2 grid gap-2 sm:grid-cols-3">{D.map(([k, l, d]) => <button key={k} aria-pressed={store.difficulty === k} onClick={() => onChange({ difficulty: k })} className={`rounded-lg border p-3 text-left text-sm ${store.difficulty === k ? "border-cyan-400 bg-cyan-400/10" : "border-slate-700 hover:border-slate-500"}`}><b className="text-slate-100">{l}</b><span className="block text-xs text-slate-400">{d}</span></button>)}</div>
      <p className="mt-2 text-xs text-slate-500">Daily Challenge dan Sudden Death selalu memakai aturan standar agar adil.</p>
      <label className="mt-5 flex items-center gap-3 text-sm text-slate-200"><input type="checkbox" checked={store.sound} onChange={(e) => onChange({ sound: e.target.checked })} />Efek suara</label>
      <label className="mt-3 block text-sm text-slate-200">Volume
        <input type="range" min={0.1} max={1} step={0.1} value={store.volume} onChange={(e) => onChange({ volume: +e.target.value })} className="ml-3 align-middle" /></label>
      <label className="mt-3 flex items-center gap-3 text-sm text-slate-200"><input type="checkbox" checked={store.calm} onChange={(e) => onChange({ calm: e.target.checked })} />Kurangi efek kilat dan getar layar</label>
      <button onClick={onTutorial} className="mt-5 rounded-lg bg-slate-800 px-3 py-1.5 text-sm hover:bg-slate-700">Ulangi tutorial</button>
      <div className="mt-6 border-t border-slate-800 pt-4"><p className="text-xs text-slate-500">Menghapus skor, lencana, XP, dan statistik di browser ini. Ekspor backup dulu kalau perlu.</p>
        <button onClick={() => (sure ? (onReset(), setSure(false), onClose()) : setSure(true))} className="mt-2 rounded-lg bg-rose-500/20 px-3 py-1.5 text-sm text-rose-200 hover:bg-rose-500/30">{sure ? "Klik lagi untuk hapus semua data" : "Hapus semua data"}</button></div>
    </Shell>
  );
}
