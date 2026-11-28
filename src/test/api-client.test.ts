import { afterEach, describe, expect, it, vi } from "vitest";
import { executeTask, getAgents } from "@/lib/api";

afterEach(() => vi.unstubAllGlobals());

describe("API error handling", () => {
  it("never retries a POST and warns that a 5xx transaction may have gone through", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: "Solana unavailable" }), { status: 500 }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(executeTask("task", "agent", false, true)).rejects.toThrow("Solana unavailable The transaction may have gone through. Check History before retrying.");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("shows a 403 server message without the uncertain-transaction warning", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: "Agent is blocked" }), { status: 403 }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(executeTask("task", "agent", false, true)).rejects.toThrow(/^Agent is blocked$/);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("reports an unreachable GET backend as Backend offline", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed")));
    await expect(getAgents()).rejects.toThrow("Backend offline");
  });

  it("warns after a POST network error because settlement is uncertain", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed")));
    await expect(executeTask("task", "agent", false, true)).rejects.toThrow("Backend offline The transaction may have gone through. Check History before retrying.");
  });
});
