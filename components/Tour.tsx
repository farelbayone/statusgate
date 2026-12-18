"use client";
import { useEffect, useState } from "react";

type P = { target: string; title: string; text: string; tone?: "info" | "ok" | "bad"; action?: { label: string; onClick: () => void }; onSkip: () => void };
const TONE = { info: "border-cyan-400/60", ok: "border-emerald-400/60", bad: "border-rose-400/60" };

export default function Tour({ target, title, text, tone = "info", action, onSkip }: P) {
  const [r, setR] = useState<DOMRect | null>(null);
  useEffect(() => {
    const f = () => { const el = document.querySelector(target); setR(el ? el.getBoundingClientRect() : null); };
    f(); const id = setInterval(f, 150); window.addEventListener("resize", f);
    return () => { clearInterval(id); window.removeEventListener("resize", f); };
  }, [target]);
  return (
    <>
      {r && <div className="pointer-events-none fixed z-40 rounded-xl border-2 border-cyan-300 transition-all duration-200" style={{ left: r.left - 6, top: r.top - 6, width: r.width + 12, height: r.height + 12, boxShadow: "0 0 0 9999px rgba(2,6,23,.78), 0 0 28px rgba(34,211,238,.5)" }} />}
      <div role="dialog" aria-live="polite" className={`fixed inset-x-3 top-3 z-50 mx-auto max-w-lg rounded-2xl border ${TONE[tone]} bg-slate-900 p-4 shadow-2xl`}>
        <p className="font-mono text-sm font-semibold text-cyan-300">{title}</p>
        <p className="mt-1 text-sm leading-relaxed text-slate-200">{text}</p>
        <div className="mt-3 flex items-center justify-between">
          <button onClick={onSkip} className="text-xs text-slate-400 underline hover:text-slate-200">Lewati tutorial</button>
          {action && <button onClick={action.onClick} className="rounded-lg bg-cyan-400 px-4 py-1.5 text-sm font-semibold text-slate-950 hover:bg-cyan-300">{action.label}</button>}
        </div>
      </div>
    </>
  );
}
