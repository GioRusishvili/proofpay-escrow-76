export async function sha256(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function outputHashCandidates(rawOutput: string): Promise<string[]> {
  const hashes = [await sha256(rawOutput)];
  try {
    const formatted = JSON.stringify(JSON.parse(rawOutput) as unknown, null, 2);
    if (formatted !== rawOutput) hashes.push(await sha256(formatted));
  } catch {
    // Invalid JSON can only be checked using its exact original text.
  }
  return hashes;
}

export function historyStatus(rawStatus: number, status: string): string {
  if (rawStatus === 0) return "LOCKED";
  if (rawStatus === 1) return "PAID";
  if (rawStatus === 2) return "REFUNDED";
  return status === "LOCKED" || status === "PAID" || status === "REFUNDED" ? status : "UNKNOWN";
}

export function settledPassRate(paid: number, refunded: number): string {
  return paid + refunded === 0 ? "-" : `${Math.round((paid / (paid + refunded)) * 100)}%`;
}
