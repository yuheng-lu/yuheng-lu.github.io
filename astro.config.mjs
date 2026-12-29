import { defineConfig, fontProviders } from "astro/config";
import sitemap from "@astrojs/sitemap";

export default defineConfig({
  site: "https://yuheng-lu.github.io",
  integrations: [sitemap()],
  // Kept in the repo, so a build never depends on a font service being up.
  fonts: [
    {
      provider: fontProviders.local(),
      name: "JetBrains Mono",
      cssVariable: "--font-mono",
      options: {
        variants: [
          { weight: "100 800", style: "normal", src: ["./src/assets/fonts/jetbrains-mono-latin.woff2"] },
          { weight: "100 800", style: "italic", src: ["./src/assets/fonts/jetbrains-mono-latin-italic.woff2"] },
        ],
      },
      fallbacks: ["ui-monospace", "Menlo", "monospace"],
    },
  ],
  vite: {
    build: {
      // Keep the vendor prefixes that browsers from the last few years still need.
      cssTarget: ["chrome111", "edge111", "firefox114", "safari16.4", "ios16.4"],
    },
  },
});
