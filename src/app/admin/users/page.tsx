import { Card, CardContent, CardHeader } from "@/components/ui/card";

export const metadata = { title: "Users" };

export default function AdminUsersPage() {
  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="font-display text-3xl font-extrabold uppercase text-black">User Management</h1>
        <p className="text-sm text-zinc-500">
          Search people, filter by player, owner or admin, and suspend or reactivate accounts. Passwords are never shown.
        </p>
      </div>
      <Card>
        <CardHeader><h2 className="font-display text-xl font-extrabold uppercase text-black">Registered Users</h2></CardHeader>
        <CardContent className="text-sm text-slate-500">
          Sign in as an admin to see and manage accounts.
        </CardContent>
      </Card>
    </div>
  );
}
