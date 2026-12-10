import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // No dev badge: it covered the sidebar. A position setting isn't enough, because Next
  // remembers the last spot in .next/dev/cache/next-devtools-config.json. Errors still show.
  devIndicators: false,
  cacheComponents: true,
  partialPrefetching: true,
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
