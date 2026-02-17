/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return [
      {
        // Proxy SSE stream to mock API — avoids response buffering
        // that occurs when using the route.ts fetch()-based proxy
        source: '/api/stream',
        destination: 'http://localhost:3001/api/stream',
      },
    ];
  },
};

module.exports = nextConfig;
