import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    const development = process.env.NODE_ENV === "development";
    const emulator = development && process.env.NEXT_PUBLIC_FIREBASE_EMULATORS === "true";
    const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN;
    const authFrame = authDomain && /^[a-z0-9.-]+$/i.test(authDomain) ? " https://" + authDomain : "";
    const policy = [
      "default-src 'self'",
      "base-uri 'self'",
      "object-src 'none'",
      "frame-ancestors 'none'",
      "form-action 'self'",
      "script-src 'self' 'unsafe-inline' https://apis.google.com" + (development ? " 'unsafe-eval'" : ""),
      "style-src 'self' 'unsafe-inline'",
      "font-src 'self'",
      "img-src 'self' data: blob: https://tile.openstreetmap.org",
      "worker-src 'self' blob:",
      "frame-src 'self'" + authFrame + (emulator ? " http://127.0.0.1:9099" : ""),
      "connect-src 'self' https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firestore.googleapis.com https://tile.openstreetmap.org" +
        (emulator ? " http://127.0.0.1:9099 http://127.0.0.1:8080" : ""),
      "report-to csp",
    ].join("; ");
    return [{
      source: "/:path*",
      headers: [
        { key: "Content-Security-Policy-Report-Only", value: policy },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "X-Content-Type-Options", value: "nosniff" },
      ],
    }];
  },
  experimental: {
    agentUpgrade: "security",
  },
  distDir: process.env.NEXT_PUBLIC_FIREBASE_EMULATORS === "true" ? ".next-local" : ".next",
};

export default nextConfig;
