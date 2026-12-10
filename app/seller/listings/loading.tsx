export default function Loading() {
  return (
    <section aria-busy="true" className="mx-auto max-w-5xl px-6 py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="h-9 w-44 animate-pulse rounded-xl bg-surface" />
          <div className="mt-3 h-4 w-64 animate-pulse rounded bg-surface" />
        </div>
        <div className="h-10 w-32 animate-pulse rounded-full bg-surface" />
      </div>
      <div className="mt-8 space-y-4">
        {[0, 1, 2].map((row) => (
          <div key={row} className="flex items-center gap-4 rounded-2xl border border-border p-4">
            <div className="h-24 w-24 shrink-0 animate-pulse rounded-xl bg-surface" />
            <div className="min-w-0 flex-1 space-y-2">
              <div className="h-4 w-1/2 animate-pulse rounded bg-surface" />
              <div className="h-3 w-1/3 animate-pulse rounded bg-surface" />
              <div className="h-3 w-1/4 animate-pulse rounded bg-surface" />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
