import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import {
  authenticateAdmin,
  clearLoginAttempts,
  createSessionToken,
  hasSessionSecret,
  loginIsLimited,
  parseCredentials,
  recordFailedLogin,
} from "@/lib/admin-auth";

function sameOrigin(request) {
  const origin = request.headers.get("origin");
  return !origin || origin === new URL(request.url).origin;
}

export async function POST(request) {
  if (!sameOrigin(request))
    return NextResponse.json(
      { message: "Request not allowed." },
      { status: 403 }
    );
  const length = Number(request.headers.get("content-length") || 0);
  if (length > 1024)
    return NextResponse.json(
      { message: "Invalid sign-in request." },
      { status: 400 }
    );

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { message: "Invalid sign-in request." },
      { status: 400 }
    );
  }
  const credentials = parseCredentials(body);
  if (!credentials)
    return NextResponse.json(
      { message: "Enter a valid username and password." },
      { status: 400 }
    );
  if (!hasSessionSecret())
    return NextResponse.json(
      { message: "Admin sign-in has not been configured." },
      { status: 503 }
    );

  try {
    await connectDB();
  } catch {
    return NextResponse.json(
      { message: "The database is unavailable. Please try again." },
      { status: 503 }
    );
  }
  const limit = await loginIsLimited(request);
  if (limit.limited)
    return NextResponse.json(
      { message: "Too many sign-in attempts. Try again later." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } }
    );

  const result = await authenticateAdmin(credentials);
  if (result.status === "unconfigured")
    return NextResponse.json(
      { message: "Admin sign-in has not been configured." },
      { status: 503 }
    );
  if (result.status !== "ok") {
    await recordFailedLogin(request);
    return NextResponse.json(
      { message: "Incorrect username or password." },
      { status: 401 }
    );
  }

  await clearLoginAttempts(request);
  const response = NextResponse.json({
    admin: {
      username: result.admin.username,
      displayName: result.admin.displayName,
    },
  });
  response.cookies.set("admin_session", createSessionToken(result.admin), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 8,
  });
  return response;
}
