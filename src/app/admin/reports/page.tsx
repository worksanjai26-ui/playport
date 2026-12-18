import { Card, CardContent, CardHeader } from "@/components/ui/card";

export const metadata = { title: "Reports" };

export default function AdminReportsPage() {
  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="font-display text-3xl font-extrabold uppercase text-black">Reports &amp; Audit Logs</h1>
        <p className="text-sm text-zinc-500">
          Growth, venue performance, payments and a permanent record of sensitive admin actions.
        </p>
      </div>
      <Card>
        <CardHeader><h2 className="font-display text-xl font-extrabold uppercase text-black">Administrative Audit Trail</h2></CardHeader>
        <CardContent className="text-sm text-slate-500">
          Only admins can see this record.
        </CardContent>
      </Card>
    </div>
  );
}
