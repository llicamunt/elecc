import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
// dev: npm run dev (proxy a la API en 127.0.0.1:8000). build: genera dist/ que sirve FastAPI.
export default defineConfig({
  plugins: [react()],
  build: { outDir: "dist", sourcemap: false },
  server: { proxy: { "/api": "http://127.0.0.1:8000" } },
});
