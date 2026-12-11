import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // "pg" é um módulo Node puro (com requires dinâmicos): deve ficar externo ao bundle.
  serverExternalPackages: ["pg"],
};

export default nextConfig;
