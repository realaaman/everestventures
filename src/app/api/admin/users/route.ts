import { NextResponse } from "next/server";
import { currentAdmin } from "@/lib/admin";
import { listAccounts } from "@/lib/admin-users";

export async function GET() {
  if (!(await currentAdmin())) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ users: await listAccounts() }, { headers: { "Cache-Control": "no-store" } });
}
