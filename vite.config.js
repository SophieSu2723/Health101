import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The front end lives in web/ and builds to dist/, which the Node server serves.
// base "./" keeps every asset URL relative, so the app works under any host name or path.
export default defineConfig({
  root: "web",
  base: "./",
  plugins: [react()],
  build: { outDir: "../dist", emptyOutDir: true, target: "es2020" },
  server: {
    host: "127.0.0.1",
    port: 5173,
    allowedHosts: [".ts.net"],
    proxy: { "/api": "http://127.0.0.1:5180" },
  },
});
