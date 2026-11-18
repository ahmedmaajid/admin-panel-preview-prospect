import { createHash, createHmac, randomBytes, scrypt as nodeScrypt, timingSafeEqual } from "crypto";
import { promisify } from "util";
import Admin from "@/models/Admin";
import LoginAttempt from "@/models/LoginAttempt";
import { parseCredentials, sanitizeUsername, validPassword } from "./admin-credentials";

export { parseCredentials, sanitizeUsername, validPassword } from "./admin-credentials";

const scrypt = promisify(nodeScrypt);
export const LOGIN_WINDOW_MS = 10 * 60 * 1000;
export const LOGIN_MAX_ATTEMPTS = 3;
const SESSION_TTL_SECONDS = 60 * 60 * 8;

export async function createPasswordHash(password) {
  const salt = randomBytes(16);
  const derived = await scrypt(password, salt, 64);
  return `scrypt$${salt.toString("base64url")}$${Buffer.from(derived).toString("base64url")}`;
}

export async function passwordMatches(password, stored) {
  const [algorithm, saltValue, hashValue] = typeof stored === "string" ? stored.split("$") : [];
  if (algorithm !== "scrypt" || !saltValue || !hashValue) return false;
  try {
    const expected = Buffer.from(hashValue, "base64url");
    const derived = Buffer.from(await scrypt(password, Buffer.from(saltValue, "base64url"), expected.length));
    return expected.length === derived.length && timingSafeEqual(expected, derived);
  } catch {
    return false;
  }
}

async function bootstrapAdmin() {
  if (await Admin.exists({})) return true;
  if (process.env.COLOURPRESS_READ_ONLY_PREVIEW === "1") return false;
  const username = sanitizeUsername(process.env.ADMIN_USERNAME);
  const password = process.env.ADMIN_PASSWORD;
  if (!username || !validPassword(password)) return false;
  await Admin.updateOne(
    { username },
    { $setOnInsert: { username, displayName: "Colour Press Admin", passwordHash: await createPasswordHash(password) } },
    { upsert: true }
  );
  return true;
}

export async function authenticateAdmin(credentials) {
  const configured = await bootstrapAdmin();
  if (!configured) return { status: "unconfigured" };
  const admin = await Admin.findOne({ username: credentials.username, active: true }).select("+passwordHash");
  if (!admin || !(await passwordMatches(credentials.password, admin.passwordHash))) return { status: "invalid" };
  if (process.env.COLOURPRESS_READ_ONLY_PREVIEW !== "1") {
    admin.lastLoginAt = new Date();
    await admin.save();
  }
  return { status: "ok", admin };
}

function clientKey(request) {
  const forwarded = request.headers.get("x-forwarded-for");
  const address = forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
  return createHash("sha256").update(address).digest("hex");
}

function activeAttempts(entry, now) {
  const cutoff = now.getTime() - LOGIN_WINDOW_MS;
  return (entry?.attempts || []).filter((attempt) => new Date(attempt).getTime() >= cutoff);
}

export async function loginIsLimited(request) {
  const entry = await LoginAttempt.findOne({ clientKey: clientKey(request) });
  const now = new Date();
  const attempts = activeAttempts(entry, now);
  if (attempts.length < LOGIN_MAX_ATTEMPTS) return { limited: false };
  const retryAfter = Math.max(1, Math.ceil((new Date(attempts[0]).getTime() + LOGIN_WINDOW_MS - now.getTime()) / 1000));
  return { limited: true, retryAfter };
}

export async function recordFailedLogin(request) {
  if (process.env.COLOURPRESS_READ_ONLY_PREVIEW === "1") return;
  const now = new Date();
  const attempts = activeAttempts(await LoginAttempt.findOne({ clientKey: clientKey(request) }), now);
  attempts.push(now);
  const expiresAt = new Date(now.getTime() + LOGIN_WINDOW_MS);
  await LoginAttempt.findOneAndUpdate(
    { clientKey: clientKey(request) },
    { $set: { attempts, lockedUntil: attempts.length >= LOGIN_MAX_ATTEMPTS ? expiresAt : null, expiresAt } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
}

export async function clearLoginAttempts(request) {
  if (process.env.COLOURPRESS_READ_ONLY_PREVIEW === "1") return;
  await LoginAttempt.deleteOne({ clientKey: clientKey(request) });
}

function sessionSecret() {
  const secret = process.env.ADMIN_SESSION_SECRET;
  return typeof secret === "string" && secret.length >= 32 ? secret : null;
}

export function hasSessionSecret() {
  return Boolean(sessionSecret());
}

export function createSessionToken(admin) {
  const secret = sessionSecret();
  if (!secret) throw new Error("ADMIN_SESSION_SECRET is not configured.");
  const payload = Buffer.from(JSON.stringify({ sub: admin.id, username: admin.username, version: admin.sessionVersion || 0, exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS })).toString("base64url");
  const signature = createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

export function verifySessionToken(token) {
  const secret = sessionSecret();
  if (!secret || typeof token !== "string") return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  const expected = createHmac("sha256", secret).update(payload).digest("base64url");
  const safeSignature = Buffer.from(signature);
  const safeExpected = Buffer.from(expected);
  if (safeSignature.length !== safeExpected.length || !timingSafeEqual(safeSignature, safeExpected)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return typeof decoded?.sub === "string" && typeof decoded?.username === "string" && Number.isInteger(decoded?.exp) && decoded.exp > Math.floor(Date.now() / 1000) ? decoded : null;
  } catch {
    return null;
  }
}
