import { Card, CardContent, CardHeader } from "@/components/ui/card";

export default function AdminReportsPage() {
  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="font-display text-3xl font-black uppercase text-[#09090B]">Reports &amp; Audit Logs</h1>
        <p className="text-sm text-zinc-500">
          Growth analytics, venue performance, payment audits, and immutable `audit_logs`
          for sensitive admin actions.
        </p>
      </div>
      <Card>
        <CardHeader><h2 className="font-display text-xl font-extrabold uppercase text-[#09090B]">Administrative Audit Trail</h2></CardHeader>
        <CardContent className="text-sm text-slate-500">
          Audit entries are restricted to `ADMIN` role via `is_admin(auth.uid())` RLS policy.
        </CardContent>
      </Card>
    </div>
  );
}
