import type { NextConfig } from "next";

const FLASK_ORIGIN = process.env.FLASK_API_URL || "http://127.0.0.1:5000";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${FLASK_ORIGIN}/api/:path*`,
      },
      {
        source: "/uploads/:path*",
        destination: `${FLASK_ORIGIN}/uploads/:path*`,
      },
    ];
  },
};

export default nextConfig;
