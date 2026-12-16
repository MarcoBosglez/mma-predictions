/** @type {import('next').NextConfig} */
const nextConfig = {
  // The old address of the About page.
  redirects: async () => [{ source: "/how-it-works", destination: "/about", permanent: true }],
};

export default nextConfig;
