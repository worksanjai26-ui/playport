/**
 * Re-mounts on every page change, so each screen eases in (200 ms) when it
 * replaces the previous page or its loading skeleton.
 */
export default function CustomerTemplate({ children }: { children: React.ReactNode }) {
  return <div className="animate-page-in">{children}</div>;
}
