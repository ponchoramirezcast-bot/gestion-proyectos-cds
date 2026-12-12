import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Los archivos de avances se suben uno por petición; Vercel acepta hasta 4.5 MB.
    serverActions: { bodySizeLimit: "4.5mb" },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
