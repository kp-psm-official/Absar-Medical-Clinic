/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "api.qrserver.com" },
      // Backblaze B2 photo storage: friendly file URL host
      // (f005.backblazeb2.com) and S3 endpoint hosts
      // (s3.<region>.backblazeb2.com).
      { protocol: "https", hostname: "*.backblazeb2.com" },
      { protocol: "https", hostname: "s3.*.backblazeb2.com" },
    ],
  },
};
export default nextConfig;
