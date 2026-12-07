/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname:
          process.env.NEXT_PUBLIC_CLOUDFRONT_HOST || "dc706kweo6g1.cloudfront.net",
      },
    ],
  },
  reactCompiler: true,
};

export default nextConfig;
