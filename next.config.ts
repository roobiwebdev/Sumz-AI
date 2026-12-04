import type { NextConfig } from "next";

const OG_FONTS = ["./src/assets/fonts/**/*"];

const nextConfig: NextConfig = {
  typedRoutes: true,
  outputFileTracingIncludes: {
    "/opengraph-image": OG_FONTS,
    "/s/[slug]/opengraph-image": OG_FONTS,
    "/s/[slug]/twitter-image": OG_FONTS,
  },
};

export default nextConfig;
