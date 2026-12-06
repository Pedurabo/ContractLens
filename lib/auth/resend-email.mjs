import { createHash } from "node:crypto";

const RESEND_ENDPOINT = "https://api.resend.com/emails";

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/**
 * Deliver a Better Auth verification URL through Resend.
 * The verification token is used only in the message body and an opaque
 * SHA-256 idempotency key. It is never logged or included in thrown errors.
 */
export async function sendResendVerificationEmail(
  { user, url },
  { env = process.env, fetchImpl = globalThis.fetch } = {},
) {
  const apiKey = env.RESEND_API_KEY;
  const from = env.RESEND_FROM_EMAIL;

  if (!apiKey || !from) {
    throw new Error("Resend email delivery is not configured.");
  }
  if (!user?.id || !user?.email || !url || typeof fetchImpl !== "function") {
    throw new Error("Verification email request is invalid.");
  }

  let verificationUrl;
  try {
    verificationUrl = new URL(url);
    const applicationUrl = env.BETTER_AUTH_URL ? new URL(env.BETTER_AUTH_URL) : null;
    if (
      !["https:", "http:"].includes(verificationUrl.protocol) ||
      (applicationUrl && verificationUrl.origin !== applicationUrl.origin)
    ) {
      throw new Error("invalid origin");
    }
  } catch {
    throw new Error("Verification URL is invalid.");
  }

  const safeUrl = escapeHtml(verificationUrl.toString());
  const safeEmail = escapeHtml(user.email);
  const text = [
    "Verify your ContractLens email address",
    "",
    "Use the following link to verify your email address:",
    verificationUrl.toString(),
    "",
    "This link expires after the configured verification period. If you did not create this account, you can ignore this email.",
  ].join("\n");
  const html = [
    "<p>Verify your ContractLens email address.</p>",
    '<p><a href="' + safeUrl + '">Verify email address</a></p>',
    "<p>This link expires after the configured verification period. If you did not create this account, you can ignore this email.</p>",
    '<p class="muted">Address: ' + safeEmail + "</p>",
  ].join("");

  const idempotencyKey = "contractlens-verification-" + createHash("sha256")
    .update(user.id + ":" + verificationUrl.toString())
    .digest("hex");

  let response;
  try {
    response = await fetchImpl(RESEND_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: "Bearer " + apiKey,
        "Content-Type": "application/json",
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify({
        from,
        to: [user.email],
        subject: "Verify your ContractLens email address",
        text,
        html,
      }),
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new Error("Resend email delivery request failed.");
  }

  if (!response.ok) {
    throw new Error("Resend email delivery failed with HTTP " + response.status + ".");
  }

  return { delivered: true };
}
