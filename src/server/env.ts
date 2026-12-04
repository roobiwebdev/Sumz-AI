import "server-only";
import { z } from "zod";

/**
 * SOURCE OF TRUTH KEYWORDS: env, serverEnv, environment variables, config, secrets, DATABASE_URL, OPENAI_API_KEY, ADMIN_EMAILS, CRON_SECRET, limits
 * WHAT:  Parses and validates every server environment variable once.
 * WHY:   Env is read in exactly one place so a missing or malformed value fails loudly at startup,
 *        and optional integrations (Google, Resend, OpenAI) can report themselves as unconfigured.
 * WHERE: src/server/*, src/db/index.ts. Never read process.env anywhere else (drizzle.config.ts excepted).
 */
const optional = z
  .string()
  .trim()
  .transform((v) => (v === "" ? undefined : v))
  .optional();

const schema = z.object({
  DATABASE_URL: z.string().url(),
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.string().url(),
  GOOGLE_CLIENT_ID: optional,
  GOOGLE_CLIENT_SECRET: optional,
  RESEND_API_KEY: optional,
  EMAIL_FROM: z.string().default("Sumz AI <onboarding@resend.dev>"),
  OPENAI_API_KEY: optional,
  OPENAI_MODEL: z.string().trim().min(1).default("gpt-5.4-mini"),
  SUMMARY_DAILY_LIMIT: z.coerce.number().int().positive().default(25),
  OPENAI_EMBEDDING_MODEL: z.string().trim().min(1).default("text-embedding-3-small"),
  CHAT_DAILY_LIMIT: z.coerce.number().int().positive().default(50),
  API_RATE_LIMIT_PER_MINUTE: z.coerce.number().int().positive().default(60),
  IMPORT_MAX_ITEMS: z.coerce.number().int().positive().default(50),
  ALERT_DAILY_SPEND_USD: z.coerce.number().positive().optional(),
  SALES_EMAIL: z.string().trim().email().optional().or(z.literal("").transform(() => undefined)),
  ADMIN_EMAILS: z
    .string()
    .default("")
    .transform((v) => v.split(",").map((e) => e.trim().toLowerCase()).filter(Boolean)),
  CRON_SECRET: optional,
  WEBHOOK_ENCRYPTION_KEY: z
    .string()
    .trim()
    .regex(/^([0-9a-f]{64})?$/i, "WEBHOOK_ENCRYPTION_KEY must be 64 hex characters (openssl rand -hex 32)")
    .transform((v) => (v === "" ? undefined : v))
    .optional(),
  WEBHOOK_ALLOW_PRIVATE_URLS: z
    .enum(["true", "false", ""])
    .default("false")
    .transform((v) => v === "true"),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
});

export const serverEnv = schema.parse(process.env);

export const integrations = {
  google: Boolean(serverEnv.GOOGLE_CLIENT_ID && serverEnv.GOOGLE_CLIENT_SECRET),
  email: Boolean(serverEnv.RESEND_API_KEY),
  summarizer: Boolean(serverEnv.OPENAI_API_KEY),
  jobs: Boolean(serverEnv.CRON_SECRET),
  webhooks: Boolean(serverEnv.WEBHOOK_ENCRYPTION_KEY),
  // Dev-only escape hatch so webhooks can reach a local receiver; never honoured in production.
  privateWebhookUrls: serverEnv.WEBHOOK_ALLOW_PRIVATE_URLS && serverEnv.NODE_ENV !== "production",
} as const;
