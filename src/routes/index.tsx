import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { ProofDialog } from "@/components/ProofDialog";
import { ResultPanel } from "@/components/ResultPanel";
import { agentBadge, canRunAgent, firstRunnableAgent } from "@/lib/agents";
import { executeBatch, executeTask, type BatchItem } from "@/lib/api";
import { agentsQuery, balancesQuery, historyQuery } from "@/lib/queries";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ZustAI — Pay-on-Proof AI Escrow Playground" },
      { name: "description", content: "Lock a Devnet micro-bounty, run an AI worker, and settle only when its output passes automated checks." },
      { property: "og:title", content: "ZustAI — Pay-on-Proof AI Escrow Playground" },
      { property: "og:description", content: "Run real Devnet escrows with automated format and type checks before payment." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Playground,
});

const DEFAULT_TEXT = "Urgent! Selling bright 3-room apt in Saburtalo, 82 sq.m, renovated, $135,000. Call anytime.";
const BATCH_CONFIRMATION = "Creates up to 3 Devnet escrows, includes 1 simulated failure, ignores auto-block and affects the agent's reputation.";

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
  const [autoBlock, setAutoBlock] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [proof, setProof] = useState<{ pda: string; rawOutput: string | null } | null>(null);
  const qc = useQueryClient();
  const agents = useQuery({ ...agentsQuery, refetchOnMount: "always" });
  const workerBalances = useQuery({ ...balancesQuery, refetchOnMount: "always" });

  useEffect(() => {
    if (!agents.data?.length) return;
    if (selectedId && agents.data.some((agent) => agent.id === selectedId)) return;
    setSelectedId(firstRunnableAgent(agents.data)?.id ?? agents.data.find((agent) => agent.configured)?.id ?? null);
  }, [agents.data, selectedId]);

  const refreshLiveData = () => {
    void qc.invalidateQueries({ queryKey: agentsQuery.queryKey });
    void qc.invalidateQueries({ queryKey: balancesQuery.queryKey });
    void qc.invalidateQueries({ queryKey: historyQuery.queryKey });
  };
  const run = useMutation({
    mutationFn: () => executeTask(text, selectedId ?? "", forceFail, autoBlock),
    onSettled: refreshLiveData,
  });
  const batch = useMutation({
    mutationFn: () => executeBatch(text, selectedId ?? ""),
    onSettled: refreshLiveData,
  });
  const pending = run.isPending || batch.isPending;

  useEffect(() => {
    if (!pending) return;
    setElapsed(0);
    const started = Date.now();
    const timer = window.setInterval(() => setElapsed(Math.floor((Date.now() - started) / 1000)), 1000);
    return () => window.clearInterval(timer);
  }, [pending]);

  const selected = agents.data?.find((agent) => agent.id === selectedId);
  const canRun = canRunAgent(selected, autoBlock) && Boolean(text.trim()) && !pending;
  const canBatch = Boolean(selected?.configured && text.trim()) && !pending;
  const walletFor = (id: string) => workerBalances.data?.workers.find((worker) => worker.id === id);

  return (
    <main className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-8">
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-cyan">Pay-on-proof AI escrow</p>
        <h1 className="mt-2 text-3xl font-extrabold text-alabaster md:text-4xl">You only pay AI when its work passes the check.</h1>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(360px,440px)]">
        <div className="min-w-0 space-y-4">
          <Panel step="1" title="Define AI task">
            <label htmlFor="task-text" className="sr-only">Task text</label>
            <textarea id="task-text" value={text} onChange={(event) => setText(event.target.value)} rows={5}
              className="w-full resize-y rounded-lg border border-steel/20 bg-obsidian p-3 font-mono text-sm text-alabaster outline-none focus:border-cyan" />
          </Panel>

          <Panel step="2" title="Choose worker agent">
            <p className="mb-3 text-xs leading-relaxed text-steel">Select an autonomous worker agent — each holds its own Solana Devnet wallet and live on-chain reputation.</p>
            {agents.isLoading ? (
              <div className="flex justify-center p-6 text-cyan"><Loader2 className="size-6 animate-spin" /></div>
            ) : agents.isError ? (
              <div role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">{agents.error.message}</div>
            ) : !agents.data?.length ? (
              <p className="p-3 text-sm text-steel">No agents returned by the backend.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {agents.data.map((agent) => {
                  const badge = agentBadge(agent);
                  const wallet = walletFor(agent.id);
                  return (
                    <button
                      key={agent.id}
                      type="button"
                      disabled={!agent.configured}
                      aria-pressed={selectedId === agent.id}
                      onClick={() => setSelectedId(agent.id)}
                      className={`rounded-xl border p-4 text-left transition disabled:cursor-not-allowed disabled:opacity-45 ${selectedId === agent.id ? "border-cyan bg-cyan/5" : "border-steel/20 bg-obsidian hover:border-steel/50"}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div><p className="font-semibold text-alabaster">{agent.name}</p><p className="mt-1 break-all font-mono text-xs text-steel">{agent.worker}</p></div>
                        <div className="flex shrink-0 flex-col items-end gap-1">
                          <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${badge === "Blocked" ? "bg-destructive/15 text-destructive" : badge === "New" ? "bg-cyan/15 text-cyan" : "bg-mint/15 text-mint"}`}>{badge}</span>
                          {!agent.configured && <span className="text-xs text-steel">Unconfigured</span>}
                        </div>
                      </div>
                      {agent.configured ? (
                        <dl className="mt-4 grid grid-cols-2 gap-2 text-xs">
                          <div><dt className="text-steel">Balance</dt><dd className="mt-1 font-mono text-alabaster">{wallet?.sol == null ? "Unavailable" : `${wallet.sol.toFixed(4)} SOL`}</dd></div>
                          <div><dt className="text-steel">Pass rate</dt><dd className="mt-1 font-mono text-alabaster">{agent.passRate == null ? "No history" : `${Math.round(agent.passRate)}%`}</dd></div>
                          <div><dt className="text-steel">Paid</dt><dd className="mt-1 font-mono text-mint">{agent.paid}</dd></div>
                          <div><dt className="text-steel">Refunded</dt><dd className="mt-1 font-mono text-destructive">{agent.refunded}</dd></div>
                        </dl>
                      ) : <p className="mt-4 text-xs text-steel">No stats available.</p>}
                    </button>
                  );
                })}
              </div>
            )}
          </Panel>

          <Panel step="3" title="Settlement rules">
            <div className="flex items-start justify-between gap-4 rounded-lg bg-obsidian p-3">
              <div><p className="text-sm font-semibold text-alabaster">Auto-block</p><p className="mt-1 text-xs text-steel">Block agents below 70% pass rate (after 3 settled tasks)</p></div>
              <button type="button" role="switch" aria-checked={autoBlock} aria-label="Auto-block agents below 70 percent pass rate" onClick={() => setAutoBlock((value) => !value)}
                className={`relative h-7 w-12 shrink-0 rounded-full transition ${autoBlock ? "bg-mint" : "bg-steel/30"}`}>
                <span className={`absolute top-1 size-5 rounded-full bg-alabaster transition ${autoBlock ? "left-6" : "left-1"}`} />
              </button>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <p className="mb-2 text-xs uppercase tracking-widest text-steel">Fault injection (demo)</p>
                <div className="inline-flex max-w-full rounded-lg bg-obsidian p-1 font-mono text-xs">
                  <button disabled={pending} onClick={() => setForceFail(false)} className={`rounded-md px-3 py-2 uppercase ${!forceFail ? "bg-mint text-obsidian" : "text-steel"}`}>Live agent</button>
                  <button disabled={pending} onClick={() => setForceFail(true)} className={`rounded-md px-3 py-2 uppercase ${forceFail ? "bg-destructive text-destructive-foreground" : "text-steel"}`}>Simulate failure</button>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-steel">Use Simulate Failure to test automatic on-chain escrow refunds.</p>
                {forceFail && <p className="mt-1 text-xs leading-relaxed text-cyan">Uses fixed invalid output to demonstrate a refund.</p>}
              </div>
              <div><p className="mb-2 text-xs uppercase tracking-widest text-steel">Bounty amount</p><div className="rounded-lg bg-obsidian px-4 py-2 font-mono text-lg text-cyan">0.02 SOL</div></div>
            </div>
          </Panel>

          <div className="space-y-3">
            <button disabled={!canRun} onClick={() => { batch.reset(); run.mutate(); }}
              className="flex w-full items-center justify-center gap-3 rounded-xl bg-mint py-4 font-mono text-base font-semibold uppercase tracking-[0.15em] text-obsidian transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50">
              {run.isPending ? <Loader2 className="size-5 animate-spin" /> : null} Lock 0.02 SOL & Run
            </button>
            <button disabled={!canBatch} onClick={() => { if (window.confirm(BATCH_CONFIRMATION)) { run.reset(); batch.mutate(); } }}
              className="flex w-full items-center justify-center gap-3 rounded-xl border border-cyan/50 py-3 font-mono text-sm font-semibold uppercase tracking-[0.1em] text-cyan transition hover:bg-cyan/10 disabled:cursor-not-allowed disabled:opacity-50">
              {batch.isPending ? <Loader2 className="size-5 animate-spin" /> : null} Run batch: 3 escrows (0.06 SOL)
            </button>
            {pending && <p role="status" className="text-center font-mono text-sm text-steel">Transaction in progress · {elapsed}s elapsed</p>}
            {selected?.blocked && autoBlock && <p className="text-center text-xs text-destructive">This agent is blocked. Turn off auto-block for a single run, or use batch.</p>}
          </div>
        </div>

        <aside className="min-w-0 lg:sticky lg:top-24">
          <h2 className="mb-3 font-mono text-sm uppercase tracking-[0.2em] text-steel">Latest escrow result</h2>
          {run.isError && <div role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">{run.error.message}</div>}
          {run.data ? <ResultPanel result={run.data} onVerify={(pda, rawOutput) => setProof({ pda, rawOutput })} /> : !run.isError && (
            <div className="rounded-2xl border border-steel/20 bg-slate2/90 p-5 text-sm text-steel">Run a task to see its settlement, balances, telemetry, and verification options here.</div>
          )}
        </aside>
      </div>

      {(batch.isError || batch.data) && (
        <section className="mt-8">
          <h2 className="mb-4 font-mono text-sm uppercase tracking-[0.2em] text-steel">Batch results</h2>
          {batch.isError && <div role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">{batch.error.message}</div>}
          {batch.data && (
            <>
              <div className="space-y-4">
                {batch.data.results.map((item, index) => <BatchResult key={index} item={item} index={index} onVerify={(pda, rawOutput) => setProof({ pda, rawOutput })} />)}
              </div>
              <div className="mt-4 rounded-2xl border border-cyan/30 bg-slate2/90 p-5">
                <h3 className="font-semibold text-alabaster">Batch summary</h3>
                <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
                  <Summary label="Tasks" value={batch.data.summary.tasks} />
                  <Summary label="Instructions" value={batch.data.summary.instructions} />
                  <Summary label="Paid" value={batch.data.summary.paid} />
                  <Summary label="Refunded" value={batch.data.summary.refunded} />
                  <Summary label="Total time" value={`${batch.data.summary.totalMs} ms`} />
                  <Summary label="Total fee" value={`${batch.data.summary.totalFeeSol} SOL`} />
                  <Summary label="Estimated rent deposit (not currently returned)" value={batch.data.summary.rentDepositSol == null ? "Unavailable" : `${batch.data.summary.rentDepositSol} SOL`} />
                </dl>
              </div>
            </>
          )}
        </section>
      )}
      {proof && <ProofDialog pda={proof.pda} rawOutput={proof.rawOutput} onClose={() => setProof(null)} />}
    </main>
  );
}

function BatchResult({ item, index, onVerify }: { item: BatchItem; index: number; onVerify: (pda: string, rawOutput: string | null) => void }) {
  if ("error" in item) return <div role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive"><span className="font-semibold">Escrow {index + 1}:</span> {item.error}</div>;
  return <div><p className="mb-2 font-mono text-xs uppercase tracking-widest text-steel">Escrow {index + 1}</p><ResultPanel result={item} onVerify={onVerify} /></div>;
}
function Summary({ label, value }: { label: string; value: string | number }) {
  return <div className="rounded-lg bg-obsidian p-3"><dt className="text-xs uppercase tracking-wide text-steel">{label}</dt><dd className="mt-1 font-mono text-sm text-alabaster">{value}</dd></div>;
}
