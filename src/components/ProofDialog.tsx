import * as Dialog from "@radix-ui/react-dialog";
import { useQuery } from "@tanstack/react-query";
import { Loader2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { getProof } from "@/lib/api";
import { outputHashCandidates, historyStatus } from "@/lib/proof";

export function ProofDialog({ pda, rawOutput, onClose }: { pda: string; rawOutput?: string | null; onClose: () => void }) {
  const proof = useQuery({ queryKey: ["proof", pda], queryFn: () => getProof(pda), retry: false });
  const [candidateHashes, setCandidateHashes] = useState<string[]>([]);
  const [hashing, setHashing] = useState(false);

  useEffect(() => {
    let active = true;
    setCandidateHashes([]);
    if (proof.data && historyStatus(proof.data.rawStatus, proof.data.status) === "PAID" && rawOutput) {
      setHashing(true);
      void outputHashCandidates(rawOutput)
        .then((hashes) => { if (active) setCandidateHashes(hashes); })
        .catch(() => { if (active) setCandidateHashes([]); })
        .finally(() => { if (active) setHashing(false); });
    }
    return () => { active = false; };
  }, [proof.data, rawOutput]);

  const status = proof.data ? historyStatus(proof.data.rawStatus, proof.data.status) : null;
  const recordedHash = proof.data?.proofHash ?? null;
  const matches = Boolean(recordedHash && candidateHashes.includes(recordedHash));

  return (
    <Dialog.Root open onOpenChange={(open) => { if (!open) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-obsidian/80 backdrop-blur-sm" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[90vh] w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-cyan/30 bg-slate2 p-5 shadow-2xl outline-none">
          <div className="flex items-start justify-between gap-4">
            <div>
              <Dialog.Title className="text-xl font-bold text-alabaster">Verify Proof</Dialog.Title>
              <Dialog.Description className="mt-1 text-sm text-steel">
                This record was fetched from Devnet through the ZustAI server.
              </Dialog.Description>
            </div>
            <Dialog.Close className="rounded-lg p-2 text-steel hover:bg-obsidian hover:text-alabaster" aria-label="Close proof verification">
              <X className="size-5" />
            </Dialog.Close>
          </div>

          {proof.isLoading && <div className="flex justify-center py-10 text-cyan"><Loader2 className="size-6 animate-spin" /></div>}
          {proof.isError && <div role="alert" className="mt-5 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">{proof.error.message}</div>}
          {proof.data && (
            <div className="mt-5 space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg bg-obsidian p-3"><p className="text-xs uppercase tracking-widest text-steel">Status</p><p className="mt-1 font-mono text-alabaster">{status}</p></div>
                <div className="rounded-lg bg-obsidian p-3"><p className="text-xs uppercase tracking-widest text-steel">Amount</p><p className="mt-1 font-mono text-alabaster">{proof.data.amountSol} SOL</p></div>
              </div>
              <div className="break-all rounded-lg bg-obsidian p-3 font-mono text-xs text-steel">Escrow: {proof.data.escrowPda}</div>

              {status === "REFUNDED" && (
                <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-4">
                  <h3 className="font-semibold text-destructive">Refunded</h3>
                  <p className="mt-2 text-sm text-alabaster">{proof.data.refundReason ?? "No on-chain refund reason recorded."}</p>
                </div>
              )}
              {status === "LOCKED" && <p className="rounded-xl border border-cyan/30 bg-cyan/10 p-4 text-cyan">Not settled yet</p>}
              {status === "UNKNOWN" && <p className="rounded-xl border border-steel/30 p-4 text-steel">This escrow has an unknown status.</p>}
              {status === "PAID" && (
                <div className="space-y-3">
                  {recordedHash && <Hash label="On-chain SHA-256" value={recordedHash} />}
                  {!rawOutput ? (
                    <p className="rounded-xl border border-steel/30 p-4 text-sm text-steel">Original output unavailable, cannot verify</p>
                  ) : hashing ? (
                    <p className="flex items-center gap-2 text-sm text-steel"><Loader2 className="size-4 animate-spin" /> Hashing the original output…</p>
                  ) : (
                    <>
                      {candidateHashes.map((hash, index) => <Hash key={hash} label={index === 0 ? "Exact output SHA-256" : "Formatted JSON SHA-256"} value={hash} />)}
                      <p className={`rounded-xl border p-4 text-sm font-semibold ${matches ? "border-mint/40 bg-mint/10 text-mint" : "border-destructive/40 bg-destructive/10 text-destructive"}`}>
                        {matches ? "Output matches recorded hash" : "Could not verify this output"}
                      </p>
                      <p className="text-xs text-steel">A match confirms that this output matches the recorded hash, not that its facts are correct.</p>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Hash({ label, value }: { label: string; value: string }) {
  return <div className="rounded-lg bg-obsidian p-3"><p className="mb-1 text-xs uppercase tracking-widest text-steel">{label}</p><code className="break-all font-mono text-xs text-cyan">{value}</code></div>;
}
