import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://alechoey.dev",
  output: "static",
  compressHTML: true,
  build: {
    assets: "_assets",
  },
});
