/** @type {import('next').NextConfig} */
const nextConfig = {
  /* ── Standalone output for Docker ────────────────────────── */
  output: "standalone",

  /* ── React strict mode ───────────────────────────────────── */
  reactStrictMode: true,

  /* ── Image optimisation ──────────────────────────────────── */
  images: {
    remotePatterns: [
      {
        protocol: "http",
        hostname: "localhost",
        port: "4000",
        pathname: "/uploads/**",
      },
      {
        protocol: "https",
        hostname: "**.dadcommunity.com",
        pathname: "/uploads/**",
      },
    ],
  },

  /* ── API proxy rewrites to backend on port 4000 ──────────── */
  async rewrites() {
    // Server-side proxy target: use NEXT_INTERNAL_BACKEND_URL (Docker DNS)
    // to avoid ECONNREFUSED when "localhost" resolves to the frontend container.
    const backendUrl =
      process.env.NEXT_INTERNAL_BACKEND_URL || "http://localhost:4000";

    return [
      // REST API routes
      {
        source: "/api/:path*",
        destination: `${backendUrl}/api/:path*`,
      },
      // Socket.IO handshake & transport
      {
        source: "/socket.io/:path*",
        destination: `${backendUrl}/socket.io/:path*`,
      },
      // Uploaded file serving
      {
        source: "/uploads/:path*",
        destination: `${backendUrl}/uploads/:path*`,
      },
    ];
  },

  /* ── Security headers ────────────────────────────────────── */
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(self)",
          },
        ],
      },
    ];
  },

  /* ── Experimental features ───────────────────────────────── */
  experimental: {
    serverActions: {
      bodySizeLimit: "2mb",
    },
  },

  /* ── Webpack customisation ───────────────────────────────── */
  webpack: (config, { isServer }) => {
    // Fix for socket.io-client on server side
    if (isServer) {
      config.externals.push({
        "socket.io-client": "socket.io-client",
      });
    }
    return config;
  },
};

module.exports = nextConfig;
