import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export interface SignatureRecord {
  file: string;
  signer: string;
  astHash: string;
  algorithm: "ed25519";
  publicKeyPem: string;
  signatureBase64: string;
  signedAt: string;
}

export function getDefaultKeyDir(): string {
  return path.join(os.homedir(), ".typehuman", "keys");
}

/**
 * Generates an Ed25519 keypair outside the repository so private keys
 * stay out of AI prompts and version control.
 */
export function generateKeyPair(keyDir = getDefaultKeyDir()): {
  privateKeyPath: string;
  publicKeyPath: string;
} {
  fs.mkdirSync(keyDir, { recursive: true, mode: 0o700 });
  const privateKeyPath = path.join(keyDir, "default.pem");
  const publicKeyPath = path.join(keyDir, "default.pub.pem");

  const { privateKey, publicKey } = crypto.generateKeyPairSync("ed25519", {
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
    publicKeyEncoding: { type: "spki", format: "pem" }
  });

  fs.writeFileSync(privateKeyPath, privateKey, { mode: 0o600 });
  fs.writeFileSync(publicKeyPath, publicKey, { mode: 0o644 });
  return { privateKeyPath, publicKeyPath };
}

/**
 * Cryptographically signs a file's normalized AST hash.
 */
export function signAstHash(
  fileName: string,
  astHash: string,
  signer: string,
  privateKeyPem: string,
  publicKeyPem: string
): SignatureRecord {
  const payload = Buffer.from(`typehuman-ast-v1:${astHash}`, "utf8");
  const sig = crypto.sign(null, payload, privateKeyPem);

  return {
    file: fileName,
    signer,
    astHash,
    algorithm: "ed25519",
    publicKeyPem,
    signatureBase64: sig.toString("base64"),
    signedAt: new Date().toISOString()
  };
}

/**
 * Verifies a SignatureRecord against the current AST hash of the file.
 */
export function verifyAstSignature(
  record: SignatureRecord,
  currentAstHash: string
): { valid: boolean; reason: string } {
  if (record.astHash !== currentAstHash) {
    return {
      valid: false,
      reason: "AST hash mismatch: code was modified after signing (AI_UNVERIFIED)."
    };
  }

  const payload = Buffer.from(`typehuman-ast-v1:${currentAstHash}`, "utf8");
  const sigBuf = Buffer.from(record.signatureBase64, "base64");
  const ok = crypto.verify(null, payload, record.publicKeyPem, sigBuf);

  return ok
    ? { valid: true, reason: `HUMAN_VERIFIED by ${record.signer}` }
    : { valid: false, reason: "Invalid cryptographic signature." };
}
