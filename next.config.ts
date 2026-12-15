import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  typescript: {
    // !! WARN: The Directory Access from the Server becomes https://nextjs.org/messages/aeol
    ignoreBuildErrors: true,
  },
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      '@': false,
    };
    return config;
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

// Module aliases for absolute imports
module.exports = {
  // alias: {
  //   '@': path.resolve(__dirname, './src'),
  // },
};

export default nextConfig;
