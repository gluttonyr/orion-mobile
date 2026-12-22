import { LOME, roundPoint, type MapPoint } from './types';

/** Recherche de lieux (Photon, basé sur OpenStreetMap) : gratuite, sans clé, limitée au Togo, au Bénin et au Ghana. */
const SEARCH_URL = 'https://photon.komoot.io/api/';
const SEARCH_BBOX = '-3.3,4.6,3.9,12.5';
const COUNTRIES = new Set(['TG', 'BJ', 'GH']);

export type PlaceResult = { id: string; label: string; detail: string; point: MapPoint };

type PhotonFeature = {
  geometry: { coordinates: [number, number] };
  properties: { osm_id?: number; osm_type?: string; name?: string; street?: string; housenumber?: string; district?: string; locality?: string; city?: string; country?: string; countrycode?: string };
};

function toPlace(feature: PhotonFeature, index: number): PlaceResult {
  const p = feature.properties;
  const street = [p.housenumber, p.street].filter(Boolean).join(' ');
  const label = p.name || street || p.district || p.locality || p.city || 'Lieu';
  const detail = [p.name ? street : '', p.district, p.locality, p.city]
    .filter((part, i, all) => part && part !== label && all.indexOf(part) === i)
    .join(', ');
  const [longitude, latitude] = feature.geometry.coordinates;
  return { id: `${p.osm_type ?? ''}${p.osm_id ?? index}`, label, detail, point: roundPoint(latitude, longitude) };
}

export async function searchPlaces(query: string, signal: AbortSignal): Promise<PlaceResult[]> {
  const params = new URLSearchParams({ q: query, lang: 'fr', limit: '10', bbox: SEARCH_BBOX, lat: String(LOME.latitude), lon: String(LOME.longitude) });
  const response = await fetch(`${SEARCH_URL}?${params}`, { signal });
  if (!response.ok) throw new Error('Recherche indisponible.');
  const data = (await response.json()) as { features?: PhotonFeature[] };
  return (data.features ?? [])
    .filter((feature) => COUNTRIES.has((feature.properties.countrycode ?? '').toUpperCase()))
    .slice(0, 6)
    .map(toPlace);
}

/** Nom de l'endroit sous l'épingle (rue, quartier), pour que le client voie qu'il a visé le bon endroit. */
export async function placeAt(point: MapPoint, signal: AbortSignal): Promise<PlaceResult | null> {
  const params = new URLSearchParams({ lang: 'fr', lat: String(point.latitude), lon: String(point.longitude), radius: '0.15' });
  const response = await fetch(`https://photon.komoot.io/reverse?${params}`, { signal });
  if (!response.ok) throw new Error('Service de lieux indisponible.');
  const data = (await response.json()) as { features?: PhotonFeature[] };
  const first = (data.features ?? []).find((feature) => COUNTRIES.has((feature.properties.countrycode ?? '').toUpperCase()));
  return first ? toPlace(first, 0) : null;
}
