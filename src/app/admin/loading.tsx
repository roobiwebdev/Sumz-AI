const KPI_PLACEHOLDERS = 8;
const PANEL_PLACEHOLDERS = 4;

export default function AdminLoading() {
  return (
    <div role="status" aria-label="Loading admin data" className="animate-pulse space-y-6">
      <div className="h-9 w-48 rounded-lg bg-surface-raised" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: KPI_PLACEHOLDERS }, (_, index) => (
          <div key={index} className="h-32 rounded-2xl border border-border bg-surface" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {Array.from({ length: PANEL_PLACEHOLDERS }, (_, index) => (
          <div
            key={index}
            className={
              index % 2 === 0 ? "h-72 rounded-2xl border border-border bg-surface lg:col-span-2" : "h-72 rounded-2xl border border-border bg-surface"
            }
          />
        ))}
      </div>
    </div>
  );
}
