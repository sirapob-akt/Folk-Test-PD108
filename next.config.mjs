/** @type {import('next').NextConfig} */
const nextConfig = {
  // ให้ไฟล์แม่แบบ Excel ติดไปกับ server ตอน deploy
  outputFileTracingIncludes: {
    "/api/checklists/[id]/export": ["./templates/**"],
  },
  serverExternalPackages: ["exceljs"],
};

export default nextConfig;
