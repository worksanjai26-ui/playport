"use client";

import { useEffect, useRef, useState } from "react";
import "maplibre-gl/dist/maplibre-gl.css";
import { mapStyle } from "@/lib/map-style";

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

const isDark = () => document.documentElement.classList.contains("dark");

function escapeHtml(text: string) {
  return text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/**
 * Venue map: orange price pins; tapping one opens a small card with the
 * venue's name and a link. Pins that would cover each other shrink to dots until you zoom in. Fits all pins on load. Two-finger / ctrl-scroll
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
    let themeWatch: MutationObserver | null = null;

    (async () => {
      let dark = isDark();
      const [maplibre, style] = await Promise.all([import("maplibre-gl"), mapStyle(dark)]);
      if (cancelled || !containerRef.current) return;

      map = new maplibre.Map({
        container: containerRef.current,
        style,
        center: [centerLng, centerLat],
        zoom,
        cooperativeGestures: true,
        dragRotate: false,
        pitchWithRotate: false,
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

      themeWatch = new MutationObserver(() => {
        if (isDark() === dark) return;
        dark = isDark();
        mapStyle(dark).then((next) => !cancelled && map?.setStyle(next)).catch(() => {});
      });
      themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

      const pins: { el: HTMLElement; at: [number, number]; width: number }[] = [];
      const bounds = new maplibre.LngLatBounds();
      for (const m of markers) {
        const pin = document.createElement("button");
        pin.type = "button";
        pin.className = "playport-map-pin";
        const label = document.createElement("span");
        label.textContent = m.priceLabel ?? m.title;
        pin.append(label);
        pin.setAttribute("aria-label", `${m.title}${m.priceLabel ? `, from ${m.priceLabel}` : ""}`);

        const popup = new maplibre.Popup({ offset: 34, closeButton: false, maxWidth: "240px" }).setHTML(
          `<div class="playport-map-card">
            <strong>${escapeHtml(m.title)}</strong>
            ${m.subtitle ? `<span>${escapeHtml(m.subtitle)}</span>` : ""}
            ${m.href ? `<a href="${escapeHtml(m.href)}">View arena</a>` : ""}
          </div>`,
        );
        popup.on("open", () => pin.toggleAttribute("data-open", true));
        popup.on("close", () => pin.toggleAttribute("data-open", false));
        new maplibre.Marker({ element: pin, anchor: "bottom" }).setLngLat([m.longitude, m.latitude]).setPopup(popup).addTo(map);
        bounds.extend([m.longitude, m.latitude]);
        pins.push({ el: pin, at: [m.longitude, m.latitude], width: label.offsetWidth });
      }
      // The first arenas in the list keep their price; one that would cover them becomes a dot.
      const tidy = () => {
        const kept: { x: number; y: number; width: number }[] = [];
        for (const p of pins) {
          const { x, y } = map!.project(p.at);
          const covered = kept.some((k) => Math.abs(k.x - x) < (k.width + p.width) / 2 + 2 && Math.abs(k.y - y) < 32);
          p.el.toggleAttribute("data-dot", covered);
          if (!covered) kept.push({ x, y, width: p.width });
        }
      };
      map.on("zoom", tidy);
      if (markers.length > 1) map.fitBounds(bounds, { padding: { top: 56, bottom: 48, left: 44, right: 76 }, maxZoom: 14, duration: 0 });
      tidy();
    })().catch(() => setFailed(true));

    return () => {
      cancelled = true;
      themeWatch?.disconnect();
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
