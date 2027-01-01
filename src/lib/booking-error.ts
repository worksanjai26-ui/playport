export type BookingAlert = {
  kind: "signin" | "slot" | "closed" | "past" | "network" | "generic";
  text: string;
};

/** Booking errors rewritten to say what really happened; each kind gets its own next step. */
export function explainBookingError(raw: string | undefined, status: number): BookingAlert {
  const msg = (raw ?? "").toLowerCase();
  if (status === 401 || msg.includes("sign in") || msg.includes("authentication"))
    return { kind: "signin", text: "Sign in to book. Your choices stay here while you do." };
  // Two bookings for the same time: the database lets only the first one in.
  if (msg.includes("exclusion constraint") || msg.includes("overlap"))
    return { kind: "slot", text: "Someone just took this slot. Nothing was charged." };
  if (msg.includes("blocked by the venue"))
    return { kind: "slot", text: "The arena has closed this time. Nothing was charged." };
  if (msg.includes("resource is unavailable") || msg.includes("not approved") || msg.includes("pricing rule not found"))
    return { kind: "closed", text: "This arena isn't taking bookings on PlayPort yet. Nothing was charged." };
  if (msg.includes("past")) return { kind: "past", text: "That time has already passed." };
  if (msg.includes("not active")) return { kind: "generic", text: "This account can't book right now. Nothing was charged." };
  return { kind: "generic", text: "We couldn't hold this slot. Nothing was charged. Try again in a moment." };
}
