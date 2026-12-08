import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  reactStrictMode: true,
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async redirects() {
    return [
      { source: "/categoria/telas", destination: "/telas", permanent: false },
      { source: "/categoria/a-medida", destination: "/a-medida", permanent: false },
      { source: "/categoria/tapiceria-servicios", destination: "/tapiceria", permanent: false },
    ];
  },
};

export default nextConfig;
