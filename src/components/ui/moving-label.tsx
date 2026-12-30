/**
 * A label with a part that comes and goes. The words that stay glide to their new place while
 * the extra part opens or closes beside them, in step with the tabs (GlideTabs).
 */
export function MovingLabel({ before = "", extra, after = "", show }: { before?: string; extra: string; after?: string; show: boolean }) {
  const ease = "duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none";
  return (
    <span className="inline-flex whitespace-pre">
      {before}
      <span
        aria-hidden={!show}
        className={`grid transition-[grid-template-columns,opacity] ${ease} ${show ? "grid-cols-[1fr] opacity-100" : "grid-cols-[0fr] opacity-0"}`}
      >
        <span className="min-w-0 overflow-hidden">{extra}</span>
      </span>
      {after}
    </span>
  );
}
