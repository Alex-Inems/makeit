import { NextResponse } from "next/server";
import { PLATFORM_ADMIN_COOKIE } from "@/lib/platform/session";

export async function POST() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(PLATFORM_ADMIN_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  return response;
}
