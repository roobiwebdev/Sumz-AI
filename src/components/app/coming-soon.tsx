/**
 * SOURCE OF TRUTH KEYWORDS: ComingSoon, placeholder page, page stub
 * WHAT:  A temporary page body for a section that is being built.
 * WHY:   Lets the app nav link to every section before its feature lands; feature branches replace it.
 * WHERE: Stub pages under src/app/app and src/app/admin.
 */
export function ComingSoon({ title }: { title: string }) {
  return (
    <section className="rounded-3xl border border-border bg-surface p-10 text-center">
      <h1 className="font-display text-3xl font-bold tracking-tight">{title}</h1>
      <p className="mt-2 text-muted">This section is on its way.</p>
    </section>
  );
}
