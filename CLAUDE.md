# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Every rule here is mandatory. The working method and skills are adapted from
[Projects-Starter](https://github.com/roobiwebdev/Projects-Starter); its monorepo-specific rules
(tRPC, Expo, pnpm workspaces) do not apply to this single Next.js app and were left out.

## 0. How to work

1. **Plan before code.** For any feature, use the `architect-feature` skill: restate the goal, break it into building blocks, find what already exists, place it at the root, run the security pass, propose a build order. Get approval before writing implementation code.
2. **Explore cheaply.** Grep for `SOURCE OF TRUTH KEYWORDS` and similar names before reading whole files.
3. **Reuse before you create.** Never create a type, function, component, CSS class or constant without first grepping for an existing one. Duplicates are bugs.
4. **Root cause, not symptoms.** Fix problems where they originate so every caller benefits.
5. **Finish the whole feature.** Never leave a piece half-built. If something is out of scope or blocked, say so in your handover.
6. **Prove it.** Before handing over, run `npm run check-types`, `npm run lint` and `npm run build`. There is no unit-test suite; for UI/runtime changes, verify in the running app (`evidence-driven-testing`), including phone widths (360/390px) with no sideways scroll. Report real results. Never claim a pass you did not see.
7. **Git: task branches only.** For edits, use the `new-feature` skill: one worktree and branch per task, created from **`origin/master`** (this repo's default branch, not `main`) inside the gitignored `.worktrees/` folder, branch name `agent/<task-name>`, then `npm install` inside the worktree. Agents may commit and push their **own task branch**. Never commit or push to `master`, never merge, never `--force` (only `--force-with-lease` on your own branch), and open a PR only when the user asks. Read-only work (reviews, explanations, investigations) needs no worktree.

## 1. Commands

```bash
npm install            # node_modules is not committed
cp .env.example .env.local   # then fill in values (see .env.example comments)
npm run dev            # http://localhost:3000
npm run check-types    # tsc --noEmit
npm run lint           # eslint (next/core-web-vitals + typescript)
npm run build          # production build
npm run db:generate    # SQL migration from src/db/schema → drizzle/
npm run db:migrate     # apply migrations to DATABASE_URL
npm run db:studio      # browse the database
npm run auth:generate  # regenerate src/db/schema/auth.ts after changing Better Auth plugins/fields

# Browser extension (its own package; not part of the Next build, tsconfig or eslint)
cd extension && npm install
npm run dev            # WXT dev build for Chrome against http://localhost:3102 (dev:firefox for Firefox)
npm run build          # production build → .output/chrome-mv3 (app URL https://sumz.roobi.dev)
npm run zip            # Chrome + Firefox zips, copied to public/downloads/ (commit them)
npm run check-types    # wxt prepare + tsc
```

## 2. Architecture

Next.js 16 (App Router, Turbopack) + React 19 + TypeScript, Tailwind CSS v4, Better Auth, Drizzle ORM on Neon Postgres, Resend for email, OpenAI via the AI SDK for summaries, `motion` for animation.

```
src/app/page.tsx            Landing page (server component; passes signedIn to client sections)
src/app/(auth)/*            sign-in, sign-up, forgot-password, reset-password, check-email
src/app/app/*               Signed-in product: page.tsx (data), actions.ts (server actions), layout.tsx (guard + header)
src/app/api/auth/[...all]   Better Auth HTTP handler
src/app/admin/*             Admin area (requireAdmin; 404 for everyone else)
src/app/api/jobs/run        Background job worker (Vercel Cron every minute, Bearer CRON_SECRET)
src/app/extension, /privacy  Extension landing page (zip downloads) and privacy policy
src/app/(auth)/extension/connect  Extension consent page (mints the extension's API key)
src/app/api/extension/*     Extension API: summarize, me, recent, disconnect (API key + CORS for extension origins)
extension/                  WXT browser extension (React, Tailwind v4, Chrome MV3 side panel + Firefox MV2 sidebar)
src/proxy.ts                Next 16 proxy (never create middleware.ts): cookie-only redirect of /app/* and /admin/* to /sign-in
src/server/                 Server-only modules (env, auth, session, email, summaries, quota, telemetry, jobs, events)
src/db/                     Drizzle client + schema; migrations in drizzle/
src/components/ui|landing|auth|app   Shared primitives, then per-area components
```

Request flow: **UI → server action (`src/app/app/actions.ts`) → `requireUser()` + Zod validation → service in `src/server/*` → `db`.**

- **Env is read in exactly one place:** `src/server/env.ts` (Zod-validated). Optional integrations (Google, Resend, OpenAI) are exposed as `integrations.*` flags and the UI degrades when they're missing (no Google button, emails logged to the server console, summarizer disabled). Only `drizzle.config.ts` reads `process.env` directly.
- **Security checkpoint:** `requireUser()` in `src/server/session.ts` verifies the session for every protected page and server action. `proxy.ts` is only a fast redirect, never the real check. Every query on user data filters by `userId`.
- **Auth:** `src/server/auth.ts` — email + password (email verification required, reset via email, sessions revoked on reset), Google (enabled when both Google env vars are set), DB-backed rate limits with stricter rules on sign-in/sign-up/reset. `user.plan` (default `free`) is the hook for paid tiers. Client calls go through `authClient` in `src/lib/auth-client.ts`.
- **Database driver:** Neon WebSocket `Pool` (`drizzle-orm/neon-serverless`), not the HTTP driver, because Better Auth's adapter runs multi-step writes in transactions (`transaction: true`).
- **Summarizer:** `src/server/article.ts` fetches the page (blocks private/internal addresses on every redirect hop, 2 MB and 15 s caps) and extracts the text with Mozilla Readability + linkedom; `src/server/summaries.ts` summarizes it with OpenAI through the AI SDK (`OPENAI_MODEL`, default `gpt-5.4-mini`; key never reaches the browser), and stores results in the `summary` table. `summarizeArticle({ userId, channel, url, apiKeyId?, source? })` is the **one** summarize path for web, API, extension and import; failures carry a stable `code`.
- **Usage ledger (`usage_event`):** every summarize/chat/embed/API/webhook operation writes one row with tokens, cost (`src/server/pricing.ts`) and stage timings. Daily caps (`src/server/quota.ts`) count this ledger, not summary rows, and `reserveQuota()` inserts a pending row under a per-user advisory lock, so deletes never refund quota and parallel requests can't overshoot. Never store article or chat text in the ledger.
- **Background jobs:** Postgres outbox in the `job` table. `enqueue(kind, payload, { executor: tx })` inside the same transaction as the data; handlers are registered with `registerHandler(kind, zodSchema, fn)` and imported in `src/server/jobs/handlers.ts`; kinds live in `src/server/jobs/kinds.ts`. The worker claims with `FOR UPDATE SKIP LOCKED` + a lease and retries with exponential backoff; throw `PermanentJobError` when retrying can't help. `kickWorker()` starts a short run after the response.
- **Events:** `emitEvent(tx, { type, userId, data })` (`src/server/events.ts`) enqueues an `event.dispatch` job; event names live in `src/lib/events.ts`.
- **Auth plugins:** API keys (`@better-auth/api-key`, prefix `sumz_live_`) resolved by `requireApiUser(request)` in `src/server/api-auth.ts`; admin plugin (role, ban). Emails in `ADMIN_EMAILS` get the admin role on sign-up and sign-in. The Better Auth CLI is deprecated: keep `src/db/schema/auth.ts` in step with plugins by hand.
- **Rate limits:** `hitRateLimit(key, limit, windowSeconds)` in `src/server/rate-limit.ts` (Postgres fixed window).
- **Browser extension:** `/extension` is a separate WXT project (own `package.json`, excluded from the root tsconfig and eslint). It imports only `src/lib/extension-contract.ts` (Zod) and `src/styles/brand.css` from the app. Connect flow: the panel saves a random `state` and opens `/extension/connect?state=…`; Allow runs `connectExtensionAction`, which revokes any previous "Browser extension" key and mints a new one; the page hands it to the extension's content script with `window.postMessage` (same origin and window only, never in a URL), the content script stores it only if the state matches, replies `sumz:stored`, then the tab closes. Summarize: the panel injects `extract.js` (Mozilla Readability on the live DOM) into the tab and sends `{url, title, text}`; if the tab can't be read it sends the URL alone and the server fetches it. `activeTab` is granted by the toolbar click, the context menu and Alt+Shift+S, so the panel can read a tab only after one of those. App URL is baked in at build time (`extension/lib/app-url.ts`, override with `WXT_APP_URL`). Routes under `/api/extension/*` use `withExtensionAuth` (API key, per-key rate limit: 10 summaries/min, `API_RATE_LIMIT_PER_MINUTE` for reads) and allow CORS only from `chrome-extension://` and `moz-extension://` origins.

### Single sources of truth (grep these first)

| Concern                          | Lives in                                                    |
| -------------------------------- | ----------------------------------------------------------- |
| Env vars + integration flags     | `src/server/env.ts` (template: `.env.example`)              |
| Auth config, providers, limits   | `src/server/auth.ts`                                        |
| Session check for pages/actions  | `src/server/session.ts` (`getSession`, `requireUser`, `requireUserApi`, `requireAdmin`) |
| API key → user                   | `src/server/api-auth.ts` (`requireApiUser`)                 |
| Daily caps + quota reservation   | `src/server/quota.ts` (`usageToday`, `reserveQuota`)        |
| Usage ledger writes, timings     | `src/server/telemetry.ts` (`recordUsage`, `finishUsage`, `startTimer`) |
| Model prices                     | `src/server/pricing.ts` (`costMicros`)                      |
| OpenAI models + AI error mapping | `src/server/ai.ts` (`chatModel`, `embeddingModel`, `aiFailure`) |
| Background jobs                  | `src/server/jobs/*` (`enqueue`, `registerHandler`, `runJobs`, `JOB_KINDS`) |
| Domain events / webhook names    | `src/server/events.ts` (`emitEvent`), `src/lib/events.ts` (`WEBHOOK_EVENTS`) |
| Rate limiting                    | `src/server/rate-limit.ts` (`hitRateLimit`)                 |
| Shared input schemas (URLs)      | `src/lib/validation.ts` (`httpUrl`)                         |
| Labelled summary sentences       | `src/lib/summary-sections.ts` (`splitSummary`)              |
| App sections nav + page frame    | `src/components/app/app-nav.tsx`, `src/components/app/app-shell.tsx` |
| Tables and row types             | `src/db/schema/*` (`typeof table.$inferSelect`)             |
| Summaries: call, cap, store      | `src/server/summaries.ts`                                   |
| Safe page fetch + text extraction| `src/server/article.ts` (`safeFetch`, `fetchArticle`, `isPublicUrl`) |
| Transactional email              | `src/server/email.ts` (`sendActionEmail`, `escapeHtml`)     |
| Brand colors, fonts, gradients   | `src/styles/brand.css` (`@theme` tokens, gradient utilities; shared with the extension), `src/app/globals.css` (web-only utilities) |
| Extension API contract (Zod)     | `src/lib/extension-contract.ts` (requests, responses, error codes, connect messages) |
| Extension HTTP frame + CORS      | `src/server/extension-http.ts` (`withExtensionAuth`, `extensionPreflight`, `extensionError`) |
| Extension key + panel data       | `src/server/extension.ts` (`connectExtension`, `revokeExtensionKey`, `extensionProfile`, `recentForExtension`) |
| Extension download paths         | `src/lib/extension-downloads.ts`                            |
| Extension: API client, storage, tab reading | `extension/lib/api.ts`, `extension/lib/storage.ts`, `extension/lib/tab.ts` |
| Buttons, inputs, logo, typewriter| `src/components/ui/*`                                       |
| Hero film timing (beats, cursor, captions, sound cues) | `src/components/landing/film/script.ts` |
| Shared rAF loop + visible-only clocks | `src/components/landing/film/frame.ts` (`onFrame`, `whileVisible`, `useLoop`) |
| Safe post-login redirects        | `src/lib/safe-redirect.ts`                                  |

## 3. TypeScript

- No `any`. No `as` assertions except `as const` and casts needed for typed routes. No `!` non-null assertions. No `@ts-ignore` / `@ts-expect-error`. Narrow `unknown` with type guards (see `readSummary` in `src/server/summaries.ts`), never by casting.
- Zod on every input boundary: server action arguments, form data, env.
- Type lookup order: Drizzle inferred types, Better Auth `$Infer` (`Session`, `AuthUser` from `src/server/auth.ts`), types derived from services (`SummaryItem`), only then a new type next to the owning code with a SOT header.
- `strict` and `noUncheckedIndexedAccess` are on; fix the real type instead of fighting it.

## 4. Source-of-truth comments

Put this header above every exported, reusable block (functions, components, API slices, hooks):

```ts
/**
 * SOURCE OF TRUTH KEYWORDS: Symbol1, Symbol2, related words (around 6 to 10)
 * WHAT:  what this is
 * WHY:   why it exists and why it is built this way
 * WHERE: where it is used
 */
```

Inline comments explain outcomes and intent, not syntax. Keep them short.

## 5. UI rules

- **Theme tokens only:** `bg-background`, `bg-surface`, `bg-surface-raised`, `border-border`, `text-foreground`, `text-muted`, `text-subtle`, `text-brand`, plus utilities `text-gradient-brand`, `text-gradient-accent`, `bg-brand-gradient`, `bg-grid`, `bg-aurora`. No hex values in components. Brand = the original Sumz amber→orange gradient, blue→cyan accent, black grid background, Satoshi (display) + Inter (body).
- Reuse `Button`/`ButtonLink`, `Field`/`Input`, `Logo`, `Spinner`, `Typewriter`, `Reveal`/`SectionHeading` before writing new markup.
- Reduced motion is handled globally by `<MotionConfig reducedMotion="user">` in `src/components/providers.tsx`. Never branch render output on `useReducedMotion()` (it breaks hydration); read it only inside effects.
- Grids that hold long text need `grid-cols-1` (minmax(0,1fr)) and `min-w-0` children, or they push the page wider than the phone screen.
- Landing copy stays honest: no invented testimonials, user counts or logos. Demo content uses `.example` domains.
- **Hero film** (`src/components/landing/film/`): a code-drawn product film. `Scene` is a pure function of `t`; every timestamp, cursor point, caption and sound cue lives in `script.ts`, and the mocks in `mock/` mirror the real `/app` UI, so change them when that UI changes. No CSS keyframes or `Math.random()` for story beats (use `random(seed)` from `ease.ts`). The feature cards in `landing/cards/` use the same helpers via `useLoop`.
- Icons: `lucide-react`. Follow `web-design-guidelines`, `vercel-react-best-practices` and `vercel-composition-patterns`.

## 6. Workflow skills: isolate, build, prove, ship

Pick the steps a task needs. A plan, review or local experiment does not imply a branch, commit or PR.

| Step     | Skill                       | Rule here                                                                                                                         |
| -------- | --------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Plan     | `architect-feature`         | Section 0, rule 1. Its tRPC/`protectedProcedure` advice maps to `requireUser()` here (section 2). |
| Isolate  | `new-feature`               | Section 0, rule 7 (base `origin/master`).                                                                                         |
| Prove    | `evidence-driven-testing`   | Run `npm run check-types`, `npm run lint`, `npm run build`. For changed UI or runtime behavior, record the failure before the fix and the success after. Evidence goes in the gitignored `.artifacts/<task-name>/`. |
| Ship     | `before-and-after`          | Screenshots stay local by default. Upload (the default host 0x0.st is public) only when the user asks for PR images.             |
| Write    | `unslop`                    | Run it over prose you write for a person: commit messages, PR bodies, docs, code comments. Leave text you didn't touch alone.    |
| Research | `reverse-engineer-anything` | Use with the `rea` MCP server (`.mcp.json`) to study how an existing app does something. Rebuild the behavior here; never copy third-party code. |
| Deploy   | `deploy-to-vercel`          | Only when the user asks.                                                                                                          |

`better-auth-best-practices`, `email-and-password-best-practices`, `better-auth-security-best-practices` and `neon-postgres` apply to this stack. The Expo, React Native, HeroUI Native and shadcn skills don't; use them only if the project adopts that technology.

**Multi-agent rules**

- One worktree and one branch per task and per agent. Never touch another agent's worktree, branch or uncommitted work.
- Before starting, skim open PRs (`gh pr list`, `gh pr diff <n> --name-only`). Ask when changes conflict in behavior or ownership is unclear.
- Resolve `package-lock.json` conflicts by regenerating it (`npm install`), never by hand-merging.
- Worktrees do not isolate ports. Confirm the dev-server port answers your process (`lsof -i :3000`) before trusting it.

**Shipping a task (only when asked):** keep the change to the task, run the checks, commit with a clear message, rebase onto `origin/master` and re-run the checks, push your branch, then open the PR with what changed, how it was tested (each claim backed by evidence), before/after proof, and risks. Do not merge unless told to.

## 7. Database changes

1. Edit `src/db/schema/*.ts` (for auth tables, change `src/server/auth.ts` then run `npm run auth:generate`; the CLI can't load files that import `server-only`, so temporarily remove that line from the auth/env/db/email modules while it runs).
2. `npm run db:generate`, review the SQL in `drizzle/`, commit it with the schema change.
3. `npm run db:migrate`. Neon project: `sumz-ai` (`floral-flower-74625812`, org Roobi, aws-us-east-1). Use a Neon branch for risky schema experiments.

## 8. Known gotchas

- `next dev` appends a Next.js block to `AGENTS.md`; keep it.
- Without `RESEND_API_KEY`, verification and reset links are printed to the dev-server console.
- Local queries are slow on high-latency connections (each Neon round trip from far away can take seconds); deploy app servers in the database's region (Vercel `iad1`).
- Google sign-in needs the redirect URI `<BETTER_AUTH_URL>/api/auth/callback/google` registered in Google Cloud Console.
- Production: Vercel project `sumz-ai` (team roobis-projects) at https://sumz.roobi.dev, region `iad1`. `vercel.json` pins the framework to Next.js because the project was first detected as the old Vite app. Production env vars live in Vercel (`vercel env ls`); its `BETTER_AUTH_SECRET` differs from local. Deploy with `vercel deploy --prod` only when the user asks.

Keep this file updated when you change structure, commands or conventions.
