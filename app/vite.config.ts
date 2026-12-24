import { readFileSync } from "node:fs";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

// Convex turns `import x from "./x.wasm"` into a WebAssembly.Module. Do the same
// here so the browser race loads the exact files Convex runs.
const wasmModules = (): Plugin => ({
  name: "wasm-modules",
  enforce: "pre",
  load(id) {
    if (!id.endsWith(".wasm")) return;
    const b64 = readFileSync(id).toString("base64");
    // A browser that can't read one module still races the rest.
    return `let mod; try { mod = new WebAssembly.Module(Uint8Array.from(atob("${b64}"), (c) => c.charCodeAt(0))); } catch {} export default mod;`;
  },
});

// Share pictures need a full address. The deploy tool sets VITE_CONVEX_URL for each
// deployment; VITE_CONVEX_SITE_URL can still be the dev one from .env.local.
const LIVE = "https://tremendous-rook-16.convex.site";
const siteUrl = (): Plugin => {
  let site = "";
  return {
    name: "site-url",
    configResolved(c) { site = String(c.env.VITE_CONVEX_URL ?? "").replace(/\.cloud\/?$/, ".site"); },
    transformIndexHtml: {
      order: "pre",
      handler: (html) => ({
        html: html.replaceAll("%SITE_URL%", site),
        // The test site is a copy, so keep it out of search.
        tags: site === LIVE ? [] : [{ tag: "meta", attrs: { name: "robots", content: "noindex" }, injectTo: "head" }],
      }),
    },
  };
};

export default defineConfig({
  plugins: [siteUrl(), wasmModules(), react()],
  // Keep light-dark() as written, so the theme switch can set color-scheme.
  build: { target: "esnext", cssTarget: "esnext" },
  worker: { format: "es", plugins: () => [wasmModules()] },
});
