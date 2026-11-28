import { Check, Copy, ExternalLink, ShieldCheck } from "lucide-react";
import { useState } from "react";
import type { BalanceSnapshot, ExecuteResult } from "@/lib/api";

function sol(value: number | null | undefined) {
  return value == null ? "Unavailable" : `${value.toFixed(9).replace(/0+$/, "").replace(/\.$/, "")} SOL`;
}
function ms(value: number | null) {
  return value == null ? "Unavailable" : `${value} ms`;
}

export function ResultPanel({ result, onVerify }: { result: ExecuteResult; onVerify: (pda: string, rawOutput: string | null) => void }) {
  const [copied, setCopied] = useState(false);
  const paid = result.status === "PAID";
  const workerError = result.errors.some((error) => error.includes("Worker failed:"));

  return (
    <section className="rounded-2xl border border-steel/20 bg-slate2/90 p-5">
      <div className={`rounded-xl px-4 py-3 text-center text-xl font-extrabold ${paid ? "bg-mint/15 text-mint" : "bg-destructive/15 text-destructive"}`}>
        {paid ? "PAID — Worker paid" : "REFUNDED — Client refunded"}
      </div>
      {result.simulatedHallucination && <p className="mt-3 rounded-lg border border-cyan/30 bg-cyan/10 p-3 text-sm text-cyan">Simulated failure (demo agent profile)</p>}

      {paid ? (
        <div className="mt-5 space-y-5">
          <div className="rounded-lg border border-steel/20 bg-obsidian p-3 text-xs leading-relaxed text-steel">
            <p>PAID means the output passed these checks: valid JSON, a non-empty district, a positive whole number of rooms, and positive numbers for area and price.</p>
            <p className="mt-1">Checks cover format and types. They do not compare values with the original listing.</p>
          </div>
          {result.data && (
            <dl className="grid grid-cols-2 gap-3">
              {([
                ["District", result.data.district],
                ["Rooms", result.data.rooms],
                ["Area", result.data.sqm == null ? undefined : `${String(result.data.sqm)} m²`],
                ["Price", typeof result.data.price === "number" ? `$${result.data.price.toLocaleString()}` : result.data.price],
              ] as const).map(([label, value]) => (
                <div key={label} className="rounded-lg bg-obsidian p-3">
                  <dt className="text-xs uppercase text-steel">{label}</dt>
                  <dd className={`mt-1 break-words font-semibold ${value == null ? "text-destructive" : "text-alabaster"}`}>{value == null ? "missing" : String(value)}</dd>
                </div>
              ))}
            </dl>
          )}
          {result.sha256Hash && (
            <div>
              <p className="mb-1 text-xs uppercase tracking-widest text-steel">SHA-256</p>
              <div className="flex items-start gap-2 rounded-lg bg-obsidian p-3">
                <code className="min-w-0 flex-1 break-all font-mono text-xs text-cyan">{result.sha256Hash}</code>
                <button
                  aria-label="Copy SHA-256 hash"
                  className="shrink-0 text-steel hover:text-alabaster"
                  onClick={() => {
                    void navigator.clipboard.writeText(result.sha256Hash ?? "");
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1500);
                  }}
                >
                  {copied ? <Check className="size-4 text-mint" /> : <Copy className="size-4" />}
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="mt-5">
          <p className="mb-2 text-xs uppercase tracking-widest text-steel">{workerError ? "Worker error" : "Why it failed"}</p>
          {result.errors.length ? (
            <ul className="space-y-1 text-sm text-destructive">{result.errors.map((error, index) => <li key={`${error}-${index}`}>• {error}</li>)}</ul>
          ) : <p className="text-sm text-steel">No failure reason returned.</p>}
        </div>
      )}

      <div className="mt-5">
        <h3 className="mb-2 font-mono text-xs uppercase tracking-[0.2em] text-steel">Worker Output</h3>
        <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-obsidian p-3 font-mono text-xs text-alabaster/90">{result.rawOutput ?? "No worker output returned."}</pre>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <Metric label="Lock time" value={ms(result.telemetry.lockMs)} />
        <Metric label="Settle time" value={ms(result.telemetry.settleMs)} />
        <Metric label="Total fee" value={sol(result.telemetry.totalFeeSol)} />
      </div>
      <div className="mt-3 space-y-2">
        <BalanceRow label="Before" value={result.balances.before} />
        <BalanceRow label="After lock" value={result.balances.afterLock} />
        <BalanceRow label="After settlement" value={result.balances.afterSettle} />
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <TxLink href={result.lockLink}>Lock transaction</TxLink>
        <TxLink href={result.explorerLink}>Settlement transaction</TxLink>
        <TxLink href={result.escrowLink}>Escrow account</TxLink>
        {result.escrowPda && (
          <button onClick={() => onVerify(result.escrowPda ?? "", result.rawOutput)} className="inline-flex items-center gap-2 rounded-lg border border-mint/50 px-3 py-2 font-mono text-xs uppercase tracking-wide text-mint hover:bg-mint/10">
            <ShieldCheck className="size-4" /> Verify Proof
          </button>
        )}
      </div>
    </section>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return <div className="rounded-lg bg-obsidian p-3"><p className="text-xs uppercase text-steel">{label}</p><p className="mt-1 font-mono text-sm text-alabaster">{value}</p></div>;
}
function BalanceRow({ label, value }: { label: string; value: BalanceSnapshot }) {
  return <div className="grid gap-1 rounded-lg bg-obsidian px-3 py-2 text-xs sm:grid-cols-3 sm:gap-2"><span className="uppercase text-steel">{label}</span><span className="font-mono text-alabaster sm:text-right">Client {sol(value.client)}</span><span className="font-mono text-alabaster sm:text-right">Worker {sol(value.worker)}</span></div>;
}
function TxLink({ href, children }: { href: string | null; children: React.ReactNode }) {
  if (!href) return null;
  return <a href={href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-lg border border-cyan/50 px-3 py-2 font-mono text-xs uppercase tracking-wide text-cyan hover:bg-cyan/10">{children}<ExternalLink className="size-3.5" /></a>;
}
