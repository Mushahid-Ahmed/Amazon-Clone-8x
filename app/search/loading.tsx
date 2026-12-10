export default function Loading() {
  return (
    <section aria-busy="true" className="mx-auto max-w-7xl px-6 py-12">
      <div className="mb-8">
        <div className="h-9 w-72 animate-pulse rounded-xl bg-surface" />
        <div className="mt-3 h-4 w-40 animate-pulse rounded bg-surface" />
      </div>
      <div className="mb-8 h-24 animate-pulse rounded-2xl bg-surface" />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3, 4, 5, 6, 7].map((card) => (
          <div key={card} className="overflow-hidden rounded-2xl border border-border">
            <div className="aspect-[4/3] animate-pulse bg-surface" />
            <div className="space-y-2 p-4">
              <div className="h-4 w-3/4 animate-pulse rounded bg-surface" />
              <div className="h-4 w-1/3 animate-pulse rounded bg-surface" />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
