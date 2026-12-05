"use client";

import { useMemo, useState } from "react";
import { Code, Field, Results, SmallButton, Tone, area, field, label } from "./kit";

// Builds LocalBusiness (or a subtype) + optional FAQPage JSON-LD, entirely in
// the browser. Nothing is sent anywhere.

const TYPES = [
  "LocalBusiness", "Dentist", "Plumber", "Electrician", "HVACBusiness", "RoofingContractor", "GeneralContractor", "HousePainter", "Locksmith", "MovingCompany",
  "LegalService", "AccountingService", "InsuranceAgency", "RealEstateAgent", "FinancialService", "MedicalClinic", "Physician", "Optician", "Pharmacy", "VeterinaryCare",
  "Restaurant", "CafeOrCoffeeShop", "Bakery", "BarOrPub", "HairSalon", "BeautySalon", "NailSalon", "DaySpa", "HealthClub", "AutoRepair", "AutoDealer",
  "ChildCare", "EducationalOrganization", "Store", "ProfessionalService", "Organization",
];
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;
type Day = (typeof DAYS)[number];
type Hours = Record<Day, { open: boolean; from: string; to: string }>;
const lines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);

const initialHours = Object.fromEntries(DAYS.map((d, i) => [d, { open: i < 5, from: "09:00", to: "17:00" }])) as Hours;

export function SchemaGenerator() {
  const [type, setType] = useState("LocalBusiness");
  const [f, setF] = useState({ name: "", url: "", logo: "", image: "", description: "", phone: "", email: "", street: "", city: "", region: "", postal: "", country: "US", lat: "", lng: "", price: "", areas: "", services: "", sameAs: "", founded: "" });
  const [hours, setHours] = useState<Hours>(initialHours);
  const [faq, setFaq] = useState<[string, string][]>([["", ""]]);
  const [shown, setShown] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF((x) => ({ ...x, [k]: e.target.value }));

  const { code, missing } = useMemo(() => {
    const url = f.url.trim() && !/^https?:\/\//.test(f.url.trim()) ? `https://${f.url.trim()}` : f.url.trim();
    const biz: Record<string, unknown> = { "@type": type, "@id": url ? `${url.replace(/\/$/, "")}/#business` : undefined, name: f.name.trim(), url: url || undefined, description: f.description.trim() || undefined, telephone: f.phone.trim() || undefined, email: f.email.trim() || undefined, logo: f.logo.trim() || undefined, image: f.image.trim() || f.logo.trim() || undefined, priceRange: f.price.trim() || undefined, foundingDate: f.founded.trim() || undefined };
    if (f.street || f.city) biz.address = { "@type": "PostalAddress", streetAddress: f.street.trim() || undefined, addressLocality: f.city.trim() || undefined, addressRegion: f.region.trim() || undefined, postalCode: f.postal.trim() || undefined, addressCountry: f.country.trim() || undefined };
    if (f.lat && f.lng && !isNaN(+f.lat) && !isNaN(+f.lng)) biz.geo = { "@type": "GeoCoordinates", latitude: +f.lat, longitude: +f.lng };
    const open = DAYS.filter((d) => hours[d].open);
    if (open.length && type !== "Organization") {
      const groups = new Map<string, Day[]>();
      for (const d of open) groups.set(`${hours[d].from}-${hours[d].to}`, [...(groups.get(`${hours[d].from}-${hours[d].to}`) ?? []), d]);
      biz.openingHoursSpecification = [...groups.entries()].map(([k, days]) => ({ "@type": "OpeningHoursSpecification", dayOfWeek: days, opens: k.split("-")[0], closes: k.split("-")[1] }));
    }
    const areas = f.areas.split(",").map((x) => x.trim()).filter(Boolean);
    if (areas.length) biz.areaServed = areas.map((a) => ({ "@type": "Place", name: a }));
    const services = lines(f.services);
    if (services.length) biz.makesOffer = services.map((s) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: s } }));
    const same = lines(f.sameAs).map((s) => (/^https?:\/\//.test(s) ? s : `https://${s}`));
    if (same.length) biz.sameAs = same;
    const faqs = faq.filter(([q, a]) => q.trim() && a.trim());
    const graph: unknown[] = [biz];
    if (faqs.length) graph.push({ "@type": "FAQPage", mainEntity: faqs.map(([q, a]) => ({ "@type": "Question", name: q.trim(), acceptedAnswer: { "@type": "Answer", text: a.trim() } })) });
    const json = JSON.stringify({ "@context": "https://schema.org", "@graph": graph }, (_k, v) => (v === "" ? undefined : v), 2);
    const missing = [
      !f.name.trim() && "Business name",
      !url && "Website",
      type !== "Organization" && !f.phone.trim() && "Phone",
      type !== "Organization" && !(f.street && f.city) && "Street address and city",
      !f.description.trim() && "Description",
      !same.length && "Profile links (sameAs)",
      type !== "Organization" && !biz.geo && "Map coordinates",
    ].filter(Boolean) as string[];
    return { code: `<script type="application/ld+json">\n${json.replace(/</g, "\\u003c")}\n</script>`, missing };
  }, [type, f, hours, faq]);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setShown(true);
      }}
      className="mt-5 grid gap-4"
    >
      <Field name="Business type" hint="Pick the most specific type that fits.">
        <select className={field} value={type} onChange={(e) => setType(e.target.value)}>
          {TYPES.map((t) => (
            <option key={t} value={t}>
              {t.replace(/([a-z])([A-Z])/g, "$1 $2")}
            </option>
          ))}
        </select>
      </Field>
      <Field name="Business name">
        <input className={field} value={f.name} onChange={set("name")} placeholder="Northside Dental" required />
      </Field>
      <Field name="Website">
        <input className={field} value={f.url} onChange={set("url")} placeholder="https://northsidedental.com" inputMode="url" />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field name="Phone">
          <input className={field} value={f.phone} onChange={set("phone")} placeholder="+1 512 555 0100" />
        </Field>
        <Field name="City">
          <input className={field} value={f.city} onChange={set("city")} placeholder="Austin" />
        </Field>
      </div>
      <p className="text-xs text-muted">Add the address, hours, services and FAQ in the full editor after you continue.</p>
      <button type="submit" className="inline-flex h-12 w-full items-center justify-center rounded-full bg-accent px-7 text-[15px] font-semibold text-white hover:bg-accent2">
        Build my schema markup
      </button>

      {shown && (
        <Results title={<>Your schema markup</>} sub="Fill in as much as you can; the code updates as you type. Paste it into the <head> of your homepage, or the page about your business.">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div className="grid content-start gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field name="Business type">
                  <select className={field} value={type} onChange={(e) => setType(e.target.value)}>
                    {TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t.replace(/([a-z])([A-Z])/g, "$1 $2")}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field name="Business name">
                  <input className={field} value={f.name} onChange={set("name")} />
                </Field>
                <Field name="Website">
                  <input className={field} value={f.url} onChange={set("url")} />
                </Field>
                <Field name="Phone">
                  <input className={field} value={f.phone} onChange={set("phone")} />
                </Field>
                <Field name="Email">
                  <input className={field} value={f.email} onChange={set("email")} type="email" />
                </Field>
                <Field name="Price range" hint="e.g. $$ or $50–$200">
                  <input className={field} value={f.price} onChange={set("price")} />
                </Field>
              </div>
              <Field name="Description" hint="One or two factual sentences: what you do, for whom, where.">
                <textarea className={area} rows={3} value={f.description} onChange={set("description")} />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field name="Street address">
                  <input className={field} value={f.street} onChange={set("street")} />
                </Field>
                <Field name="City">
                  <input className={field} value={f.city} onChange={set("city")} />
                </Field>
                <Field name="State / region">
                  <input className={field} value={f.region} onChange={set("region")} />
                </Field>
                <Field name="Postal code">
                  <input className={field} value={f.postal} onChange={set("postal")} />
                </Field>
                <Field name="Country code" hint="Two letters, e.g. US, GB, DE">
                  <input className={field} value={f.country} onChange={set("country")} maxLength={2} />
                </Field>
                <Field name="Founded" hint="Year, e.g. 2009">
                  <input className={field} value={f.founded} onChange={set("founded")} inputMode="numeric" />
                </Field>
                <Field name="Latitude" hint="From Google Maps: right-click your pin.">
                  <input className={field} value={f.lat} onChange={set("lat")} inputMode="decimal" />
                </Field>
                <Field name="Longitude">
                  <input className={field} value={f.lng} onChange={set("lng")} inputMode="decimal" />
                </Field>
                <Field name="Logo URL">
                  <input className={field} value={f.logo} onChange={set("logo")} />
                </Field>
                <Field name="Photo URL">
                  <input className={field} value={f.image} onChange={set("image")} />
                </Field>
              </div>

              <div>
                <p className={label}>Opening hours</p>
                <div className="mt-2 grid gap-1.5">
                  {DAYS.map((d) => (
                    <div key={d} className="flex flex-wrap items-center gap-2 text-sm">
                      <label className="flex w-32 items-center gap-2">
                        <input type="checkbox" className="accent-[#F2641E]" checked={hours[d].open} onChange={(e) => setHours((h) => ({ ...h, [d]: { ...h[d], open: e.target.checked } }))} />
                        {d}
                      </label>
                      {hours[d].open ? (
                        <>
                          <input type="time" className="h-9 rounded-xl border border-black/10 bg-cream2 px-2" value={hours[d].from} onChange={(e) => setHours((h) => ({ ...h, [d]: { ...h[d], from: e.target.value } }))} />
                          <span className="text-muted">to</span>
                          <input type="time" className="h-9 rounded-xl border border-black/10 bg-cream2 px-2" value={hours[d].to} onChange={(e) => setHours((h) => ({ ...h, [d]: { ...h[d], to: e.target.value } }))} />
                        </>
                      ) : (
                        <span className="text-muted">Closed</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <Field name="Areas served" hint="Comma-separated: cities, neighbourhoods or regions.">
                <input className={field} value={f.areas} onChange={set("areas")} placeholder="Austin, Round Rock, Cedar Park" />
              </Field>
              <Field name="Services" hint="One per line.">
                <textarea className={area} rows={4} value={f.services} onChange={set("services")} placeholder={"Emergency dentistry\nTeeth whitening\nInvisalign"} />
              </Field>
              <Field name="Profile links (sameAs)" hint="One per line: Google Business Profile, Yelp, Facebook, LinkedIn, Instagram…">
                <textarea className={area} rows={4} value={f.sameAs} onChange={set("sameAs")} />
              </Field>

              <div>
                <p className={label}>FAQ (optional)</p>
                <p className="text-xs text-muted">Only add questions that are also visible on the page.</p>
                <div className="mt-2 grid gap-3">
                  {faq.map(([q, a], i) => (
                    <div key={i} className="grid gap-2 rounded-2xl bg-cream2 p-3">
                      <input className="h-10 rounded-xl border border-black/10 bg-white px-3 text-sm" placeholder="Question" value={q} onChange={(e) => setFaq((x) => x.map((p, j) => (j === i ? [e.target.value, p[1]] : p)))} />
                      <textarea className="rounded-xl border border-black/10 bg-white px-3 py-2 text-sm" rows={2} placeholder="Answer" value={a} onChange={(e) => setFaq((x) => x.map((p, j) => (j === i ? [p[0], e.target.value] : p)))} />
                    </div>
                  ))}
                  <div className="flex gap-2">
                    <SmallButton onClick={() => setFaq((x) => [...x, ["", ""]])}>+ Add question</SmallButton>
                    {faq.length > 1 && <SmallButton onClick={() => setFaq((x) => x.slice(0, -1))}>Remove last</SmallButton>}
                  </div>
                </div>
              </div>
            </div>

            <div className="grid content-start gap-4 lg:sticky lg:top-4 lg:self-start">
              <div className="rounded-[20px] bg-cream2 p-5">
                <p className="flex items-center gap-2 font-semibold">
                  Completeness {missing.length ? <Tone tone="warn">{missing.length} to add</Tone> : <Tone tone="good">Complete</Tone>}
                </p>
                {missing.length > 0 && <p className="mt-1 text-sm text-muted">Worth adding: {missing.join(", ")}.</p>}
              </div>
              <Code code={code} file="schema.html" />
              <p className="text-sm text-muted">
                Test it with Google’s Rich Results Test or the Schema.org validator after you publish. We don’t add review stars: Google doesn’t show self-published ratings for local businesses.
              </p>
            </div>
          </div>
        </Results>
      )}
    </form>
  );
}
