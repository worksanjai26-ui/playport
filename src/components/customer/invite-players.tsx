"use client";

import { useId, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, Minus, Plus, UserPlus, UserRound } from "lucide-react";
import { BottomSheet, Chip } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { USUAL_PLAYERS, fewestPlayers, gameDate, gameTime, sportsAt } from "@/lib/games";
import { sendGameAction } from "@/lib/games-api";
import type { BookingInvite, InviteBooking } from "@/lib/invites";
import { formatINR } from "@/lib/utils";
import type { Game } from "@/types";

const label = "mb-1.5 block text-sm font-semibold text-black";
const when = (b: InviteBooking) => `${gameDate(b.start_at)}, ${gameTime(b.start_at)} to ${gameTime(b.end_at)}`;

/** Opens the invite form for a paid booking. With several bookings, the player picks one first. */
export function InviteButton({
  bookings,
  onPosted,
  variant = "outline",
  className = "",
}: {
  bookings: InviteBooking[];
  /** Without it, the published game's page opens. */
  onPosted?: (gameId: string, games: Game[]) => void;
  variant?: "outline" | "default";
  className?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  // The sheet is added on the first tap, straight onto the page so nothing can cover it.
  const [used, setUsed] = useState(false);
  return (
    <>
      <Button
        type="button"
        variant={variant}
        className={`px-4 ${className}`}
        onClick={() => {
          setUsed(true);
          setOpen(true);
        }}
      >
        <UserPlus className="h-4 w-4" aria-hidden /> Invite players
      </Button>
      {used &&
        createPortal(
          <InviteSheet
            open={open}
            onClose={() => setOpen(false)}
            bookings={bookings}
            onPosted={(gameId, games) => {
              setOpen(false);
              // My bookings, Community and the profile all show the new invite.
              router.refresh();
              if (onPosted) onPosted(gameId, games);
              else router.push(`/community/games/${gameId}`);
            }}
          />,
          document.body
        )}
    </>
  );
}

/** On a booking: "Invite players", or how the invite is going once it's published. */
export function InviteRow({ invite, className = "" }: { invite: BookingInvite; className?: string }) {
  if (invite.game) {
    return (
      <Link
        href={`/community/games/${invite.game.id}`}
        className={`relative z-10 flex min-h-11 items-center justify-between gap-3 text-sm font-semibold text-black hover:underline ${className}`}
      >
        <span className="tabular-nums">
          Invite published, {invite.game.players.length}/{invite.game.spots} players
        </span>
        <ChevronRight className="h-5 w-5 shrink-0 text-zinc-500" aria-hidden />
      </Link>
    );
  }
  if (!invite.booking) return null;
  return (
    <div className={`relative z-10 flex items-center justify-between gap-3 ${className}`}>
      <p className="text-[13px] text-zinc-600">Need more players?</p>
      <InviteButton bookings={[invite.booking]} className="shrink-0" />
    </div>
  );
}

function InviteSheet({
  open,
  onClose,
  bookings,
  onPosted,
}: {
  open: boolean;
  onClose: () => void;
  bookings: InviteBooking[];
  onPosted: (gameId: string, games: Game[]) => void;
}) {
  const id = useId();
  const [pickedId, setPickedId] = useState("");
  const [pickedSport, setPickedSport] = useState("");
  const [pickedSpots, setPickedSpots] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const booking = bookings.length === 1 ? bookings[0] : (bookings.find((b) => b.id === pickedId) ?? null);
  const sports = booking ? sportsAt(booking.categorySlug) : [];
  // A turf is used for football or cricket, so the host has to say which.
  const sport = sports.length === 1 ? sports[0] : sports.includes(pickedSport) ? pickedSport : "";
  const places = booking?.places ?? 0;
  const fewest = fewestPlayers(sport, places);
  const spots = pickedSpots ?? Math.max(fewest, Math.min(places, USUAL_PLAYERS[sport] ?? 6));
  const share = booking && sport ? Math.ceil(booking.paid / spots) : null;

  async function publish(e: React.FormEvent) {
    e.preventDefault();
    if (!booking) return setError("Pick a booking.");
    if (!sport) return setError(`Pick ${sports.join(" or ").toLowerCase()}.`);
    setBusy(true);
    setError(null);
    const result = await sendGameAction({ action: "HOST", bookingId: booking.id, sport, spots, note });
    setBusy(false);
    if ("error" in result) return setError(result.error);
    setNote("");
    setPickedSpots(null);
    setPickedId("");
    onPosted(result.gameId, result.games);
  }

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Invite players"
      footer={
        bookings.length === 0 ? undefined : (
          <div className="space-y-2">
            {error && (
              <p role="alert" className="text-sm font-medium text-red-700">
                {error}
              </p>
            )}
            <div className="flex items-center justify-between gap-4">
              {share === null ? (
                <p className="text-[13px] text-zinc-600">{booking ? "Pick a sport to see the price per person" : "Pick a booking first"}</p>
              ) : (
                <p className="text-sm text-zinc-600">
                  <span className="block text-lg font-bold text-black tabular-nums">{formatINR(share)}</span>
                  per person
                </p>
              )}
              <Button type="submit" form={`${id}-form`} size="lg" loading={busy} className="shrink-0">
                Publish invite
              </Button>
            </div>
          </div>
        )
      }
    >
      {bookings.length === 0 ? (
        <div className="pt-1 pb-2">
          <p className="text-[15px] text-black">Book and pay for an arena first. Then you can invite players to that slot.</p>
          <p className="mt-2 text-sm text-zinc-600">Already booked? Each booking can have one invite, until the game starts.</p>
          <Link
            href="/explore"
            className="mt-5 flex h-12 items-center justify-center rounded-full bg-brand px-7 text-base font-semibold text-white hover:bg-brand-hover"
          >
            Find an arena
          </Link>
        </div>
      ) : (
        <form id={`${id}-form`} onSubmit={publish} noValidate className="space-y-5 pt-1">
          {bookings.length > 1 && (
            <fieldset>
              <legend className={label}>Which booking?</legend>
              <div className="space-y-2">
                {bookings.map((b) => (
                  <label
                    key={b.id}
                    className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand ${
                      booking?.id === b.id ? "border-brand bg-brand-tint" : "border-black/10 bg-white"
                    }`}
                  >
                    <input
                      type="radio"
                      name={`${id}-booking`}
                      checked={booking?.id === b.id}
                      onChange={() => {
                        setPickedId(b.id);
                        setPickedSpots(null);
                        setError(null);
                      }}
                      className="h-5 w-5 shrink-0 accent-brand"
                    />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-black">{b.venueName}</span>
                      <span className="block text-[13px] text-zinc-600">{when(b)}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          {booking && (
            <>
              <dl className="divide-y divide-black/10 overflow-hidden rounded-xl border border-black/10 px-3.5 text-sm">
                {[
                  ...(bookings.length === 1
                    ? [
                        ["Arena", booking.venueName],
                        ["When", when(booking)],
                      ]
                    : []),
                  ["Court", booking.court],
                  ["You paid", formatINR(booking.paid)],
                ].map(([name, value]) => (
                  <div key={name} className="flex items-baseline justify-between gap-4 py-2.5">
                    <dt className="shrink-0 text-zinc-600">{name}</dt>
                    <dd className="text-right font-semibold text-black tabular-nums">{value}</dd>
                  </div>
                ))}
                {booking.venueSlug && (
                  <div className="-mx-3.5">
                    <Link href={`/venues/${booking.venueSlug}`} className="flex min-h-11 items-center justify-between px-3.5 font-semibold text-black hover:bg-zinc-50">
                      View {booking.categorySlug === "turf" ? "turf" : "arena"}
                      <ChevronRight className="h-5 w-5 text-zinc-500" aria-hidden />
                    </Link>
                  </div>
                )}
              </dl>

              {sports.length > 1 && (
                <div role="group" aria-labelledby={`${id}-sport`}>
                  <p id={`${id}-sport`} className={label}>
                    What are you playing?
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {sports.map((s) => (
                      <Chip
                        key={s}
                        selected={sport === s}
                        onClick={() => {
                          setPickedSport(s);
                          setPickedSpots(null);
                          setError(null);
                        }}
                      >
                        {s}
                      </Chip>
                    ))}
                  </div>
                </div>
              )}

              {sport && (
                <div role="group" aria-labelledby={`${id}-spots`}>
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p id={`${id}-spots`} className="text-sm font-semibold text-black">
                        How many players?
                      </p>
                      <p className="text-[13px] text-zinc-600">
                        {fewest === places ? `This booking is for ${places}` : `${fewest} to ${places}, counting you`}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center">
                      <StepButton label="One player fewer" onClick={() => setPickedSpots(spots - 1)} disabled={spots <= fewest}>
                        <Minus className="h-5 w-5" aria-hidden />
                      </StepButton>
                      <output aria-live="polite" className="w-12 text-center text-xl font-bold text-black tabular-nums">
                        {spots}
                      </output>
                      <StepButton label="One player more" onClick={() => setPickedSpots(spots + 1)} disabled={spots >= places}>
                        <Plus className="h-5 w-5" aria-hidden />
                      </StepButton>
                    </div>
                  </div>
                  {/* A picture of the team: you, and the places other players can take. */}
                  <div className="mt-3 rounded-xl bg-zinc-100 p-3.5">
                    <div className="flex flex-wrap gap-1.5" aria-hidden>
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand text-[11px] font-bold text-white">You</span>
                      {Array.from({ length: spots - 1 }, (_, i) => (
                        <span key={i} className="flex h-9 w-9 items-center justify-center rounded-full border border-dashed border-zinc-400 bg-white text-zinc-500">
                          <UserRound className="h-4 w-4" />
                        </span>
                      ))}
                    </div>
                    <p className="mt-2.5 text-[13px] text-zinc-700">
                      {spots === 2 ? "1 player can join you." : `${spots - 1} players can join you.`} Their photos fill these places.
                    </p>
                  </div>
                </div>
              )}

              <div>
                <label htmlFor={`${id}-note`} className={label}>
                  Note <span className="font-normal text-zinc-600">(optional)</span>
                </label>
                <textarea
                  id={`${id}-note`}
                  rows={2}
                  maxLength={200}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="All levels welcome."
                  className="w-full rounded-xl border border-zinc-300 p-3 text-base text-black placeholder:text-zinc-500 focus:border-brand focus:ring-2 focus:ring-brand/20 focus:outline-none"
                />
              </div>

              <p className="text-[13px] text-zinc-600">
                Everyone on PlayPort can see this in Community and on your profile. Players pay you their share directly. A group chat starts when you
                publish.
              </p>
            </>
          )}
        </form>
      )}
    </BottomSheet>
  );
}

function StepButton({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="flex h-11 w-11 items-center justify-center rounded-full bg-zinc-200/70 text-black hover:bg-zinc-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-40 cursor-pointer disabled:cursor-default"
    >
      {children}
    </button>
  );
}
