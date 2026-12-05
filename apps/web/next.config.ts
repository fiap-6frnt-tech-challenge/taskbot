import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pacotes do monorepo são TypeScript puro e são compilados pelo Next
  transpilePackages: ["@taskbot/domain", "@taskbot/design-tokens", "@taskbot/supabase-adapter", "@taskbot/ui"],
};

export default nextConfig;
