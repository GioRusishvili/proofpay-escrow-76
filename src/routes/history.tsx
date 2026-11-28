import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ExternalLink, Loader2, RefreshCw } from "lucide-react";
import { getHistory, getStats } from "@/lib/api";

export const Route = createFileRoute("/history")({
  head: () => ({ meta: [{ title: "ZustAI — History & Reputation" }] }),
  component: HistoryPage,
});

function HistoryPage() {
  const stats = useQuery({ queryKey: ["stats"], queryFn: getStats, refetchOnMount: "always", retry: false });
  const hist = useQuery({ queryKey: ["history"], queryFn: getHistory, refetchOnMount: "always", retry: false });
  const s = stats.data;
  const cards = [
    { label: "Total tasks", value: s?.total, cls: "text-alabaster" },
    { label: "Paid", value: s?.paid, cls: "text-mint" },
    { label: "Refunded", value: s?.refunded, cls: "text-red-400" },
    { label: "Pass rate", value: s ? `${Math.round(s.passRate)}%` : undefined, cls: "text-cyan" },
  ];
  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-3xl font-extrabold text-alabaster">History & Reputation</h1>
        <button onClick={() => { void stats.refetch(); void hist.refetch(); }} className="flex items-center gap-2 rounded-lg border border-steel/30 px-3 py-2 text-sm text-steel hover:text-alabaster">
          <RefreshCw className={`size-4 ${hist.isFetching ? "animate-spin" : ""}`} /> Refresh
        </button>
      </div>
      {stats.isError && <div role="alert" className="mb-4 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300">Stats: {stats.error.message}</div>}
      <div className="mb-8 grid grid-cols-2 gap-4 md:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-xl border border-steel/20 bg-slate2/80 p-4">
            <p className="text-xs uppercase tracking-widest text-steel">{c.label}</p>
            <p className={`mt-2 font-mono text-3xl font-semibold ${c.cls}`}>{stats.isLoading ? "…" : (c.value ?? "—")}</p>
          </div>
        ))}
      </div>
      <div className="overflow-x-auto rounded-xl border border-steel/20 bg-slate2/80">
        {hist.isError ? (
          <div role="alert" className="p-4 text-sm text-red-300">History: {hist.error.message}</div>
        ) : hist.isLoading ? (
          <div className="flex justify-center p-8 text-steel"><Loader2 className="size-6 animate-spin" /></div>
        ) : !hist.data?.length ? (
          <p className="p-6 text-sm text-steel">No tasks yet. Run one in the playground.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="font-mono text-xs uppercase tracking-widest text-steel">
              <tr>{["Time", "Status", "Score", "Hash", "Explorer"].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}</tr>
            </thead>
            <tbody>
              {hist.data.map((t) => (
                <tr key={t.taskId} className="border-t border-steel/10">
                  <td className="whitespace-nowrap px-4 py-3 text-alabaster/90">{new Date(t.createdAt).toLocaleString()}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${t.status === "PAID" ? "bg-mint/15 text-mint" : t.status === "REFUNDED" ? "bg-red-500/15 text-red-400" : "bg-steel/15 text-steel"}`}>
                      {t.status === "PAID" ? "Paid" : t.status === "REFUNDED" ? "Refunded" : "Locked"}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-alabaster">{t.score}</td>
                  <td className="px-4 py-3 font-mono text-cyan">{t.hash?.slice(0, 8)}</td>
                  <td className="px-4 py-3">
                    {t.settleTx ? (
                      <a href={`https://explorer.solana.com/tx/${t.settleTx}?cluster=devnet`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-cyan hover:underline">View <ExternalLink className="size-3.5" /></a>
                    ) : <span className="text-steel">—</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </main>
  );
}
