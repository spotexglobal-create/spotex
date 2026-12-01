/**
 * Shown the moment an admin link is clicked, while the next page loads on the server. The sidebar stays,
 * only the main area shows this placeholder. It also lets Next.js prefetch admin pages up to this point.
 */
export default function AdminLoading() {
  const block = 'animate-pulse rounded-2xl bg-ink/[0.06]';
  return (
    <div role="status" aria-label="Loading">
      <div className="mb-7">
        <div className={`h-3 w-24 ${block}`} />
        <div className={`mt-3 h-10 w-64 ${block}`} />
        <div className={`mt-3 h-4 w-96 max-w-full ${block}`} />
      </div>
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={`h-24 ${block}`} />
        ))}
      </div>
      <div className="overflow-hidden rounded-2xl border border-ink/10 bg-white">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="flex items-center gap-4 border-b border-ink/10 px-5 py-3.5 last:border-0">
            <div className={`h-12 w-12 flex-none ${block}`} />
            <div className="flex-1">
              <div className={`h-3 w-20 ${block}`} />
              <div className={`mt-2 h-4 w-1/2 ${block}`} />
            </div>
          </div>
        ))}
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  );
}
