// Server only: the table is about 3 MB, so never import this from a client component.
// Village centroids from github.com/cahyadsn/wilayah_boundaries, commit 2c0d8c7
// (MIT, see src/data/LICENSE.wilayah_boundaries).
import centroids from "@/data/adm4-centroids.json";
import { haversineKm } from "@/lib/geo";

type Centroid = [adm4Code: string, lat: number, lng: number];

const VILLAGES = centroids as unknown as Centroid[];

/** Farther than this from every village means open sea or outside Indonesia. */
const MAX_DISTANCE_KM = 50;

/** BMKG area code of the village whose centroid is nearest, or null if none is close. */
export function findNearestAdm4(lat: number, lng: number): string | null {
  let nearest: string | null = null;
  let nearestKm = MAX_DISTANCE_KM;

  for (const [adm4Code, villageLat, villageLng] of VILLAGES) {
    const km = haversineKm(lat, lng, villageLat, villageLng);
    if (km <= nearestKm) {
      nearest = adm4Code;
      nearestKm = km;
    }
  }

  return nearest;
}
