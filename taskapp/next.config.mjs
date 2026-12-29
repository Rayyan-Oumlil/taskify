/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    return ["/dashboard", "/receipts"].map((source) => ({ source, destination: "/tasks", permanent: false }))
  },
}

export default nextConfig
