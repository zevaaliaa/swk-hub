/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      // Izinkan gambar dari Supabase Storage
      { protocol: "https", hostname: "**.supabase.co" }
    ]
  }
};
export default nextConfig;
