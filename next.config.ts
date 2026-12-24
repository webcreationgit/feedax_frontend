import type { NextConfig } from "next";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";

const apiOrigin = (() => {
  try {
    return new URL(apiUrl).origin;
  } catch {
    return "http://localhost:8000";
  }
})();

const isDevelopment = process.env.NODE_ENV !== "production";

/*
 * Baseline CSP. Next.js injects inline bootstrap scripts, so 'unsafe-inline'
 * is required until the Phase 14 hardening pass introduces request nonces.
 * `upgrade-insecure-requests` is intentionally omitted until HTTPS deployment
 * is confirmed (backend decision M-10); HSTS is ignored over plain HTTP.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "form-action 'self'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "style-src 'self' 'unsafe-inline'",
  `script-src 'self' 'unsafe-inline'${isDevelopment ? " 'unsafe-eval'" : ""}`,
  // The voice assistant streams audio over a WebSocket to ElevenLabs; without
  // these hosts in production the socket is blocked and no session can start.
  `connect-src 'self' ${apiOrigin} https://api.elevenlabs.io wss://api.elevenlabs.io${isDevelopment ? " ws: wss:" : ""}`,
  // The SDK plays decoded audio and loads its audio worklet from blob URLs.
  "media-src 'self' blob:",
  "worker-src 'self' blob:",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  {
    key: "Referrer-Policy",
    value: "strict-origin-when-cross-origin",
  },
  {
    // The voice assistant needs the microphone, so it must be allowed for this
    // origin: `microphone=()` blocks getUserMedia before any prompt is shown.
    // Camera and the rest stay disabled.
    key: "Permissions-Policy",
    value: "camera=(), microphone=(self), geolocation=(), browsing-topics=()",
  },
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
];

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1"],
  poweredByHeader: false,
  reactStrictMode: true,
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    optimizePackageImports: ["lucide-react"],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
