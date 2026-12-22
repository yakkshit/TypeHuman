import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  createCanaryToken,
  inspectCanary,
  createMathChallenge,
  verifyMathChallenge
} from "../src/index.js";

describe("@typehuman/honeypot", () => {
  it("triggers RED_FLAG when a decoy canary token is accessed", () => {
    const decoy = createCanaryToken("th_canary");
    const registry = new Set([decoy]);

    assert.equal(inspectCanary("th_real_user_token", registry), null);

    const alert = inspectCanary(decoy, registry, { ip: "198.51.100.10" });
    assert.ok(alert);
    assert.equal(alert.triggered, true);
    assert.ok(alert.reason.includes("RED_FLAG"));
  });

  it("verifies math Proof-of-Work tarpit solutions in O(1)", () => {
    const challenge = createMathChallenge(2);
    let nonce = 0;
    while (!verifyMathChallenge(challenge, nonce)) {
      nonce++;
    }
    assert.equal(verifyMathChallenge(challenge, nonce), true);
    assert.equal(verifyMathChallenge(challenge, -1), false);
  });
});
