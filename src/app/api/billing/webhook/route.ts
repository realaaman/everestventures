import { NextResponse, type NextRequest } from "next/server";
import { transactionDetails, verifyWebhook } from "@/lib/billing/authorize-net";
import { completeCheckout, recordRenewal, subscriptionEvent } from "@/lib/billing/service";

// Authorize.net webhooks: payments and subscription status changes.
export async function POST(req: NextRequest) {
  const raw = await req.text();
  if (!verifyWebhook(raw, req.headers.get("x-anet-signature"))) return NextResponse.json({ error: "Bad signature" }, { status: 401 });
  const evt = JSON.parse(raw) as { eventType?: string; payload?: { id?: string; entityName?: string } };
  const type = evt.eventType ?? "";
  const id = evt.payload?.id;
  if (!id) return NextResponse.json({ ok: true });
  try {
    if (type === "net.authorize.payment.authcapture.created") {
      const tx = await transactionDetails(id);
      if (tx.subscription?.id) await recordRenewal(tx);
      else await completeCheckout({ tx });
    } else if (type.startsWith("net.authorize.customer.subscription.")) {
      await subscriptionEvent(id, type);
    }
  } catch (e) {
    console.error(`anet webhook ${type} failed`, e);
    return NextResponse.json({ error: "Handler failed" }, { status: 500 }); // Authorize.net retries
  }
  return NextResponse.json({ ok: true });
}
