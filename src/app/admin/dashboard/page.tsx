import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatINR } from "@/lib/utils";
import { getCategories } from "@/services/venue.service";

export const metadata = { title: "Admin" };

export default async function AdminDashboardPage() {
  const { categories } = await getCategories();

  const kpis = [
    { label: "Total Registered Users", value: "0" },
    { label: "Total Customers", value: "0" },
    { label: "Total Owners", value: "0" },
    { label: "Pending Venue Approvals", value: "0" },
    { label: "Approved Venues (Live)", value: "0" },
    { label: "Total Bookings", value: "0" },
    { label: "Completed / Cancelled", value: "0 / 0" },
    { label: "Total Booking Value", value: formatINR(0) },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold uppercase text-black">
            Platform Overview
          </h1>
          <p className="text-sm text-zinc-500">
            Central governance for users, owner verification, venue approvals, commission
            settings &amp; audit logs.
          </p>
        </div>
        <Badge variant="accent">{categories.length} Categories Active</Badge>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((k) => (
          <Card key={k.label}>
            <CardHeader className="pb-1">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                {k.label}
              </span>
            </CardHeader>
            <CardContent>
              <span className="font-mono-tech text-2xl font-extrabold text-black">
                {k.value}
              </span>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <h2 className="font-display text-xl font-extrabold uppercase text-black">
            Security &amp; Provisioning Policy
          </h2>
        </CardHeader>
        <CardContent className="text-sm text-zinc-600 space-y-2">
          <p>
            Public registration cannot grant the <code>ADMIN</code> role. Assign an admin
            account via SQL migration or Supabase SQL Editor using{" "}
            <code className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono-tech text-xs">
              INSERT INTO public.user_roles (user_id, role) VALUES (&apos;...&apos;, &apos;ADMIN&apos;);
            </code>
            .
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
