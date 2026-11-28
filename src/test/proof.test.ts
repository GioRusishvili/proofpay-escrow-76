import { describe, expect, it } from "vitest";
import { historyStatus, settledPassRate, sha256 } from "@/lib/proof";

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

  it("preserves JSON whitespace instead of formatting it before hashing", async () => {
    const exact = '{"rooms":3,"price":135000}';
    const reformatted = '{\n  "rooms": 3,\n  "price": 135000\n}';
    expect(await sha256(exact)).toBe("fd42a3d1d539d70f5bcaf4c8a2bfebaebdd02a244da33964ec7b2a65fb7205e2");
    expect(await sha256(exact)).not.toBe(await sha256(reformatted));
  });

  it("hashes invalid JSON only as its exact original text", async () => {
    expect(await sha256("not json")).toBe("7ccfa1fbf3940e6f0c0375d87c0f9235a50514e14cb427bdfaf5077987b26ccf");
  });
});
