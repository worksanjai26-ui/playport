"use client";

import { useEffect, useRef, useState } from "react";
import "maplibre-gl/dist/maplibre-gl.css";

export interface MapMarker {
  id: string;
  title: string;
  subtitle?: string;
  latitude: number;
  longitude: number;
  priceLabel?: string;
  href?: string;
}

interface MapViewProps {
  centerLat?: number;
  centerLng?: number;
  zoom?: number;
  markers: MapMarker[];
  heightClass?: string;
}

/** OpenFreeMap vector tiles (free, no key) drawn with MapLibre. */
const STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";

function escapeHtml(text: string) {
  return text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/**
 * Venue map: orange price pins; tapping one opens a small card with the
 * venue's name and a link. Fits all pins on load. Two-finger / ctrl-scroll
 * to zoom so the page still scrolls past it.
 *
 * The map (270 KB) is only fetched and drawn when it is about to come on screen, so a map that is
 * further down, or hidden on phones, costs nothing.
 */
export function MapView({
  centerLat = 13.0418,
  centerLng = 80.2341,
  zoom = 12,
  markers,
  heightClass = "h-80",
}: MapViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [failed, setFailed] = useState(false);
  const [near, setNear] = useState(false);

  useEffect(() => {
    if (!containerRef.current) return;
    const seen = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        seen.disconnect();
        setNear(true);
      },
      { rootMargin: "300px" }
    );
    seen.observe(containerRef.current);
    return () => seen.disconnect();
  }, []);

  useEffect(() => {
    if (!near) return;
    let map: import("maplibre-gl").Map | null = null;
    let cancelled = false;

    (async () => {
      const maplibre = await import("maplibre-gl");
      if (cancelled || !containerRef.current) return;

      map = new maplibre.Map({
        container: containerRef.current,
        style: STYLE_URL,
        center: [centerLng, centerLat],
        zoom,
        cooperativeGestures: true,
        attributionControl: { compact: true },
      });
      map.addControl(new maplibre.NavigationControl({ showCompass: false }), "top-right");
      // Keep the map credit as the small ⓘ until tapped, so it doesn't cover the pins.
      map.once("load", () => {
        containerRef.current?.querySelector(".maplibregl-compact-show")?.classList.remove("maplibregl-compact-show");
      });
      map.on("error", (e) => {
        // Only a failed style load means there is no map to show.
        if (!map?.isStyleLoaded() && /style/i.test(String(e.error?.message ?? ""))) setFailed(true);
      });

      const bounds = new maplibre.LngLatBounds();
      for (const m of markers) {
        const pin = document.createElement("button");
        pin.type = "button";
        pin.className = "playport-map-pin";
        pin.textContent = m.priceLabel ?? m.title;
        pin.setAttribute("aria-label", `${m.title}${m.priceLabel ? `, from ${m.priceLabel}` : ""}`);

        const popup = new maplibre.Popup({ offset: 18, closeButton: false, maxWidth: "240px" }).setHTML(
          `<div class="playport-map-card">
            <strong>${escapeHtml(m.title)}</strong>
            ${m.subtitle ? `<span>${escapeHtml(m.subtitle)}</span>` : ""}
            ${m.href ? `<a href="${escapeHtml(m.href)}">View arena</a>` : ""}
          </div>`,
        );
        new maplibre.Marker({ element: pin }).setLngLat([m.longitude, m.latitude]).setPopup(popup).addTo(map);
        bounds.extend([m.longitude, m.latitude]);
      }
      if (markers.length > 1) map.fitBounds(bounds, { padding: 48, maxZoom: 14, duration: 0 });
    })().catch(() => setFailed(true));

    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [near, centerLat, centerLng, zoom, markers]);

  return (
    <div
      className={`relative z-0 isolate w-full overflow-hidden rounded-2xl border border-black/10 bg-zinc-100 ${heightClass}`}
    >
      <div ref={containerRef} className="h-full w-full" aria-label="Map of arena locations" role="region" />
      {failed && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-1 bg-zinc-100 p-6 text-center">
          <p className="text-sm font-semibold text-black">The map didn&apos;t load</p>
          <p className="text-xs text-zinc-600">Check your connection. The list still shows every arena.</p>
        </div>
      )}
    </div>
  );
}
