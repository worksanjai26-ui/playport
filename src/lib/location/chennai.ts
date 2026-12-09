export interface LocalityPreset {
  name: string;
  city: string;
  latitude: number;
  longitude: number;
}

export const LOCATION_PRESETS: LocalityPreset[] = [
  { name: "All Cities", city: "All", latitude: 13.0827, longitude: 80.2707 },
  { name: "Chennai", city: "Chennai", latitude: 13.0827, longitude: 80.2707 },
  { name: "Velachery, Chennai", city: "Chennai", latitude: 12.9756, longitude: 80.2212 },
  { name: "Anna Nagar, Chennai", city: "Chennai", latitude: 13.085, longitude: 80.2101 },
  { name: "OMR, Chennai", city: "Chennai", latitude: 12.9369, longitude: 80.2367 },
  { name: "T. Nagar, Chennai", city: "Chennai", latitude: 13.0418, longitude: 80.2341 },
  { name: "Tambaram, Chennai", city: "Chennai", latitude: 12.9249, longitude: 80.1 },
  { name: "Adyar, Chennai", city: "Chennai", latitude: 13.0012, longitude: 80.2565 },
  { name: "Guindy, Chennai", city: "Chennai", latitude: 13.0067, longitude: 80.2206 },
  { name: "Nungambakkam, Chennai", city: "Chennai", latitude: 13.0569, longitude: 80.2425 },
  { name: "Bengaluru", city: "Bengaluru", latitude: 12.9716, longitude: 77.5946 },
  { name: "Mumbai", city: "Mumbai", latitude: 19.076, longitude: 72.8777 },
  { name: "Hyderabad", city: "Hyderabad", latitude: 17.385, longitude: 78.4867 },
  { name: "Pune", city: "Pune", latitude: 18.5204, longitude: 73.8567 },
  { name: "Coimbatore", city: "Coimbatore", latitude: 11.0168, longitude: 76.9558 },
];

export const CHENNAI_LOCALITIES = LOCATION_PRESETS;

export const DISTANCE_OPTIONS_KM = [1, 5, 10, 25, 50] as const;

export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}
