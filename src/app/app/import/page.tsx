import type { Metadata } from "next";
import { ImportComposer } from "@/components/app/import/import-composer";
import { ImportHistory } from "@/components/app/import/import-history";
import { integrations, serverEnv } from "@/server/env";
import { knownImportUrls } from "@/server/imports/create";
import { listImports } from "@/server/imports/queries";
import { usageToday } from "@/server/quota";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Import" };

export default async function ImportPage() {
  const user = await requireUser({ next: "/app/import" });
  const [imports, usage, known] = await Promise.all([listImports(user.id), usageToday(user.id), knownImportUrls(user.id)]);
  const limits = { maxItems: serverEnv.IMPORT_MAX_ITEMS, quotaLeft: Math.max(0, usage.limit - usage.used), quotaLimit: usage.limit };
  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
          Bulk <span className="text-gradient-brand">import</span>
        </h1>
        <p className="mt-2 text-muted">Paste a reading list or point us at a feed. We summarize each link in the background.</p>
      </div>
      <ImportComposer limits={limits} knownUrls={[...known.keys()]} configured={integrations.summarizer} />
      <ImportHistory initial={imports} />
    </div>
  );
}
