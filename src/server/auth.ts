import "server-only";
import { apiKey } from "@better-auth/api-key";
import { betterAuth } from "better-auth";
import { admin } from "better-auth/plugins";
import { eq } from "drizzle-orm";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { db, schema } from "@/db";
import { sendActionEmail } from "./email";
import { integrations, serverEnv } from "./env";

/**
 * SOURCE OF TRUTH KEYWORDS: auth, betterAuth, session, sign in, google oauth, api keys, admin role, ban, ADMIN_EMAILS
 * WHAT:  The Better Auth server instance: email + password, Google, verification and reset emails,
 *        API keys (`sumz_live_…`) and the admin plugin (roles, bans). ADMIN_EMAILS get the admin role.
 * WHY:   All authentication rules (providers, session length, rate limits, email flows, key format,
 *        who is an admin) live here once.
 * WHERE: src/app/api/auth/[...all]/route.ts, src/server/session.ts.
 */
export const API_KEY_PREFIX = "sumz_live_";

function isAdminEmail(email: string): boolean {
  return serverEnv.ADMIN_EMAILS.includes(email.toLowerCase());
}

async function signInMethods(userId: string): Promise<{ google: boolean; password: boolean }> {
  const rows = await db.select({ providerId: schema.account.providerId }).from(schema.account).where(eq(schema.account.userId, userId));
  return { google: rows.some((row) => row.providerId === "google"), password: rows.some((row) => row.providerId === "credential") };
}

async function sendExistingAccountEmail(user: { id: string; email: string; name: string }): Promise<void> {
  const methods = await signInMethods(user.id);
  const how = methods.google && !methods.password ? "You signed up with Google, so use “Continue with Google” to get in." : "Sign in with your email and password, or reset your password if you've forgotten it.";
  await sendActionEmail({
    to: user.email,
    subject: "You already have a Sumz AI account",
    heading: `Welcome back, ${user.name}`,
    body: `Someone (hopefully you) just tried to create a new Sumz AI account with this email, but you already have one. ${how} If this wasn't you, you can ignore this email.`,
    actionLabel: "Sign in to Sumz AI",
    actionUrl: `${serverEnv.BETTER_AUTH_URL}/sign-in`,
  });
}

async function promoteListedAdmin(userId: string): Promise<void> {
  const [row] = await db.select({ email: schema.user.email, role: schema.user.role }).from(schema.user).where(eq(schema.user.id, userId));
  if (row && row.role !== "admin" && isAdminEmail(row.email)) {
    await db.update(schema.user).set({ role: "admin" }).where(eq(schema.user.id, userId));
  }
}

export const auth = betterAuth({
  appName: "Sumz AI",
  database: drizzleAdapter(db, { provider: "pg", schema, transaction: true }),
  user: {
    additionalFields: {
      plan: { type: "string", defaultValue: "free", input: false },
    },
  },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    requireEmailVerification: true,
    revokeSessionsOnPasswordReset: true,
    resetPasswordTokenExpiresIn: 60 * 30,
    onExistingUserSignUp: async ({ user }) => sendExistingAccountEmail(user),
    sendResetPassword: async ({ user, url }) => {
      await sendActionEmail({
        to: user.email,
        subject: "Reset your Sumz AI password",
        heading: "Reset your password",
        body: "Click the button below to choose a new password. The link expires in 30 minutes.",
        actionLabel: "Reset password",
        actionUrl: url,
      });
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      await sendActionEmail({
        to: user.email,
        subject: "Confirm your email for Sumz AI",
        heading: `Welcome, ${user.name}`,
        body: "Confirm your email address to start summarizing articles.",
        actionLabel: "Confirm email",
        actionUrl: url,
      });
    },
  },
  socialProviders:
    integrations.google && serverEnv.GOOGLE_CLIENT_ID && serverEnv.GOOGLE_CLIENT_SECRET
      ? {
          google: {
            clientId: serverEnv.GOOGLE_CLIENT_ID,
            clientSecret: serverEnv.GOOGLE_CLIENT_SECRET,
            prompt: "select_account",
          },
        }
      : {},
  account: {
    accountLinking: { enabled: true, trustedProviders: ["google"] },
  },
  rateLimit: {
    enabled: true,
    storage: "database",
    window: 60,
    max: 60,
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-up/email": { window: 60, max: 5 },
      "/request-password-reset": { window: 300, max: 3 },
      "/send-verification-email": { window: 300, max: 3 },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => ({ data: { ...user, role: isAdminEmail(user.email) ? "admin" : "user" } }),
      },
    },
    session: {
      create: {
        after: async (session) => promoteListedAdmin(session.userId),
      },
    },
  },
  plugins: [
    admin({ defaultRole: "user", adminRoles: ["admin"], bannedUserMessage: "This account has been suspended." }),
    apiKey({
      defaultPrefix: API_KEY_PREFIX,
      requireName: true,
      maximumNameLength: 64,
      enableMetadata: true,
      enableSessionForAPIKeys: false,
      rateLimit: { enabled: false },
      // Prefix plus four characters, so the settings page can tell keys apart (`sumz_live_ab12…`).
      startingCharactersConfig: { charactersLength: API_KEY_PREFIX.length + 4 },
    }),
    nextCookies(),
  ],
});

export type Session = typeof auth.$Infer.Session;
export type AuthUser = Session["user"];
