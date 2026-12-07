import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The in-process Postgres used for local testing ships its own WASM files.
  serverExternalPackages: ["@electric-sql/pglite"],
};

export default nextConfig;
