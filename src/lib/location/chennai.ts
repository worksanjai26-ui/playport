export interface LocalityPreset {
  name: string;
  city: string;
  latitude: number;
  longitude: number;
}

/** Where players can look for arenas: Chennai areas (where testing starts) and the main cities across Tamil Nadu. */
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
  { name: "Coimbatore", city: "Coimbatore", latitude: 11.0168, longitude: 76.9558 },
  { name: "Madurai", city: "Madurai", latitude: 9.9252, longitude: 78.1198 },
  { name: "Tiruchirappalli", city: "Tiruchirappalli", latitude: 10.7905, longitude: 78.7047 },
  { name: "Salem", city: "Salem", latitude: 11.6643, longitude: 78.146 },
  { name: "Tirunelveli", city: "Tirunelveli", latitude: 8.7139, longitude: 77.7567 },
  { name: "Erode", city: "Erode", latitude: 11.341, longitude: 77.7172 },
  { name: "Tiruppur", city: "Tiruppur", latitude: 11.1085, longitude: 77.3411 },
  { name: "Vellore", city: "Vellore", latitude: 12.9165, longitude: 79.1325 },
  { name: "Thoothukudi", city: "Thoothukudi", latitude: 8.7642, longitude: 78.1348 },
  { name: "Thanjavur", city: "Thanjavur", latitude: 10.787, longitude: 79.1378 },
  { name: "Hosur", city: "Hosur", latitude: 12.7409, longitude: 77.8253 },
  { name: "Nagercoil", city: "Nagercoil", latitude: 8.1833, longitude: 77.4119 },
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
