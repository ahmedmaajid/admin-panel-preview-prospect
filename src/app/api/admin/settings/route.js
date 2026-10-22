import { NextResponse } from "next/server";
import Admin from "@/models/Admin";
import { requireActiveAdmin } from "@/lib/admin-request";
import { boundedText, requireBrowserOrigin } from "@/lib/checkout-security";
import { clearLoginAttempts, createPasswordHash, loginIsLimited, passwordMatches, recordFailedLogin, sanitizeUsername, validPassword } from "@/lib/admin-auth";

export async function GET(request) {
  const actor = await requireActiveAdmin(request);
  return actor ? NextResponse.json({ username: actor.admin.username }, { headers: { "Cache-Control": "no-store" } }) : NextResponse.json({ message: "Please sign in again." }, { status: 401 });
}

export async function POST(request) {
  try { requireBrowserOrigin(request); } catch { return NextResponse.json({ message: "Request not allowed." }, { status: 403 }); }
  const actor = await requireActiveAdmin(request);
  if (!actor) return NextResponse.json({ message: "Please sign in again." }, { status: 401 });
  let body;
  try {
    if (!request.headers.get("content-type")?.startsWith("application/json")) throw new Error();
    body = JSON.parse(await boundedText(request, 2048));
  } catch { return NextResponse.json({ message: "Invalid request." }, { status: 400 }); }
  if (!body || typeof body !== "object" || Array.isArray(body) || Object.keys(body).some((key) => !["username", "currentPassword", "newPassword"].includes(key))) return NextResponse.json({ message: "Invalid request." }, { status: 400 });
  const username = sanitizeUsername(body.username);
  if (!username || !validPassword(body.currentPassword) || (body.newPassword && !validPassword(body.newPassword)) || typeof body.newPassword !== "string") return NextResponse.json({ message: "Enter a valid username and password (8–128 characters)." }, { status: 400 });
  if (username === actor.admin.username && !body.newPassword) return NextResponse.json({ message: "Enter a new username or password." }, { status: 400 });
  const limit = await loginIsLimited(request);
  if (limit.limited) return NextResponse.json({ message: "Too many attempts. Try again later." }, { status: 429 });
  const admin = await Admin.findOne({ _id: actor.admin._id, active: true }).select("+passwordHash");
  if (!admin || !(await passwordMatches(body.currentPassword, admin.passwordHash))) {
    await recordFailedLogin(request);
    return NextResponse.json({ message: "Current password is incorrect." }, { status: 400 });
  }
  const update = { username, ...(body.newPassword ? { passwordHash: await createPasswordHash(body.newPassword) } : {}) };
  try {
    const version = admin.sessionVersion || 0;
    const changed = await Admin.updateOne({ _id: admin._id, active: true, passwordHash: admin.passwordHash, ...(version === 0 ? { $or: [{ sessionVersion: 0 }, { sessionVersion: { $exists: false } }] } : { sessionVersion: version }) }, { $set: update, $inc: { sessionVersion: 1 } }, { runValidators: true });
    if (!changed.modifiedCount) return NextResponse.json({ message: "Account changed elsewhere. Please sign in again." }, { status: 409 });
  } catch (error) {
    if (error.code === 11000) return NextResponse.json({ message: "That username is already in use." }, { status: 409 });
    throw error;
  }
  await clearLoginAttempts(request);
  const response = NextResponse.json({ message: "Credentials updated. Please sign in again." });
  response.cookies.set("admin_session", "", { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 0 });
  return response;
}
