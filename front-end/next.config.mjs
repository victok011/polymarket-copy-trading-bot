/** @type {import('next').NextConfig} */
const backendUrl = process.env.BACKEND_URL || "http://localhost:5000";

const nextConfig = {
  eslint: {
    // Warning: This allows production builds to successfully complete even if
    // your project has ESLint errors.
    ignoreDuringBuilds: true,
  },
  async rewrites() {
    // Same-origin proxy to the Express API so the browser never needs a
    // second public host.
    return [
      {
        source: "/api/copy-trade/:path*",
        destination: `${backendUrl}/copytrade/:path*`,
      },
    ];
  },
};

export default nextConfig;
