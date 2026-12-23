import { NextResponse } from "next/server";
import { getBetterAuth } from "@/lib/auth";

export async function GET(req) {
  const auth = getBetterAuth();
  if (!auth) {
    return NextResponse.json(
      { error: "Better Auth not configured. Set MONGODB_URI and BETTER_AUTH_SECRET." },
      { status: 503 }
    );
  }
  return auth.handler(req);
}

export async function POST(req) {
  const auth = getBetterAuth();
  if (!auth) {
    return NextResponse.json(
      { error: "Better Auth not configured. Set MONGODB_URI and BETTER_AUTH_SECRET." },
      { status: 503 }
    );
  }
  return auth.handler(req);
}
