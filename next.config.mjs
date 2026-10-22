/** @type {import('next').NextConfig} */
const nextConfig = {
  allowedDevOrigins: ["escapade-outsmart-unhook.ngrok-free.dev"],
  cacheComponents: true,
  partialPrefetching: false,
  // This folder is the project root (ignores a stray package-lock.json one level up)
  turbopack: {
    root: import.meta.dirname,
  },
  images: {
    // Serve AVIF where supported, WebP otherwise
    formats: ["image/avif", "image/webp"],
    qualities: [75],
    remotePatterns: [
      { protocol: "https", hostname: "images.pexels.com" },
      { protocol: "https", hostname: "res.cloudinary.com" },
    ],
  },
};

export default nextConfig;
