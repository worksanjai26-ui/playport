"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createVenueSchema } from "@/lib/validations";
import { AreaPicker, type PickedArea } from "@/components/owner/area-picker";
import { ApprovalSteps } from "@/components/owner/approval-steps";
import { resendVenue } from "@/app/owner/actions";
import type { OwnerVenue } from "@/services/owner.service";

const label = "mb-1.5 block text-sm font-semibold text-black";

/** The saved area of a venue being fixed, so the picker starts filled in. */
function areaOf(v: OwnerVenue): PickedArea {
  return { name: v.locality, pin: v.postal_code ?? "", lat: v.latitude, lng: v.longitude, city: v.city || v.locality, state: "Tamil Nadu" };
}

/** New venue form. Given `editing`, it fixes a venue that needs changes and sends it again. */
export function VenueCreateForm({ onDone, editing }: { onDone?: () => void; editing?: OwnerVenue }) {
  const router = useRouter();
  const [name, setName] = useState(editing?.name ?? "");
  const [categorySlug, setCategorySlug] = useState(editing?.category_slug ?? "turf");
  const [area, setArea] = useState<PickedArea | null>(editing ? areaOf(editing) : null);
  const [pin, setPin] = useState(editing?.postal_code ?? "");
  const [addressLine, setAddressLine] = useState(editing?.address_line ?? "");
  const [contactPhone, setContactPhone] = useState(editing?.contact_phone ?? "");
  const [contactEmail, setContactEmail] = useState(editing?.contact_email ?? "");
  const [description, setDescription] = useState(editing?.description ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentName, setSentName] = useState<string | null>(null);

  function chooseArea(next: PickedArea | null) {
    setArea(next);
    setPin(next?.pin ?? "");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!area) {
      setError("Pick your venue's area from the list.");
      return;
    }

    const parsed = createVenueSchema.safeParse({
      name,
      categorySlug,
      addressLine,
      city: area.city,
      locality: area.name,
      postalCode: pin,
      latitude: area.lat,
      longitude: area.lng,
      contactPhone,
      contactEmail,
      description,
      bookingMode: "INSTANT",
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Fill in every field.");
      return;
    }

    setSubmitting(true);
    if (editing) {
      try {
        const r = await resendVenue(editing.id, parsed.data);
        if (!r.ok) setError(r.error);
        else setSentName(parsed.data.name);
      } catch {
        setError("You seem to be offline. Check your connection and try again.");
      } finally {
        setSubmitting(false);
      }
      return;
    }
    try {
      const res = await fetch("/api/venues", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "We couldn't send your venue. Try again.");
        return;
      }
      setSentName(data.venue?.name ?? name);
      router.refresh();
    } catch {
      setError("You seem to be offline. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (sentName) {
    return (
      <div className="space-y-4">
        <div>
          <p className="text-base font-bold text-black">{sentName} is sent{editing ? " again" : ""}</p>
          <p className="text-sm text-zinc-600">We&apos;ll check it and let you know here when it&apos;s live.</p>
        </div>
        <ApprovalSteps status="SUBMITTED" />
        <Button type="button" variant="accent" className="w-full" onClick={onDone}>
          Done
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
      <div>
        <label htmlFor="vc-name" className={label}>Venue name</label>
        <Input id="vc-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Skyline Turf Arena" className="h-12 text-base" />
      </div>
      <div>
        <p id="vc-category" className={label}>Sport</p>
        <Select
          labelledBy="vc-category"
          value={categorySlug}
          onChange={setCategorySlug}
          options={[
            { value: "turf", label: "Turf" },
            { value: "gym", label: "Gym & Fitness" },
            { value: "swimming", label: "Swimming" },
            { value: "gaming", label: "Gaming" },
            { value: "badminton", label: "Badminton" },
            { value: "bowling", label: "Bowling" },
            { value: "tennis", label: "Tennis" },
            { value: "other", label: "Other" },
          ]}
        />
      </div>

      <div className="sm:col-span-2">
        <p className={label}>Area</p>
        <AreaPicker value={area} onChange={chooseArea} invalid={Boolean(error && !area)} />
        {area && !area.pin && (
          <div className="mt-3">
            <label htmlFor="vc-pin" className={label}>PIN code</label>
            <Input
              id="vc-pin"
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
              inputMode="numeric"
              autoComplete="postal-code"
              placeholder="600042"
              className="h-12 text-base"
            />
          </div>
        )}
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="vc-address" className={label}>Door number and street</label>
        <Input id="vc-address" value={addressLine} onChange={(e) => setAddressLine(e.target.value)} placeholder="e.g. 12, 100 Feet Road, near the bus stop" autoComplete="address-line1" className="h-12 text-base" />
      </div>

      <div>
        <label htmlFor="vc-phone" className={label}>Phone</label>
        <Input id="vc-phone" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} inputMode="tel" autoComplete="tel" placeholder="9840111223" className="h-12 text-base" />
      </div>
      <div>
        <label htmlFor="vc-email" className={label}>Email</label>
        <Input id="vc-email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} type="email" autoComplete="email" placeholder="you@yourvenue.in" className="h-12 text-base" />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="vc-about" className={label}>About your venue</label>
        <textarea
          id="vc-about"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          className="w-full rounded-xl border border-black/10 p-3 text-base focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
          placeholder="Court size, lights, parking, changing rooms…"
        />
        <p className="mt-1 text-xs text-zinc-500">At least 20 letters.</p>
      </div>

      {error && (
        <div role="alert" className="sm:col-span-2 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="sm:col-span-2">
        <Button type="submit" variant="accent" loading={submitting} className="h-12 w-full text-base">
          {submitting ? "Sending…" : editing ? "Send again for approval" : "Send for approval"}
        </Button>
      </div>
    </form>
  );
}
