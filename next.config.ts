import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["192.168.1.51"],
  experimental: {
    globalNotFound: true,
  },
  output: "export",
  adapterPath: path.resolve("scripts/beaches-next-adapter.mjs"),
  images: {
    unoptimized: true,
  },
  trailingSlash: false,
};

export default nextConfig;
