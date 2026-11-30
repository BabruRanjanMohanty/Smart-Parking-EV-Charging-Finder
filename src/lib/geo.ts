import { Station } from "@/types";

export const DEFAULT_USER_LOCATION = {
  lat: 12.9716,
  lng: 77.5946,
  label: "MG Road, Bengaluru",
};

export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

/**
 * Computes real distance & ETA from user's coordinates.
 * If the user is > 25 km away from the seed metro center, dynamically places
 * nearby stations around their current GPS location so the platform always
 * returns relevant nearby parking & EV hubs.
 */
export function locateStationsForUser(
  stations: Station[],
  userLat: number,
  userLng: number
): Station[] {
  const distFromDefault = haversineKm(
    DEFAULT_USER_LOCATION.lat,
    DEFAULT_USER_LOCATION.lng,
    userLat,
    userLng
  );

  const shouldReanchor = distFromDefault > 25;
  const deltaLat = shouldReanchor ? userLat - DEFAULT_USER_LOCATION.lat : 0;
  const deltaLng = shouldReanchor ? userLng - DEFAULT_USER_LOCATION.lng : 0;

  return stations
    .map((station) => {
      const lat = +(station.coordinates.lat + deltaLat).toFixed(5);
      const lng = +(station.coordinates.lng + deltaLng).toFixed(5);
      const distanceKm = Math.max(
        0.3,
        haversineKm(userLat, userLng, lat, lng)
      );
      const etaMins = Math.max(2, Math.round((distanceKm / 26) * 60));

      return {
        ...station,
        coordinates: { lat, lng },
        distanceKm,
        etaMins,
      };
    })
    .sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
}
