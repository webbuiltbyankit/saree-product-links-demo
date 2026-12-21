import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["better-sqlite3", "cloudinary", "pg"],
};

export default nextConfig;
