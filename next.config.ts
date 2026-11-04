import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/**",
      },
    ],
    // Prefer modern formats when the browser supports them
    formats: ["image/avif", "image/webp"],
    // Allow custom quality props used on landing images (default remains 75)
    qualities: [68, 72, 75],
  },
};

export default nextConfig;
