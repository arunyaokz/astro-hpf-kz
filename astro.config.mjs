// @ts-check
import { defineConfig } from "astro/config";
import { randomUUID } from "node:crypto";
import mdx from "@astrojs/mdx";

import cloudflare from "@astrojs/cloudflare";
import react from "@astrojs/react";
import emdash from "emdash/astro";
import { d1, r2 } from "@emdash-cms/cloudflare";
import chineseUI from "./src/cms/chinese-ui.mjs";

// https://astro.build/config
export default defineConfig({
  site: "https://hpf.kz",
  output: "server",
  vite: {
    plugins: [chineseUI()],
    define: { "import.meta.env.HPF_PAGE_CACHE_BUILD": JSON.stringify(randomUUID()) },
    build: {
      assetsInlineLimit(filePath) {
        // The homepage owns this stylesheet. Keep shared styles and all other
        // assets on Vite's normal policy so other pages can reuse their cache.
        if (/^_astro\/HomePage\.[\w-]+\.css$/.test(filePath)) return true;
        return undefined;
      },
    },
  },
  // Kazakh is available for linked CMS content and public news pages.
  i18n: { defaultLocale: "en", locales: ["en", "zh", "ru", "kk"] },
  integrations: [mdx(), react(), emdash({
    database: d1({ binding: "DB" }),
    storage: r2({ binding: "MEDIA" }),
    plugins: [{ id: "hpf-corporate-pages", version: "1.0.0", entrypoint: new URL("./src/cms/page-policy.mjs", import.meta.url).pathname }],
    fonts: false,
    // Signed-in editors get EmDash's page toolbar to edit news in place.
    toolbar: "server",
    admin: {
      siteName: "华鹏飞 · 官网管理",
      logo: "/brand/hpf-mark.svg",
      favicon: "/favicon.svg",
      locales: ["zh-CN"],
    },
    middleware: { outer: new URL("./src/cms-gate.ts", import.meta.url) },
  })],
  adapter: cloudflare({
    configPath: "./.wrangler-build.json",
    imageService: "passthrough",
    inspectorPort: false,
  }),
});
