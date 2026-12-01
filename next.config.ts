import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // De lettertypes voor de deel-afbeeldingen moeten mee naar de server
  outputFileTracingIncludes: { "/**": ["./assets/fonts/**"] },
  async headers() {
    return [
      {
        // De service worker altijd vers ophalen, zodat updates meteen doorkomen
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
        ],
      },
    ];
  },
  async redirects() {
    return [{ source: "/steden", destination: "/kaart", permanent: true }];
  },
};

export default nextConfig;
