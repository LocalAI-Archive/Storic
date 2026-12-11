import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Read VITE_* vars from the repo root .env so mobile and desktop share one config.
export default defineConfig({
  envDir: "..",
  plugins: [react(), tailwindcss()],
});
