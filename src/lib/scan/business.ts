import "server-only";
import type { Business } from "./types";

// Business data provider. Google Places (New) today; the interface lets us add
// a paid review source later (Places returns at most ~5 reviews per place).

export type BusinessMatch = { placeId: string; name: string; address: string; category?: string };

export interface BusinessProvider {
  search(query: string): Promise<BusinessMatch[]>;
  details(placeId: string): Promise<Business>;
}

const PLACES = "https://places.googleapis.com/v1";

type PlaceRes = {
  id: string;
  displayName?: { text: string };
  formattedAddress?: string;
  primaryTypeDisplayName?: { text: string };
  addressComponents?: { longText: string; shortText: string; types: string[] }[];
  location?: { latitude: number; longitude: number };
  rating?: number;
  userRatingCount?: number;
  websiteUri?: string;
  nationalPhoneNumber?: string;
  regularOpeningHours?: { weekdayDescriptions?: string[] };
  reviews?: { rating: number; text?: { text: string }; authorAttribution?: { displayName: string } }[];
};

async function places<T>(path: string, init: RequestInit & { fieldMask: string }): Promise<T> {
  const res = await fetch(`${PLACES}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": process.env.GOOGLE_PLACES_API_KEY!,
      "X-Goog-FieldMask": init.fieldMask,
    },
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`Google Places ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return (await res.json()) as T;
}

const googlePlaces: BusinessProvider = {
  async search(query) {
    const data = await places<{ places?: PlaceRes[] }>("/places:searchText", {
      method: "POST",
      body: JSON.stringify({ textQuery: query, pageSize: 6 }),
      fieldMask: "places.id,places.displayName,places.formattedAddress,places.primaryTypeDisplayName",
    });
    return (data.places ?? []).map((p) => ({
      placeId: p.id,
      name: p.displayName?.text ?? "Unknown",
      address: p.formattedAddress ?? "",
      category: p.primaryTypeDisplayName?.text,
    }));
  },
  async details(placeId) {
    const p = await places<PlaceRes>(`/places/${encodeURIComponent(placeId)}`, {
      method: "GET",
      fieldMask:
        "id,displayName,formattedAddress,primaryTypeDisplayName,addressComponents,location,rating,userRatingCount,websiteUri,nationalPhoneNumber,regularOpeningHours,reviews",
    });
    const comp = (type: string, short = false) => {
      const c = p.addressComponents?.find((a) => a.types.includes(type));
      return c ? (short ? c.shortText : c.longText) : undefined;
    };
    return {
      placeId: p.id,
      name: p.displayName?.text ?? "Unknown",
      category: p.primaryTypeDisplayName?.text ?? "Business",
      address: p.formattedAddress,
      neighborhood: comp("neighborhood") ?? comp("sublocality"),
      city: comp("locality") ?? comp("postal_town") ?? comp("administrative_area_level_2") ?? "",
      region: comp("administrative_area_level_1", true),
      country: comp("country", true) ?? "US",
      lat: p.location?.latitude,
      lng: p.location?.longitude,
      phone: p.nationalPhoneNumber,
      website: p.websiteUri,
      rating: p.rating,
      reviewCount: p.userRatingCount,
      hours: p.regularOpeningHours?.weekdayDescriptions,
      reviews: (p.reviews ?? []).map((r) => ({
        rating: r.rating,
        text: r.text?.text ?? "",
        author: r.authorAttribution?.displayName,
      })),
    };
  },
};

// Demo data so the flow works before a Places key exists. Clearly fictional.
const SAMPLE: Business = {
  placeId: "sample-austin-dental-studio",
  name: "Austin Dental Studio",
  category: "Dentist",
  address: "1200 S Congress Ave, Austin, TX 78704",
  neighborhood: "South Congress",
  city: "Austin",
  region: "TX",
  country: "US",
  lat: 30.2515,
  lng: -97.7494,
  rating: 4.8,
  reviewCount: 128,
  services: ["Teeth whitening", "Emergency dental care", "Invisalign"],
};

const sampleProvider: BusinessProvider = {
  async search(query) {
    return [{ placeId: SAMPLE.placeId!, name: SAMPLE.name, address: `${SAMPLE.address} · sample business for "${query}"`, category: SAMPLE.category }];
  },
  async details() {
    return { ...SAMPLE };
  },
};

/** A place's Google photos (names expire, so fetch fresh; show authors as attribution). */
export async function placePhotos(placeId: string): Promise<{ name: string; author?: string; width: number; height: number }[]> {
  if (!placesConfigured()) return [];
  const p = await places<{ photos?: { name: string; widthPx: number; heightPx: number; authorAttributions?: { displayName?: string }[] }[] }>(
    `/places/${encodeURIComponent(placeId)}`,
    { method: "GET", fieldMask: "photos" },
  );
  return (p.photos ?? []).map((ph) => ({ name: ph.name, author: ph.authorAttributions?.[0]?.displayName, width: ph.widthPx, height: ph.heightPx }));
}

/** A short-lived Google image URL for one photo (keeps the API key on the server). */
export async function photoUrl(name: string, maxWidth = 1600): Promise<string | null> {
  if (!placesConfigured() || !/^places\/[\w-]+\/photos\/[\w-]+$/.test(name)) return null;
  const res = await fetch(`${PLACES}/${name}/media?maxWidthPx=${maxWidth}&skipHttpRedirect=true`, {
    headers: { "X-Goog-Api-Key": process.env.GOOGLE_PLACES_API_KEY! },
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) return null;
  return ((await res.json()) as { photoUri?: string }).photoUri ?? null;
}

export const placesConfigured = () => Boolean(process.env.GOOGLE_PLACES_API_KEY);

export function businessProvider(): BusinessProvider {
  return placesConfigured() ? googlePlaces : sampleProvider;
}

/**
 * Turn what the visitor typed into a search query: a business name as-is, a
 * Google Maps link → the place name inside it, a website → its domain words.
 */
export async function queryFromInput(input: string): Promise<{ query: string; website?: string }> {
  const raw = input.trim();
  let url: URL | null = null;
  try {
    url = new URL(/^https?:\/\//i.test(raw) ? raw : /^[\w-]+(\.[\w-]+)+(\/|$)/.test(raw) ? `https://${raw}` : "");
  } catch {
    url = null;
  }
  if (!url) return { query: raw };

  const host = url.hostname.replace(/^www\./, "");
  if (/(^|\.)google\.[a-z.]+$/.test(host) || host === "maps.app.goo.gl" || host === "goo.gl") {
    let target = url;
    if (host.endsWith("goo.gl")) {
      // Short links redirect to the full Maps URL that contains the place name.
      const res = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(8000) }).catch(() => null);
      const loc = res?.headers.get("location");
      if (loc) target = new URL(loc);
    }
    const m = target.pathname.match(/\/maps\/place\/([^/]+)/);
    const q = m ? decodeURIComponent(m[1].replace(/\+/g, " ")) : target.searchParams.get("q") ?? "";
    return { query: q || raw };
  }
  // Directory links: the business is in the path ("yelp.com/biz/joes-pizza-austin").
  const yelp = host.endsWith("yelp.com") && url.pathname.match(/^\/biz\/([^/?]+)/);
  if (yelp) return { query: yelp[1].replace(/-\d+$/, "").replace(/-/g, " ") };
  // Anything else is their website: the search route reads it for name, city and phone.
  return { query: host.split(".")[0].replace(/[-_]/g, " "), website: url.origin };
}
