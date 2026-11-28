import { describe, expect, it } from "vitest";
import { historyStatus, outputHashCandidates, settledPassRate, sha256 } from "@/lib/proof";

describe("history calculations", () => {
  it("maps raw statuses 0, 1 and 2 to locked, paid and refunded", () => {
    expect(historyStatus(0, "anything")).toBe("LOCKED");
    expect(historyStatus(1, "anything")).toBe("PAID");
    expect(historyStatus(2, "anything")).toBe("REFUNDED");
  });

  it("shows unknown values as UNKNOWN", () => {
    expect(historyStatus(99, "unexpected")).toBe("UNKNOWN");
  });

  it("calculates pass rate from settled paid and refunded rows only", () => {
    expect(settledPassRate(2, 1)).toBe("67%");
    expect(settledPassRate(0, 0)).toBe("-");
  });
});

describe("proof hashing", () => {
  it("hashes exact UTF-8 output as lowercase SHA-256 hex", async () => {
    expect(await sha256("hello")).toBe("2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824");
  });

  it("also tries two-space formatted JSON without changing the exact candidate", async () => {
    const hashes = await outputHashCandidates('{"rooms":3,"price":135000}');
    expect(hashes).toHaveLength(2);
    expect(hashes[0]).toBe(await sha256('{"rooms":3,"price":135000}'));
    expect(hashes[1]).toBe(await sha256('{\n  "rooms": 3,\n  "price": 135000\n}'));
  });

  it("checks invalid JSON only as its exact original text", async () => {
    await expect(outputHashCandidates("not json")).resolves.toEqual([await sha256("not json")]);
  });
});
