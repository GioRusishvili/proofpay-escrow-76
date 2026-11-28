import { API_URL } from "@/config";

export type ExecuteResult = {
  passed: boolean;
  // A failed (hallucinated) output may have missing or wrongly typed fields.
  data: { district?: unknown; rooms?: unknown; sqm?: unknown; price?: unknown } | null;
  rawOutput: string | null;
  sha256Hash: string;
  errors: string[];
  txSignature: string;
  status: "PAID" | "REFUNDED";
  explorerLink: string;
};
export type HistoryItem = {
  taskId: string; text: string; status: "PAID" | "REFUNDED" | "LOCKED";
  hash: string; errors: string[]; output: unknown; score: number;
  lockTx: string; settleTx: string; createdAt: string;
};
export type Stats = { total: number; paid: number; refunded: number; passRate: number };

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, init);
  } catch {
    throw new Error("Could not reach the backend. Check that it is running and the URL is correct.");
  }
  const body = (await res.json().catch(() => null)) as unknown;
  if (!res.ok) {
    const msg = body && typeof body === "object" && "error" in body ? String((body as { error: unknown }).error) : `Request failed (${res.status})`;
    throw new Error(msg);
  }
  return body as T;
}

export const executeTask = (rawText: string, forceFail: boolean) =>
  req<ExecuteResult>("/api/execute", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ rawText, forceFail, taskType: "real_estate" }),
  });
export const getHistory = () => req<HistoryItem[]>("/history");
export const getStats = () => req<Stats>("/stats");
