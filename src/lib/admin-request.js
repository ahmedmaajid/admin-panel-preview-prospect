import connectDB from "@/lib/mongodb";
import { verifySessionToken } from "@/lib/admin-auth";
import Admin from "@/models/Admin";

export async function activeAdminFromToken(token) {
  const session = verifySessionToken(token);
  if (!session || !/^[a-f0-9]{24}$/i.test(session.sub)) return null;
  await connectDB();
  const admin = await Admin.findOne({ _id: session.sub, active: true }).select("_id username displayName").lean();
  return admin ? { session, admin } : null;
}

export async function requireActiveAdmin(request) {
  return activeAdminFromToken(request.cookies.get("admin_session")?.value);
}

export function isSameOrigin(request) {
  const origin = request.headers.get("origin");
  return !origin || origin === new URL(request.url).origin;
}
