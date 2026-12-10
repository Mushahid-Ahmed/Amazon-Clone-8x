export default function Loading() {
  return (
    <section aria-busy="true" className="mx-auto max-w-3xl px-6 py-12">
      <div className="h-9 w-56 animate-pulse rounded-xl bg-surface" />
      <div className="mt-3 h-4 w-full max-w-xl animate-pulse rounded bg-surface" />
      <div className="mt-8 divide-y divide-border rounded-2xl border border-border">
        {[0, 1, 2].map((row) => (
          <div key={row} className="flex items-center justify-between gap-4 px-5 py-4">
            <div className="space-y-2">
              <div className="h-4 w-40 animate-pulse rounded bg-surface" />
              <div className="h-3 w-56 animate-pulse rounded bg-surface" />
            </div>
            <div className="h-8 w-20 animate-pulse rounded-full bg-surface" />
          </div>
        ))}
      </div>
    </section>
  );
}
