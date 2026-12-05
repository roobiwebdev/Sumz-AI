import { createMDX } from "fumadocs-mdx/next";
import type { NextConfig } from "next";

const OG_FONTS = ["./src/assets/fonts/**/*"];

const nextConfig: NextConfig = {
  typedRoutes: true,
  outputFileTracingIncludes: {
    "/opengraph-image": OG_FONTS,
    "/s/[slug]/opengraph-image": OG_FONTS,
    "/s/[slug]/twitter-image": OG_FONTS,
  },
  async redirects() {
    return [{ source: "/docs/api", destination: "/docs", permanent: true }];
  },
  async rewrites() {
    return [
      { source: "/docs.md", destination: "/llms.mdx/docs" },
      { source: "/docs/:path*.md", destination: "/llms.mdx/docs/:path*" },
    ];
  },
};

const withMDX = createMDX();

export default withMDX(nextConfig);
