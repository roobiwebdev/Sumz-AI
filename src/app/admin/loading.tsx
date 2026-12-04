import { Skeleton } from "@/components/ui/skeleton";

const KPI_PLACEHOLDERS = 4;
const PANEL_PLACEHOLDERS = 4;

export default function AdminLoading() {
  return (
    <div role="status" aria-label="Loading admin data" className="space-y-6">
      <Skeleton className="h-8 w-72" />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-10 w-48" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: KPI_PLACEHOLDERS }, (_, index) => (
          <Skeleton key={index} className="h-44 rounded-3xl" />
        ))}
      </div>
      <Skeleton className="h-20 rounded-3xl" />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {Array.from({ length: PANEL_PLACEHOLDERS }, (_, index) => (
          <Skeleton key={index} className={index % 2 === 0 ? "h-96 rounded-3xl lg:col-span-2" : "h-96 rounded-3xl"} />
        ))}
      </div>
    </div>
  );
}
