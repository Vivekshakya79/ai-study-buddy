import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /**
   * The Gemini SDK is a Node.js package; keep it out of the server bundle so
   * it loads via native require (only used inside the Gemini adapter).
   */
  serverExternalPackages: ["@google/genai"],
};

export default nextConfig;
