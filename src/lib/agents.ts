import type { Agent, HistoryRow } from "@/lib/api";

export function agentBadge(agent: Agent): "Blocked" | "New" | "Active" {
  if (agent.blocked) return "Blocked";
  return agent.paid + agent.refunded < 3 ? "New" : "Active";
}

export function canRunAgent(agent: Agent | undefined, autoBlock: boolean): boolean {
  return Boolean(agent?.configured && (!autoBlock || !agent.blocked));
}

export function firstRunnableAgent(agents: Agent[]): Agent | undefined {
  return agents.find((agent) => agent.configured && !agent.blocked);
}

export function agentNameForWorker(agents: Agent[], workerPubkey: string): string | null {
  return agents.find((agent) => agent.worker === workerPubkey)?.name ?? null;
}

export function historyAgentName(row: Pick<HistoryRow, "worker" | "agent">, agents: Agent[]): string {
  const byWorker = agentNameForWorker(agents, row.worker);
  if (byWorker) return byWorker;
  if (typeof row.agent === "string") return row.agent.trim() || "Unknown worker";
  if (row.agent && typeof row.agent.name === "string") return row.agent.name.trim() || "Unknown worker";
  return "Unknown worker";
}
