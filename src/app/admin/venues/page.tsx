import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function AdminVenuesPage() {
  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-black uppercase text-[#09090B]">Venue Approvals</h1>
          <p className="text-sm text-zinc-500">
            Filter by Pending, Approved, Rejected, or Suspended. Only approved active venues
            are visible to customers.
          </p>
        </div>
        <div className="flex gap-2">
          <Badge variant="warning">Pending</Badge>
          <Badge variant="success">Approved</Badge>
          <Badge variant="danger">Rejected</Badge>
        </div>
      </div>
      <Card>
        <CardHeader><h2 className="font-display text-xl font-extrabold uppercase text-[#09090B]">Submitted Venues</h2></CardHeader>
        <CardContent className="text-sm text-slate-500">
          Admin review actions write an immutable record to `audit_logs`.
        </CardContent>
      </Card>
    </div>
  );
}
