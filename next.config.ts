import type { NextConfig } from "next";

function getClerkFrontendApiOrigin(): string | null {
  const publishableKey =
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim();

  if (!publishableKey) return null;

  const encodedHost = publishableKey.split("_")[2];
  if (!encodedHost) return null;

  try {
    const decodedHost = Buffer.from(encodedHost, "base64").toString("utf8");
    const hostname = decodedHost.endsWith("$")
      ? decodedHost.slice(0, -1)
      : decodedHost;

    if (
      !hostname ||
      !/^[a-z0-9.-]+$/i.test(hostname) ||
      hostname.startsWith(".") ||
      hostname.endsWith(".") ||
      hostname.includes("..")
    ) {
      return null;
    }

    return `https://${hostname}`;
  } catch {
    return null;
  }
}

const clerkFrontendApiOrigin = getClerkFrontendApiOrigin();

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Keep PDF parsing and native canvas dependencies out of the
  // Turbopack server bundle. They will be loaded by Node.js at runtime.
  serverExternalPackages: [
    "pdf-parse",
    "pdfjs-dist",
    "@napi-rs/canvas",
    "better-sqlite3",
  ],
  async headers() {
    const scriptSources = [
      "'self'",
      "'unsafe-inline'",
      ...(clerkFrontendApiOrigin ? [clerkFrontendApiOrigin] : []),
      "https://challenges.cloudflare.com",
      "https://*.protect.clerk.com",
    ];

    const connectSources = [
      "'self'",
      "https:",
      ...(clerkFrontendApiOrigin ? [clerkFrontendApiOrigin] : []),
      "https://*.protect.clerk.com:*",
      "https://clerk-telemetry.com",
      "https://*.clerk-telemetry.com",
    ];

    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              "base-uri 'self'",
              "object-src 'none'",
              "frame-ancestors 'self'",
              "form-action 'self'",
              `script-src ${scriptSources.join(" ")}`,
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: blob: https:",
              "font-src 'self' data:",
              `connect-src ${connectSources.join(" ")}`,
              "worker-src 'self' blob:",
              "frame-src 'self' https://challenges.cloudflare.com https://*.protect.clerk.com",
            ].join("; "),
          },
        ],
      },
    ];
  },
};

export default nextConfig;
