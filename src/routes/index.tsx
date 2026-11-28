import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Check, Copy, ExternalLink, Loader2 } from "lucide-react";
import { executeTask } from "@/lib/api";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "ZustAI — Live Playground" }] }),
  component: Playground,
});

const DEFAULT_TEXT = "Urgent! Selling bright 3-room apt in Saburtalo, 82 sq.m, renovated, $135,000. Call anytime.";

function Panel({ step, title, children }: { step: string; title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-steel/20 bg-slate2/80 p-4">
      <h2 className="mb-3 font-mono text-sm uppercase tracking-[0.2em] text-steel"><span className="text-cyan">{step}</span> {title}</h2>
      {children}
    </section>
  );
}

function Playground() {
  const [text, setText] = useState(DEFAULT_TEXT);
  const [forceFail, setForceFail] = useState(false);
  const [copied, setCopied] = useState(false);
  const qc = useQueryClient();
  const run = useMutation({
    mutationFn: () => executeTask(text, forceFail),
    onSettled: () => { void qc.invalidateQueries({ queryKey: ["history"] }); void qc.invalidateQueries({ queryKey: ["stats"] }); },
  });
  const r = run.data;

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-8">
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-cyan">Vending-machine laser for AI</p>
        <h1 className="mt-2 text-3xl font-extrabold text-alabaster md:text-4xl">You only pay AI when its work passes the check.</h1>
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_420px]">
        <div className="space-y-4">
          <Panel step="1" title="Define AI task">
            <textarea value={text} onChange={(e) => setText(e.target.value)} rows={5}
              className="w-full resize-y rounded-lg border border-steel/20 bg-obsidian p-3 font-mono text-sm text-alabaster outline-hidden focus:border-cyan" />
          </Panel>
          <Panel step="2" title="Set outcome & bounty">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="mb-2 text-xs uppercase tracking-widest text-steel">Expected worker behaviour</p>
                <div className="inline-flex rounded-lg bg-obsidian p-1 font-mono text-sm">
                  <button onClick={() => setForceFail(false)} className={`rounded-md px-4 py-2 uppercase ${!forceFail ? "bg-mint text-obsidian shadow-[0_0_20px_rgb(16_232_138/0.5)]" : "text-steel"}`}>Valid</button>
                  <button onClick={() => setForceFail(true)} className={`rounded-md px-4 py-2 uppercase ${forceFail ? "bg-red-500 text-white shadow-[0_0_20px_rgb(239_68_68/0.5)]" : "text-steel"}`}>Hallucinate</button>
                </div>
              </div>
              <div>
                <p className="mb-2 text-xs uppercase tracking-widest text-steel">Bounty amount</p>
                <div className="rounded-lg bg-obsidian px-4 py-2 font-mono text-lg text-cyan">0.02 SOL</div>
              </div>
            </div>
          </Panel>
          <button disabled={run.isPending || !text.trim()} onClick={() => run.mutate()}
            className="flex w-full items-center justify-center gap-3 rounded-xl bg-mint py-4 font-mono text-lg font-semibold uppercase tracking-[0.2em] text-obsidian transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60">
            {run.isPending ? <><Loader2 className="size-5 animate-spin" /> Locking & verifying…</> : "Lock 0.02 SOL & Run"}
          </button>
          {run.isPending && <p className="text-center text-sm text-steel">Locking escrow on Solana Devnet, running the worker AI and verifying. This takes 5–15 seconds.</p>}
          {r?.rawOutput != null && (
            <Panel step="3" title="Worker output">
              <pre className="max-h-64 overflow-auto rounded-lg bg-obsidian p-3 font-mono text-xs text-alabaster/90">{r.rawOutput}</pre>
            </Panel>
          )}
        </div>

        <aside className={`h-fit rounded-2xl border p-5 ${r ? (r.passed ? "border-mint/60 shadow-[0_0_40px_rgb(16_232_138/0.15)]" : "border-red-500/60 shadow-[0_0_40px_rgb(239_68_68/0.15)]") : "border-steel/20"} bg-slate2/90`}>
          <h2 className="font-mono text-sm uppercase tracking-[0.2em] text-steel">Escrow result</h2>
          {run.isError && <div role="alert" className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300">{run.error.message}</div>}
          {!r && !run.isError && <p className="mt-6 text-sm text-steel">Run a task to see the verification proof and settlement here.</p>}
          {r && (
            <div className="mt-4 space-y-5">
              <div className={`rounded-xl px-4 py-3 text-center text-xl font-extrabold ${r.passed ? "bg-mint/15 text-mint" : "bg-red-500/15 text-red-400"}`}>
                {r.passed ? "PAID — Worker paid" : "REFUNDED — Client refunded"}
              </div>
              {r.data && (
                <dl className="grid grid-cols-2 gap-3">
                  {([["District", r.data.district], ["Rooms", r.data.rooms], ["Area", r.data.sqm == null ? undefined : `${String(r.data.sqm)} m²`], ["Price", typeof r.data.price === "number" ? `$${r.data.price.toLocaleString()}` : r.data.price]] as const).map(([k, v]) => (
                    <div key={k} className="rounded-lg bg-obsidian p-3"><dt className="text-xs uppercase text-steel">{k}</dt><dd className={`mt-1 font-semibold ${v == null ? "text-red-400" : "text-alabaster"}`}>{v == null ? "missing" : String(v)}</dd></div>
                  ))}
                </dl>
              )}
              <div>
                <p className="mb-1 text-xs uppercase tracking-widest text-steel">SHA-256 proof</p>
                <div className="flex items-start gap-2 rounded-lg bg-obsidian p-3">
                  <code className="min-w-0 flex-1 break-all font-mono text-xs text-cyan">{r.sha256Hash}</code>
                  <button aria-label="Copy hash" className="shrink-0 text-steel hover:text-alabaster"
                    onClick={() => { void navigator.clipboard.writeText(r.sha256Hash); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>
                    {copied ? <Check className="size-4 text-mint" /> : <Copy className="size-4" />}
                  </button>
                </div>
              </div>
              {!r.passed && r.errors.length > 0 && (
                <div>
                  <p className="mb-1 text-xs uppercase tracking-widest text-steel">Verification errors</p>
                  <ul className="space-y-1 text-sm text-red-300">{r.errors.map((e, i) => <li key={i}>• {e}</li>)}</ul>
                </div>
              )}
              <a href={r.explorerLink} target="_blank" rel="noreferrer"
                className="flex items-center justify-center gap-2 rounded-lg border border-cyan/50 py-2.5 font-mono text-sm uppercase tracking-widest text-cyan hover:bg-cyan/10">
                View on Solana Explorer <ExternalLink className="size-4" />
              </a>
            </div>
          )}
        </aside>
      </div>
    </main>
  );
}
