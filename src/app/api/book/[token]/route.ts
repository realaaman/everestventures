import { NextResponse, type NextRequest } from "next/server";
import { meetingLink } from "@/lib/booking/emails";
import { bookingByToken, bookingConfigured, cancelBooking, getSettings, moveBooking } from "@/lib/booking/store";
import { body, text, throttle } from "@/lib/tools/server/gate";

// A guest's own booking, reached through the private link in their email.

type Ctx = { params: Promise<{ token: string }> };

export async function GET(_req: NextRequest, { params }: Ctx) {
  if (!bookingConfigured()) return NextResponse.json({ error: "Booking isn’t available right now." }, { status: 503 });
  const b = await bookingByToken((await params).token);
  if (!b) return NextResponse.json({ error: "We couldn’t find this booking." }, { status: 404 });
  const s = await getSettings();
  return NextResponse.json(
    { name: b.name, email: b.email, starts_at: b.starts_at, ends_at: b.ends_at, status: b.status, meet_url: meetingLink(b, s), title: s.title, host: s.host_name, guest_tz: b.guest_tz },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(req: NextRequest, { params }: Ctx) {
  if (!bookingConfigured()) return NextResponse.json({ error: "Booking isn’t available right now." }, { status: 503 });
  const limited = await throttle(req, 10);
  if (limited) return limited;
  const b = await bookingByToken((await params).token);
  if (!b) return NextResponse.json({ error: "We couldn’t find this booking." }, { status: 404 });
  const d = await body(req);
  const action = text(d.action, 20);
  const r = action === "cancel" ? await cancelBooking(b, "guest") : action === "move" ? await moveBooking(b, Number(d.start), "guest") : { error: "Unknown action." };
  if ("error" in r) return NextResponse.json({ error: r.error }, { status: 400 });
  return NextResponse.json({ ok: true, starts_at: r.booking.starts_at, ends_at: r.booking.ends_at, status: r.booking.status });
}
