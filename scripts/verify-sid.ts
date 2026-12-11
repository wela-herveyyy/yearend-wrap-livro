import assert from "node:assert/strict";
import { frappeCookieHeader, sanitizeSid } from "../src/lib/frappe";

assert.equal(
  sanitizeSid("c7849f397b61d9b9c05b351558045211"),
  "c7849f397b61d9b9c05b351558045211"
);
assert.equal(sanitizeSid("  abc123def  "), "abc123def");
assert.equal(sanitizeSid("sid=abc123def"), "abc123def");
assert.equal(
  sanitizeSid("SID=abc123def; Path=/; Secure; HttpOnly"),
  "abc123def"
);
assert.equal(sanitizeSid(""), null);
assert.equal(sanitizeSid("   "), null);
assert.equal(sanitizeSid("Guest"), null);
assert.equal(sanitizeSid("sid=Guest; Path=/"), null);

assert.deepEqual(frappeCookieHeader("abc 123"), {
  Cookie: "sid=abc%20123",
});

console.log("All sid verification checks passed.");
