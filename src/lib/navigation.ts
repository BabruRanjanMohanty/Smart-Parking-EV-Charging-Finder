import { NavigationRoute, NavigationStep, Station } from "@/types";
import { haversineKm } from "./geo";

export function buildNavigationRoute(
  station: Station,
  originLat: number,
  originLng: number
): NavigationRoute {
  const dest = station.coordinates;
  const midLat = +(originLat + (dest.lat - originLat) * 0.55).toFixed(5);
  const midLng = +(originLng + (dest.lng - originLng) * 0.15).toFixed(5);
  const approachLat = +(dest.lat - (dest.lat - originLat) * 0.1).toFixed(5);

  const waypoints = [
    { lat: originLat, lng: originLng },
    { lat: midLat, lng: midLng },
    { lat: approachLat, lng: dest.lng },
    { lat: dest.lat, lng: dest.lng },
  ];

  const totalDistanceKm = Math.max(
    0.3,
    haversineKm(originLat, originLng, dest.lat, dest.lng)
  );
  const etaMins = Math.max(2, Math.round((totalDistanceKm / 26) * 60));

  const ns = dest.lat >= originLat ? "north" : "south";
  const ew = dest.lng >= originLng ? "east" : "west";

  const steps: NavigationStep[] = [
    {
      instruction: `Head ${ns} from your current location`,
      street: "Local Connecting Road",
      distanceMeters: Math.round(totalDistanceKm * 350),
      durationMins: Math.max(1, Math.round(etaMins * 0.35)),
    },
    {
      instruction: `Turn ${dest.lng >= originLng ? "right" : "left"} heading ${ew} toward ${station.area}`,
      street: `${station.area} Main Rd`,
      distanceMeters: Math.round(totalDistanceKm * 450),
      durationMins: Math.max(1, Math.round(etaMins * 0.45)),
    },
    {
      instruction: `Arrive at ${station.name}`,
      street: station.address,
      distanceMeters: Math.round(totalDistanceKm * 200),
      durationMins: 1,
    },
  ];

  return {
    stationId: station.id,
    stationName: station.name,
    originCoords: { lat: originLat, lng: originLng },
    destinationCoords: dest,
    waypoints,
    totalDistanceKm,
    etaMins,
    steps,
  };
}
