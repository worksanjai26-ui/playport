import { Card, CardContent, CardHeader } from "@/components/ui/card";

export const metadata = { title: "Owner verification" };

export default function AdminOwnersPage() {
  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="font-display text-3xl font-extrabold uppercase text-black">Owner Verification</h1>
        <p className="text-sm text-zinc-500">
          Review business registrations and ID documents, then approve or reject owner applications.
        </p>
      </div>
      <Card>
        <CardHeader><h2 className="font-display text-xl font-extrabold uppercase text-black">Owner Verification Queue</h2></CardHeader>
        <CardContent className="text-sm text-slate-500">
          New owner applications will show up here.
        </CardContent>
      </Card>
    </div>
  );
}
