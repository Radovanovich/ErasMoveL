import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /**
   * Platform-bağımsız barındırma (Vercel, Firebase App Hosting, Cloud Run, Docker, VPS)
   * için standalone çıktı ve taşınabilir görsel yapılandırması.
   */
  output: "standalone",
  poweredByHeader: false,
  reactStrictMode: true,
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "Cross-Origin-Opener-Policy",
            value: "same-origin-allow-popups",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
