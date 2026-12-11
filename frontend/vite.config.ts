import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// The build goes straight into the folder FastAPI serves, so the
// backend and the Vercel deploy stay as they are.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: "/static/",
  build: {
    outDir: "../gst_credit_finder/static",
    emptyOutDir: true,
  },
  server: {
    port: 5173,
    proxy: {
      "/api": "http://127.0.0.1:8080",
      "/privacy": "http://127.0.0.1:8080",
      "/terms": "http://127.0.0.1:8080",
    },
  },
});
