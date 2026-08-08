import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, __dirname, "");
  const proxyTarget = env.VITE_PROXY_TARGET || "http://localhost:3000";
  const tunnelHost = env.VITE_TUNNEL_HOST;

  return {
    plugins: [react()],
    server: {
      host: "127.0.0.1",
      port: 5173,
      allowedHosts: tunnelHost ? [tunnelHost] : undefined,
      hmr: tunnelHost
        ? { host: tunnelHost, protocol: "wss", clientPort: 443 }
        : undefined,
      proxy: {
        "/api": {
          target: proxyTarget,
          changeOrigin: true,
          secure: false,
          rewrite: (path) => path.replace(/^\/api/, ""),
        },
        "/socket.io": {
          target: proxyTarget,
          ws: true,
          changeOrigin: true,
        },
      },
    },
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
  };
});
