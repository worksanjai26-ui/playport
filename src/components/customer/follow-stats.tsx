import Link from "next/link";

/** Moments, Followers and Following under a profile. The last two open the list of people. */
export function FollowStats({
  username,
  moments,
  followers,
  following,
}: {
  username: string;
  moments: number;
  followers: number;
  following: number;
}) {
  const base = `/community/users/${encodeURIComponent(username)}/follows`;
  const number = "block text-lg font-bold leading-tight text-black tabular-nums";
  const label = "block text-xs font-medium text-zinc-500";
  const link = "flex min-h-11 flex-col justify-center rounded-xl active:bg-zinc-100";
  return (
    <div className="mx-auto mt-3 grid max-w-sm grid-cols-3 border-t border-black/5 pt-2">
      <p className="flex min-h-11 flex-col justify-center">
        <span className={number}>{moments}</span>
        <span className={label}>Moments</span>
      </p>
      <Link href={base} className={link}>
        <span className={number}>{followers}</span>
        <span className={label}>Followers</span>
      </Link>
      <Link href={`${base}?tab=following`} className={link}>
        <span className={number}>{following}</span>
        <span className={label}>Following</span>
      </Link>
    </div>
  );
}
