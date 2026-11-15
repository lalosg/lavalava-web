/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 31536000, // 1 year — images are content-hashed
    // Instagram serves media from signed CDN URLs that EXPIRE. Next caches the
    // optimized output, so a cell keeps rendering after the source link dies;
    // what must not happen is holding a raw URL past the feed's revalidate.
    remotePatterns: [
      { protocol: 'https', hostname: '**.cdninstagram.com' },
      { protocol: 'https', hostname: '**.fbcdn.net' },
    ],
  },
}

export default nextConfig;
