import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Versión de esta publicación: la app la compara con version.json para recargarse sola
// cuando se publica una nueva (así los cambios llegan sin cerrar la app a mano).
const VERSION = process.env.GITHUB_SHA || String(Date.now());

// base relativa: funciona en miwue11.github.io/Mister/ y en cualquier otra ruta.
export default defineConfig({
  plugins: [react(), {
    name: "version-json",
    generateBundle() { this.emitFile({ type: "asset", fileName: "version.json", source: JSON.stringify({ v: VERSION }) }); }
  }],
  define: { __VERSION__: JSON.stringify(VERSION) },
  base: "./",
  build: { outDir: "dist", emptyOutDir: true }
});
