import { NextResponse } from "next/server";
import { isSameOrigin } from "@/lib/admin-request";

export async function POST(request) {
  if (!isSameOrigin(request)) return NextResponse.json({ message: "Request not allowed." }, { status: 403 });
  const response = NextResponse.json({ message: "Signed out." }, { headers: { "Cache-Control": "no-store" } });
  response.cookies.set("admin_session", "", { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 0 });
  return response;
}
