import assert from "node:assert/strict";
import test from "node:test";
import { parseCredentials, sanitizeUsername, validPassword } from "../src/lib/admin-credentials.js";

test("sanitizes and normalizes a valid admin username", () => {
  assert.equal(sanitizeUsername("  ADMIN.User\u0000  "), "admin.user");
});

test("rejects unsafe usernames and invalid password shapes", () => {
  assert.equal(sanitizeUsername("admin user"), "");
  assert.equal(validPassword("short"), false);
  assert.equal(validPassword("correct\u0000horse"), false);
  assert.equal(parseCredentials({ username: "admin", password: "safe-password" }).username, "admin");
});
