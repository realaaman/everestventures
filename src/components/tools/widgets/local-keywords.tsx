"use client";

import { useMemo, useState } from "react";
import { Field, Results, area, field } from "./kit";

// Combines services, city and neighborhoods into common local phrasings. No search volumes.

const INTENTS: { group: string; make: (s: string, c: string) => string }[] = [
  { group: "Service and city", make: (s, c) => `${s} ${c}` },
  { group: "Service and city", make: (s, c) => `${s} in ${c}` },
  { group: "Near me", make: (s) => `${s} near me` },
  { group: "Near me", make: (s) => `best ${s} near me` },
  { group: "Cost", make: (s, c) => `${s} cost ${c}` },
  { group: "Cost", make: (s, c) => `affordable ${s} ${c}` },
  { group: "Urgent", make: (s, c) => `emergency ${s} ${c}` },
  { group: "Urgent", make: (s) => `same day ${s}` },
  { group: "Trust", make: (s, c) => `best ${s} in ${c}` },
  { group: "Trust", make: (s, c) => `${s} reviews ${c}` },
];

export function LocalKeywords() {
  const [services, setServices] = useState("plumber\nwater heater repair");
  const [city, setCity] = useState("Austin");
  const [hoods, setHoods] = useState("");
  const [copied, setCopied] = useState(false);

  const groups = useMemo(() => {
    const svc = services.split("\n").map((s) => s.trim().toLowerCase()).filter(Boolean);
    const c = city.trim();
    const places = [c, ...hoods.split("\n").map((h) => h.trim()).filter(Boolean)].filter(Boolean);
    const out = new Map<string, string[]>();
    const add = (g: string, p: string) => {
      const list = out.get(g) ?? [];
      if (!list.includes(p)) list.push(p);
      out.set(g, list);
    };
    for (const s of svc) {
      for (const it of INTENTS) {
        if (c) add(it.group, it.make(s, c));
        else if (it.group === "Near me") add(it.group, it.make(s, ""));
      }
      for (const h of hoods.split("\n").map((x) => x.trim()).filter(Boolean)) add("Neighborhood", `${s} ${h}`);
    }
    return { out, count: [...out.values()].reduce((a, l) => a + l.length, 0), places };
  }, [services, city, hoods]);

  const all = [...groups.out.values()].flat().join("\n");
  const copy = async () => {
    await navigator.clipboard.writeText(all);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <form onSubmit={(e) => e.preventDefault()} className="grid gap-5 sm:grid-cols-2">
      <label className="block sm:col-span-2">
        <span className="block text-sm font-semibold">Your services, one per line</span>
        <textarea className={area} rows={4} value={services} onChange={(e) => setServices(e.target.value)} />
      </label>
      <Field name="Your city">
        <input className={field} value={city} onChange={(e) => setCity(e.target.value)} />
      </Field>
      <label className="block">
        <span className="block text-sm font-semibold">Neighborhoods you serve (optional)</span>
        <textarea className={area} rows={3} value={hoods} onChange={(e) => setHoods(e.target.value)} placeholder="One per line, only places you actually work" />
      </label>

      <div id="tool-results" className="sm:col-span-2" />
      <Results title={`${groups.count} phrase ideas`} sub="These are ideas, not search volumes. Check them in a keyword tool before you build pages.">
        <div className="mb-5 flex justify-end">
          <button type="button" onClick={copy} className="h-9 rounded-full bg-black px-4 text-xs font-semibold text-white hover:bg-accent">
            {copied ? "Copied" : "Copy all"}
          </button>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          {[...groups.out.entries()].map(([g, list]) => (
            <div key={g} className="rounded-[20px] bg-cream2 p-5">
              <p className="text-xs font-bold tracking-[.12em] text-accent uppercase">{g}</p>
              <ul className="mt-3 grid gap-1.5 text-[15px]">
                {list.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Results>
    </form>
  );
}
