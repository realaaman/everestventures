import { NextResponse, connection } from "next/server";
import { enginesForScan } from "@/lib/scan/engines";

// Which AI engines this deployment has keys for (yes/no only, never the keys),
// and whether scans would use sample answers.
export async function GET() {
  await connection(); // read env at request time, never a build-time snapshot
  const { engines, sample } = enginesForScan();
  return NextResponse.json(
    { sample, engines: sample ? [] : engines.map((e) => e.id), places: Boolean(process.env.GOOGLE_PLACES_API_KEY),
      billing: {
        mode: process.env.AUTHORIZE_NET_ENV === "production" ? "production" : "sandbox",
        keys: Boolean(process.env.AUTHORIZE_NET_API_LOGIN_ID && process.env.AUTHORIZE_NET_TRANSACTION_KEY),
        webhookKey: Boolean(process.env.AUTHORIZE_NET_SIGNATURE_KEY),
        cron: Boolean(process.env.CRON_SECRET),
      },
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
