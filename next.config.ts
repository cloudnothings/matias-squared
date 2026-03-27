import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Ensure serverless functions can access public/data files
  outputFileTracingIncludes: {
    "/api/schedule": ["./public/data/**/*"],
    "/api/realtime": ["./node_modules/protobufjs/**/*"],
  },
};

export default nextConfig;
