import { CalendarOff, Clock, ShieldCheck } from "lucide-react";
import { getAuthenticatedUser } from "@/services/auth.service";
import { getOwnerVenueDetails } from "@/services/owner.service";
import { HoursEditor } from "@/components/owner/hours-editor";

export const metadata = { title: "Opening hours · Owner Studio" };

const POINTS = [
  { icon: Clock, text: "Players can only book slots inside your opening hours." },
  { icon: CalendarOff, text: "Holidays, repairs and slots you block can't be booked." },
  { icon: ShieldCheck, text: "Two players can never book the same slot." },
];

export default async function OwnerAvailabilityPage() {
  const user = await getAuthenticatedUser();
  const details = user ? await getOwnerVenueDetails(user.userId) : [];

  return (
    <div className="space-y-3">
      <section className="rounded-2xl border border-black/10 bg-white p-4">
        <p className="text-sm font-bold text-black">When players can book you</p>
        <ul className="mt-3 space-y-2.5">
          {POINTS.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-start gap-3 text-sm text-zinc-700">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-zinc-700">
                <Icon className="h-4 w-4" />
              </span>
              <span className="pt-1.5">{text}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-zinc-500">All times are India time (IST).</p>
      </section>

      {details.length === 0 ? (
        <p className="rounded-2xl border border-black/10 bg-white p-4 text-sm text-zinc-600">
          Add a venue first. Then set its opening hours here.
        </p>
      ) : (
        <HoursEditor details={details} />
      )}
    </div>
  );
}
