"use client";

import { useState } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createVenueSchema } from "@/lib/validations";

export function VenueCreateForm() {
  const [name, setName] = useState("");
  const [categorySlug, setCategorySlug] = useState("turf");
  const [addressLine, setAddressLine] = useState("");
  const [city, setCity] = useState("Chennai");
  const [locality, setLocality] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [latitude, setLatitude] = useState("12.9756");
  const [longitude, setLongitude] = useState("80.2212");
  const [contactPhone, setContactPhone] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const parsed = createVenueSchema.safeParse({
      name,
      categorySlug,
      addressLine,
      city,
      locality,
      postalCode,
      latitude: Number(latitude),
      longitude: Number(longitude),
      contactPhone,
      contactEmail,
      description,
      bookingMode: "INSTANT",
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please complete all required fields");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/venues", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Unable to submit venue.");
        return;
      }
      setSuccess(`Venue "${data.venue?.name ?? name}" submitted for admin approval.`);
      setName("");
      setAddressLine("");
      setDescription("");
    } catch {
      setError("Network error while submitting venue.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
      <div>
        <label className="mb-1 block text-xs font-semibold text-zinc-700">Venue Name</label>
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Skyline Turf Arena" required />
      </div>
      <div>
        <label className="mb-1 block text-xs font-semibold text-zinc-700">Category</label>
        <select
          value={categorySlug}
          onChange={(e) => setCategorySlug(e.target.value)}
          className="h-10 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm"
        >
          <option value="turf">Turf</option>
          <option value="gym">Gym &amp; Fitness</option>
          <option value="swimming">Swimming</option>
          <option value="gaming">Gaming</option>
          <option value="badminton">Badminton</option>
          <option value="bowling">Bowling</option>
          <option value="tennis">Tennis</option>
          <option value="other">Other Entertainment</option>
        </select>
      </div>
      <div className="sm:col-span-2">
        <label className="mb-1 block text-xs font-semibold text-zinc-700">Full Address</label>
        <Input value={addressLine} onChange={(e) => setAddressLine(e.target.value)} placeholder="Street, landmark, area" required />
      </div>
      <div>
        <label className="mb-1 block text-xs font-semibold text-zinc-700">City</label>
        <Input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Chennai / Bengaluru / Mumbai" required />
      </div>
      <div>
        <label className="mb-1 block text-xs font-semibold text-zinc-700">Locality</label>
        <Input value={locality} onChange={(e) => setLocality(e.target.value)} placeholder="Velachery / Indiranagar / Bandra" required />
      </div>
      <div>
        <label className="mb-1 block text-xs font-semibold text-zinc-700">Postal Code (6 digits)</label>
        <Input value={postalCode} onChange={(e) => setPostalCode(e.target.value)} placeholder="600042" required />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="mb-1 block text-xs font-semibold text-zinc-700">Latitude</label>
          <Input value={latitude} onChange={(e) => setLatitude(e.target.value)} type="number" step="0.0001" required />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-zinc-700">Longitude</label>
          <Input value={longitude} onChange={(e) => setLongitude(e.target.value)} type="number" step="0.0001" required />
        </div>
      </div>
      <div>
        <label className="mb-1 block text-xs font-semibold text-zinc-700">Contact Phone</label>
        <Input value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} placeholder="9840111223" required />
      </div>
      <div>
        <label className="mb-1 block text-xs font-semibold text-zinc-700">Contact Email</label>
        <Input value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} type="email" placeholder="owner@facility.in" required />
      </div>
      <div className="sm:col-span-2">
        <label className="mb-1 block text-xs font-semibold text-zinc-700">Description (min 20 chars)</label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          className="w-full rounded-xl border border-zinc-200 p-3 text-sm focus:border-[#FF5500] focus:outline-none"
          placeholder="Describe pitch/court dimensions, lighting, parking, and facilities..."
          required
        />
      </div>

      {error && (
        <div className="sm:col-span-2 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="sm:col-span-2 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600" />
          <span>{success}</span>
        </div>
      )}

      <div className="sm:col-span-2 flex justify-end">
        <Button type="submit" variant="accent" disabled={submitting}>
          {submitting ? "Submitting..." : "Submit Venue for Admin Approval"}
        </Button>
      </div>
    </form>
  );
}
