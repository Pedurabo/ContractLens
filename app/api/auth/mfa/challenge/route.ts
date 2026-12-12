import { challenge } from "@/lib/auth/mfa-routes";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  return challenge(request);
}
