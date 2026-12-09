import { Card, CardContent, CardHeader } from "@/components/ui/card";

export default function AdminOwnersPage() {
  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="font-display text-3xl font-black uppercase text-[#09090B]">Owner Verification</h1>
        <p className="text-sm text-zinc-500">
          Review business registrations, verify KYC documents stored in private Supabase
          Storage buckets, and approve or reject owner applications.
        </p>
      </div>
      <Card>
        <CardHeader><h2 className="font-display text-xl font-extrabold uppercase text-[#09090B]">Owner Verification Queue</h2></CardHeader>
        <CardContent className="text-sm text-slate-500">
          Pending owner verification submissions will appear here once Supabase is connected.
        </CardContent>
      </Card>
    </div>
  );
}
