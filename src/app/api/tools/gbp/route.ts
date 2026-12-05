import { NextResponse, type NextRequest } from "next/server";
import { placesConfigured } from "@/lib/scan/business";
import { normalize } from "@/lib/scan/names";
import { phoneDigits, scanWebsite } from "@/lib/scan/website";
import { body, publicDomain, text, throttle } from "@/lib/tools/server/gate";

// Google Business Profile audit + NAP consistency: reads the public listing from
// Google Places, scores what can be checked from outside, and compares the
// name, address and phone with the business's own website.

type Place = {
  id: string;
  displayName?: { text: string };
  formattedAddress?: string;
  shortFormattedAddress?: string;
  addressComponents?: { longText: string; shortText: string; types: string[] }[];
  nationalPhoneNumber?: string;
  internationalPhoneNumber?: string;
  websiteUri?: string;
  googleMapsUri?: string;
  businessStatus?: string;
  primaryType?: string;
  primaryTypeDisplayName?: { text: string };
  types?: string[];
  rating?: number;
  userRatingCount?: number;
  regularOpeningHours?: { weekdayDescriptions?: string[] };
  editorialSummary?: { text: string };
  photos?: unknown[];
  reviews?: { rating: number; publishTime?: string; relativePublishTimeDescription?: string }[];
};

const MASK = "id,displayName,formattedAddress,shortFormattedAddress,addressComponents,nationalPhoneNumber,internationalPhoneNumber,websiteUri,googleMapsUri,businessStatus,primaryType,primaryTypeDisplayName,types,rating,userRatingCount,regularOpeningHours,editorialSummary,photos,reviews";

type Check = { id: string; label: string; ok: boolean | null; weight: number; detail: string };

export async function POST(req: NextRequest) {
  const limited = await throttle(req, 10);
  if (limited) return limited;
  if (!placesConfigured()) return NextResponse.json({ error: "This tool isn’t available right now. Please try again later." }, { status: 503 });
  const placeId = text((await body(req)).placeId, 300);
  if (!/^[A-Za-z0-9_-]{10,}$/.test(placeId)) return NextResponse.json({ error: "Please pick your business from the list." }, { status: 400 });

  let p: Place;
  try {
    const res = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`, {
      headers: { "X-Goog-Api-Key": process.env.GOOGLE_PLACES_API_KEY!, "X-Goog-FieldMask": MASK },
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) throw new Error(`Places ${res.status}`);
    p = (await res.json()) as Place;
  } catch (e) {
    console.error("gbp tool: places failed", e);
    return NextResponse.json({ error: "We couldn’t load that Google listing. Please try again." }, { status: 502 });
  }

  const name = p.displayName?.text ?? "";
  const comp = (type: string) => p.addressComponents?.find((a) => a.types.includes(type))?.longText;
  const streetNo = comp("street_number");
  const route = comp("route");
  const city = comp("locality") ?? comp("postal_town") ?? "";
  const postal = comp("postal_code");
  const photos = p.photos?.length ?? 0;
  const reviewDates = (p.reviews ?? []).map((r) => (r.publishTime ? Date.parse(r.publishTime) : NaN)).filter((d) => !Number.isNaN(d));
  const newest = reviewDates.length ? Math.max(...reviewDates) : null;
  const daysSince = newest ? Math.floor((Date.now() - newest) / 86_400_000) : null;
  const count = p.userRatingCount ?? 0;
  const rating = p.rating ?? null;

  const checks: Check[] = [
    { id: "status", label: "Listed as open", weight: 10, ok: p.businessStatus ? p.businessStatus === "OPERATIONAL" : null, detail: p.businessStatus === "OPERATIONAL" ? "Google shows the business as operational." : p.businessStatus ? `Google shows the business as ${p.businessStatus.toLowerCase().replace(/_/g, " ")}. If that’s wrong, fix it in your Business Profile now.` : "Google didn’t return a status." },
    { id: "category", label: "Specific primary category", weight: 8, ok: Boolean(p.primaryType) && !/^(establishment|point_of_interest|store|service)$/.test(p.primaryType ?? ""), detail: p.primaryTypeDisplayName?.text ? `Primary category: ${p.primaryTypeDisplayName.text}. Make sure it’s the most specific one that fits.` : "No clear primary category. Choose the most specific category for what you do." },
    { id: "website", label: "Website linked", weight: 8, ok: Boolean(p.websiteUri), detail: p.websiteUri ? `Links to ${p.websiteUri.replace(/^https?:\/\//, "").replace(/\/$/, "")}.` : "No website on the listing. Add one so customers and AI can learn more." },
    { id: "phone", label: "Phone number listed", weight: 7, ok: Boolean(p.nationalPhoneNumber || p.internationalPhoneNumber), detail: p.nationalPhoneNumber ? `Phone: ${p.nationalPhoneNumber}.` : "No phone number on the listing." },
    { id: "hours", label: "Opening hours listed", weight: 7, ok: Boolean(p.regularOpeningHours?.weekdayDescriptions?.length), detail: p.regularOpeningHours?.weekdayDescriptions?.length ? "Regular hours are set. Remember holiday hours too." : "No opening hours. “Is it open now?” is one of the most common questions." },
    { id: "photos", label: "Photos", weight: 6, ok: photos >= 10 ? true : photos > 0 ? null : false, detail: photos >= 10 ? "Google returned 10 or more photos." : photos > 0 ? `Google returned ${photos} photo${photos === 1 ? "" : "s"}. Add more real photos of your work, team and premises.` : "No photos found. Add real photos of your work, team and premises." },
    { id: "reviews-count", label: "Number of reviews", weight: 10, ok: count >= 50 ? true : count >= 10 ? null : false, detail: `${count.toLocaleString()} review${count === 1 ? "" : "s"}. ${count >= 50 ? "A solid base; keep them coming." : "More reviews give customers and AI more confidence."}` },
    { id: "rating", label: "Star rating", weight: 10, ok: rating === null ? false : rating >= 4.5 ? true : rating >= 4.0 ? null : false, detail: rating === null ? "No rating yet." : `Rated ${rating.toFixed(1)} on Google.` },
    { id: "recent", label: "Recent reviews", weight: 8, ok: daysSince === null ? null : daysSince <= 90 ? true : daysSince <= 180 ? null : false, detail: daysSince === null ? "We couldn’t see review dates." : `The newest review Google shows us is ${daysSince <= 1 ? "from the last day" : `${daysSince} days old`}. A steady flow of recent reviews matters to customers.` },
  ];

  // NAP: compare with the business's own website.
  let nap: null | {
    website: string;
    reachable: boolean;
    name: { google: string; site: string | null; ok: boolean | null };
    phone: { google: string | null; site: string[]; ok: boolean | null };
    address: { google: string | null; ok: boolean | null; note: string };
    schema: boolean;
  } = null;
  if (p.websiteUri) {
    const d = await publicDomain(p.websiteUri);
    if (!("error" in d)) {
      const scan = await scanWebsite(d.domain, 4, { deadlineMs: 15_000 }).catch(() => null);
      const pages = scan?.pages ?? [];
      const all = pages.map((x) => x.text).join("\n");
      const sitePhones = [...new Set([...all.matchAll(/(?:\+?1[\s.-]?)?\(?\b[2-9]\d{2}\)?[\s.-]?\d{3}[\s.-]?\d{4}\b/g)].map((m) => phoneDigits(m[0])).concat(scan?.identity.phone ? [phoneDigits(scan.identity.phone)] : []))].filter(Boolean).slice(0, 6);
      const gPhone = phoneDigits(p.nationalPhoneNumber ?? p.internationalPhoneNumber);
      const words = (n: string) => normalize(n).split(" ").filter((w) => w.length > 2);
      const gw = words(name);
      const siteName = scan?.identity.name ?? scan?.businessName ?? null;
      const nameText = normalize(`${siteName ?? ""} ${all.slice(0, 20_000)}`);
      const nameOk = gw.length ? gw.filter((w) => nameText.includes(w)).length / gw.length >= 0.75 : null;
      const lower = all.toLowerCase();
      const streetWord = route?.split(/\s+/)[0]?.toLowerCase();
      const streetOk = streetNo ? new RegExp(`\\b${streetNo}\\b`).test(all) && (!streetWord || lower.includes(streetWord)) : null;
      const cityOk = city ? lower.includes(city.toLowerCase()) : null;
      const reachable = pages.length > 0;
      nap = {
        website: d.domain,
        reachable,
        name: { google: name, site: siteName, ok: reachable ? nameOk : null },
        phone: { google: p.nationalPhoneNumber ?? p.internationalPhoneNumber ?? null, site: sitePhones, ok: !reachable || !gPhone ? null : sitePhones.includes(gPhone) },
        address: {
          google: p.formattedAddress ?? null,
          ok: !reachable ? null : streetNo ? Boolean(streetOk) : cityOk,
          note: !reachable ? "We couldn’t read the website." : streetNo ? (streetOk ? `“${streetNo} ${route ?? ""}” appears on your site.` : `We couldn’t find “${streetNo} ${route ?? ""}” on the pages we read.`) : cityOk ? `${city} appears on your site.` : "The listing has no street address (a service-area business?). Make sure the areas you serve are on your site.",
        },
        schema: Boolean(scan?.identity.name && (scan.identity.phone || scan.identity.street)),
      };
      checks.push({ id: "nap", label: "Website matches the listing", weight: 12, ok: !reachable ? null : nap.phone.ok !== false && nap.address.ok !== false && nap.name.ok !== false, detail: !reachable ? "We couldn’t read the website to compare." : nap.phone.ok === false || nap.address.ok === false || nap.name.ok === false ? "Your website and Google listing don’t fully match. See the comparison below." : "Name, phone and address on your website match the listing." });
    }
  }

  const max = checks.reduce((s, c) => s + c.weight, 0);
  const got = checks.reduce((s, c) => s + (c.ok === true ? c.weight : c.ok === null ? c.weight / 2 : 0), 0);
  const score = Math.round((got / max) * 100);

  return NextResponse.json({
    name,
    address: p.formattedAddress ?? "",
    city,
    postal: postal ?? null,
    category: p.primaryTypeDisplayName?.text ?? null,
    mapsUrl: p.googleMapsUri ?? null,
    rating,
    count,
    score,
    checks,
    nap,
    summary: p.editorialSummary?.text ?? null,
  });
}
