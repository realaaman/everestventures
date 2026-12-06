"use client";

import { useMemo, useState } from "react";
import { Field, Results, field } from "./kit";

// SEO return estimate. Every number is an input the visitor can change.
// Click-through rates by position are placeholder starting points, not measured data.

const CTR_DEFAULT: Record<number, number> = { 1: 28, 2: 15, 3: 11, 4: 8, 5: 6, 6: 4, 7: 3, 8: 2.5, 9: 2, 10: 2 };

const money = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const num = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 1 });

export function SeoRoi() {
  const [searches, setSearches] = useState("1000");
  const [position, setPosition] = useState("3");
  const [ctr, setCtr] = useState(String(CTR_DEFAULT[3]));
  const [enquiry, setEnquiry] = useState("3");
  const [close, setClose] = useState("25");
  const [sale, setSale] = useState("500");

  const pickPosition = (p: string) => {
    setPosition(p);
    setCtr(String(CTR_DEFAULT[Number(p)]));
  };

  const out = useMemo(() => {
    const s = Math.max(0, Number(searches) || 0);
    const c = Math.max(0, Number(ctr) || 0) / 100;
    const e = Math.max(0, Number(enquiry) || 0) / 100;
    const k = Math.max(0, Number(close) || 0) / 100;
    const v = Math.max(0, Number(sale) || 0);
    const visits = s * c;
    const enquiries = visits * e;
    const customers = enquiries * k;
    const revenue = customers * v;
    return { visits, enquiries, customers, revenue, yearly: revenue * 12 };
  }, [searches, ctr, enquiry, close, sale]);

  return (
    <form onSubmit={(e) => e.preventDefault()} className="grid gap-5 sm:grid-cols-2">
      <Field name="Monthly searches for your keyword" hint="Use a keyword tool or Google Ads Keyword Planner. An estimate is fine.">
        <input className={field} inputMode="numeric" value={searches} onChange={(e) => setSearches(e.target.value)} />
      </Field>
      <Field name="Position you can reach" hint="Changing this also resets the click-through rate below.">
        <select className={field} value={position} onChange={(e) => pickPosition(e.target.value)}>
          {Object.keys(CTR_DEFAULT).map((p) => (
            <option key={p} value={p}>
              Position {p}
            </option>
          ))}
        </select>
      </Field>
      <Field name="Click-through rate (%)" hint="Placeholder starting point. Replace it with your Search Console number.">
        <input className={field} inputMode="decimal" value={ctr} onChange={(e) => setCtr(e.target.value)} />
      </Field>
      <Field name="Visitors who get in touch (%)" hint="Calls, bookings or form fills, out of visits.">
        <input className={field} inputMode="decimal" value={enquiry} onChange={(e) => setEnquiry(e.target.value)} />
      </Field>
      <Field name="Enquiries that become customers (%)" hint="Your close rate from your own records.">
        <input className={field} inputMode="decimal" value={close} onChange={(e) => setClose(e.target.value)} />
      </Field>
      <Field name="Average sale ($)" hint="What one customer is worth to you.">
        <input className={field} inputMode="decimal" value={sale} onChange={(e) => setSale(e.target.value)} />
      </Field>

      <div id="tool-results" className="sm:col-span-2" />
      <Results title={<>Estimated monthly value: {money(out.revenue)}</>} sub="Estimates only. Change the assumptions to match your business.">
        <div className="grid gap-4 sm:grid-cols-4">
          {[
            ["Visitors / month", num(out.visits)],
            ["Enquiries / month", num(out.enquiries)],
            ["Customers / month", num(out.customers)],
            ["Revenue / year", money(out.yearly)],
          ].map(([k, v]) => (
            <div key={k} className="rounded-[20px] bg-cream2 p-5">
              <p className="text-xs font-semibold text-muted">{k}</p>
              <p className="mt-2 font-display text-2xl font-bold">{v}</p>
            </div>
          ))}
        </div>
      </Results>
    </form>
  );
}
