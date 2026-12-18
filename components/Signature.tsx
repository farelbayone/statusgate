const GH = (
  <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0" fill="currentColor" aria-hidden>
    <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
  </svg>
);
const URL = "https://github.com/farelbayone";

export default function Signature({ big = false }: { big?: boolean }) {
  if (big)
    return (
      <div className="sig text-left">
        <p className="text-lg text-slate-300">
          Built with <span className="sig-heart">♥</span> by{" "}
          <a href={URL} target="_blank" rel="noopener noreferrer" className="sig-name font-semibold text-slate-50">Farel Bayone Meijabar</a>
        </p>
        <pre className="mt-3 overflow-x-auto rounded-lg border border-slate-800 bg-slate-950 p-3 font-mono text-xs leading-relaxed text-slate-400"><span className="text-emerald-300">HTTP/1.1 200 OK</span>{"\n"}X-Built-With: ♥{"\n"}X-Author: Farel Bayone Meijabar{"\n"}Link: &lt;{URL}&gt;; rel=&quot;author&quot;</pre>
        <a href={URL} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-2 rounded-lg bg-slate-800 px-3 py-1.5 text-sm text-slate-200 hover:bg-slate-700">{GH}Lihat profil GitHub</a>
      </div>
    );
  return (
    <a href={URL} target="_blank" rel="noopener noreferrer" aria-label="Built with love by Farel Bayone Meijabar, buka profil GitHub"
      className="sig inline-flex items-center gap-3 rounded-lg border border-slate-700 bg-slate-900/80 py-1.5 pl-1.5 pr-3 text-sm transition hover:border-emerald-400/60 hover:bg-slate-900">
      <span className="rounded-md bg-emerald-400/15 px-2 py-1 font-mono text-xs font-bold text-emerald-300">200 OK</span>
      <span className="text-slate-400">Built with <span className="sig-heart">♥</span> by <span className="sig-name font-semibold text-slate-100">Farel Bayone Meijabar</span></span>
      <span className="text-slate-500 transition group-hover:text-slate-200">{GH}</span>
    </a>
  );
}
