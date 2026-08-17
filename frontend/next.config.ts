import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* Book cover images are served from the configurable backend (NEXT_PUBLIC_BASE_URL),
     not a fixed CDN host, so they're rendered with plain <img> tags rather than next/image
     (which requires a build-time allow-list of hostnames). */
};

export default nextConfig;
