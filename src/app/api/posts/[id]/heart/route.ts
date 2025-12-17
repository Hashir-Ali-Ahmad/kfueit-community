import { NextResponse } from "next/server";

export async function POST() {
  // Like endpoint removed. Return 404 to indicate not available.
  return NextResponse.json({ error: "Not found" }, { status: 404 });
}
