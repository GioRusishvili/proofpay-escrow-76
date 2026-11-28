import type { Agent } from "@/lib/api";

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
