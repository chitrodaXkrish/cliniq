/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ["pg", "pdfkit"],
  outputFileTracingIncludes: {
    "/*": ["./src/db/migrations/*.sql"],
  },
  allowedDevOrigins: ["*.vercel.run"],
};

module.exports = nextConfig;
