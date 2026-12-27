import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";

// režim "pages" = verzia pre GitHub Pages: relatívne cesty a adresy s #
export default defineConfig(({ mode }) => ({
  base: mode !== "production" && mode !== "development" ? "./" : "/",
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  build: { chunkSizeWarningLimit: 800 },
}));
