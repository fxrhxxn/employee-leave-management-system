import type { NextConfig } from "next";

// Internal Django API address.
// Docker Compose supplies http://backend:8000.
// Local development falls back to http://127.0.0.1:8000.
const apiInternalUrl = (
  process.env.API_INTERNAL_URL || "http://127.0.0.1:8000"
).replace(/\/+$/, "");

const nextConfig: NextConfig = {
  // Preserve the existing Next.js configuration.
  cacheComponents: true,
  partialPrefetching: true,

  // Use trailing slashes consistently with Django's URL conventions.
  trailingSlash: true,

  // Preserve the existing Tailwind CSS configuration.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },

  // Forward browser API requests to the Django backend.
  async rewrites() {
    return [
      {
        source: "/api/:path*/",
        destination: `${apiInternalUrl}/api/:path*/`,
      },
    ];
  },
};

export default nextConfig;