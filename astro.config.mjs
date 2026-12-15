// @ts-check
import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";

import cloudflare from "@astrojs/cloudflare";
import tailwindcss from "@tailwindcss/vite";

// https://astro.build/config
export default defineConfig({
	site: "https://kenbrown.net",
	integrations: [mdx(), sitemap()],
	// No Astro sessions here. Without this, @astrojs/cloudflare v13+ adds a
	// SESSION KV binding that Wrangler would try to provision on every deploy.
	session: false,
	// Astro 7's default ('jsx') drops whitespace between elements on separate
	// lines, which can join inline links and text. Keep the v5/v6 behaviour.
	compressHTML: true,
	// Always emit CSS as files: the default ("auto") inlines small stylesheets
	// as <style> blocks, which the CSP's style-src (no 'unsafe-inline') blocks.
	build: {
		inlineStylesheets: "never",
	},
	// imageService 'compile' avoids the Images binding the v13+ default adds;
	// prerenderEnvironment 'node' keeps prerendering in Node (as before v13),
	// which later trip-map code needs for node:fs.
	adapter: cloudflare({
		imageService: "compile",
		prerenderEnvironment: "node",
	}),
	vite: {
		plugins: [tailwindcss()],
		build: {
			// Astro inlines any bundled <script> under 4 KB into the page, and the
			// CSP (script-src without 'unsafe-inline') blocks inline scripts.
			// Never inline JS; other assets keep Vite's default (undefined).
			assetsInlineLimit: (filePath) => (/\.[cm]?js$/.test(filePath) ? false : undefined),
		},
	},
});
