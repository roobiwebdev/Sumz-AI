import type { UsageChannel, UsageOp } from "@/db/schema";
import type { LatencyStage } from "@/server/admin/metrics";
import type { ChartTone } from "./charts/tones";

type Display = { label: string; tone: ChartTone };

/**
 * SOURCE OF TRUTH KEYWORDS: OP_DISPLAY, CHANNEL_DISPLAY, STAGE_LABELS, ledger op names, channel names, series colors
 * WHAT:  Human labels and chart colors for ledger ops, channels and summarize stages.
 * WHY:   Every admin chart and table names and colors an op the same way.
 * WHERE: src/components/admin/*.
 */
export const OP_DISPLAY: Record<UsageOp, Display> = {
  summarize: { label: "Summaries", tone: "brand" },
  chat: { label: "Chat", tone: "accent" },
  embed: { label: "Embeddings", tone: "accentSoft" },
  import_item: { label: "Imports", tone: "brandStrong" },
  api_request: { label: "API requests", tone: "success" },
  webhook_delivery: { label: "Webhooks", tone: "muted" },
};

export const CHANNEL_DISPLAY: Record<UsageChannel, Display> = {
  web: { label: "Web app", tone: "brand" },
  api: { label: "Public API", tone: "accent" },
  extension: { label: "Extension", tone: "accentSoft" },
  import: { label: "Bulk import", tone: "brandStrong" },
  system: { label: "System", tone: "muted" },
};

export const STAGE_LABELS: Record<LatencyStage, string> = {
  fetch: "Fetch page",
  extract: "Extract text",
  llm: "Model",
  total: "Total",
};
