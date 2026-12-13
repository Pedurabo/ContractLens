import { clerkMiddleware } from "@clerk/nextjs/server";

export default clerkMiddleware(
  (_auth, _req) => undefined,
  { debug: process.env.W3_RUNTIME_DIAGNOSTICS === "1" },
);

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
    "/__clerk/(.*)",
  ],
};