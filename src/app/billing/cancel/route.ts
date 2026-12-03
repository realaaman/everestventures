import { NextResponse, type NextRequest } from "next/server";

export async function GET(req: NextRequest) {
  return NextResponse.redirect(new URL("/dashboard?view=billing", req.url), 303);
}
