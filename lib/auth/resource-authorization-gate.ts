/**
 * Fail-closed resource authorization response shared by protected API routes.
 * Keep this response no-store until the relevant operation is accepted and
 * separately enabled by the product owner.
 */
export function resourceAuthorizationGate(): {
  allowed: boolean;
  response: Response;
} {
  return {
    allowed: false,
    response: Response.json(
      { error: "Resource access is not enabled until tenant and resource authorization is complete." },
      {
        status: 503,
        headers: { "Cache-Control": "no-store" },
      },
    ),
  };
}
