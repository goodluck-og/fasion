import { HttpError } from './security.js';

// Google Places API (Text Search) — the Terms-compliant way to find real local
// businesses. Returns public business listing data only. Needs GOOGLE_PLACES_API_KEY.
const ENDPOINT = 'https://places.googleapis.com/v1/places:searchText';

export function placesConfigured() {
  return Boolean(process.env.GOOGLE_PLACES_API_KEY);
}

export async function searchPlaces(query, { max = 20 } = {}) {
  const key = process.env.GOOGLE_PLACES_API_KEY;
  if (!key) throw new HttpError(503, 'Google Places is not connected. Add GOOGLE_PLACES_API_KEY to enable discovery.');

  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': key,
      'X-Goog-FieldMask':
        'places.displayName,places.formattedAddress,places.websiteUri,places.nationalPhoneNumber,places.internationalPhoneNumber',
    },
    body: JSON.stringify({ textQuery: query, pageSize: Math.min(Math.max(max, 1), 20) }),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new HttpError(502, data?.error?.message || 'Places search failed.');

  return (data.places || []).map((p) => ({
    businessName: p.displayName?.text || '',
    location: p.formattedAddress || '',
    website: p.websiteUri || '',
    phone: p.nationalPhoneNumber || p.internationalPhoneNumber || '',
    source: 'Google Places',
  }));
}
