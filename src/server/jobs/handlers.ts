import "server-only";
import "../chat/indexing";
import "../imports/worker";
import "../webhooks/dispatch";

/*
 * SOURCE OF TRUTH KEYWORDS: job handlers index, handler registration, job kinds list
 * WHAT:  Side-effect imports of every module that calls registerHandler().
 * WHY:   The runner imports this one file, so a handler can't be forgotten in one entry point.
 * WHERE: src/server/jobs/runner.ts. Add one import line per feature module that registers jobs.
 */
export {};
