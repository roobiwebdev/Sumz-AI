/**
 * SOURCE OF TRUTH KEYWORDS: BAN_DURATIONS, ban duration, temporary ban, permanent ban, banDurationDays, suspension length
 * WHAT:  The ban lengths an admin can pick, as form values, labels and days (null = permanent).
 * WHY:   The ban dialog and the server action validate against the same list, so the client can't send an
 *        arbitrary duration.
 * WHERE: src/components/admin/ban-dialog.tsx, src/app/admin/actions.ts.
 */
export const BAN_DURATIONS = [
  { value: "1", label: "1 day", days: 1 },
  { value: "7", label: "7 days", days: 7 },
  { value: "30", label: "30 days", days: 30 },
  { value: "permanent", label: "Until unbanned", days: null },
] as const;

export type BanDuration = (typeof BAN_DURATIONS)[number]["value"];

export const BAN_DURATION_VALUES = ["1", "7", "30", "permanent"] as const satisfies readonly BanDuration[];

export function banDurationDays(value: BanDuration): number | null {
  return BAN_DURATIONS.find((duration) => duration.value === value)?.days ?? null;
}
