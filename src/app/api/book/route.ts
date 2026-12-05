import { NextResponse, type NextRequest } from "next/server";
import { availableSlots, bookingByToken, bookingConfigured, createBooking } from "@/lib/booking/store";
import { body, text, throttle } from "@/lib/tools/server/gate";

// Public booking API: open slots (GET) and booking a call (POST).

const off = () => NextResponse.json({ error: "Booking isn’t available right now. Please email us instead." }, { status: 503 });

export async function GET(req: NextRequest) {
  if (!bookingConfigured()) return off();
  try {
    const token = req.nextUrl.searchParams.get("token") ?? "";
    const mine = token ? await bookingByToken(token) : null;
    const { settings: s, slots } = await availableSlots(mine?.id);
    return NextResponse.json(
      { slots, minutes: s.slot_minutes, title: s.title, description: s.description, host: s.host_name, timezone: s.timezone },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    console.error("booking slots", e);
    return off();
  }
}

export async function POST(req: NextRequest) {
  if (!bookingConfigured()) return off();
  const limited = await throttle(req, 6);
  if (limited) return limited;
  const b = await body(req);
  if (text(b.company_fax, 50)) return NextResponse.json({ ok: true }); // honeypot
  const name = text(b.name, 120);
  const email = text(b.email, 200).toLowerCase();
  const start = Number(b.start);
  if (name.length < 2) return NextResponse.json({ error: "Please enter your name." }, { status: 400 });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
  if (!Number.isFinite(start)) return NextResponse.json({ error: "Please pick a time." }, { status: 400 });
  try {
    const r = await createBooking({ name, email, website: text(b.website, 300), phone: text(b.phone, 40), notes: typeof b.notes === "string" ? b.notes.trim().slice(0, 2000) : "", tz: text(b.tz, 60), start });
    if ("error" in r) return NextResponse.json({ error: r.error }, { status: r.status });
    return NextResponse.json({ token: r.booking.token });
  } catch (e) {
    console.error("booking create", e);
    return NextResponse.json({ error: "We couldn’t save your booking. Please try again." }, { status: 500 });
  }
}
