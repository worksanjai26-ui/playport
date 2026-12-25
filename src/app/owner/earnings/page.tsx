import { formatINR } from "@/lib/utils";
import { getAuthenticatedUser } from "@/services/auth.service";
import { getOwnerOverview } from "@/services/owner.service";
import { summarize } from "@/components/owner/owner-bookings";

export const metadata = { title: "Earnings · Owner Studio" };

export default async function OwnerEarningsPage() {
  const user = await getAuthenticatedUser();
  const { bookings } = user ? await getOwnerOverview(user.userId) : { bookings: [] };
  const { paid, monthEarnings } = summarize(bookings);
  const gross = paid.reduce((n, b) => n + b.total_amount, 0);
  const fee = paid.reduce((n, b) => n + b.platform_commission_amount, 0);
  const net = paid.reduce((n, b) => n + b.owner_earnings_amount, 0);

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-black/10 bg-white p-5">
        <p className="text-sm text-zinc-600">You&apos;ve earned</p>
        <p className="mt-1 text-3xl font-bold tracking-tight text-black tabular-nums">{formatINR(net)}</p>
        <p className="mt-1 text-sm text-zinc-600">{formatINR(monthEarnings)} this month</p>
      </section>

      <section className="rounded-2xl border border-black/10 bg-white p-4">
        <p className="text-sm font-bold text-black">How it adds up</p>
        <dl className="mt-3 space-y-2 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-zinc-600">Players paid</dt>
            <dd className="font-semibold tabular-nums text-black">{formatINR(gross)}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-zinc-600">PlayPort fee</dt>
            <dd className="font-semibold tabular-nums text-black">− {formatINR(fee)}</dd>
          </div>
          <div className="flex justify-between gap-3 border-t border-black/10 pt-2">
            <dt className="font-bold text-black">You get</dt>
            <dd className="font-extrabold tabular-nums text-black">{formatINR(net)}</dd>
          </div>
        </dl>
        <p className="mt-3 text-xs text-zinc-500">
          {paid.length === 0
            ? "Nothing yet. Earnings show here once players pay for bookings."
            : `From ${paid.length} paid ${paid.length === 1 ? "booking" : "bookings"}.`}
        </p>
      </section>
    </div>
  );
}
