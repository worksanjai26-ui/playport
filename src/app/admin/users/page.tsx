import { Card, CardContent, CardHeader } from "@/components/ui/card";

export default function AdminUsersPage() {
  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="font-display text-3xl font-black uppercase text-[#09090B]">User Management</h1>
        <p className="text-sm text-zinc-500">
          Search users, filter by role (`CUSTOMER`, `OWNER`, `ADMIN`), suspend or reactivate
          accounts. Passwords and auth secrets are never exposed.
        </p>
      </div>
      <Card>
        <CardHeader><h2 className="font-display text-xl font-extrabold uppercase text-[#09090B]">Registered Users</h2></CardHeader>
        <CardContent className="text-sm text-slate-500">
          Connect Supabase and sign in as an ADMIN to inspect and manage user accounts via RLS.
        </CardContent>
      </Card>
    </div>
  );
}
