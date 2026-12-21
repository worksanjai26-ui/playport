/**
 * The slot picked in the booking box (by default the next open hour), shared
 * with the phone's bottom Book bar so both always show the same price.
 */
export type SelectedSlot = { venueId: string; label: string; price: number; peak: boolean };

let current: SelectedSlot | null = null;
const listeners = new Set<() => void>();

export function publishSelectedSlot(next: SelectedSlot | null) {
  if (
    current &&
    next &&
    current.venueId === next.venueId &&
    current.label === next.label &&
    current.price === next.price &&
    current.peak === next.peak
  ) {
    return;
  }
  current = next;
  listeners.forEach((l) => l());
}

export function subscribeSelectedSlot(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getSelectedSlot() {
  return current;
}
