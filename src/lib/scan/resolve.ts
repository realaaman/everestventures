import "server-only";
import { inferCategory } from "./ai-prompts";
import { businessProvider } from "./business";
import { isGenericCategory } from "./prompts";
import type { Business } from "./types";
import { readIdentity, scanWebsite } from "./website";

export type BusinessInput = {
  placeId?: string;
  website?: string;
  name?: string;
  category?: string;
  description?: string;
  audience?: string;
  services?: string[];
  city?: string;
  region?: string;
  /** The city was prefilled from their website rather than typed by them. */
  cityFromSite?: boolean;
  /** Set once the owner confirmed their facts: local customers in `city`, or online. */
  reach?: "local" | "online";
  /** Online businesses: where their customers are ("Worldwide", "United States"). */
  market?: string;
};

export const clean = (v: unknown, max = 200) => (typeof v === "string" && v.trim() && v.length <= max ? v.trim() : undefined);

/** Body fields → a typed, length-checked input. */
export function businessInput(body: Record<string, unknown>): BusinessInput {
  return {
    placeId: clean(body.placeId, 300),
    website: clean(body.website, 300),
    name: clean(body.name, 120),
    category: clean(body.category, 120),
    description: clean(body.description, 600),
    audience: clean(body.audience, 300),
    services: Array.isArray(body.services) ? body.services.map((s) => clean(s, 80)).filter((s): s is string => Boolean(s)).slice(0, 8) : undefined,
    city: typeof body.city === "string" ? body.city.trim().slice(0, 80) : undefined,
    region: clean(body.region, 40),
    cityFromSite: body.cityFromSite === true,
    reach: body.reach === "local" || body.reach === "online" ? body.reach : undefined,
    market: clean(body.market, 60),
  };
}

export class ResolveError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

/** Google listing or website → the bare business, before its website is read. */
export async function baseBusiness(input: BusinessInput): Promise<Business> {
  let business: Business;
  if (input.placeId?.startsWith("sample-")) {
    throw new ResolveError("This is a made-up demo business from before Google was connected, so it can't be scanned for real. Remove it and add your real business instead.", 422);
  }
  if (input.placeId) {
    try {
      business = await businessProvider().details(input.placeId);
    } catch (e) {
      console.error("place details failed", e);
      const why = e instanceof Error ? e.message.replace(/key=[^&\s]+/gi, "key=…").slice(0, 160) : "";
      throw new ResolveError(`We couldn't load that business from Google. ${why ? `(${why})` : "Please try again."}`, 502);
    }
    // The owner's own words win over Google's labels.
    if (input.name) business.name = input.name;
  } else if (input.website) {
    const id = await readIdentity(input.website);
    const name = input.name ?? id?.identity.name;
    // City is optional: online and nationwide businesses get country-wide questions.
    const city = input.city ?? id?.identity.city ?? "";
    if (!name) throw new ResolveError("Tell us your business name.", 422);
    business = {
      name,
      category: shortCategory(input.category ?? id?.identity.category ?? input.description) ?? "Business",
      city,
      region: input.region ?? id?.identity.region,
      country: (id?.identity.country && id.identity.country.length === 2 ? id.identity.country : "US").toUpperCase(),
      address: [id?.identity.street, city, id?.identity.region, id?.identity.postalCode].filter(Boolean).join(", ") || undefined,
      phone: id?.identity.phone,
      website: id?.origin ?? input.website,
    };
  } else if (input.name) {
    // Not on Google and no website yet (new businesses): the owner's own details.
    business = {
      name: input.name,
      category: shortCategory(input.category ?? input.description) ?? "Business",
      city: input.city ?? "",
      region: input.region,
      country: "US",
      address: [input.city, input.region].filter(Boolean).join(", ") || undefined,
    };
  } else {
    throw new ResolveError("Type your business name, or pick it from the list.", 400);
  }
  return business;
}

/** Google listing or website → the business, enriched with what its website says. */
export async function resolveBusiness(input: BusinessInput, opts: { deadlineMs?: number } = {}): Promise<Business> {
  const business = await baseBusiness(input);
  if (input.description) business.description = input.description;
  if (input.audience) business.audience = input.audience;
  if (input.services?.length) business.services = input.services;
  // The owner confirmed what they sell and where their customers are: that is
  // the truth, and nothing read off Google or the website overrides it.
  const confirmed = Boolean(input.reach);
  if (confirmed) {
    business.confirmed = true;
    business.reach = input.reach;
    if (input.category) business.category = input.category;
    if (input.reach === "online") {
      business.city = "";
      business.neighborhood = undefined;
      business.market = input.market;
    } else {
      if (input.city) business.city = input.city;
      if (input.region) business.region = input.region;
    }
  }

  // Read their whole website (bounded in time): services, crawler access and the full audit.
  const site = input.website || business.website;
  if (site) {
    const w = await scanWebsite(site, 15, {
      googlePhone: input.placeId ? business.phone : undefined,
      googleStreet: input.placeId ? business.address : undefined,
      deadlineMs: opts.deadlineMs ?? 18_000,
      reach: input.reach ?? business.reach,
    }).catch(() => null);
    if (w) {
      business.website ??= w.origin;
      const seen = new Set<string>();
      business.services = [...(business.services ?? []), ...(confirmed ? [] : w.services)]
        .filter((x) => {
          const k = x.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
          return k && !seen.has(k) && (seen.add(k), true);
        })
        .slice(0, 8);
      business.site = {
        origin: w.origin,
        pagesRead: w.pages.length,
        pages: w.pages.map((p) => new URL(p.url).pathname),
        blockedBots: w.blockedBots,
        schemaTypes: [...new Set(w.pages.flatMap((p) => p.schemaTypes))],
        checks: w.checks,
        error: w.error,
      };
      // Read what they actually sell ("Local business" tells AI nothing), and
      // whether customers are local at all: an online service with an office
      // address shouldn't be asked about as "the best X in <that city>".
      const home = w.pages[0];
      const cityFromUser = Boolean(input.city?.trim()) && !input.cityFromSite;
      if (home && !confirmed && (isGenericCategory(business.category) || !cityFromUser)) {
        const found = await inferCategory(business, { title: home.title, description: home.description, h1: home.h1, text: home.text });
        if (found) {
          if (found.category && isGenericCategory(business.category)) business.category = found.category;
          business.description ??= found.description || undefined;
          if (found.reach === "online" && !cityFromUser) {
            business.city = "";
            business.neighborhood = undefined;
          }
        }
      }
    }
  }
  // No website (or it couldn't be read) and Google only says "business":
  // work out what they do from their reviews and description instead.
  if (!confirmed && isGenericCategory(business.category) && (business.reviews?.length || business.description)) {
    const found = await inferCategory(business);
    if (found?.category) business.category = found.category;
    if (found?.description) business.description ??= found.description;
  }
  return business;
}

/** "US ADDRESS FOR BANKING. A real US residential…" → "US address for banking": prompts need a short noun. */
export function shortCategory(raw?: string) {
  if (!raw) return undefined;
  const first = raw.split(/[.|:;!?\n–—]/)[0].trim();
  const words = first.split(/\s+/).slice(0, 5).join(" ");
  return words === words.toUpperCase() ? words.charAt(0) + words.slice(1).toLowerCase() : words;
}
