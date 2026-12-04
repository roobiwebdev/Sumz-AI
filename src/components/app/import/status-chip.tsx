import { Ban, CheckCircle2, CircleDashed, Copy, Gauge, LoaderCircle, XCircle, type LucideIcon } from "lucide-react";
import type { ImportItemView, ImportJobView } from "@/lib/import-view";
import { cn } from "@/lib/cn";

type ChipStatus = ImportItemView["status"] | ImportJobView["status"];

type ChipStyle = { label: string; icon: LucideIcon; tone: string; spin?: boolean };

const CHIP_STYLES: Record<ChipStatus, ChipStyle> = {
  queued: { label: "Waiting", icon: CircleDashed, tone: "border-border-strong bg-surface-raised text-muted" },
  running: { label: "Summarizing", icon: LoaderCircle, tone: "border-brand/40 bg-brand/10 text-brand", spin: true },
  succeeded: { label: "Summarized", icon: CheckCircle2, tone: "border-success/30 bg-success/10 text-success" },
  completed: { label: "Completed", icon: CheckCircle2, tone: "border-success/30 bg-success/10 text-success" },
  failed: { label: "Failed", icon: XCircle, tone: "border-danger/30 bg-danger/10 text-danger" },
  skipped_duplicate: { label: "Duplicate", icon: Copy, tone: "border-accent-soft/30 bg-accent-soft/10 text-accent-soft" },
  over_quota: { label: "Over daily limit", icon: Gauge, tone: "border-brand-soft/30 bg-brand-soft/10 text-brand-soft" },
  canceled: { label: "Canceled", icon: Ban, tone: "border-border-strong bg-surface-raised text-subtle" },
};

const RUNNING_IMPORT_LABEL = "Importing";

/**
 * SOURCE OF TRUTH KEYWORDS: StatusChip, import status chip, item status badge, skipped_duplicate, over_quota, canceled
 * WHAT:  A small colored pill with an icon for an import's or an item's status.
 * WHY:   Every import screen shows status the same way; color is never the only signal (icon + text).
 * WHERE: src/components/app/import/*.
 */
export function StatusChip({ status, scope = "item", className }: { status: ChipStatus; scope?: "item" | "import"; className?: string }) {
  const style = CHIP_STYLES[status];
  const Icon = style.icon;
  const label = scope === "import" && status === "running" ? RUNNING_IMPORT_LABEL : style.label;
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap", style.tone, className)}>
      <Icon className={cn("size-3.5", style.spin && "animate-spin")} aria-hidden />
      {label}
    </span>
  );
}
