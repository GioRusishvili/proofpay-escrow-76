import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Check, Copy, ExternalLink, Loader2, RefreshCw, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { ProofDialog } from "@/components/ProofDialog";
import { agentBadge, historyAgentName } from "@/lib/agents";
import { getOnchainHistory, type Agent, type HistoryRow } from "@/lib/api";
import { historyStatus, settledPassRate } from "@/lib/proof";
import { agentsQuery, historyQuery } from "@/lib/queries";

export const Route = createFileRoute("/history")({
  head: () => ({
    meta: [
      { title: "ZustAI — On-chain History & Agent Reputation" },
      { name: "description", content: "Inspect Devnet escrow outcomes, agent reputation, proof hashes, and refund reasons." },
      { property: "og:title", content: "ZustAI — On-chain History & Agent Reputation" },
      { property: "og:description", content: "Inspect real escrow outcomes and worker reputation on Solana Devnet." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HistoryPage,
});

function HistoryPage() {
  const qc = useQueryClient();
  const history = useQuery({ ...historyQuery, refetchOnMount: "always" });
  const agents = useQuery({ ...agentsQuery, refetchOnMount: "always" });
  const [proof, setProof] = useState<{ pda: string; rawOutput: string | null } | null>(null);
  const refresh = useMutation({
    mutationFn: () => getOnchainHistory(true),
    onSuccess: (data) => qc.setQueryData(historyQuery.queryKey, data),
  });
  const rows = history.data?.rows ?? [];
  const paid = rows.filter((row) => historyStatus(row.rawStatus, row.status) === "PAID").length;
  const refunded = rows.filter((row) => historyStatus(row.rawStatus, row.status) === "REFUNDED").length;
  const locked = rows.filter((row) => historyStatus(row.rawStatus, row.status) === "LOCKED").length;
  const cards = [
    { label: "Total", value: rows.length, cls: "text-alabaster" },
    { label: "Paid", value: paid, cls: "text-mint" },
    { label: "Refunded", value: refunded, cls: "text-destructive" },
    { label: "Locked", value: locked, cls: "text-cyan" },
    { label: "Pass rate", value: settledPassRate(paid, refunded), cls: "text-cyan" },
  ];

  return (
    <main className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div><h1 className="text-3xl font-extrabold text-alabaster">History & Reputation</h1><p className="mt-1 text-sm text-steel">Escrow records fetched from Devnet through the ZustAI server.</p></div>
        <button disabled={refresh.isPending} onClick={() => refresh.mutate()} className="flex items-center gap-2 rounded-lg border border-steel/30 px-3 py-2 text-sm text-steel hover:text-alabaster disabled:opacity-50">
          <RefreshCw className={`size-4 ${refresh.isPending ? "animate-spin" : ""}`} /> Refresh
        </button>
      </div>
      {history.isError && <div role="alert" className="mb-4 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">{history.error.message}</div>}
      {refresh.isError && <div role="alert" className="mb-4 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">{refresh.error.message}</div>}
      <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {cards.map((card) => (
          <div key={card.label} className="rounded-xl border border-steel/20 bg-slate2/80 p-4">
            <p className="text-xs uppercase tracking-widest text-steel">{card.label}</p>
            <p className={`mt-2 font-mono text-3xl font-semibold ${card.cls}`}>{history.isLoading ? "…" : history.isError ? "—" : card.value}</p>
          </div>
        ))}
      </div>

      <section className="mb-8">
        <h2 className="mb-4 font-mono text-sm uppercase tracking-[0.2em] text-steel">Agent reputation</h2>
        {agents.isLoading ? <div className="flex justify-center p-6 text-cyan"><Loader2 className="size-6 animate-spin" /></div> : agents.isError ? (
          <div role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">{agents.error.message}</div>
        ) : !agents.data?.length ? <p className="text-sm text-steel">No agents returned by the backend.</p> : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {agents.data.map((agent) => (
              <article key={agent.id} className="rounded-xl border border-steel/20 bg-slate2/80 p-4">
                <div className="flex items-start justify-between gap-3"><h3 className="font-semibold text-alabaster">{agent.name}</h3><span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${agent.blocked ? "bg-destructive/15 text-destructive" : "bg-mint/15 text-mint"}`}>{agentBadge(agent)}</span></div>
                {agent.configured ? (
                  <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
                    <div><dt className="text-xs text-steel">Pass rate</dt><dd className="mt-1 font-mono text-cyan">{agent.passRate == null ? "No history" : `${Math.round(agent.passRate)}%`}</dd></div>
                    <div><dt className="text-xs text-steel">Paid</dt><dd className="mt-1 font-mono text-mint">{agent.paid}</dd></div>
                    <div><dt className="text-xs text-steel">Refunded</dt><dd className="mt-1 font-mono text-destructive">{agent.refunded}</dd></div>
                  </dl>
                ) : <p className="mt-4 text-sm text-steel">Not configured. No stats available.</p>}
              </article>
            ))}
          </div>
        )}
      </section>

      <div className="overflow-x-auto rounded-xl border border-steel/20 bg-slate2/80">
        {history.isLoading ? (
          <div className="flex justify-center p-8 text-cyan"><Loader2 className="size-6 animate-spin" /></div>
        ) : !history.isError && !rows.length ? (
          <p className="p-6 text-sm text-steel">No on-chain escrows found.</p>
        ) : !history.isError && (
          <table className="w-full min-w-[1050px] text-left text-sm">
            <thead className="font-mono text-xs uppercase tracking-widest text-steel"><tr>{["Time", "Agent", "Status", "Amount", "Proof / Reason", "Explorer", "Verify"].map((heading) => <th key={heading} className="px-4 py-3">{heading}</th>)}</tr></thead>
            <tbody>{rows.map((row) => <HistoryTableRow key={row.escrowPda} row={row} agents={agents.data ?? []} onVerify={() => setProof({ pda: row.escrowPda, rawOutput: row.rawOutput })} />)}</tbody>
          </table>
        )}
      </div>
      {proof && <ProofDialog pda={proof.pda} rawOutput={proof.rawOutput} onClose={() => setProof(null)} />}
    </main>
  );
}

function HistoryTableRow({ row, agents, onVerify }: { row: HistoryRow; agents: Agent[]; onVerify: () => void }) {
  const [copied, setCopied] = useState(false);
  const status = historyStatus(row.rawStatus, row.status);
  return (
    <tr className="border-t border-steel/10 align-top">
      <td className="whitespace-nowrap px-4 py-3 text-alabaster/90">{row.createdAt ? new Date(row.createdAt).toLocaleString() : "-"}</td>
      <td className="px-4 py-3 text-alabaster">{historyAgentName(row, agents)}</td>
      <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${status === "PAID" ? "bg-mint/15 text-mint" : status === "REFUNDED" ? "bg-destructive/15 text-destructive" : "bg-steel/15 text-steel"}`}>{status}</span></td>
      <td className="whitespace-nowrap px-4 py-3 font-mono text-alabaster">{row.amountSol} SOL</td>
      <td className="max-w-xs px-4 py-3">
        {status === "PAID" && row.proofHash ? (
          <div className="flex items-center gap-2"><code className="font-mono text-cyan" title={row.proofHash}>{row.proofHash.slice(0, 10)}…</code><button aria-label={`Copy proof hash for ${row.escrowPda}`} className="text-steel hover:text-alabaster" onClick={() => { void navigator.clipboard.writeText(row.proofHash ?? ""); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>{copied ? <Check className="size-4 text-mint" /> : <Copy className="size-4" />}</button></div>
        ) : status === "REFUNDED" ? <span className="text-destructive">{row.refundReason ?? "No reason recorded"}</span> : status === "LOCKED" ? <span className="text-steel">Pending</span> : <span className="text-steel">-</span>}
      </td>
      <td className="px-4 py-3">{row.escrowLink ? <a href={row.escrowLink} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-cyan hover:underline">View <ExternalLink className="size-3.5" /></a> : "-"}</td>
      <td className="px-4 py-3"><button onClick={onVerify} className="inline-flex items-center gap-1 text-mint hover:underline"><ShieldCheck className="size-4" /> Verify</button></td>
    </tr>
  );
}
