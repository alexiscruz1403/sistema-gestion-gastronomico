import type { NextConfig } from 'next';

/**
 * En producción Caddy envía /api/* a NestJS. En desarrollo Next reenvía /api/* a la API local
 * para que front y API compartan origen (y la cookie de refresh funcione igual que en prod).
 */
const apiProxyTarget = process.env.API_PROXY_TARGET ?? 'http://localhost:4000';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async rewrites() {
    return [{ source: '/api/:path*', destination: `${apiProxyTarget}/api/:path*` }];
  },
};

export default nextConfig;
