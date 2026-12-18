/** Friendly label + colour for a booking status (readable, AA contrast on its own background). */
export function bookingStatusStyle(status?: string | null): { label: string; className: string } {
  switch (status) {
    case "CONFIRMED":
      return { label: "Confirmed", className: "bg-emerald-50 text-emerald-800 border-emerald-200" };
    case "PENDING_PAYMENT":
      return { label: "Payment pending", className: "bg-amber-50 text-amber-900 border-amber-200" };
    case "PENDING_APPROVAL":
      return { label: "Awaiting approval", className: "bg-amber-50 text-amber-900 border-amber-200" };
    case "COMPLETED":
      return { label: "Completed", className: "bg-zinc-100 text-zinc-800 border-zinc-200" };
    case "CANCELLED":
      return { label: "Cancelled", className: "bg-red-50 text-red-800 border-red-200" };
    case "EXPIRED":
      return { label: "Expired", className: "bg-zinc-100 text-zinc-700 border-zinc-200" };
    case "REJECTED":
      return { label: "Declined", className: "bg-red-50 text-red-800 border-red-200" };
    default:
      return { label: "Active", className: "bg-zinc-100 text-zinc-800 border-zinc-200" };
  }
}
