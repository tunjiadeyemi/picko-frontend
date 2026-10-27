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
  },
};

export default nextConfig;
