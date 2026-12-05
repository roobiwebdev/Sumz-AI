import "server-only";
import { createCipheriv, createDecipheriv, createHmac, randomBytes } from "node:crypto";
import { serverEnv } from "../env";

const ALGORITHM = "aes-256-gcm";
const IV_BYTES = 12;
const SECRET_BYTES = 32;
const FORMAT_VERSION = "v1";

export const SECRET_PREFIX = "whsec_";

export class WebhooksNotConfiguredError extends Error {
  constructor() {
    super("WEBHOOK_ENCRYPTION_KEY is not set");
  }
}

/**
 * SOURCE OF TRUTH KEYWORDS: webhook secret, generateSigningSecret, encryptSecret, decryptSecret, AES-256-GCM, whsec_
 * WHAT:  Creates `whsec_…` signing secrets and encrypts/decrypts them at rest with AES-256-GCM.
 * WHY:   Unlike passwords, signing secrets must be readable to sign each delivery, so they are encrypted
 *        (not hashed) with WEBHOOK_ENCRYPTION_KEY; a database leak alone doesn't let anyone forge events.
 * WHERE: src/server/webhooks/endpoints.ts, src/server/webhooks/deliver.ts.
 */
export function generateSigningSecret(): string {
  return `${SECRET_PREFIX}${randomBytes(SECRET_BYTES).toString("base64url")}`;
}

function encryptionKey(): Buffer {
  const hex = serverEnv.WEBHOOK_ENCRYPTION_KEY;
  if (!hex) throw new WebhooksNotConfiguredError();
  return Buffer.from(hex, "hex");
}

export function encryptSecret(plain: string): string {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALGORITHM, encryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return [FORMAT_VERSION, iv, cipher.getAuthTag(), ciphertext].map((part) => (typeof part === "string" ? part : part.toString("base64url"))).join(".");
}

export function decryptSecret(stored: string): string {
  const [version, iv, tag, ciphertext] = stored.split(".");
  if (version !== FORMAT_VERSION || !iv || !tag || !ciphertext) throw new Error("Unrecognised webhook secret format");
  const decipher = createDecipheriv(ALGORITHM, encryptionKey(), Buffer.from(iv, "base64url"));
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(ciphertext, "base64url")), decipher.final()]).toString("utf8");
}

/**
 * SOURCE OF TRUTH KEYWORDS: signatureHeader, Sumz-Signature, HMAC-SHA256, t= v1=, rotation overlap, webhook signing
 * WHAT:  Builds `Sumz-Signature: t=<unix>,v1=<hex>[,v1=<hex>]`, an HMAC-SHA256 of "<t>.<body>" per active secret.
 * WHY:   The timestamp in the signed string defeats replays; one v1 per secret lets receivers keep verifying
 *        with the old secret during the 24h rotation overlap.
 * WHERE: src/server/webhooks/deliver.ts; the guide at /docs/webhooks/verify-signatures mirrors it.
 */
export function signatureHeader(body: string, secrets: string[], timestamp: number): string {
  const signed = `${timestamp}.${body}`;
  const signatures = secrets.map((secret) => `v1=${createHmac("sha256", secret).update(signed).digest("hex")}`);
  return [`t=${timestamp}`, ...signatures].join(",");
}
