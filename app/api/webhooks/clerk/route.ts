import { verifyWebhook } from "@clerk/backend/webhooks";
import { provisionVerifiedClerkUser } from "@/lib/auth/clerk-provisioning";

function response(
  body: Record<string, unknown>,
  status: number,
): Response {
  return Response.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

export async function POST(request: Request): Promise<Response> {
  const signingSecret = process.env.CLERK_WEBHOOK_SIGNING_SECRET?.trim();

  if (!signingSecret) {
    return response(
      { error: "Webhook verification is not configured." },
      503,
    );
  }

  let event;

  try {
    event = await verifyWebhook(request, { signingSecret });
  } catch {
    return response(
      { error: "Webhook verification failed." },
      400,
    );
  }

  if (event.type !== "user.created" && event.type !== "user.updated") {
    return response({ received: true, ignored: true }, 200);
  }

  const clerkUserId = event.data.id;

  if (typeof clerkUserId !== "string" || !clerkUserId.trim()) {
    return response(
      { error: "Webhook user identity is invalid." },
      400,
    );
  }

  try {
    const result = await provisionVerifiedClerkUser(clerkUserId);

    return response(
      {
        received: true,
        provisioned: true,
        created: result.created,
      },
      200,
    );
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "A verified primary email is required."
    ) {
      return response(
        { received: true, provisioned: false, pendingVerification: true },
        200,
      );
    }

    return response(
      { error: "Account provisioning could not be completed." },
      500,
    );
  }
}