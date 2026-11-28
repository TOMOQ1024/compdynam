import type { NextConfig } from "next";

const config: NextConfig = {
  async redirects() {
    return [
      { source: "/apps/compdynam", destination: "/", permanent: true },
    ];
  },
};

export default config;
