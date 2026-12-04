import { Ban, CheckCircle2, CircleDashed, Copy, Gauge, LoaderCircle, XCircle, type LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { ImportItemView, ImportJobView } from "@/lib/import-view";
import { cn } from "@/lib/cn";

type ChipStatus = ImportItemView["status"] | ImportJobView["status"];

type BadgeTone = "neutral" | "brand" | "success" | "danger";

type ChipStyle = { label: string; icon: LucideIcon; tone: BadgeTone; spin?: boolean };

const CHIP_STYLES: Record<ChipStatus, ChipStyle> = {
  queued: { label: "Waiting", icon: CircleDashed, tone: "neutral" },
  running: { label: "Summarizing", icon: LoaderCircle, tone: "brand", spin: true },
  succeeded: { label: "Summarized", icon: CheckCircle2, tone: "success" },
  completed: { label: "Completed", icon: CheckCircle2, tone: "success" },
  failed: { label: "Failed", icon: XCircle, tone: "danger" },
  skipped_duplicate: { label: "Duplicate", icon: Copy, tone: "neutral" },
  over_quota: { label: "Over daily limit", icon: Gauge, tone: "brand" },
  canceled: { label: "Canceled", icon: Ban, tone: "neutral" },
};

const RUNNING_IMPORT_LABEL = "Importing";

/**
 * SOURCE OF TRUTH KEYWORDS: StatusChip, import status chip, item status badge, skipped_duplicate, over_quota, canceled
 * WHAT:  A Badge with an icon for an import's or an item's status.
 * WHY:   Every import screen shows status the same way; color is never the only signal (icon + text).
 * WHERE: src/components/app/import/*.
 */
export function StatusChip({ status, scope = "item", className }: { status: ChipStatus; scope?: "item" | "import"; className?: string }) {
  const style = CHIP_STYLES[status];
  const Icon = style.icon;
  const label = scope === "import" && status === "running" ? RUNNING_IMPORT_LABEL : style.label;
  return (
    <Badge tone={style.tone} className={cn("shrink-0 rounded-full px-2 py-0.5", className)}>
      <Icon className={cn("size-3.5", style.spin && "animate-spin")} aria-hidden />
      {label}
    </Badge>
  );
}
