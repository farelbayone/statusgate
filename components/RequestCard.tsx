"use client";
import { useState } from "react";
import { useDraggable } from "@dnd-kit/core";
import { Eye, Terminal, GripVertical } from "lucide-react";
import { TOKEN_LABEL, curl, rawJson, type Scenario } from "@/lib/scenarios";

const METHOD: Record<string, string> = { GET: "bg-cyan-400/15 text-cyan-300", POST: "bg-emerald-400/15 text-emerald-300", PUT: "bg-amber-400/15 text-amber-300", PATCH: "bg-amber-400/15 text-amber-300", DELETE: "bg-rose-400/15 text-rose-300" };
type P = { id: number; sc: Scenario; t: number; max: number; timed: boolean; focused: boolean; disabled: boolean; onFocus: () => void };

export default function RequestCard({ id, sc, t, max, timed, focused, disabled, onFocus }: P) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: String(id), disabled });
  const [view, setView] = useState<null | "json" | "curl">(null);
  const stop = (e: React.PointerEvent) => e.stopPropagation();
  const pct = max ? Math.max(0, (t / max) * 100) : 100;
  const body = sc.body === null ? "tanpa payload" : typeof sc.body === "string" ? sc.body : JSON.stringify(sc.body);
  return (
    <div ref={setNodeRef} {...attributes} {...listeners} onClick={onFocus}
      style={{ transform: transform ? `translate3d(${transform.x}px,${transform.y}px,0)` : undefined, zIndex: isDragging ? 30 : undefined }}
      className={`relative touch-none select-none rounded-2xl border bg-slate-900/90 p-4 shadow-lg ${disabled ? "" : "cursor-grab active:cursor-grabbing"} ${focused ? "border-cyan-400/70 ring-1 ring-cyan-400/40" : "border-slate-700"} ${isDragging ? "scale-[1.03] shadow-cyan-500/20" : ""}`}>
      <div className="flex items-center gap-2">
        <GripVertical className="h-4 w-4 text-slate-600" aria-hidden />
        <span className={`rounded px-2 py-0.5 font-mono text-xs font-bold ${METHOD[sc.method]}`}>{sc.method}</span>
        <code className="min-w-0 flex-1 truncate font-mono text-sm text-slate-100">{sc.path}</code>
        <button aria-label="Lihat raw JSON" onPointerDown={stop} onClick={(e) => { e.stopPropagation(); setView(view === "json" ? null : "json"); }} className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-cyan-300"><Eye className="h-4 w-4" /></button>
        <button aria-label="Lihat cURL" onPointerDown={stop} onClick={(e) => { e.stopPropagation(); setView(view === "curl" ? null : "curl"); }} className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-cyan-300"><Terminal className="h-4 w-4" /></button>
      </div>
      <dl className="mt-3 grid grid-cols-[4.5rem_1fr] gap-x-3 gap-y-1 text-xs">
        <dt className="text-slate-500">Token</dt><dd className="text-slate-200">{TOKEN_LABEL[sc.token]}</dd>
        <dt className="text-slate-500">Payload</dt><dd className="truncate font-mono text-slate-300">{body}</dd>
        <dt className="text-slate-500">Server</dt><dd className="text-slate-200">{sc.server}</dd>
      </dl>
      {view && <pre onPointerDown={stop} className="mt-3 max-h-48 cursor-text select-text overflow-auto rounded-lg bg-slate-950 p-3 font-mono text-[11px] leading-relaxed text-emerald-200">{view === "json" ? rawJson(sc) : curl(sc)}</pre>}
      {timed && <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-800" role="progressbar" aria-label="Sisa waktu" aria-valuenow={Math.round(t)}><div className={`h-full rounded-full ${pct < 30 ? "bg-rose-400" : pct < 60 ? "bg-amber-400" : "bg-emerald-400"}`} style={{ width: `${pct}%` }} /></div>}
    </div>
  );
}
