/** Plain label plus a status dot colour for booking chips and inbox rows. */
export function bookingStatusStyle(status?: string | null): { label: string; dot: string } {
  switch (status) {
    case "CONFIRMED":
      return { label: "Confirmed", dot: "bg-emerald-500" };
    case "PENDING_PAYMENT":
      return { label: "Payment pending", dot: "bg-amber-500" };
    case "PENDING_APPROVAL":
      return { label: "Awaiting approval", dot: "bg-amber-500" };
    case "COMPLETED":
      return { label: "Completed", dot: "bg-zinc-400" };
    case "CANCELLED":
      return { label: "Cancelled", dot: "bg-rose-500" };
    case "EXPIRED":
      return { label: "Expired", dot: "bg-zinc-400" };
    case "REJECTED":
      return { label: "Declined", dot: "bg-rose-500" };
    default:
      return { label: "Active", dot: "bg-zinc-400" };
  }
}
