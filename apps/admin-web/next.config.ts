import type { NextConfig } from "next";
import { createHash } from "node:crypto";

const pilot = process.env.NEXT_PUBLIC_ROUTING_PILOT;
const pilotDir = '.next-routing-pilot';
const previewDir = process.env.BARANGAYAN_PREVIEW_DIST_DIR;
const gateway = 'http://127.0.0.1:55431';
if (pilot !== undefined || previewDir === pilotDir) {
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (pilot !== '1' || previewDir !== pilotDir || process.env.NEXT_PUBLIC_SUPABASE_URL !== gateway ||
      !key || createHash('sha256').update(key).digest('hex') !== process.env.ROUTING_PILOT_ANON_SHA256 ||
      process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error('Routing pilot requires its dedicated build directory, verified loopback gateway and local anonymous key.');
  }
}

const nextConfig: NextConfig = {
  distDir: previewDir ?? '.next',
  ...(pilot === '1' && {
    async headers() {
      return [{ source: '/:path*', headers: [{
        key: 'Content-Security-Policy',
        value: [
          "default-src 'self'", "script-src 'self' 'unsafe-inline'", "style-src 'self' 'unsafe-inline'",
          `connect-src 'self' ${gateway} ws://127.0.0.1:55431`, `img-src 'self' data: blob: ${gateway}`,
          "frame-src 'none'", "object-src 'none'", "base-uri 'self'", "form-action 'self'",
        ].join('; '),
      }] }];
    },
  }),
};

export default nextConfig;
