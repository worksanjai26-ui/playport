/** While a search opens: just the bar where it was, so the rest can unroll under it. */
export function SearchLoading() {
  return (
    <div role="status" className="mx-auto flex w-full max-w-2xl items-center gap-3 px-4 pt-3 sm:px-6">
      <span className="sr-only">Opening search</span>
      <span className="search-field min-w-0 flex-1" />
    </div>
  );
}
