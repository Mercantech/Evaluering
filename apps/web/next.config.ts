import type { NextConfig } from 'next';

/** Intern API-URL (Docker-netværk). Browser kalder /api → rewrite hertil. */
function resolveApiInternal(): string {
  const raw =
    process.env.API_INTERNAL_URL?.replace(/\/$/, '') ||
    'http://evaluering-api:3001';
  // Generisk hostname `api` kolliderer på dokploy-network med andre stacks
  if (/^https?:\/\/api(?::\d+)?$/i.test(raw)) {
    return 'http://evaluering-api:3001';
  }
  return raw;
}

const apiInternal = resolveApiInternal();

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${apiInternal}/:path*`,
      },
    ];
  },
};

export default nextConfig;
