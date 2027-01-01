"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Check, ChevronRight, CloudUpload, LogOut, Trash2 } from "lucide-react";
import { useHideBottomNav } from "@/hooks/use-hide-bottom-nav";
import { sendOrQueue } from "@/lib/outbox";
import { Button } from "@/components/ui/button";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { InviteCodeCard } from "@/components/customer/invite-code-card";
import { Switch } from "@/components/ui/switch";
import { ThemeSwitchRow } from "@/components/ui/theme-toggle";
import { ALERT_TYPES, CHANNELS, clockLabel } from "@/lib/notifications";
import type { ExtendedProfileSettings } from "@/types";


/**
 * Settings on a page of its own, without the tab bar: short groups, and Save in thumb reach.
 */
export function SettingsScreen({
  settings,
  fullName,
  blockedCount,
  inviteOpen = false,
}: {
  settings: ExtendedProfileSettings;
  fullName: string;
  /** How many accounts they blocked. The list is on its own page, /settings/blocked. */
  blockedCount: number;
  /** This account hasn't used a friend's invite code yet. */
  inviteOpen?: boolean;
}) {
  useHideBottomNav(true);
  const router = useRouter();
  // Kept from the first look, so "100 coins added" stays up after the code is used.
  const [showInvite] = useState(inviteOpen);
  const [localSettings, setLocalSettings] = useState<ExtendedProfileSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [queuedNotice, setQueuedNotice] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  async function savePreferences() {
    setSaving(true);
    setSaveError(null);
    setQueuedNotice(false);
    try {
      const result = await sendOrQueue({
        key: "profile-settings",
        url: "/api/profile",
        method: "PATCH",
        label: "Settings",
        body: {
          fullName,
          username: localSettings.username,
          bio: localSettings.bio,
          location: localSettings.location,
          favoriteSports: localSettings.favorite_sports,
          preferredLocations: localSettings.preferred_locations,
          notificationSettings: localSettings.notification_settings,
          privacySettings: localSettings.privacy_settings,
          avatarUrl: localSettings.avatar_url ?? null,
        },
      });
      if (result.status === "queued") {
        setQueuedNotice(true);
        return;
      }
      const data = await result.res.json().catch(() => ({}));
      if (!result.res.ok) throw new Error(data.error ?? "Your settings didn't save.");
      setSavedNotice(true);
      router.refresh();
      window.setTimeout(() => setSavedNotice(false), 2200);
    } catch (e) {
      setSaveError(`${(e as Error).message} Check your connection and tap Save settings again.`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-4 pt-2 pb-28 sm:px-6 sm:pb-10 lg:pt-6">
      <h1 className="sr-only">Settings</h1>

      <div className="space-y-8">
        {showInvite && <InviteCodeCard />}
        <SettingsGroup title="Notifications" hint="Pick what you hear about, and how. Each type has its own switch.">
          {ALERT_TYPES.map((row) => {
            const ns = localSettings.notification_settings;
            const on = ns[row.key];
            const ch = ns.channels[row.key];
            const update = (patch: Partial<typeof ns>) =>
              setLocalSettings((prev) => ({ ...prev, notification_settings: { ...prev.notification_settings, ...patch } }));
            return (
              <div key={row.key}>
                <SettingRow label={row.label} hint={row.hint} checked={on} onChange={(next) => update({ [row.key]: next })} />
                {on && (
                  <div className="animate-fade-up -mt-1.5 flex flex-wrap items-center gap-1.5 px-4 pb-3" role="group" aria-label={`${row.label}: send by`}>
                    <span className="mr-0.5 text-[11px] font-medium text-zinc-500">Send by</span>
                    {CHANNELS.map((c) => {
                      const picked = ch[c.key];
                      const onlyOne = picked && Object.values(ch).filter(Boolean).length === 1;
                      return (
                        <button
                          key={c.key}
                          type="button"
                          aria-pressed={picked}
                          // Keep at least one way to reach you; switch the type off to stop it.
                          disabled={onlyOne}
                          title={onlyOne ? "Keep at least one, or switch this alert off" : undefined}
                          onClick={() => update({ channels: { ...ns.channels, [row.key]: { ...ch, [c.key]: !picked } } })}
                          className={`inline-flex h-8 items-center gap-1 rounded-xl px-3 text-xs font-semibold cursor-pointer disabled:cursor-default ${
                            picked ? "bg-brand text-white" : "border border-black/10 bg-white text-black"
                          }`}
                        >
                          {picked && <Check className="h-3 w-3" />} {c.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </SettingsGroup>

        <SettingsGroup title="Quiet hours" hint="No app alerts or SMS in this window. They wait until it ends.">
          {(() => {
            const qh = localSettings.notification_settings.quietHours;
            const setQh = (patch: Partial<typeof qh>) =>
              setLocalSettings((prev) => ({
                ...prev,
                notification_settings: {
                  ...prev.notification_settings,
                  quietHours: { ...prev.notification_settings.quietHours, ...patch },
                },
              }));
            return (
              <>
                <SettingRow
                  label="Quiet hours"
                  hint={qh.enabled ? `Every night, ${clockLabel(qh.start)} to ${clockLabel(qh.end)}` : "Off: alerts come any time"}
                  checked={qh.enabled}
                  onChange={(next) => setQh({ enabled: next })}
                />
                {qh.enabled && (
                  <div className="animate-fade-up grid grid-cols-2 gap-3 px-4 pt-3 pb-4">
                    <label className="text-xs font-semibold text-zinc-600">
                      From
                      <input
                        type="time"
                        value={qh.start}
                        onChange={(e) => e.target.value && setQh({ start: e.target.value })}
                        className="mt-1 h-11 w-full rounded-full border border-black/10 bg-white px-3 text-sm font-semibold text-black"
                      />
                    </label>
                    <label className="text-xs font-semibold text-zinc-600">
                      Until
                      <input
                        type="time"
                        value={qh.end}
                        onChange={(e) => e.target.value && setQh({ end: e.target.value })}
                        className="mt-1 h-11 w-full rounded-full border border-black/10 bg-white px-3 text-sm font-semibold text-black"
                      />
                    </label>
                  </div>
                )}
              </>
            );
          })()}
        </SettingsGroup>

        <SettingsGroup title="Privacy">
          {[
            { key: "publicProfile" as const, label: "Public profile", hint: "Anyone on PlayPort can see your profile and moments" },
            { key: "showOnlineStatus" as const, label: "Show when I'm active", hint: "Others see \u201cActive now\u201d or your last seen in chats" },
            { key: "allowDirectMessages" as const, label: "Let players message me", hint: "Arenas you book with can always message you" },
          ].map((row) => (
            <SettingRow
              key={row.key}
              label={row.label}
              hint={row.hint}
              checked={localSettings.privacy_settings[row.key]}
              onChange={(next) =>
                setLocalSettings((prev) => ({
                  ...prev,
                  privacy_settings: { ...prev.privacy_settings, [row.key]: next },
                }))
              }
            />
          ))}
          <Link href="/settings/blocked" className="flex min-h-14 items-center gap-3 px-4 py-3.5 hover:bg-zinc-50 active:bg-zinc-100">
            <span className="min-w-0 flex-1 text-base text-black">Blocked accounts</span>
            <span className="text-base text-zinc-500 tabular-nums">{blockedCount || "None"}</span>
            <ChevronRight className="h-5 w-5 shrink-0 text-zinc-400" aria-hidden />
          </Link>
        </SettingsGroup>

        <SettingsGroup title="Appearance">
          <div className="px-4 py-3.5">
            <ThemeSwitchRow />
          </div>
        </SettingsGroup>

        {/* Save sits at the bottom of the screen on phones, in thumb reach. */}
        <div className="m-0! fixed inset-x-0 bottom-0 z-30 border-t border-black/10 bg-white/95 px-4 pt-3 backdrop-blur-md sm:static sm:mb-8! sm:border-0 sm:bg-transparent sm:p-0" style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
          <Button type="button" variant="accent" size="lg" className="mx-auto w-full max-w-2xl sm:w-auto" onClick={savePreferences} loading={saving}>
            {savedNotice ? (
              <>
                <Check className="h-4 w-4" /> Settings saved
              </>
            ) : saving ? (
              "Saving settings…"
            ) : (
              "Save settings"
            )}
          </Button>
        </div>

        {/* Account actions, kept well away from everything else. */}
        <div>
          <SettingsGroup title="Account">
            <form action="/api/auth/logout" method="post" className="px-4 py-1">
              <button type="submit" className="flex h-11 w-full items-center gap-2 text-base text-black cursor-pointer">
                <LogOut className="h-4 w-4" /> Sign out
              </button>
            </form>
          </SettingsGroup>
          <div className="mt-8 rounded-2xl border border-red-200 bg-red-50/60 p-4">
            <h3 className="text-sm font-bold text-red-800">Delete account</h3>
            <p className="mt-1 text-xs text-zinc-600">
              Deletes your PlayPort account and signs you out. This can&apos;t be undone.
            </p>
            <Button type="button" variant="destructive" className="mt-3" onClick={() => setDeleteOpen(true)}>
              <Trash2 className="h-4 w-4" /> Delete my account
            </Button>
          </div>
        </div>
        <DeleteAccountSheet open={deleteOpen} onClose={() => setDeleteOpen(false)} />
        {queuedNotice && (
          <p role="status" className="flex items-start gap-2 rounded-xl bg-brand-tint px-3 py-2.5 text-sm font-medium text-black">
            <CloudUpload className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" />
            You&apos;re offline, so your settings are saved on this phone. They&apos;ll sync on their own when you&apos;re back online.
          </p>
        )}
        {saveError && (
          <p role="alert" className="text-sm font-medium text-red-700">
            {saveError}
          </p>
        )}
      </div>
    </div>
  );
}

function SettingsGroup({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section aria-label={title}>
      <h2 className="px-4 text-[13px] font-semibold text-zinc-500">{title}</h2>
      {hint && <p className="px-4 mt-0.5 text-[13px] text-zinc-500">{hint}</p>}
      <div className="mt-2 divide-y divide-black/5 overflow-hidden rounded-2xl border border-black/10 bg-white">{children}</div>
    </section>
  );
}

/** One setting: a plain label, a short hint, and a switch. */
function SettingRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="flex items-center gap-3 px-4 py-3.5">
      <div className="min-w-0 flex-1">
        <p className="text-base text-black">{label}</p>
        {hint && <p className="mt-0.5 text-[13px] leading-snug text-zinc-500">{hint}</p>}
      </div>
      <Switch label={label} checked={checked} onChange={onChange} />
    </div>
  );
}

/** Deleting needs the word DELETE typed in capitals, so it can't happen by a stray tap. */
function DeleteAccountSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ready = text === "DELETE";

  function close() {
    setText("");
    setError(null);
    onClose();
  }

  async function confirm() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: text }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "We couldn't delete your account.");
      router.replace("/login");
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <BottomSheet
      open={open}
      onClose={close}
      title="Delete your account?"
      footer={
        <div className="flex gap-3">
          <Button type="button" variant="outline" className="h-12 flex-1" onClick={close}>
            Keep my account
          </Button>
          <Button type="button" variant="destructive" className="h-12 flex-1" disabled={!ready} loading={busy} onClick={confirm}>
            {busy ? "Deleting…" : "Delete account"}
          </Button>
        </div>
      }
    >
      <p className="text-sm text-zinc-700">
        Your PlayPort account will be deleted and you&apos;ll be signed out. You can&apos;t undo this or get the account back.
      </p>
      <label className="mt-4 block text-sm font-semibold text-black" htmlFor="confirm-delete">
        Type <span className="rounded bg-red-100 px-1.5 py-0.5 font-mono text-red-800">DELETE</span> to confirm
      </label>
      <input
        id="confirm-delete"
        value={text}
        onChange={(e) => setText(e.target.value)}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        className="mt-2 h-12 w-full rounded-xl border border-black/15 px-3.5 text-base font-semibold tracking-wider text-black outline-none focus:border-red-600"
      />
      {text && !ready && <p className="mt-1.5 text-xs text-zinc-600">Type it exactly, in capital letters.</p>}
      {error && (
        <p role="alert" className="mt-2 text-sm font-medium text-red-700">
          {error}
        </p>
      )}
    </BottomSheet>
  );
}
