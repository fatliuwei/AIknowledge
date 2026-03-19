/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    domains: [],
  },
  // 启用 SWC 编译以获得更快的构建速度
  swcMinify: true,
}

module.exports = nextConfig
