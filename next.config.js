/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ["pg", "pdfkit"],
  allowedDevOrigins: ["*.vercel.run"],
};

module.exports = nextConfig;
