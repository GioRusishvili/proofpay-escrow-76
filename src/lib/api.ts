import { API_BASE } from "@/config";

export type Agent = {
  id: string;
  name: string;
  worker: string;
  configured: boolean;
  total: number;
  paid: number;
  refunded: number;
  passRate: number | null;
  blocked: boolean;
};

export type Wallet = { address: string; sol: number | null; link: string };
export type Balances = { client: Wallet; workers: Array<Wallet & { id: string; name: string }> };
export type TaskData = { district?: unknown; rooms?: unknown; sqm?: unknown; price?: unknown } | null;
export type BalanceSnapshot = { client: number | null; worker: number | null };
export type Telemetry = {
  lockMs: number | null;
  settleMs: number | null;
  lockFeeSol: number | null;
  settleFeeSol: number | null;
  totalFeeSol: number | null;
};
export type ExecuteResult = {
  taskId: string;
  passed: boolean;
  status: "PAID" | "REFUNDED";
  data: TaskData;
  rawOutput: string | null;
  sha256Hash: string | null;
  errors: string[];
  txSignature: string | null;
  explorerLink: string | null;
  lockTx: string | null;
  lockLink: string | null;
  escrowPda: string | null;
  escrowLink: string | null;
  simulatedHallucination: boolean;
  agent: { id: string; name: string; worker: string };
  balances: { before: BalanceSnapshot; afterLock: BalanceSnapshot; afterSettle: BalanceSnapshot };
  telemetry: Telemetry;
};
export type BatchItem = ExecuteResult | { error: string };
export type BatchResult = {
  results: BatchItem[];
  summary: {
    tasks: number;
    instructions: number;
    paid: number;
    refunded: number;
    totalMs: number;
    totalFeeSol: number;
    rentDepositSol: number | null;
  };
};
export type OnchainStatus = "LOCKED" | "PAID" | "REFUNDED" | "UNKNOWN";
export type HistoryRow = {
  escrowPda: string;
  client: string;
  worker: string;
  verifier: string;
  amountSol: number;
  rawStatus: number;
  status: OnchainStatus | string;
  proofHash: string | null;
  refundReason: string | null;
  escrowLink: string | null;
  agent: string | { id: string; name: string } | null;
  rawOutput: string | null;
  errors: string[] | null;
  settleTx: string | null;
  createdAt: string | null;
};
export type OnchainHistory = { source: string; programId: string; count: number; rows: HistoryRow[] };
export type Proof = {
  escrowPda: string;
  client: string;
  worker: string;
  verifier: string;
  amountSol: number;
  rawStatus: number;
  status: OnchainStatus | string;
  proofHash: string | null;
  refundReason: string | null;
};

const UNCERTAIN_POST = "The transaction may have gone through. Check History before retrying.";

async function request<T>(path: string, init?: RequestInit, timeoutMs = 45_000): Promise<T> {
  const isPost = init?.method === "POST";
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, { ...init, signal: controller.signal });
  } catch {
    const message = controller.signal.aborted ? "The request timed out." : "Backend offline";
    throw new Error(isPost ? `${message} ${UNCERTAIN_POST}` : message);
  } finally {
    window.clearTimeout(timer);
  }

  const body = (await response.json().catch(() => null)) as unknown;
  const serverMessage =
    body && typeof body === "object" && "error" in body ? String((body as { error: unknown }).error) : null;
  if (!response.ok) {
    const message = serverMessage ?? (response.status >= 500 ? "Backend offline" : `Request failed (${response.status})`);
    throw new Error(isPost && response.status >= 500 ? `${message} ${UNCERTAIN_POST}` : message);
  }
  return body as T;
}

export const getAgents = () => request<Agent[]>("/api/agents");
export const getBalances = () => request<Balances>("/api/balances");
export const getOnchainHistory = (fresh = false) =>
  request<OnchainHistory>(`/api/onchain/history${fresh ? "?fresh=1" : ""}`);
export const getProof = (pda: string) => request<Proof>(`/api/proof/${encodeURIComponent(pda)}`);
export const executeTask = (rawText: string, agentId: string, forceFail: boolean, autoBlock: boolean) =>
  request<ExecuteResult>("/api/execute", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ rawText, agentId, forceFail, autoBlock, taskType: "real_estate" }),
  });
export const executeBatch = (rawText: string, agentId: string) =>
  request<BatchResult>("/api/batch", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ rawText, agentId }),
  }, 120_000);
