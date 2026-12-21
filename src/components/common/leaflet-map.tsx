"use client";

import { useEffect, useRef } from "react";

export interface MapMarker {
  id: string;
  title: string;
  subtitle?: string;
  latitude: number;
  longitude: number;
  priceLabel?: string;
}

interface LeafletMapProps {
  centerLat?: number;
  centerLng?: number;
  zoom?: number;
  markers: MapMarker[];
  heightClass?: string;
}

export function LeafletMap({
  centerLat = 13.0418,
  centerLng = 80.2341,
  zoom = 12,
  markers,
  heightClass = "h-80",
}: LeafletMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let mapInstance: import("leaflet").Map | null = null;
    let cancelled = false;

    async function initMap() {
      const L = await import("leaflet");
      if (cancelled || !containerRef.current) return;

      mapInstance = L.map(containerRef.current, {
        center: [centerLat, centerLng],
        zoom,
        scrollWheelZoom: false,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 19,
      }).addTo(mapInstance);

      markers.forEach((m) => {
        const icon = L.divIcon({
          className: "playport-map-pin",
          html: `<div style="background:#FF5500;color:#fff;padding:4px 10px;border-radius:9999px;font-size:11px;font-weight:800;border:2px solid #fff;white-space:nowrap;box-shadow:0 4px 12px rgba(255,85,0,0.35);">${
            m.priceLabel ?? m.title
          }</div>`,
          iconSize: [84, 28],
          iconAnchor: [42, 14],
        });

        L.marker([m.latitude, m.longitude], { icon })
          .addTo(mapInstance!)
          .bindPopup(
            `<div style="font-family:Poppins,system-ui,Arial,sans-serif;min-width:165px;">
              <strong style="color:#09090B;font-size:13px;">${m.title}</strong>
              ${
                m.subtitle
                  ? `<div style="color:#52525B;font-size:12px;margin-top:2px;">${m.subtitle}</div>`
                  : ""
              }
            </div>`
          );
      });
    }

    initMap();

    return () => {
      cancelled = true;
      if (mapInstance) {
        mapInstance.remove();
      }
    };
  }, [centerLat, centerLng, zoom, markers]);

  return (
    <div
      ref={containerRef}
      className={`relative z-0 isolate w-full overflow-hidden rounded-2xl border border-black/10 bg-zinc-100 ${heightClass}`}
      aria-label="Interactive OpenStreetMap venue locations"
    />
  );
}
