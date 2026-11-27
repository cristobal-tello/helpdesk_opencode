import path from "path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    host: true,
    port: 5174,
    strictPort: true,
    // Vite 6 blocks requests whose Host header is not allowed. E2E tests reach
    // the dev server as `http://client:5174` inside the Compose network.
    allowedHosts: ["client", "localhost", "127.0.0.1"],
    proxy: {
      "/api": process.env.VITE_PROXY_TARGET ?? "http://localhost:3002",
    },
  },
});
