export default function Loading() {
  return (
    <section aria-busy="true" className="mx-auto max-w-4xl px-6 py-12">
      <div className="h-9 w-48 animate-pulse rounded-xl bg-surface" />
      <div className="mt-3 h-4 w-full max-w-xl animate-pulse rounded bg-surface" />
      <div className="mt-8 divide-y divide-border rounded-2xl border border-border">
        {[0, 1, 2, 3].map((row) => (
          <div key={row} className="space-y-3 p-5">
            <div className="h-4 w-2/5 animate-pulse rounded bg-surface" />
            <div className="h-3 w-3/5 animate-pulse rounded bg-surface" />
          </div>
        ))}
      </div>
    </section>
  );
}
