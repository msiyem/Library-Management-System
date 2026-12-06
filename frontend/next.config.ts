import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Book cover uploads allow files up to 15 MB; leave room for multipart overhead.
    serverActions: {
      bodySizeLimit: "18mb",
    },
  },
  /* Book cover images are served from the configurable backend (NEXT_PUBLIC_BASE_URL),
     not a fixed CDN host, so they're rendered with plain <img> tags rather than next/image
     (which requires a build-time allow-list of hostnames). */
};

export default nextConfig;
