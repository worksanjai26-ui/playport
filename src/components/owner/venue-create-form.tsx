"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField, fieldA11y } from "@/components/ui/form-field";
import { StreetField } from "@/components/owner/street-field";
import { useHideBottomNav } from "@/hooks/use-hide-bottom-nav";
import { createVenueSchema } from "@/lib/validations";
import { AreaPicker, type PickedArea } from "@/components/owner/area-picker";
import { ApprovalSteps } from "@/components/owner/approval-steps";
import { resendVenue } from "@/app/owner/actions";
import type { OwnerVenue } from "@/services/owner.service";

const label = "mb-1.5 block text-sm font-semibold text-black";

type Field = "name" | "addressLine" | "postalCode" | "contactPhone" | "contactEmail" | "description";

/** Format hints, shown under each box before anything is typed. */
const HINTS: Record<Field, string> = {
  name: "The name players will see, like Skyline Turf Arena.",
  addressLine: "Door number and street. Pick the street from the list as you type.",
  postalCode: "6 digits, like 600042.",
  contactPhone: "10-digit mobile number, no +91. Players call this to ask about slots.",
  contactEmail: "Where we send booking and approval updates.",
  description: "At least 20 letters: court size, lights, parking, changing rooms.",
};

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
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  // A focused task: the tab bar steps aside so the send button can stay at the bottom.
  useHideBottomNav(!sentName);

  const draft = {
    name,
    categorySlug,
    addressLine,
    city: area?.city ?? "",
    locality: area?.name ?? "",
    postalCode: pin,
    latitude: area?.lat ?? 0,
    longitude: area?.lng ?? 0,
    contactPhone,
    contactEmail,
    description,
    bookingMode: "INSTANT" as const,
  };
  // Checked on every keystroke, shown once a field has been left (or after pressing send).
  const parsed = createVenueSchema.safeParse(draft);
  const allErrors: Partial<Record<string, string>> = parsed.success
    ? {}
    : Object.fromEntries(Object.entries(parsed.error.flatten().fieldErrors).map(([k, v]) => [k, v?.[0]]));
  const errorFor = (f: Field) => (touched[f] || submitted ? allErrors[f] : undefined);
  const isValid = (f: Field) => Boolean(touched[f] && !allErrors[f] && String(draft[f]).trim());
  const touch = (f: Field) => () => setTouched((t) => ({ ...t, [f]: true }));
  const areaError = submitted && !area ? "Pick your venue's area from the list." : undefined;

  function chooseArea(next: PickedArea | null) {
    setArea(next);
    setPin(next?.pin ?? "");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitted(true);
    if (!area || !parsed.success) {
      // Jump to the first thing that needs fixing, in on-screen order.
      const order: (Field | "area")[] = ["name", "area", "postalCode", "addressLine", "contactPhone", "contactEmail", "description"];
      const bad = order.find((f) => (f === "area" ? !area : allErrors[f]));
      const target = bad === "area" ? document.querySelector<HTMLElement>("[aria-label='Area or PIN code']") : bad ? document.getElementById(`vc-${bad}`) : null;
      target?.focus();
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
    <form onSubmit={handleSubmit} noValidate className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <FormField id="vc-name" label="Venue name" hint={HINTS.name} error={errorFor("name")} valid={isValid("name")}>
        <Input
          {...fieldA11y("vc-name", HINTS.name, errorFor("name"))}
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={touch("name")}
          placeholder="e.g. Skyline Turf Arena"
        />
      </FormField>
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
        <AreaPicker value={area} onChange={chooseArea} invalid={Boolean(areaError)} />
        {areaError ? (
          <p role="alert" className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-red-700">
            <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" />
            {areaError}
          </p>
        ) : (
          !area && <p className="mt-1.5 text-xs text-zinc-600">Type the area or its PIN code, then pick it from the list.</p>
        )}
        {area && !area.pin && (
          <div className="mt-3">
            <FormField id="vc-postalCode" label="PIN code" hint={HINTS.postalCode} error={errorFor("postalCode")} valid={isValid("postalCode")}>
              <Input
                {...fieldA11y("vc-postalCode", HINTS.postalCode, errorFor("postalCode"))}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
                onBlur={touch("postalCode")}
                inputMode="numeric"
                autoComplete="postal-code"
                placeholder="600042"
              />
            </FormField>
          </div>
        )}
      </div>
      <div className="sm:col-span-2">
        <FormField id="vc-addressLine" label="Door number and street" hint={HINTS.addressLine} error={errorFor("addressLine")} valid={isValid("addressLine")}>
          <StreetField
            id="vc-addressLine"
            value={addressLine}
            onChange={setAddressLine}
            onBlur={touch("addressLine")}
            near={area ? { lat: area.lat, lng: area.lng, name: area.name } : null}
            describedBy={fieldA11y("vc-addressLine", HINTS.addressLine, errorFor("addressLine"))["aria-describedby"]}
            invalid={Boolean(errorFor("addressLine"))}
          />
        </FormField>
      </div>

      <FormField id="vc-contactPhone" label="Phone" hint={HINTS.contactPhone} error={errorFor("contactPhone")} valid={isValid("contactPhone")}>
        <Input
          {...fieldA11y("vc-contactPhone", HINTS.contactPhone, errorFor("contactPhone"))}
          value={contactPhone}
          onChange={(e) => setContactPhone(e.target.value.replace(/[^\d+\s]/g, "").slice(0, 14))}
          onBlur={touch("contactPhone")}
          inputMode="tel"
          autoComplete="tel"
          placeholder="98401 11223"
        />
      </FormField>
      <FormField id="vc-contactEmail" label="Email" hint={HINTS.contactEmail} error={errorFor("contactEmail")} valid={isValid("contactEmail")}>
        <Input
          {...fieldA11y("vc-contactEmail", HINTS.contactEmail, errorFor("contactEmail"))}
          value={contactEmail}
          onChange={(e) => setContactEmail(e.target.value)}
          onBlur={touch("contactEmail")}
          type="email"
          inputMode="email"
          autoCapitalize="none"
          autoComplete="email"
          placeholder="you@yourvenue.in"
        />
      </FormField>
      <div className="sm:col-span-2">
        <FormField
          id="vc-description"
          label="About your venue"
          hint={HINTS.description}
          error={errorFor("description")}
          aside={<span className={`text-xs tabular-nums ${description.trim().length >= 20 ? "text-emerald-700" : "text-zinc-500"}`}>{description.trim().length}/20</span>}
        >
          <textarea
            {...fieldA11y("vc-description", HINTS.description, errorFor("description"))}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            onBlur={touch("description")}
            rows={3}
            className="block w-full rounded-xl border border-black/10 bg-white px-3.5 text-base text-black focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 aria-invalid:border-red-600"
            placeholder="7-a-side turf, floodlights, parking for 20 cars…"
          />
        </FormField>
      </div>

      {error && (
        <div role="alert" className="sm:col-span-2 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* The main button stays in one place: stuck to the bottom of the screen while you fill the form. */}
      <div className={`sticky bottom-0 z-20 -mx-4 border-t border-black/10 bg-white/95 px-4 pt-3 backdrop-blur-md sm:col-span-2 ${editing ? "" : "-mb-4 rounded-b-2xl"}`} style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
        <Button type="submit" variant="accent" loading={submitting} className="h-12 w-full text-base">
          {submitting ? "Sending…" : editing ? "Send again for approval" : "Send for approval"}
        </Button>
      </div>
    </form>
  );
}
