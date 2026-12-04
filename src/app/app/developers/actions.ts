"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { WEBHOOK_EVENT_TYPES } from "@/lib/events";
import { createApiKey, revokeApiKey } from "@/server/developers";
import { integrations } from "@/server/env";
import { requireUser } from "@/server/session";
import {
  createEndpoint,
  deleteEndpoint,
  disableEndpoint,
  enableEndpoint,
  resendDelivery,
  revealSecret,
  rotateSecret,
  sendTestEvent,
  updateEndpoint,
  type ServiceResult,
} from "@/server/webhooks/endpoints";

const PAGE = "/app/developers";

export type ActionResult<T = null> = { ok: true; value: T } | { ok: false; error: string };

const keyName = z.string().trim().min(1, "Give the key a name.").max(64, "Keep the name under 64 characters.");
const keyId = z.string().min(1).max(128);
const endpointId = z.uuid();
const endpointInput = z.object({
  url: z.string().trim().min(1, "Enter the endpoint URL.").max(2048),
  description: z
    .string()
    .trim()
    .max(200, "Keep the description under 200 characters.")
    .transform((v) => (v === "" ? null : v)),
  events: z.array(z.enum(WEBHOOK_EVENT_TYPES)).min(1, "Pick at least one event."),
});

function invalid(error: z.ZodError): { ok: false; error: string } {
  return { ok: false, error: error.issues[0]?.message ?? "Invalid input." };
}

async function finish<T>(result: ServiceResult<T>): Promise<ActionResult<T>> {
  if (result.ok) revalidatePath(PAGE);
  return result;
}

async function webhookUser() {
  const user = await requireUser({ next: PAGE });
  if (!integrations.webhooks) throw new Error("Webhooks are not configured (WEBHOOK_ENCRYPTION_KEY is missing).");
  return user;
}

export async function createApiKeyAction(rawName: string): Promise<ActionResult<{ key: string; id: string }>> {
  const user = await requireUser({ next: PAGE });
  const parsed = keyName.safeParse(rawName);
  if (!parsed.success) return invalid(parsed.error);
  const created = await createApiKey(user.id, parsed.data);
  if (!created.ok) return created;
  revalidatePath(PAGE);
  return { ok: true, value: { key: created.key, id: created.id } };
}

export async function revokeApiKeyAction(rawId: string): Promise<ActionResult> {
  const user = await requireUser({ next: PAGE });
  const parsed = keyId.safeParse(rawId);
  if (!parsed.success) return invalid(parsed.error);
  const revoked = await revokeApiKey(user.id, parsed.data);
  return finish(revoked ? { ok: true, value: null } : { ok: false, error: "That key no longer exists." });
}

export async function createEndpointAction(raw: unknown): Promise<ActionResult<{ id: string; secret: string }>> {
  const user = await webhookUser();
  const parsed = endpointInput.safeParse(raw);
  if (!parsed.success) return invalid(parsed.error);
  return finish(await createEndpoint(user.id, parsed.data));
}

export async function updateEndpointAction(rawId: string, raw: unknown): Promise<ActionResult> {
  const user = await webhookUser();
  const id = endpointId.safeParse(rawId);
  const parsed = endpointInput.safeParse(raw);
  if (!id.success) return invalid(id.error);
  if (!parsed.success) return invalid(parsed.error);
  return finish(await updateEndpoint(user.id, id.data, parsed.data));
}

export async function enableEndpointAction(rawId: string): Promise<ActionResult> {
  return withOwnedId(rawId, enableEndpoint);
}

export async function disableEndpointAction(rawId: string): Promise<ActionResult> {
  return withOwnedId(rawId, disableEndpoint);
}

export async function deleteEndpointAction(rawId: string): Promise<ActionResult> {
  return withOwnedId(rawId, deleteEndpoint);
}

export async function sendTestEventAction(rawId: string): Promise<ActionResult> {
  return withOwnedId(rawId, sendTestEvent);
}

export async function rotateSecretAction(rawId: string): Promise<ActionResult<{ secret: string; previousExpiresAt: Date }>> {
  return withOwnedId(rawId, rotateSecret);
}

export async function revealSecretAction(rawId: string): Promise<ActionResult<string>> {
  const user = await webhookUser();
  const id = endpointId.safeParse(rawId);
  if (!id.success) return invalid(id.error);
  return revealSecret(user.id, id.data);
}

export async function resendDeliveryAction(rawId: string): Promise<ActionResult> {
  return withOwnedId(rawId, resendDelivery);
}

async function withOwnedId<T>(rawId: string, run: (userId: string, id: string) => Promise<ServiceResult<T>>): Promise<ActionResult<T>> {
  const user = await webhookUser();
  const id = endpointId.safeParse(rawId);
  if (!id.success) return invalid(id.error);
  return finish(await run(user.id, id.data));
}
