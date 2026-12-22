import crypto from "node:crypto";

export interface CanaryAlert {
  triggered: true;
  tokenId: string;
  reason: string;
  timestamp: string;
  metadata?: Record<string, unknown>;
}

export interface MathChallenge {
  id: string;
  seed: string;
  difficulty: number;
  prompt: string;
}

/**
 * Generates a realistic-looking decoy secret/API key.
 * Real humans never use it; if an automated scraper or AI agent extracts
 * and submits it, `inspectCanary()` raises an immediate RED_FLAG alert.
 */
export function createCanaryToken(prefix = "th_canary"): string {
  const random = crypto.randomBytes(16).toString("hex");
  return `${prefix}_${random}`;
}

export function inspectCanary(
  input: string,
  knownCanaries: Set<string>,
  metadata?: Record<string, unknown>
): CanaryAlert | null {
  if (!knownCanaries.has(input)) return null;
  return {
    triggered: true,
    tokenId: input.slice(0, 18) + "...",
    reason: "RED_FLAG: Decoy canary token accessed (automated scraping/extraction detected).",
    timestamp: new Date().toISOString(),
    metadata
  };
}

/**
 * Creates a verifiable Proof-of-Work math challenge (tarpit) for flagged bots.
 * Cheap for your server to verify in O(1), expensive for scrapers to brute-force.
 */
export function createMathChallenge(difficulty = 4): MathChallenge {
  const clamped = Math.max(1, Math.min(6, difficulty));
  const seed = crypto.randomBytes(16).toString("hex");
  return {
    id: crypto.randomUUID(),
    seed,
    difficulty: clamped,
    prompt: `Find integer nonce n >= 0 such that sha256("${seed}:" + n) starts with "${"0".repeat(clamped)}".`
  };
}

export function verifyMathChallenge(
  challenge: MathChallenge,
  nonce: number
): boolean {
  if (!Number.isInteger(nonce) || nonce < 0) return false;
  const digest = crypto
    .createHash("sha256")
    .update(`${challenge.seed}:${nonce}`)
    .digest("hex");
  return digest.startsWith("0".repeat(challenge.difficulty));
}
