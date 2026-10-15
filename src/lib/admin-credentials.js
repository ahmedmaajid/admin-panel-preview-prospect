export function sanitizeUsername(value) {
  if (typeof value !== "string") return "";
  const username = value.normalize("NFC").replace(/[\u0000-\u001F\u007F]/g, "").trim().toLowerCase();
  return /^[a-z0-9][a-z0-9._-]{1,62}[a-z0-9]$/.test(username) ? username : "";
}

export function validPassword(value) {
  return typeof value === "string" && value.length >= 8 && value.length <= 128 && !/[\u0000-\u001F\u007F]/.test(value);
}

export function parseCredentials(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const username = sanitizeUsername(value.username);
  return username && validPassword(value.password) ? { username, password: value.password } : null;
}
