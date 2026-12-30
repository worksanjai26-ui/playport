import { isAdminSite } from "@/lib/admin-site";
import fs from "node:fs";
import path from "node:path";
import { getAdminAllowlistEmails } from "@/lib/admin-auth";
import {
  getGoogleDriveStatus,
  isGoogleDriveConfigured,
  readDriveJson,
  writeDriveJson,
} from "@/lib/gdrive-store";
import {
  readPortalAccountsAsync,
  removeLocalPortalAccountAsync,
  setLocalPortalAccountStatusAsync,
} from "@/lib/portal-auth";
import { DEMO_BOOKINGS, DEMO_USER } from "@/lib/demo/demo-data";
import { SAMPLE_CHENNAI_VENUES } from "@/lib/sample-data";
import { SAMPLE_SOCIAL_PROFILES } from "@/lib/social-sample-data";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export interface AdminUserRecord {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  role: string;
  account_status: "ACTIVE" | "SUSPENDED";
  created_at: string;
}

export interface AdminOwnerRecord {
  id: string;
  user_id: string;
  business_name: string;
  owner_name: string;
  business_email: string;
  contact_number: string;
  city: string;
  verification_status: "APPROVED" | "SUBMITTED" | "PENDING" | "REJECTED" | "SUSPENDED";
  venues_count: number;
  created_at: string;
}

export interface AdminBookingRecord {
  id: string;
  booking_reference: string;
  customer_id: string;
  customer_name: string;
  customer_email: string;
  venue_id: string;
  venue_name: string;
  venue_locality: string;
  resource_name: string;
  status: string;
  start_at: string;
  total_amount: number;
  platform_commission: number;
  owner_earnings: number;
}

export interface AdminVenueRecord {
  id: string;
  slug: string;
  name: string;
  category_name: string;
  city: string;
  locality: string;
  approval_status: "APPROVED" | "PENDING" | "REJECTED" | "SUSPENDED";
  starting_price: number;
  is_active: boolean;
}

export interface AdminAuditEntry {
  id: string;
  actor_email: string;
  action: string;
  target: string;
  created_at: string;
}

interface LocalAdminState {
  users: AdminUserRecord[];
  owners: AdminOwnerRecord[];
  bookings: AdminBookingRecord[];
  venues: AdminVenueRecord[];
  audits: AdminAuditEntry[];
}

const STATE_PATH = path.join(
  process.env.VERCEL ? "/tmp" : process.cwd(),
  ".playport-admin-state.json"
);

function buildDefaultState(): LocalAdminState {
  const users: AdminUserRecord[] = [
    {
      id: DEMO_USER.userId,
      full_name: DEMO_USER.fullName,
      email: DEMO_USER.email,
      phone: "9840011223",
      role: "CUSTOMER",
      account_status: "ACTIVE",
      created_at: "2026-11-18T10:00:00Z",
    },
    ...SAMPLE_SOCIAL_PROFILES.map((p, i) => ({
      id: p.id,
      full_name: p.full_name,
      email: `${p.username}@playport.in`,
      phone: `98401000${i + 1}0`,
      role: "CUSTOMER",
      account_status: "ACTIVE" as const,
      created_at: `2026-11-${20 + i}T09:00:00Z`,
    })),
    {
      id: "owner-user-1",
      full_name: "Karthik Sundaram",
      email: "karthik@marinakickoff.in",
      phone: "9840223344",
      role: "OWNER",
      account_status: "ACTIVE",
      created_at: "2026-11-12T08:30:00Z",
    },
    {
      id: "owner-user-2",
      full_name: "Deepa Krishnan",
      email: "deepa@shuttlecraft.in",
      phone: "9840334455",
      role: "OWNER",
      account_status: "ACTIVE",
      created_at: "2026-11-15T11:15:00Z",
    },
    {
      id: "owner-user-3",
      full_name: "Aravind Raj",
      email: "aravind@driftzone.in",
      phone: "9840445566",
      role: "OWNER",
      account_status: "ACTIVE",
      created_at: "2026-11-19T14:20:00Z",
    },
  ];

  const owners: AdminOwnerRecord[] = [
    {
      id: "own-marina-1",
      user_id: "owner-user-1",
      business_name: "Marina Kickoff Sports LLP",
      owner_name: "Karthik Sundaram",
      business_email: "karthik@marinakickoff.in",
      contact_number: "9840223344",
      city: "Chennai",
      verification_status: "APPROVED",
      venues_count: 2,
      created_at: "2026-11-12T08:30:00Z",
    },
    {
      id: "own-shuttle-2",
      user_id: "owner-user-2",
      business_name: "ShuttleCraft Athletics",
      owner_name: "Deepa Krishnan",
      business_email: "deepa@shuttlecraft.in",
      contact_number: "9840334455",
      city: "Chennai",
      verification_status: "APPROVED",
      venues_count: 1,
      created_at: "2026-11-15T11:15:00Z",
    },
    {
      id: "own-drift-3",
      user_id: "owner-user-3",
      business_name: "DriftZone Esports Pvt Ltd",
      owner_name: "Aravind Raj",
      business_email: "aravind@driftzone.in",
      contact_number: "9840445566",
      city: "Chennai",
      verification_status: "SUBMITTED",
      venues_count: 1,
      created_at: "2026-11-19T14:20:00Z",
    },
  ];

  const bookings: AdminBookingRecord[] = DEMO_BOOKINGS.map((b, i) => ({
    id: b.id,
    booking_reference: b.booking_reference,
    customer_id: i % 2 === 0 ? DEMO_USER.userId : "user-arjun",
    customer_name: i % 2 === 0 ? DEMO_USER.fullName : "Arjun Karthik",
    customer_email: i % 2 === 0 ? DEMO_USER.email : "arjun.striker@playport.in",
    venue_id: b.venue_id,
    venue_name: b.venues?.name ?? "PlayPort Venue",
    venue_locality: b.venues?.locality ?? "Chennai",
    resource_name: b.booking_items?.[0]?.venue_resources?.name ?? "Primary Slot",
    status: b.status,
    start_at: b.booking_items?.[0]?.start_at ?? new Date().toISOString(),
    total_amount: b.total_amount,
    platform_commission: Math.round(b.total_amount * 0.1),
    owner_earnings: Math.round(b.total_amount * 0.9),
  }));

  const venues: AdminVenueRecord[] = SAMPLE_CHENNAI_VENUES.map((v) => ({
    id: v.id,
    slug: v.slug,
    name: v.name,
    category_name: v.category_name,
    city: v.city,
    locality: v.locality,
    approval_status: "APPROVED",
    starting_price: v.starting_price,
    is_active: v.is_active,
  }));

  return { users, owners, bookings, venues, audits: [] };
}

function readLocalState(): LocalAdminState {
  try {
    if (fs.existsSync(STATE_PATH)) {
      return JSON.parse(fs.readFileSync(STATE_PATH, "utf8")) as LocalAdminState;
    }
  } catch {
    // ignore corrupt state
  }
  const fresh = buildDefaultState();
  writeLocalState(fresh);
  return fresh;
}

function writeLocalState(state: LocalAdminState) {
  try {
    fs.writeFileSync(STATE_PATH, JSON.stringify(state, null, 2), "utf8");
  } catch {
    // ignore write failures
  }
}

const DRIVE_ADMIN_STATE_FILE = "playport-admin-state.json";

async function readPrototypeAdminStateAsync(): Promise<LocalAdminState> {
  const local = readLocalState();
  if (isGoogleDriveConfigured()) {
    const driveState = await readDriveJson<LocalAdminState>(DRIVE_ADMIN_STATE_FILE);
    if (driveState && Array.isArray(driveState.users) && Array.isArray(driveState.owners)) {
      writeLocalState(driveState);
      return driveState;
    }
    await writeDriveJson(DRIVE_ADMIN_STATE_FILE, local);
  }
  return local;
}

async function writePrototypeAdminStateAsync(state: LocalAdminState) {
  writeLocalState(state);
  if (isGoogleDriveConfigured()) {
    await writeDriveJson(DRIVE_ADMIN_STATE_FILE, state);
  }
}

function appendAudit(state: LocalAdminState, actorEmail: string, action: string, target: string) {
  state.audits.unshift({
    id: `aud-${Date.now()}`,
    actor_email: actorEmail,
    action,
    target,
    created_at: new Date().toISOString(),
  });
  state.audits = state.audits.slice(0, 50);
}

/** Writes one line in the audit trail for something done outside this file. */
export async function logAdminAction(actorEmail: string, action: string, entityType: string, entityId: string, note = "") {
  if (isSupabaseConfigured()) {
    await createAdminSupabaseClient()
      ?.from("audit_logs")
      .insert({ action, entity_type: entityType, entity_id: entityId, details: { actor: actorEmail, note } });
    return;
  }
  const state = await readPrototypeAdminStateAsync();
  appendAudit(state, actorEmail, action, note || `${entityType}:${entityId}`);
  await writePrototypeAdminStateAsync(state);
}

export async function getAdminSnapshot() {
  const { primaryEmails, extraEmails, allEmails } = await getAdminAllowlistEmails();
  const gdriveStatus = getGoogleDriveStatus();

  if (isSupabaseConfigured()) {
    const adminClient = createAdminSupabaseClient();
    if (adminClient) {
      try {
        const [{ data: usersData }, { data: ownersData }, { data: bookingsData }, { data: venuesData }, { data: auditsData }] =
          await Promise.all([
            adminClient
              .from("users")
              .select("id, full_name, email, phone, account_status, created_at, user_roles!user_id(role)")
              .is("deleted_at", null)
              .order("created_at", { ascending: false })
              .limit(100),
            adminClient
              .from("owners")
              .select("id, user_id, business_name, business_email, contact_number, city, verification_status, created_at, users:user_id(full_name)")
              .is("deleted_at", null)
              .order("created_at", { ascending: false })
              .limit(100),
            adminClient
              .from("bookings")
              .select("id, booking_reference, customer_id, venue_id, status, total_amount, platform_commission_amount, owner_earnings_amount, created_at, users:customer_id(full_name, email), venues(name, locality), booking_items(start_at, venue_resources(name))")
              .order("created_at", { ascending: false })
              .limit(100),
            adminClient
              .from("venues")
              .select("id, slug, name, city, locality, approval_status, starting_price, is_active, categories(name)")
              .order("created_at", { ascending: false })
              .limit(100),
            adminClient
              .from("audit_logs")
              .select("id, action, entity_type, entity_id, details, created_at")
              .order("created_at", { ascending: false })
              .limit(30),
          ]);

        if (usersData) {
          const users: AdminUserRecord[] = usersData.map((u) => {
            const roles = Array.isArray(u.user_roles)
              ? u.user_roles.map((r: { role: string }) => r.role)
              : [];
            return {
              id: u.id,
              full_name: u.full_name,
              email: u.email,
              phone: u.phone ?? "",
              role: roles[0] ?? "CUSTOMER",
              account_status: u.account_status === "SUSPENDED" ? "SUSPENDED" : "ACTIVE",
              created_at: u.created_at,
            };
          });

          const owners: AdminOwnerRecord[] = (ownersData ?? []).map((o) => {
            const userRel = o.users as unknown as { full_name?: string } | null;
            return {
              id: o.id,
              user_id: o.user_id,
              business_name: o.business_name,
              owner_name: userRel?.full_name ?? "Owner",
              business_email: o.business_email,
              contact_number: o.contact_number,
              city: o.city,
              verification_status: o.verification_status,
              venues_count: (venuesData ?? []).filter((v) => v.id).length,
              created_at: o.created_at,
            };
          });

          const bookings: AdminBookingRecord[] = (bookingsData ?? []).map((b) => {
            const cust = b.users as unknown as { full_name?: string; email?: string } | null;
            const ven = b.venues as unknown as { name?: string; locality?: string } | null;
            const items = Array.isArray(b.booking_items) ? b.booking_items : [];
            const firstItem = items[0] as
              | { start_at?: string; venue_resources?: { name?: string } }
              | undefined;
            return {
              id: b.id,
              booking_reference: b.booking_reference,
              customer_id: b.customer_id,
              customer_name: cust?.full_name ?? "Customer",
              customer_email: cust?.email ?? "",
              venue_id: b.venue_id,
              venue_name: ven?.name ?? "Venue",
              venue_locality: ven?.locality ?? "",
              resource_name: firstItem?.venue_resources?.name ?? "Slot",
              status: b.status,
              start_at: firstItem?.start_at ?? b.created_at,
              total_amount: Number(b.total_amount ?? 0),
              platform_commission: Number(b.platform_commission_amount ?? 0),
              owner_earnings: Number(b.owner_earnings_amount ?? 0),
            };
          });

          const venues: AdminVenueRecord[] = (venuesData ?? []).map((v) => {
            const cat = v.categories as unknown as { name?: string } | null;
            return {
              id: v.id,
              slug: v.slug,
              name: v.name,
              category_name: cat?.name ?? "Sports",
              city: v.city,
              locality: v.locality,
              approval_status: v.approval_status,
              starting_price: Number(v.starting_price ?? 0),
              is_active: Boolean(v.is_active),
            };
          });

          const audits: AdminAuditEntry[] = (auditsData ?? []).map((a) => ({
            id: a.id,
            actor_email: "admin",
            action: a.action,
            target: `${a.entity_type}:${a.entity_id ?? ""}`,
            created_at: a.created_at,
          }));

          return {
            users,
            owners,
            bookings,
            venues,
            audits,
            adminEmails: allEmails,
            primaryAdminEmails: primaryEmails,
            extraAdminEmails: extraEmails,
            gdriveStatus,
            source: "database" as const,
          };
        }
      } catch {
        // fallback cleanly to local sample/dev state
      }
    }
  }

  // The admin link must never show sample people as if they were real.
  if ((isSupabaseConfigured() && process.env.NODE_ENV === "production") || (isAdminSite() && process.env.VERCEL)) {
    throw new Error("The admin panel couldn't read the database.");
  }

  const local = await readPrototypeAdminStateAsync();
  const portalAccounts = await readPortalAccountsAsync();

  const existingUserEmails = new Set(local.users.map((u) => u.email.toLowerCase()));
  const extraUsers: AdminUserRecord[] = portalAccounts
    .filter((a) => !existingUserEmails.has(a.email.toLowerCase()))
    .map((a) => ({
      id: a.id,
      full_name: a.fullName,
      email: a.email,
      phone: a.phone,
      role: a.role,
      account_status: a.status,
      created_at: a.createdAt,
    }));

  const existingOwnerEmails = new Set(local.owners.map((o) => o.business_email.toLowerCase()));
  const extraOwners: AdminOwnerRecord[] = portalAccounts
    .filter((a) => a.role === "OWNER" && !existingOwnerEmails.has(a.email.toLowerCase()))
    .map((a) => ({
      id: `own-${a.id}`,
      user_id: a.id,
      business_name: a.businessName ?? `${a.fullName}'s Arena`,
      owner_name: a.fullName,
      business_email: a.email,
      contact_number: a.phone,
      city: "Chennai",
      verification_status: a.status === "SUSPENDED" ? "SUSPENDED" : "SUBMITTED",
      venues_count: 0,
      created_at: a.createdAt,
    }));

  return {
    ...local,
    users: [...extraUsers, ...local.users],
    owners: [...extraOwners, ...local.owners],
    adminEmails: allEmails,
    primaryAdminEmails: primaryEmails,
    extraAdminEmails: extraEmails,
    gdriveStatus,
    source: "prototype" as const,
  };
}

export async function removeUserAccount(idOrEmail: string, actorEmail: string) {
  const clean = idOrEmail.trim();
  const cleanLower = clean.toLowerCase();

  if (isSupabaseConfigured()) {
    const adminClient = createAdminSupabaseClient();
    if (adminClient) {
      const { data: userRow } = await adminClient
        .from("users")
        .select("id, email")
        .or(`id.eq.${clean},email.ilike.${cleanLower}`)
        .maybeSingle();

      if (!userRow) {
        return { ok: false, error: `No user found matching "${clean}".` };
      }

      const { primaryEmails } = await getAdminAllowlistEmails();
      if (primaryEmails.includes(userRow.email.toLowerCase())) {
        return { ok: false, error: "Primary root admin account cannot be removed." };
      }

      await adminClient.auth.admin.deleteUser(userRow.id);
      await adminClient
        .from("users")
        .update({ deleted_at: new Date().toISOString(), account_status: "DEACTIVATED" })
        .eq("id", userRow.id);
      await adminClient.from("audit_logs").insert({
        action: "REMOVE_USER",
        entity_type: "users",
        entity_id: userRow.id,
        details: { email: userRow.email, actor: actorEmail },
      });

      return { ok: true, removedId: userRow.id, removedEmail: userRow.email };
    }
  }

  const state = await readPrototypeAdminStateAsync();
  const portalAccounts = await readPortalAccountsAsync();
  const portalTarget = portalAccounts.find(
    (a) => a.id.toLowerCase() === cleanLower || a.email.toLowerCase() === cleanLower
  );
  const target = state.users.find(
    (u) => u.id.toLowerCase() === cleanLower || u.email.toLowerCase() === cleanLower
  );

  if (!target && !portalTarget) {
    return { ok: false, error: `No user found matching ID or email "${clean}".` };
  }

  const removedId = target?.id ?? portalTarget!.id;
  const removedEmail = target?.email ?? portalTarget!.email;
  const removedName = target?.full_name ?? portalTarget!.fullName;

  state.users = state.users.filter((u) => u.id !== removedId && u.email.toLowerCase() !== removedEmail.toLowerCase());
  await removeLocalPortalAccountAsync(removedId);
  await removeLocalPortalAccountAsync(removedEmail);
  appendAudit(state, actorEmail, "REMOVE_USER", `${removedName} (${removedId})`);
  await writePrototypeAdminStateAsync(state);
  return { ok: true, removedId, removedEmail };
}

export async function toggleUserAccountStatus(
  userId: string,
  status: "ACTIVE" | "SUSPENDED",
  actorEmail: string
) {
  if (isSupabaseConfigured()) {
    const adminClient = createAdminSupabaseClient();
    if (adminClient) {
      await adminClient.from("users").update({ account_status: status }).eq("id", userId);
      return { ok: true };
    }
  }

  const state = await readPrototypeAdminStateAsync();
  state.users = state.users.map((u) =>
    u.id === userId ? { ...u, account_status: status } : u
  );
  await setLocalPortalAccountStatusAsync(userId, status);
  appendAudit(state, actorEmail, `USER_${status}`, userId);
  await writePrototypeAdminStateAsync(state);
  return { ok: true };
}

export async function removeOwnerAccount(idOrEmail: string, actorEmail: string) {
  const clean = idOrEmail.trim();
  const cleanLower = clean.toLowerCase();

  if (isSupabaseConfigured()) {
    const adminClient = createAdminSupabaseClient();
    if (adminClient) {
      const { data: ownerRow } = await adminClient
        .from("owners")
        .select("id, user_id, business_name, business_email")
        .or(`id.eq.${clean},user_id.eq.${clean},business_email.ilike.${cleanLower}`)
        .maybeSingle();

      if (!ownerRow) {
        return { ok: false, error: `No arena owner found matching "${clean}".` };
      }

      await adminClient
        .from("owners")
        .update({ deleted_at: new Date().toISOString(), verification_status: "SUSPENDED" })
        .eq("id", ownerRow.id);
      await adminClient.from("user_roles").delete().match({
        user_id: ownerRow.user_id,
        role: "OWNER",
      });
      await adminClient.from("audit_logs").insert({
        action: "REMOVE_OWNER",
        entity_type: "owners",
        entity_id: ownerRow.id,
        details: { business_name: ownerRow.business_name, actor: actorEmail },
      });

      return { ok: true, removedId: ownerRow.id, businessName: ownerRow.business_name };
    }
  }

  const state = await readPrototypeAdminStateAsync();
  const portalAccounts = await readPortalAccountsAsync();
  const portalTarget = portalAccounts.find(
    (a) =>
      a.role === "OWNER" &&
      (`own-${a.id}`.toLowerCase() === cleanLower ||
        a.id.toLowerCase() === cleanLower ||
        a.email.toLowerCase() === cleanLower)
  );
  const target = state.owners.find(
    (o) =>
      o.id.toLowerCase() === cleanLower ||
      o.user_id.toLowerCase() === cleanLower ||
      o.business_email.toLowerCase() === cleanLower
  );
  if (!target && !portalTarget) {
    return { ok: false, error: `No arena owner found matching "${clean}".` };
  }

  const removedId = target?.id ?? `own-${portalTarget!.id}`;
  const removedUserId = target?.user_id ?? portalTarget!.id;
  const removedEmail = target?.business_email ?? portalTarget!.email;
  const businessName =
    target?.business_name ?? portalTarget?.businessName ?? `${portalTarget?.fullName}'s Arena`;

  state.owners = state.owners.filter((o) => o.id !== removedId);
  await removeLocalPortalAccountAsync(removedUserId);
  await removeLocalPortalAccountAsync(removedEmail);
  appendAudit(state, actorEmail, "REMOVE_OWNER", `${businessName} (${removedId})`);
  await writePrototypeAdminStateAsync(state);
  return { ok: true, removedId, businessName };
}

export async function updateOwnerVerificationStatus(
  ownerId: string,
  status: "APPROVED" | "REJECTED" | "SUSPENDED",
  actorEmail: string
) {
  if (isSupabaseConfigured()) {
    const adminClient = createAdminSupabaseClient();
    if (adminClient) {
      await adminClient
        .from("owners")
        .update({ verification_status: status })
        .eq("id", ownerId);
      return { ok: true };
    }
  }

  const state = await readPrototypeAdminStateAsync();
  state.owners = state.owners.map((o) =>
    o.id === ownerId ? { ...o, verification_status: status } : o
  );
  appendAudit(state, actorEmail, `OWNER_${status}`, ownerId);
  await writePrototypeAdminStateAsync(state);
  return { ok: true };
}

export async function updateVenueStatus(
  venueId: string,
  status: "APPROVED" | "REJECTED" | "SUSPENDED",
  actorEmail: string
) {
  if (isSupabaseConfigured()) {
    const adminClient = createAdminSupabaseClient();
    if (adminClient) {
      await adminClient
        .from("venues")
        .update({ approval_status: status, is_active: status === "APPROVED" })
        .eq("id", venueId);
      return { ok: true };
    }
  }

  const state = await readPrototypeAdminStateAsync();
  state.venues = state.venues.map((v) =>
    v.id === venueId
      ? { ...v, approval_status: status, is_active: status === "APPROVED" }
      : v
  );
  appendAudit(state, actorEmail, `VENUE_${status}`, venueId);
  await writePrototypeAdminStateAsync(state);
  return { ok: true };
}
