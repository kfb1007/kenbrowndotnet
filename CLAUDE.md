# CLAUDE.md

Guidance for Claude Code when working in this repository.

## Project Overview

Ken Brown's personal site, kenbrown.net: a home page plus personal content
(trips are moving here from kenbrownsecurity.com). Astro 7 with
`@astrojs/cloudflare` 14, fully prerendered and deployed to Cloudflare Workers
as static assets. Config is in `wrangler.json` and `astro.config.mjs`.

**Design:** the same Editorial-Technical system as kenbrownsecurity.com
(`kfb1007/ken-blog-astro`): warm paper `#f7f4ee`, ink `#1c1917`, oxblood
`#8a3324`; Source Serif 4, Source Sans 3 and Source Code Pro, self-hosted from
`public/fonts/`. Theme tokens are in `src/styles/tailwind.css` (Tailwind v4 via
`@tailwindcss/vite`; do not use the deprecated `@astrojs/tailwind`).

## Commands

```bash
npm run dev       # dev server (does NOT apply public/_headers)
npm run build     # build to dist/client (static assets)
npm run preview   # build + wrangler dev: use this to check headers
npm run check     # build + tsc + wrangler deploy --dry-run
```

## Deploys

Cloudflare **Workers Builds** is connected to this repo: merging to `main`
deploys production; other branches get a preview version. GitHub Actions
(`.github/workflows/check.yml`) only builds and runs the guards on PRs.

## Security headers and CSP

`public/_headers` sets CSP, HSTS and the other headers. `script-src` and
`style-src` have no `'unsafe-inline'`, so:

- No `is:inline` / `define:vars` scripts, `on*=` handlers, `<style>` in page
  output or `style=""` attributes. Component `<style>` blocks are fine: CSS
  ships as files (`build.inlineStylesheets: "never"`), and
  `vite.build.assetsInlineLimit` stops small JS being inlined.
- CI fails if a built page has inline code
  (`.github/scripts/check-inline.mjs dist/client`).

HSTS is one year with `includeSubDomains`, no `preload`, matching
kenbrownsecurity.com. The zone's own HSTS setting replaces the `_headers` value
when enabled, so keep the two identical.

`public/.assetsignore` must not list `_headers` or `_redirects`.

## Load-bearing settings in `astro.config.mjs`

- `session: false`: otherwise the adapter adds a `SESSION` KV binding.
- `imageService: "compile"`: avoids the Images binding.
- `prerenderEnvironment: "node"`: prerendering can use `node:fs`.
- `compressHTML: true`: Astro 7's default strips whitespace between elements.

## Images

Photos in `public/images/` must have GPS and camera metadata stripped before
they are committed.
