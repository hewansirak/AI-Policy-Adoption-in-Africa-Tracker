import path from "node:path";
import type { NextConfig } from "next";

// While developing, the NestJS API runs on its own port. On Vercel, vercel.json sends /api to it.
const API = process.env.API_URL;

const config: NextConfig = {
  agentRules: false,
  turbopack: { root: path.join(import.meta.dirname, "..") },
  rewrites: async () => (API ? [{ source: "/api/:path*", destination: `${API}/api/:path*` }] : []),
};

export default config;
