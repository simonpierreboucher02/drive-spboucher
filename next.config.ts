import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  experimental: {
    serverActions: {
      bodySizeLimit: "100mb",
    },
  },
  serverExternalPackages: ["bcryptjs", "mammoth", "xlsx", "@huggingface/transformers", "onnxruntime-node"],
  webpack: (config, { isServer }) => {
    if (!isServer) {
      // Prevent client-side bundling of server-only packages
      config.resolve.alias = {
        ...config.resolve.alias,
        "onnxruntime-node": false,
        "@huggingface/transformers": false,
      };
      // Prevent bundling the pdf worker (loaded from public/)
      config.resolve.alias["pdfjs-dist/build/pdf.worker.min.mjs"] = false;
      config.resolve.alias["pdfjs-dist/build/pdf.worker.mjs"] = false;
    }
    return config;
  },
};

export default nextConfig;
