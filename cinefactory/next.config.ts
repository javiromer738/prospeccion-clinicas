import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Panel interno 100 % dinámico (sesiones y datos en tiempo real): no usamos Cache Components.
  cacheComponents: false,
  serverExternalPackages: ["pdfkit"],
  poweredByHeader: false,
  // Hostinger bloquea las conexiones locales por TCP durante la compilación: ejecutar los loaders en hilos.
  experimental: { turbopackPluginRuntimeStrategy: "workerThreads" },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    // Archivo de verificación de IndexNow en la raíz: /<clave>.txt
    return [{ source: "/:key([a-zA-Z0-9-]{8,128}).txt", destination: "/api/indexnow/:key" }];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
