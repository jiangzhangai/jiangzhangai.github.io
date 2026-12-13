import { defineConfig } from "astro/config";
import react from "@astrojs/react";

export default defineConfig({
  site: "https://www.jiangzhang.ca",
  integrations: [react()],
  output: "static",
});
