/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com" },
      { protocol: "http", hostname: "localhost" },
    ],
  },
  async rewrites() {
    return [
      { source: "/operator", destination: "/facility" },
      { source: "/operator/:path*", destination: "/facility/:path*" },
    ];
  },
};

export default nextConfig;
