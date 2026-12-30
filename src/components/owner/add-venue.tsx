"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { VenueCreateForm } from "@/components/owner/venue-create-form";

/** "Add a venue" button that opens the form in place. */
export function AddVenue({ startOpen = false }: { startOpen?: boolean }) {
  const [open, setOpen] = useState(startOpen);
  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-12 w-full sm:w-auto sm:px-8 items-center justify-center gap-2 rounded-full bg-brand text-base font-semibold text-white hover:bg-brand-hover cursor-pointer"
      >
        <Plus className="h-5 w-5" /> Add a venue
      </button>
    );
  }
  return (
    <section className="animate-fade-up rounded-2xl border border-black/10 bg-white p-4">
      <div className="mb-4 flex items-center justify-between gap-2">
        <p className="text-base font-bold text-black">New venue</p>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Close the form"
          className="-my-2.5 -mr-3 flex h-11 w-11 items-center justify-center rounded-full text-zinc-600 hover:bg-zinc-100 cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      <VenueCreateForm onDone={() => setOpen(false)} />
    </section>
  );
}
