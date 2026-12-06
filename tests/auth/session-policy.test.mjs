import test from "node:test";
import assert from "node:assert/strict";
import {
  ABSOLUTE_SESSION_LIFETIME_MS,
  isSessionWithinPolicy,
} from "../../lib/auth/session-policy.js";

const hour = 60 * 60 * 1000;
const base = Date.UTC(2026, 11, 6, 12, 0, 0);

test("accepts a valid session inside both expiry boundaries", () => {
  assert.equal(
    isSessionWithinPolicy(
      { createdAt: new Date(base), expiresAt: new Date(base + hour) },
      base + 30 * 60 * 1000,
    ),
    true,
  );
});

test("rejects a session after its inactivity expiry", () => {
  assert.equal(
    isSessionWithinPolicy(
      { createdAt: new Date(base), expiresAt: new Date(base + hour) },
      base + hour,
    ),
    false,
  );
});

test("rejects a session at the 12-hour absolute lifetime", () => {
  assert.equal(
    isSessionWithinPolicy(
      {
        createdAt: new Date(base),
        expiresAt: new Date(base + 24 * hour),
      },
      base + ABSOLUTE_SESSION_LIFETIME_MS,
    ),
    false,
  );
});

test("rejects future-created sessions", () => {
  assert.equal(
    isSessionWithinPolicy(
      { createdAt: new Date(base + 1), expiresAt: new Date(base + hour) },
      base,
    ),
    false,
  );
});

test("rejects malformed or missing session timestamps", () => {
  assert.equal(isSessionWithinPolicy(null, base), false);
  assert.equal(
    isSessionWithinPolicy({ createdAt: "invalid", expiresAt: new Date(base + hour) }, base),
    false,
  );
});
