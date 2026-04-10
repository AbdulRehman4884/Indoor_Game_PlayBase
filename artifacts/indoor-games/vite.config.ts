import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";
import runtimeErrorOverlay from "@replit/vite-plugin-runtime-error-modal";

const rootDir = path.resolve(import.meta.dirname);

export default defineConfig(async ({ mode }) => {
  const fileEnv = loadEnv(mode, rootDir, "");
  const rawPort = fileEnv.PORT ?? process.env.PORT ?? "23476";
  const port = Number(rawPort);
  if (Number.isNaN(port) || port <= 0) {
    throw new Error(`Invalid PORT value: "${rawPort}"`);
  }

  const basePath = fileEnv.BASE_PATH ?? process.env.BASE_PATH ?? "/";
  const rawApiPort =
    fileEnv.API_PORT ??
    fileEnv.API_SERVER_PORT ??
    process.env.API_PORT ??
    process.env.API_SERVER_PORT ??
    "8080";
  const apiPort = Number(rawApiPort);
  if (Number.isNaN(apiPort) || apiPort <= 0) {
    throw new Error(`Invalid API_PORT value: "${rawApiPort}"`);
  }

  const isReplit = process.env.REPL_ID !== undefined;
  const replitPlugins =
    mode !== "production" && isReplit
      ? [
          (await import("@replit/vite-plugin-cartographer")).cartographer({
            root: path.resolve(rootDir, ".."),
          }),
          (await import("@replit/vite-plugin-dev-banner")).devBanner(),
        ]
      : [];

  return {
    base: basePath,
    plugins: [
      react(),
      tailwindcss(),
      ...(isReplit ? [runtimeErrorOverlay()] : []),
      ...replitPlugins,
    ],
    resolve: {
      alias: {
        "@": path.resolve(rootDir, "src"),
        "@assets": path.resolve(rootDir, "..", "..", "attached_assets"),
      },
      dedupe: ["react", "react-dom"],
    },
    root: rootDir,
    build: {
      outDir: path.resolve(rootDir, "dist/public"),
      emptyOutDir: true,
    },
    server: {
      port,
      strictPort: true,
      host: "0.0.0.0",
      allowedHosts: true,
      proxy: {
        "/api": {
          target: `http://127.0.0.1:${apiPort}`,
          changeOrigin: true,
        },
      },
      fs: {
        strict: true,
        deny: ["**/.git/**"],
      },
    },
    preview: {
      port,
      strictPort: true,
      host: "0.0.0.0",
      allowedHosts: true,
    },
  };
});
