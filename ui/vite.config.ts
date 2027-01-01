import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const tracker = "http://127.0.0.1:5717";

export default defineConfig({
  plugins: [react()],
  build: { cssTarget: "chrome123", assetsInlineLimit: 0 },
  server: {
    proxy: { "/api": { target: tracker, changeOrigin: true, headers: { origin: tracker } } },
  },
  test: {
    env: { TZ: "America/Bogota" },
    projects: [
      {
        extends: true,
        test: { name: "logic", include: ["{src,extension}/**/*.test.ts"], environment: "node" },
      },
      {
        extends: true,
        test: { name: "page", include: ["src/**/*.test.tsx"], environment: "happy-dom" },
      },
    ],
  },
});
