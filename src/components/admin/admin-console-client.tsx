"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  Building2,
  CalendarCheck,
  CheckCircle2,
  HardDrive,
  KeyRound,
  MailPlus,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserX,
  Users,
} from "lucide-react";
import { PlayerReports } from "@/components/admin/player-reports";
import type { PlayerReport } from "@/lib/reports";
import { Badge, formatStatus } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { forgotPasswordSchema } from "@/lib/validations";
import { formatDateIST, formatINR, formatTimeIST } from "@/lib/utils";
import type {
  AdminAuditEntry,
  AdminBookingRecord,
  AdminOwnerRecord,
  AdminUserRecord,
  AdminVenueRecord,
} from "@/services/admin.service";

export type AdminSection =
  | "overview"
  | "users"
  | "owners"
  | "bookings"
  | "venues"
  | "reports";

interface AdminConsoleClientProps {
  section: AdminSection;
  adminEmail: string;
  initialUsers: AdminUserRecord[];
  initialOwners: AdminOwnerRecord[];
  initialBookings: AdminBookingRecord[];
  initialVenues: AdminVenueRecord[];
  initialReports: PlayerReport[];
  initialAudits: AdminAuditEntry[];
  initialAdminEmails: string[];
  primaryAdminEmails: string[];
  gdriveStatus?: {
    hasOAuthClient: boolean;
    connected: boolean;
    hasEnvRefreshToken: boolean;
    connectedEmail: string | null;
    folderId: string | null;
  };
  source: "database" | "prototype";
  /** The admin link has a single account: hide adding others and the storage setup. */
  oneAdmin?: boolean;
  /** Shown above the section, under the title. */
  children?: React.ReactNode;
}

/** Filter buttons: one row that scrolls sideways to the edge of the card on phones. */
const filterRow = "no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4";

export function AdminConsoleClient({
  section,
  adminEmail,
  initialUsers,
  initialOwners,
  initialBookings,
  initialVenues,
  initialReports,
  initialAudits,
  initialAdminEmails,
  primaryAdminEmails,
  gdriveStatus,
  source,
  oneAdmin = false,
  children,
}: AdminConsoleClientProps) {
  const [users, setUsers] = useState(initialUsers);
  const [owners, setOwners] = useState(initialOwners);
  const [bookings] = useState(initialBookings);
  const [venues, setVenues] = useState(initialVenues);
  const [reports, setReports] = useState(initialReports);
  const [audits, setAudits] = useState(initialAudits);
  const [adminEmails, setAdminEmails] = useState(initialAdminEmails);

  // Add Admin Email state
  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Developer ID Lookup inputs
  const [userIdInput, setUserIdInput] = useState("");
  const [ownerIdInput, setOwnerIdInput] = useState("");
  const [bookingQueryInput, setBookingQueryInput] = useState("");

  // Directory filters
  const [roleFilter, setRoleFilter] = useState<"ALL" | "CUSTOMER" | "OWNER">("ALL");
  const [bookingStatusFilter, setBookingStatusFilter] = useState("ALL");
  const [venueStatusFilter, setVenueStatusFilter] = useState("ALL");

  async function refreshSnapshot() {
    try {
      const res = await fetch("/api/admin");
      if (!res.ok) return;
      const data = await res.json();
      if (data.users) setUsers(data.users);
      if (data.owners) setOwners(data.owners);
      if (data.venues) setVenues(data.venues);
      if (data.reports) setReports(data.reports);
      if (data.audits) setAudits(data.audits);
      if (data.adminEmails) setAdminEmails(data.adminEmails);
    } catch {
      // ignore background refresh failures
    }
  }

  async function postAdminAction(payload: Record<string, unknown>, okMessage: string) {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "err", text: data.error ?? "Action failed" });
        return null;
      }
      await refreshSnapshot();
      setFeedback({ type: "ok", text: okMessage });
      return data;
    } catch {
      setFeedback({ type: "err", text: "Network error while performing admin action." });
      return null;
    } finally {
      setBusy(false);
    }
  }

  const [newAdminError, setNewAdminError] = useState<string | null>(null);
  async function handleAddAdminEmail(e: React.FormEvent) {
    e.preventDefault();
    const clean = newAdminEmail.trim().toLowerCase();
    const checked = forgotPasswordSchema.safeParse({ email: clean });
    setNewAdminError(checked.success ? null : (checked.error.issues[0]?.message ?? "Enter a valid email"));
    if (!checked.success) return;
    const res = await postAdminAction(
      { action: "ADD_ADMIN_EMAIL", email: clean },
      `${clean} is now authorized to access the Admin Console via Arena Owner login.`
    );
    if (res) {
      setNewAdminEmail("");
    }
  }

  // Matched User for ID/Email lookup
  const matchedUsers = useMemo(() => {
    const q = userIdInput.trim().toLowerCase();
    return users.filter((u) => {
      const matchesRole = roleFilter === "ALL" || u.role === roleFilter;
      if (!matchesRole) return false;
      if (!q) return true;
      return (
        u.id.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.full_name.toLowerCase().includes(q)
      );
    });
  }, [users, userIdInput, roleFilter]);

  const exactLookupUser = useMemo(() => {
    const q = userIdInput.trim().toLowerCase();
    if (!q) return null;
    return (
      users.find((u) => u.id.toLowerCase() === q || u.email.toLowerCase() === q) ??
      matchedUsers[0] ??
      null
    );
  }, [users, userIdInput, matchedUsers]);

  // Matched Owners for ID/Email lookup
  const matchedOwners = useMemo(() => {
    const q = ownerIdInput.trim().toLowerCase();
    if (!q) return owners;
    return owners.filter(
      (o) =>
        o.id.toLowerCase().includes(q) ||
        o.user_id.toLowerCase().includes(q) ||
        o.business_email.toLowerCase().includes(q) ||
        o.business_name.toLowerCase().includes(q)
    );
  }, [owners, ownerIdInput]);

  const exactLookupOwner = useMemo(() => {
    const q = ownerIdInput.trim().toLowerCase();
    if (!q) return null;
    return (
      owners.find(
        (o) =>
          o.id.toLowerCase() === q ||
          o.user_id.toLowerCase() === q ||
          o.business_email.toLowerCase() === q
      ) ??
      matchedOwners[0] ??
      null
    );
  }, [owners, ownerIdInput, matchedOwners]);

  // Matched Bookings by Booking ID, Ref, Customer ID, or Venue ID
  const matchedBookings = useMemo(() => {
    const q = bookingQueryInput.trim().toLowerCase();
    return bookings.filter((b) => {
      if (bookingStatusFilter !== "ALL" && b.status !== bookingStatusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        b.id.toLowerCase().includes(q) ||
        b.booking_reference.toLowerCase().includes(q) ||
        b.customer_id.toLowerCase().includes(q) ||
        b.customer_email.toLowerCase().includes(q) ||
        b.venue_id.toLowerCase().includes(q) ||
        b.venue_name.toLowerCase().includes(q)
      );
    });
  }, [bookings, bookingQueryInput, bookingStatusFilter]);

  // Filtered Venues
  const filteredVenues = useMemo(() => {
    if (venueStatusFilter === "ALL") return venues;
    return venues.filter((v) => v.approval_status === venueStatusFilter);
  }, [venues, venueStatusFilter]);

  const totalBookingValue = bookings.reduce((sum, b) => sum + b.total_amount, 0);
  const totalCommission = bookings.reduce((sum, b) => sum + b.platform_commission, 0);

  return (
    <div className="max-w-6xl space-y-3">
      {/* Top Status Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-1">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-black">
            {section === "overview" && "Overview"}
            {section === "users" && "Users"}
            {section === "owners" && "Owners"}
            {section === "bookings" && "Bookings"}
            {section === "venues" && "Venue approvals"}
            {section === "reports" && "Reports"}
          </h1>
          <p className="mt-1 text-xs text-zinc-600">
            <span className="font-semibold text-black [overflow-wrap:anywhere]">{adminEmail}</span> ·{" "}
            {source === "database" ? "Live data" : "Local data"}
          </p>
        </div>

        <Badge variant="accent">
          <ShieldCheck className="h-3.5 w-3.5" />
          {adminEmails.length} admin{adminEmails.length === 1 ? "" : "s"}
        </Badge>
      </div>

      {feedback && (
        <div
          role="status"
          className={`flex items-center gap-2 rounded-2xl border px-4 py-3 text-sm font-medium ${
            feedback.type === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-rose-200 bg-rose-50 text-rose-900"
          }`}
        >
          {feedback.type === "ok" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {children}

      {/* OVERVIEW SECTION */}
      {section === "overview" && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
            {[
              { label: "Users", value: String(users.length) },
              { label: "Arena owners", value: String(owners.length) },
              { label: "Live venues", value: String(venues.filter((v) => v.approval_status === "APPROVED").length) },
              { label: "Bookings", value: String(bookings.length) },
              { label: "Gross value", value: formatINR(totalBookingValue) },
              { label: "Platform fee", value: formatINR(totalCommission) },
            ].map((kpi) => (
              <Card key={kpi.label}>
                <CardHeader className="pb-1">
                  <span className="text-[13px] text-zinc-600">
                    {kpi.label}
                  </span>
                </CardHeader>
                <CardContent>
                  <span className="text-2xl font-bold tabular-nums text-black">
                    {kpi.value}
                  </span>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* 5 TB Google Drive Cloud Storage Card */}
          {!oneAdmin && <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="flex items-center gap-2 text-base font-bold text-black">
                    <HardDrive className="h-4 w-4 shrink-0 text-zinc-500" />
                    Google Drive storage
                  </h2>
                  <p className="mt-0.5 text-xs text-zinc-500">
                    Connect your 5 TB Google account via OAuth2 so uploaded post photos, accounts, and prototype records save directly in Google Drive.
                  </p>
                </div>
                <Badge variant={gdriveStatus?.connected ? "success" : "warning"}>
                  {gdriveStatus?.connected
                    ? "Connected (5 TB Drive)"
                    : gdriveStatus?.hasOAuthClient
                      ? "Sign-in needed"
                      : "Setup needed"}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {gdriveStatus?.hasOAuthClient ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-black/10 bg-zinc-50 p-3">
                  <div className="text-xs text-zinc-700 space-y-0.5">
                    <p className="font-bold text-black">
                      {gdriveStatus.connected
                        ? "Google Drive OAuth2 active (folder PlayPort-Prototype-Storage)"
                        : "OAuth Client ready — sign in with your 5 TB Google account to link Drive."}
                    </p>
                    {gdriveStatus.folderId && (
                      <p className="font-mono text-[11px] text-zinc-500">
                        Folder ID: {gdriveStatus.folderId}
                      </p>
                    )}
                    {gdriveStatus.connected && !gdriveStatus.hasEnvRefreshToken && (
                      <p className="text-[11px] text-amber-700 font-semibold">
                        Tip: Add GOOGLE_REFRESH_TOKEN to Vercel environment variables for cross-instance deploys.
                      </p>
                    )}
                  </div>
                  <a
                    href="/api/storage/gdrive/connect"
                    className="inline-flex h-11 w-full items-center justify-center rounded-full bg-brand px-5 text-sm sm:w-auto font-bold text-white hover:opacity-90 transition-opacity"
                  >
                    {gdriveStatus.connected ? "Switch Google account" : "Connect Google account"}
                  </a>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-black/15 bg-zinc-50 p-4 text-xs text-zinc-600 space-y-1.5">
                  <p className="font-bold text-black">Step 1: Add Google OAuth credentials to .env.local (and Vercel)</p>
                  <p>
                    Set <code className="font-mono text-black">GOOGLE_CLIENT_ID</code> and{" "}
                    <code className="font-mono text-black">GOOGLE_CLIENT_SECRET</code> in server environment variables, then return here to sign into your 5 TB Google account with one click.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>}

          {/* Admin Email Allowlist ("Add Mail ID") */}
          {!oneAdmin && <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="flex items-center gap-2 text-base font-bold text-black">
                    <KeyRound className="h-4 w-4 shrink-0 text-zinc-500" />
                    Admin emails
                  </h2>
                  <p className="mt-0.5 text-xs text-zinc-500">
                    Emails listed here open the Admin Console when signing in under the Arena Owner portal. Player/User login never opens Admin.
                  </p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <form onSubmit={handleAddAdminEmail} noValidate className="flex flex-wrap gap-2">
                <Input
                  type="email"
                  value={newAdminEmail}
                  aria-invalid={newAdminError ? true : undefined}
                  aria-describedby={newAdminError ? "new-admin-error" : undefined}
                  onChange={(e) => {
                    setNewAdminEmail(e.target.value);
                    setNewAdminError(null);
                  }}
                  placeholder="name@gmail.com"
                  aria-label="New admin email"
                  className="h-11 sm:max-w-md sm:flex-1"
                />
                <Button type="submit" variant="accent" disabled={busy} className="w-full sm:w-auto">
                  <MailPlus className="h-4 w-4" />
                  Add admin
                </Button>
                {newAdminError && (
                  <p id="new-admin-error" role="alert" className="w-full text-xs font-medium text-red-700">
                    {newAdminError}
                  </p>
                )}
              </form>

              <div className="flex flex-wrap gap-2">
                {adminEmails.map((em) => {
                  const isRoot = primaryAdminEmails.includes(em);
                  return (
                    <div
                      key={em}
                      className="inline-flex items-center gap-2 rounded-xl border border-black/10 bg-zinc-50 px-3 py-2 text-xs font-semibold text-black"
                    >
                      <span>{em}</span>
                      {isRoot ? (
                        <Badge variant="accent">Root admin</Badge>
                      ) : (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            postAdminAction(
                              { action: "REMOVE_ADMIN_EMAIL", email: em },
                              `Removed ${em} from admin allowlist.`
                            )
                          }
                          aria-label={`Remove ${em}`}
                          className="-my-3 -mr-3 flex h-11 w-11 items-center justify-center rounded-full text-zinc-500 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>}

          {/* Developer Quick Lookup & Action Grid */}
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
            {/* 1. Remove User by ID */}
            <Card>
              <CardHeader>
                <h2 className="flex items-center gap-2 text-base font-bold text-black">
                  <Users className="h-4 w-4 shrink-0 text-zinc-500" />
                  Remove a user
                </h2>
                <p className="mt-0.5 text-xs text-zinc-500">
                  Type a User ID or email (e.g. <code>demo-player</code> or <code>user-arjun</code>).
                </p>
              </CardHeader>
              <CardContent className="space-y-3">
                <Input
                  value={userIdInput}
                  onChange={(e) => setUserIdInput(e.target.value)}
                  placeholder="User ID or email"
                  className="h-11"
                />
                {userIdInput.trim() && (
                  exactLookupUser ? (
                    <div className="rounded-xl border border-black/10 bg-zinc-50 p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-black truncate">
                          {exactLookupUser.full_name}
                        </span>
                        <Badge variant={exactLookupUser.account_status === "ACTIVE" ? "success" : "danger"}>
                          {formatStatus(exactLookupUser.account_status)}
                        </Badge>
                      </div>
                      <p className="font-mono-tech text-[11px] text-zinc-600 truncate">
                        ID: {exactLookupUser.id}
                      </p>
                      <p className="text-xs text-zinc-600 truncate">{exactLookupUser.email}</p>
                      <div className="flex gap-2 pt-1">
                        <Button
                          type="button"
                          variant="outline"
                          disabled={busy}
                          className="flex-1 px-3"
                          onClick={() =>
                            postAdminAction(
                              {
                                action: "SET_USER_STATUS",
                                userId: exactLookupUser.id,
                                status:
                                  exactLookupUser.account_status === "ACTIVE"
                                    ? "SUSPENDED"
                                    : "ACTIVE",
                              },
                              `Updated user ${exactLookupUser.id} status.`
                            )
                          }
                        >
                          {exactLookupUser.account_status === "ACTIVE" ? "Suspend" : "Activate"}
                        </Button>
                        <Button
                          type="button"
                          variant="destructive"
                          disabled={busy}
                          className="flex-1 px-3"
                          onClick={() => {
                            postAdminAction(
                              { action: "REMOVE_USER", idOrEmail: exactLookupUser.id },
                              `Removed user ${exactLookupUser.full_name} (${exactLookupUser.id}).`
                            );
                            setUserIdInput("");
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-zinc-500">No user found for &ldquo;{userIdInput}&rdquo;.</p>
                  )
                )}
              </CardContent>
            </Card>

            {/* 2. Remove Arena Owner by ID */}
            <Card>
              <CardHeader>
                <h2 className="flex items-center gap-2 text-base font-bold text-black">
                  <Building2 className="h-4 w-4 shrink-0 text-zinc-500" />
                  Remove an arena owner
                </h2>
                <p className="mt-0.5 text-xs text-zinc-500">
                  Type an Owner ID or business email (e.g. <code>own-marina-1</code>).
                </p>
              </CardHeader>
              <CardContent className="space-y-3">
                <Input
                  value={ownerIdInput}
                  onChange={(e) => setOwnerIdInput(e.target.value)}
                  placeholder="Owner ID or email"
                  className="h-11"
                />
                {ownerIdInput.trim() && (
                  exactLookupOwner ? (
                    <div className="rounded-xl border border-black/10 bg-zinc-50 p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-black truncate">
                          {exactLookupOwner.business_name}
                        </span>
                        <Badge variant={exactLookupOwner.verification_status === "APPROVED" ? "success" : "warning"}>
                          {formatStatus(exactLookupOwner.verification_status)}
                        </Badge>
                      </div>
                      <p className="font-mono-tech text-[11px] text-zinc-600 truncate">
                        Owner ID: {exactLookupOwner.id}
                      </p>
                      <p className="text-xs text-zinc-600 truncate">
                        {exactLookupOwner.owner_name} · {exactLookupOwner.business_email}
                      </p>
                      <div className="flex gap-2 pt-1">
                        <Button
                          type="button"
                          variant="outline"
                          disabled={busy}
                          className="flex-1 px-3"
                          onClick={() =>
                            postAdminAction(
                              {
                                action: "SET_OWNER_STATUS",
                                ownerId: exactLookupOwner.id,
                                status:
                                  exactLookupOwner.verification_status === "APPROVED"
                                    ? "SUSPENDED"
                                    : "APPROVED",
                              },
                              `Updated owner ${exactLookupOwner.business_name}.`
                            )
                          }
                        >
                          {exactLookupOwner.verification_status === "APPROVED" ? "Suspend" : "Approve"}
                        </Button>
                        <Button
                          type="button"
                          variant="destructive"
                          disabled={busy}
                          className="flex-1 px-3"
                          onClick={() => {
                            postAdminAction(
                              { action: "REMOVE_OWNER", idOrEmail: exactLookupOwner.id },
                              `Removed arena owner ${exactLookupOwner.business_name} (${exactLookupOwner.id}).`
                            );
                            setOwnerIdInput("");
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-zinc-500">No owner found for &ldquo;{ownerIdInput}&rdquo;.</p>
                  )
                )}
              </CardContent>
            </Card>

            {/* 3. View Bookings by ID */}
            <Card>
              <CardHeader>
                <h2 className="flex items-center gap-2 text-base font-bold text-black">
                  <CalendarCheck className="h-4 w-4 shrink-0 text-zinc-500" />
                  Find a booking
                </h2>
                <p className="mt-0.5 text-xs text-zinc-500">
                  Type Booking Ref (e.g. <code>PP-24A9M</code>), User ID, or Venue ID.
                </p>
              </CardHeader>
              <CardContent className="space-y-3">
                <Input
                  value={bookingQueryInput}
                  onChange={(e) => setBookingQueryInput(e.target.value)}
                  placeholder="Booking, user or venue ID"
                  className="h-11"
                />
                {bookingQueryInput.trim() ? (
                  matchedBookings.length > 0 ? (
                    <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                      {matchedBookings.map((b) => (
                        <div
                          key={b.id}
                          className="rounded-xl border border-black/10 bg-zinc-50 p-3 text-xs space-y-0.5"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono-tech font-bold text-brand">
                              {b.booking_reference}
                            </span>
                            <Badge variant={b.status === "CONFIRMED" ? "success" : "default"}>
                              {formatStatus(b.status)}
                            </Badge>
                          </div>
                          <p className="font-semibold text-black">{b.venue_name}</p>
                          <p className="text-zinc-600">
                            User: {b.customer_name} ({b.customer_id}) · {formatINR(b.total_amount)}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-zinc-500">
                      No bookings matched &ldquo;{bookingQueryInput}&rdquo;.
                    </p>
                  )
                ) : (
                  <p className="text-xs text-zinc-500">
                    Showing all {bookings.length} bookings in the Bookings tab.
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}

      {/* USERS DIRECTORY */}
      {section === "users" && (
        <Card>
          <CardHeader className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative w-full max-w-md">
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <Input
                  value={userIdInput}
                  onChange={(e) => setUserIdInput(e.target.value)}
                  placeholder="Name, email or user ID"
                  className="h-11 pl-10"
                />
              </div>
              <div className={filterRow}>
                {(["ALL", "CUSTOMER", "OWNER"] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRoleFilter(r)}
                    className={`h-11 shrink-0 rounded-full px-4 text-[13px] font-semibold cursor-pointer ${
                      roleFilter === r
                        ? "bg-brand text-white"
                        : "bg-zinc-100 text-zinc-700"
                    }`}
                  >
                    {formatStatus(r)}
                  </button>
                ))}
              </div>
            </div>
          </CardHeader>
          <CardContent className="divide-y divide-black/5">
            {matchedUsers.length === 0 ? (
              <p className="py-4 text-center text-sm text-zinc-500">
                No users match your search.
              </p>
            ) : (
              matchedUsers.map((u) => (
                <div
                  key={u.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-1 last:pb-0"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-black">{u.full_name}</span>
                      <Badge variant="default">{formatStatus(u.role)}</Badge>
                      <Badge variant={u.account_status === "ACTIVE" ? "success" : "danger"}>
                        {formatStatus(u.account_status)}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-zinc-600">
                      {u.email} {u.phone ? `· ${u.phone}` : ""}
                    </p>
                    <p className="mt-0.5 font-mono-tech text-[11px] text-zinc-500">
                      User ID: {u.id}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={busy}
                      className="px-4"
                      onClick={() =>
                        postAdminAction(
                          {
                            action: "SET_USER_STATUS",
                            userId: u.id,
                            status: u.account_status === "ACTIVE" ? "SUSPENDED" : "ACTIVE",
                          },
                          `Updated ${u.full_name} status.`
                        )
                      }
                    >
                      {u.account_status === "ACTIVE" ? (
                        <>
                          <UserX className="h-3.5 w-3.5" /> Suspend
                        </>
                      ) : (
                        <>
                          <UserCheck className="h-3.5 w-3.5" /> Reactivate
                        </>
                      )}
                    </Button>
                    <Button
                      type="button"
                      variant="destructive"
                      disabled={busy}
                      className="px-4"
                      onClick={() =>
                        postAdminAction(
                          { action: "REMOVE_USER", idOrEmail: u.id },
                          `Removed user ${u.full_name} (${u.id}).`
                        )
                      }
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}

      {/* OWNERS DIRECTORY */}
      {section === "owners" && (
        <Card>
          <CardHeader>
            <div className="relative w-full max-w-md">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <Input
                value={ownerIdInput}
                onChange={(e) => setOwnerIdInput(e.target.value)}
                placeholder="Business, email or ID"
                className="h-11 pl-10"
              />
            </div>
          </CardHeader>
          <CardContent className="divide-y divide-black/5">
            {matchedOwners.length === 0 ? (
              <p className="py-4 text-center text-sm text-zinc-500">
                No arena owners found.
              </p>
            ) : (
              matchedOwners.map((o) => (
                <div
                  key={o.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-1 last:pb-0"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-black">{o.business_name}</span>
                      <Badge
                        variant={
                          o.verification_status === "APPROVED"
                            ? "success"
                            : o.verification_status === "SUSPENDED" || o.verification_status === "REJECTED"
                            ? "danger"
                            : "warning"
                        }
                      >
                        {formatStatus(o.verification_status)}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-zinc-600">
                      {o.owner_name} · {o.business_email} · {o.city}
                    </p>
                    <p className="mt-0.5 font-mono-tech text-[11px] text-zinc-500">
                      Owner ID: {o.id} · User ID: {o.user_id}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={busy}
                      className="px-4"
                      onClick={() =>
                        postAdminAction(
                          {
                            action: "SET_OWNER_STATUS",
                            ownerId: o.id,
                            status:
                              o.verification_status === "APPROVED" ? "SUSPENDED" : "APPROVED",
                          },
                          `Updated ${o.business_name} status.`
                        )
                      }
                    >
                      {o.verification_status === "APPROVED" ? "Suspend" : "Approve"}
                    </Button>
                    <Button
                      type="button"
                      variant="destructive"
                      disabled={busy}
                      className="px-4"
                      onClick={() =>
                        postAdminAction(
                          { action: "REMOVE_OWNER", idOrEmail: o.id },
                          `Removed owner ${o.business_name} (${o.id}).`
                        )
                      }
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}

      {/* BOOKINGS INSPECTOR */}
      {section === "bookings" && (
        <Card>
          <CardHeader className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative w-full max-w-md">
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <Input
                  value={bookingQueryInput}
                  onChange={(e) => setBookingQueryInput(e.target.value)}
                  placeholder="Booking ref, player or venue"
                  className="h-11 pl-10"
                />
              </div>
              <div className={filterRow}>
                {["ALL", "CONFIRMED", "PENDING_PAYMENT", "COMPLETED", "CANCELLED"].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setBookingStatusFilter(st)}
                    className={`h-11 shrink-0 rounded-full px-4 text-[13px] font-semibold cursor-pointer ${
                      bookingStatusFilter === st
                        ? "bg-brand text-white"
                        : "bg-zinc-100 text-zinc-700"
                    }`}
                  >
                    {formatStatus(st)}
                  </button>
                ))}
              </div>
            </div>
          </CardHeader>
          <CardContent className="divide-y divide-black/5">
            {matchedBookings.length === 0 ? (
              <p className="py-4 text-center text-sm text-zinc-500">
                No bookings match &ldquo;{bookingQueryInput}&rdquo;.
              </p>
            ) : (
              matchedBookings.map((b) => (
                <div
                  key={b.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-1 last:pb-0 sm:flex-nowrap sm:gap-6"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-tech text-xs font-extrabold text-brand">
                        {b.booking_reference}
                      </span>
                      <Badge variant={b.status === "CONFIRMED" ? "success" : "default"}>
                        {formatStatus(b.status)}
                      </Badge>
                    </div>
                    <p className="mt-1 text-sm font-bold text-black">
                      {b.venue_name} · {b.resource_name}
                    </p>
                    <p className="mt-0.5 text-xs text-zinc-600">
                      Customer: {b.customer_name} ({b.customer_email})
                    </p>
                    <p className="mt-0.5 font-mono-tech text-[11px] text-zinc-500">
                      Booking ID: {b.id} · User ID: {b.customer_id} · Venue ID: {b.venue_id}
                    </p>
                    <p className="mt-0.5 text-xs text-zinc-500">
                      {formatDateIST(b.start_at)} · {formatTimeIST(b.start_at)} IST
                    </p>
                  </div>

                  <div className="flex w-full items-baseline justify-between gap-3 sm:block sm:w-auto sm:shrink-0 sm:text-right">
                    <p className="text-base font-extrabold text-black tabular-nums">
                      {formatINR(b.total_amount)}
                    </p>
                    <p className="text-[11px] text-zinc-500 tabular-nums">
                      Fee: {formatINR(b.platform_commission)} · Owner: {formatINR(b.owner_earnings)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}

      {/* VENUES MODERATION */}
      {section === "venues" && (
        <Card>
          <CardHeader>
            <div className={filterRow}>
              {["ALL", "APPROVED", "PENDING", "REJECTED", "SUSPENDED"].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setVenueStatusFilter(st)}
                  className={`h-11 shrink-0 rounded-full px-4 text-[13px] font-semibold cursor-pointer ${
                    venueStatusFilter === st
                      ? "bg-brand text-white"
                      : "bg-zinc-100 text-zinc-700"
                  }`}
                >
                  {formatStatus(st)}
                </button>
              ))}
            </div>
          </CardHeader>
          <CardContent className="divide-y divide-black/5">
            {filteredVenues.map((v) => (
              <div
                key={v.id}
                className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-1 last:pb-0"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-black">{v.name}</span>
                    <Badge
                      variant={
                        v.approval_status === "APPROVED"
                          ? "success"
                          : v.approval_status === "PENDING"
                          ? "warning"
                          : "danger"
                      }
                    >
                      {formatStatus(v.approval_status)}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-zinc-600">
                    {v.category_name} · {v.locality}, {v.city} · {formatINR(v.starting_price)}
                  </p>
                  <p className="mt-0.5 font-mono-tech text-[11px] text-zinc-500">
                    Venue ID: {v.id}
                  </p>
                </div>

                <div className="flex gap-2">
                  {v.approval_status !== "APPROVED" && (
                    <Button
                      type="button"
                      variant="accent"
                      disabled={busy}
                      className="px-4"
                      onClick={() =>
                        postAdminAction(
                          { action: "SET_VENUE_STATUS", venueId: v.id, status: "APPROVED" },
                          `Approved ${v.name}.`
                        )
                      }
                    >
                      Approve
                    </Button>
                  )}
                  {v.approval_status !== "SUSPENDED" && (
                    <Button
                      type="button"
                      variant="outline"
                      disabled={busy}
                      className="px-4"
                      onClick={() =>
                        postAdminAction(
                          { action: "SET_VENUE_STATUS", venueId: v.id, status: "SUSPENDED" },
                          `Suspended ${v.name}.`
                        )
                      }
                    >
                      Suspend
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* REPORTS & AUDIT TRAIL */}
      {section === "reports" && (
        <PlayerReports
          reports={reports}
          busy={busy}
          onSetStatus={(id, status) =>
            postAdminAction({ action: "SET_REPORT_STATUS", id, status }, status === "DONE" ? "Report marked as done." : "Report opened again.")
          }
        />
      )}
      {section === "reports" && (
        <Card>
          <CardHeader>
            <h2 className="text-base font-bold text-black">
              Admin activity
            </h2>
          </CardHeader>
          <CardContent>
            {audits.length === 0 ? (
              <p className="text-sm text-zinc-600">
                No destructive or moderation actions logged yet in this session.
              </p>
            ) : (
              <div className="divide-y divide-black/5">
                {audits.map((a) => (
                  <div
                    key={a.id}
                    className="flex flex-wrap items-center justify-between gap-1 py-4 text-xs first:pt-1 last:pb-0"
                  >
                    <div className="min-w-0">
                      <Badge variant="default">{formatStatus(a.action)}</Badge>
                      <p className="mt-1 font-semibold text-black [overflow-wrap:anywhere]">{a.target}</p>
                      <p className="mt-0.5 text-zinc-500">By {a.actor_email}</p>
                    </div>
                    <span className="text-zinc-500 tabular-nums">
                      {formatDateIST(a.created_at)} · {formatTimeIST(a.created_at)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
