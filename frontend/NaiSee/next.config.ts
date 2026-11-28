import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  turbopack: {
    root: path.resolve(__dirname),
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
    ],
  },
  async redirects() {
    return [
      {
        source: "/admin/login",
        destination: "/auth?redirect=/admin",
        permanent: false,
      },
      {
        source: "/volunteer/login",
        destination: "/auth?redirect=/volunteer",
        permanent: false,
      },
      {
        source: "/citizen/access",
        destination: "/auth",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
