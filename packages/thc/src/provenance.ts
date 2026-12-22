import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export interface SignatureRecord {
  file: string;
  signer: string;
  astHash: string;
  algorithm: "ed25519";
  keyFingerprint: string;
  publicKeyPem: string;
  signatureBase64: string;
  signedAt: string;
}

export interface TrustedKeyEntry {
  signer: string;
  fingerprint: string;
  publicKeyPem: string;
}

export function getDefaultKeyDir(): string {
  return path.join(os.homedir(), ".typehuman", "keys");
}

export function getKeyFingerprint(publicKeyPem: string): string {
  return crypto
    .createHash("sha256")
    .update(publicKeyPem.trim())
    .digest("hex");
}

/**
 * Generates an Ed25519 keypair outside the repository.
 * When `passphrase` is provided, the private key is encrypted with AES-256-CBC
 * so an AI agent cannot use it without the human's secret passphrase.
 */
export function generateKeyPair(
  keyDir = getDefaultKeyDir(),
  passphrase?: string
): {
  privateKeyPath: string;
  publicKeyPath: string;
  fingerprint: string;
} {
  fs.mkdirSync(keyDir, { recursive: true, mode: 0o700 });
  const privateKeyPath = path.join(keyDir, "default.pem");
  const publicKeyPath = path.join(keyDir, "default.pub.pem");

  const { privateKey, publicKey } = passphrase
    ? crypto.generateKeyPairSync("ed25519", {
        privateKeyEncoding: {
          type: "pkcs8",
          format: "pem",
          cipher: "aes-256-cbc",
          passphrase
        },
        publicKeyEncoding: { type: "spki", format: "pem" }
      })
    : crypto.generateKeyPairSync("ed25519", {
        privateKeyEncoding: { type: "pkcs8", format: "pem" },
        publicKeyEncoding: { type: "spki", format: "pem" }
      });

  fs.writeFileSync(privateKeyPath, privateKey, { mode: 0o600 });
  fs.writeFileSync(publicKeyPath, publicKey, { mode: 0o644 });
  return {
    privateKeyPath,
    publicKeyPath,
    fingerprint: getKeyFingerprint(publicKey)
  };
}

/**
 * Cryptographically signs a file's normalized AST hash.
 */
export function signAstHash(
  fileName: string,
  astHash: string,
  signer: string,
  privateKeyPem: string,
  publicKeyPem: string,
  passphrase?: string
): SignatureRecord {
  const payload = Buffer.from(`typehuman-ast-v1:${astHash}`, "utf8");
  const keyObj = crypto.createPrivateKey({
    key: privateKeyPem,
    format: "pem",
    passphrase
  });
  const sig = crypto.sign(null, payload, keyObj);

  return {
    file: fileName,
    signer,
    astHash,
    algorithm: "ed25519",
    keyFingerprint: getKeyFingerprint(publicKeyPem),
    publicKeyPem,
    signatureBase64: sig.toString("base64"),
    signedAt: new Date().toISOString()
  };
}

/**
 * Verifies a SignatureRecord against both the current AST hash AND an optional
 * list of trusted key fingerprints (preventing AI-generated throwaway keys).
 */
export function verifyAstSignature(
  record: SignatureRecord,
  currentAstHash: string,
  trustedFingerprints?: Set<string>
): { valid: boolean; reason: string } {
  if (record.astHash !== currentAstHash) {
    return {
      valid: false,
      reason: "AST hash mismatch: code was modified after signing (AI_UNVERIFIED)."
    };
  }

  const fingerprint = getKeyFingerprint(record.publicKeyPem);
  if (trustedFingerprints && !trustedFingerprints.has(fingerprint)) {
    return {
      valid: false,
      reason: `UNTRUSTED_KEY: Key ${fingerprint.slice(0, 12)}... is not in TRUSTED_KEYS.json.`
    };
  }

  const payload = Buffer.from(`typehuman-ast-v1:${currentAstHash}`, "utf8");
  const sigBuf = Buffer.from(record.signatureBase64, "base64");
  const ok = crypto.verify(null, payload, record.publicKeyPem, sigBuf);

  return ok
    ? { valid: true, reason: `HUMAN_VERIFIED by ${record.signer} (${fingerprint.slice(0, 12)}...)` }
    : { valid: false, reason: "Invalid cryptographic signature." };
}
