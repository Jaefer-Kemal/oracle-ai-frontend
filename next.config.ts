import type { NextConfig } from "next";

const common = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
];

const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: "/docs", destination: "/how-it-is-built", permanent: true },
      { source: "/admin/docs", destination: "/how-it-is-built", permanent: true },
      { source: "/admin/help", destination: "/help", permanent: true },
      { source: "/chat", destination: "/", permanent: true },
    ];
  },
  async headers() {
    return [
      // Everything except the chat box refuses to be framed (protects the dashboard from clickjacking).
      {
        source: "/((?!iframe).*)",
        headers: [...common, { key: "X-Frame-Options", value: "DENY" }],
      },
      // The chat box is meant to be embedded on clients' websites.
      { source: "/iframe/:path*", headers: common },
    ];
  },
};

export default nextConfig;
