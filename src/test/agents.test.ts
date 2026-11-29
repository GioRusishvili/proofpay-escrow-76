import { describe, expect, it } from "vitest";
import { agentBadge, agentNameForWorker, canRunAgent, firstRunnableAgent, historyAgentName } from "@/lib/agents";
import type { Agent } from "@/lib/api";

const agent = (overrides: Partial<Agent> = {}): Agent => ({
  id: "agent-1",
  name: "Worker One",
  worker: "worker-address",
  configured: true,
  total: 0,
  paid: 0,
  refunded: 0,
  passRate: null,
  blocked: false,
  ...overrides,
});

describe("agent rules", () => {
  it("labels a blocked agent Blocked even with fewer than 3 settled tasks", () => {
    expect(agentBadge(agent({ blocked: true, paid: 1, refunded: 1 }))).toBe("Blocked");
  });

  it("labels agents New below 3 settled tasks and Active at 3", () => {
    expect(agentBadge(agent({ paid: 2 }))).toBe("New");
    expect(agentBadge(agent({ paid: 2, refunded: 1, passRate: 67 }))).toBe("Active");
  });

  it("prevents a blocked agent from running only when auto-block is on", () => {
    const blocked = agent({ blocked: true });
    expect(canRunAgent(blocked, true)).toBe(false);
    expect(canRunAgent(blocked, false)).toBe(true);
  });

  it("never allows an unconfigured agent to run", () => {
    expect(canRunAgent(agent({ configured: false }), false)).toBe(false);
  });

  it("selects the first configured, unblocked agent", () => {
    const expected = agent({ id: "eligible" });
    expect(firstRunnableAgent([agent({ id: "off", configured: false }), agent({ id: "blocked", blocked: true }), expected])?.id).toBe("eligible");
  });

  it("names a history row after the agent whose worker pubkey matches", () => {
    const agents = [
      agent({ id: "strict", name: "StrictParser Pro", worker: "Au9z6bjBcyD4fXTGRHeUzsENdFNbugioAmPwr84BiMEH" }),
      agent({ id: "fast", name: "FastDraft Bot", worker: "5sxctNesswBHUjXcxfuLaS4SNpbQZayGvVVWdGpgoi43" }),
      agent({ id: "budget", name: "BudgetExtract", worker: "6CirtfmMQ2o1hssFxEYaCqpKs4CGmA15WVBMQdCvnpsk" }),
    ];
    expect(historyAgentName({ worker: agents[1]!.worker, agent: "StrictParser Pro" }, agents)).toBe("FastDraft Bot");
    expect(agentNameForWorker(agents, "6CirtfmMQ2o1hssFxEYaCqpKs4CGmA15WVBMQdCvnpsk")).toBe("BudgetExtract");
  });

  it("falls back to the backend label, then Unknown worker, when no pubkey matches", () => {
    const agents = [agent({ name: "StrictParser Pro", worker: "Au9z6bjBcyD4fXTGRHeUzsENdFNbugioAmPwr84BiMEH" })];
    expect(historyAgentName({ worker: "unlisted-pubkey", agent: "FastDraft Bot" }, agents)).toBe("FastDraft Bot");
    expect(historyAgentName({ worker: "unlisted-pubkey", agent: null }, agents)).toBe("Unknown worker");
  });
});
