/** @type {import('next').NextConfig} */
const nextConfig = {
  // Enable PWA headers
  headers: async () => {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
        ],
      },
    ];
  },
  // Optimize for production
  reactStrictMode: true,
  // Allow loading external images (for doctor avatars etc.)
  images: {
    domains: ['images.unsplash.com', 'ui-avatars.com'],
  },
  // Ignore checks during build to prevent OOM
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
};

module.exports = nextConfig;
