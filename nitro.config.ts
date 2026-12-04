import { defineConfig } from "nitro/config";

// Precompress static build assets. SSR response compression belongs to IIS.
export default defineConfig({
  compressPublicAssets: { brotli: true, gzip: true },
  routeRules: {
    "/assets/**": { headers: { "cache-control": "public, max-age=31536000, immutable", "x-content-type-options": "nosniff" } },
    "/marketing-assets/**": { headers: { "cache-control": "public, max-age=3600", "x-content-type-options": "nosniff" } },
    "/images/**": { headers: { "cache-control": "public, max-age=3600", "x-content-type-options": "nosniff" } },
  },
});
