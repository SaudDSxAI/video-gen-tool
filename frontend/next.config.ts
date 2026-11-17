import type { NextConfig } from "next";

// The browser talks to the backend through this same site (/api/... -> backend), so pages work
// from any browser on this Mac, including Claude's browser pane. Media files still load straight
// from the backend (see fileUrl in src/lib/api.ts).
const BACKEND = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8010";

const nextConfig: NextConfig = {
  output: "standalone",
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${BACKEND}/:path*` }];
  },
};

export default nextConfig;
