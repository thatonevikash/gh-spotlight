import type { NextConfig } from "next";
const config: NextConfig = {
  serverExternalPackages: ["@resvg/resvg-js"],
  outputFileTracingIncludes: { "/api/card": ["./public/fonts/**/*", "./public/frameworks/**/*"] },
};
export default config;
