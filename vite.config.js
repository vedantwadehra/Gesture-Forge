import { defineConfig } from "vite";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  base: "./",
  build: {
    rollupOptions: {
      input: {
        landing: resolve(rootDir, "index.html"),
        app: resolve(rootDir, "app.html"),
      },
    },
  },
});
