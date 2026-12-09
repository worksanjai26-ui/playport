import Link from "next/link";
import { User, Heart, Settings, Shield } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getAuthenticatedUser } from "@/services/auth.service";

export default async function CustomerProfilePage() {
  const authUser = await getAuthenticatedUser();

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-6">
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#09090B] text-[#FF5500]">
            <User className="h-7 w-7" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-extrabold uppercase text-[#09090B]">
              {authUser ? authUser.fullName : "Guest Explorer"}
            </h1>
            <p className="text-sm text-zinc-500">
              {authUser ? authUser.email : "Sign in to manage profile, saved venues & bookings"}
            </p>
            <div className="mt-1.5 flex gap-1.5">
              {(authUser?.roles ?? ["GUEST"]).map((r) => (
                <Badge key={r} variant="accent">
                  {r}
                </Badge>
              ))}
            </div>
          </div>
        </div>

        {!authUser ? (
          <Link href="/login">
            <Button variant="accent">Sign In</Button>
          </Link>
        ) : (
          <form action="/api/auth/logout" method="post">
            <Button type="submit" variant="outline">
              Log out
            </Button>
          </form>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Link href="/bookings" className="rounded-2xl border border-zinc-200 bg-white p-5 hover:border-[#FF5500]">
          <Shield className="h-5 w-5 text-[#FF5500]" />
          <h2 className="mt-3 font-display text-xl font-bold uppercase text-[#09090B]">
            Booking History
          </h2>
          <p className="mt-1 text-xs text-zinc-500">View confirmed, pending &amp; cancelled slots.</p>
        </Link>
        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <Heart className="h-5 w-5 text-[#FF5500]" />
          <h2 className="mt-3 font-display text-xl font-bold uppercase text-[#09090B]">
            Saved Arenas
          </h2>
          <p className="mt-1 text-xs text-zinc-500">Bookmark favourite Chennai arenas via `favorites` table.</p>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <Settings className="h-5 w-5 text-[#09090B]" />
          <h2 className="mt-3 font-display text-xl font-bold uppercase text-[#09090B]">
            Account Settings
          </h2>
          <p className="mt-1 text-xs text-zinc-500">Default city: Chennai • Asia/Kolkata timezone.</p>
        </div>
      </div>
    </div>
  );
}
