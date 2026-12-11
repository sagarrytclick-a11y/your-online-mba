import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  compress: true,
  // Cloudflare Workers has no built-in Next.js image optimizer. Serving images
  // as-is keeps the app deployable with zero extra bindings; enable Cloudflare
  // Images (IMAGES binding) later if you want on-the-fly optimization.
  images: {
    formats: ["image/avif", "image/webp"],
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "logo.clearbit.com",
      },
    ],
  },
};

export default nextConfig;

import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
initOpenNextCloudflareForDev();
