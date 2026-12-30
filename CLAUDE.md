# CLAUDE.md

Guidance for Claude Code when working in this repository.

## Project Overview

Ken Brown's personal site, kenbrown.net: a home page plus personal content
(trips are moving here from kenbrownsecurity.com). Astro 7 with
`@astrojs/cloudflare` 14, fully prerendered (one exception: the trip discussion API, below) and
deployed to Cloudflare Workers as static assets. Config is in `wrangler.json` and `astro.config.mjs`.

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

`public/.assetsignore` must not list `_headers` or `_redirects`. `public/_redirects`
forwards pages that moved to a new address.

## Load-bearing settings in `astro.config.mjs`

- `session: false`: otherwise the adapter adds a `SESSION` KV binding.
- `imageService: "compile"`: avoids the Images binding.
- `prerenderEnvironment: "node"`: prerendering can use `node:fs`.
- `compressHTML: true`: Astro 7's default strips whitespace between elements.

## Images

Photos in `public/images/` must have GPS and camera metadata stripped before
they are committed.

## Content

Collections are in `src/content.config.ts` (same base schema as
kenbrownsecurity.com, so posts move between the repos unchanged). The filename
is the URL slug and is permanent once published.

- `trips`: `src/content/trips/<slug>.md` at `/trips/<slug>/`. The home page
  shows the three newest.
- `references`: `src/content/references/<slug>.md` at `/references/<slug>/`, listed on `/references/`, shown as "Other Stuff" (in the header nav)
  (Flourishing Flashcards and Back Stretching Routines for Hiking; `linkLabel` sets the text of the large button at the end of each post). Their apps are
  static HTML in `public/flashcards/flourishing/` and `public/stretch/` (moved
  from stretch.kenbrown.net in Dec 2026; its service worker is scoped to
  `/stretch/`, so bump `CACHE` in `public/stretch/sw.js` when you change a file).
  `referenceUrl` is optional: leave it out when the post is the whole piece, as in
  `who-pays-for-local-projects.mdx`, whose calculators are Astro components in
  `src/components/local-projects/`. Its price chart reads `fed-prices.json` (monthly FRED
  data; series ids are in `price-data.ts`). Don't swap in S&P 500 or Case-Shiller
  data: S&P forbids republishing it.

Write Markdown unescaped. Authoring is through Ken's Claude skills and
Obsidian; there is no CMS.

## Trip maps in posts

A fenced block turns into an animated route replay on real map tiles
(`src/components/trip/remark-trip-blocks.ts`, registered in `astro.config.mjs`;
`TripRuntime.astro` in the post layout loads Leaflet only on pages with one):

````markdown
```trip
data: /trips/at-north-trail-loop/trip.json
map: topo
caption: Fig. 1 — Appalachian Trail to North Trail Loop, Oct 29
alt: A 5.6-mile loop from the Lehigh River bridge up the ridge and back.
```
````

- `data:` and `alt:` are required; `map:` (`topo` or `streets`) and `caption:`
  are optional. `data:` must be `/trips/<slug>/trip.json` and exist under
  `public/`, or the build fails with the file and line.
- `public/trips/<slug>/` holds `trip.json` and `media/`, written by the
  trip-map skill with GPS and capture metadata stripped.
- Tiles come from OpenTopoMap and OpenStreetMap; `img-src https:` in
  `_headers` allows them.
- The site has no ClientRouter, so `trip-runtime.ts` initialises on load as
  well as on `astro:page-load`.

## Motion (Anime.js)

`animejs` is pinned to an exact version. Import it only through `src/utils/motion.ts`, which
re-exports the few parts in use so the shared script stays small. It is used in three places:

- `src/components/trip/trip-profile.ts`: elevation profile under a ```` ```trip ```` map, for
  `kind: "track"` data only. The walk itself is still `trip-runtime.ts`.
- `TripCard.astro` with `trip/card-trails.ts`: draws the route over the card photo. The outline is
  built from `public/trips/<slug>/trip.json`, so the post's slug must match that folder. The
  library loads when the first card draws, not with the page.
- `src/components/stretch/timer-ring.ts`: the timer ring and breathing guide on `/stretch/`.

Anime.js does not honour reduced motion by itself: check `calm()` before animating.

## Obsidian links (`/open/`)

`public/open/` is a small static page that opens a note in the Obsidian app, for
emails, where `obsidian://` links get stripped:
`https://kenbrown.net/open/#vault=<vault>&file=<path, percent-encoded>`. The note
is named after the `#`, so it never reaches the server; don't add analytics to
this page. `open.js` can only build `obsidian://open`. Ken's Morning Brief email
links here, so keep the address and format.

## Morning Brief email (`/api/brief`)

`src/pages/api/brief.ts` sends Ken's Morning Brief through Resend with its links unchanged.
It answers 404 until the `BRIEF_MAIL` Worker secret exists (JSON with `key`, `to` and
`replyTo`), and needs `RESEND_API_KEY`. It sends as `Morning Brief <brief@kenbrown.net>`. The recipient comes only from the
secret; never take it from the request, and never commit an address or the key.

## Clement Street card (access codes)

`/clement-street/` is a private Christmas card, served only to someone with an access
code. `src/worker.ts` sends every request under it to `src/utils/clement.ts`, which checks
the code (typed, or in a `?code=` link, then kept in a cookie) on every request, music
included. Ken makes and switches off codes at `/clement-street/codes`, using the
organizer sign-in below. D1 tables are in migration `0005`; only hashes of codes are stored.

This repo is public, so the card is committed **only encrypted**
(`public/clement-street/*.bin`, from `tools/clement/encrypt.mjs`). The key is the
`file_key` row of `clement_settings` in D1. Never commit the key, a code, the photographs
or the unencrypted card. The page is linked only from `/invite-only/`, with no
family details; keep it out of the sitemap until Ken says it can be public.

## Oregon trip page with discussion and voting

`public/trips/oregon-2027/` is a standalone static page (map, calendar, open
questions, discussion), not an Astro page, so it must follow the CSP: no inline
code, Leaflet is vendored in `vendor/`, and `app.js` applies `data-st`
attributes through the CSSOM instead of `style=""`. User text is only ever set
with `textContent`.

**The whole page is private.** `wrangler.json` points `main` at `src/worker.ts`,
which wraps the Astro handler: any request under `/trips/oregon-2027/` without a
valid session gets the sign-in screen (`src/utils/trip-pages.ts`, no scripts; a
plain form post to `/api/trip-signin`) or a 401 for files, so the page, scripts,
map data and photos are never served to signed-out visitors. `assets.run_worker_first`
(`/api/*`, `/trips/oregon-2027`, `/trips/oregon-2027/*`) makes the Worker see those
requests before the static assets. Keep new files for this page inside
`public/trips/oregon-2027/` so they are covered.

It talks to `src/pages/api/trip.ts`, the one non-prerendered data route (plus
`trip-login.ts`, `trip-signin.ts` and `trip-unsubscribe.ts`); every call needs a
signed-in session, reading included. It uses the D1 binding `DB` (database
`kenbrown-trips`, schema and the Friday seed in `migrations/`). The organizer
(decide questions, delete, invite) is a signed-in person who is an admin in the
watch app, checked on every request; there is no passcode and no
`TRIP_PASSCODE`/`TRIP_ADMIN` secret any more. For local work run
`npx wrangler d1 migrations apply kenbrown-trips --local` once, and create a
`users` table in the local `watch` database to test sign-in. Preview versions
share the production database.

### Narration (optional audio that drives the map)

`public/trips/oregon-2027/narration.js` adds a "Narration: off" button, hidden until
`narration/narration.json` and `narration/trip.mp3` exist next to the page (so the
files are covered by the sign-in gate). One audio track's clock drives the map: each
stop's start time is in `narration.json` (`starts`, one per stop), and Back/Next/dots
seek the audio. Off by default. The build tools are in `tools/narration/`, outside
`public/`:

- `node tools/narration/make-script.mjs` drafts `script.json` from `stops.js`; edit it by hand.
- `ELEVENLABS_API_KEY=... ELEVENLABS_VOICE_ID=... node tools/narration/build-audio.mjs` (or
  `OPENAI_API_KEY=...` alone for OpenAI; `--list-voices` shows your ElevenLabs voice ids) makes the clips (cached per
  stop), joins them with ffmpeg, and writes `trip.mp3` and `narration.json`. The key is
  read from the shell only and is never stored. `--mock` makes silent placeholders.
- Re-run the build after changing stop text or the number of stops; `starts` must have
  one entry per stop or the button stays hidden.

### Sign-in (invite-only, by email link)

Nothing is public. A person asks for a one-time sign-in link on the sign-in screen, opens it (`/api/trip-login`: GET shows a button, POST spends
the link and sets the `trip27_s` session cookie, 90 days), and then posts as that
account. Logic is in `src/utils/trip-auth.ts`; tables are `trip_invites`,
`trip_users`, `trip_login_tokens`, `trip_sessions` (migration `0004`; only hashes
of links and session ids are stored). An address may sign in if the organizer
invited it (organizer tools on the page) or if it is an admin in the watch app's
`users` table. The second binding `WATCH_DB` (database `watch`, the watch.kenbrown.xyz
app) is **read-only: only ever SELECT from it**; it supplies display names and
the admin check, and the code falls back to the invite list if it is unreachable.
Sign-in links are emailed through Resend, so sign-in needs the two mail secrets below.

The organizer panel ("Manage invitations") has a picker of people already in the
database (`trip_users` plus watch `users`, read with SELECT only, minus anyone already
invited) and a "Not listed" choice that shows the email and name fields. Either way
`invite_add` adds the address to `trip_invites` and, when mail is on, sends an invitation
email (`sendInvite`) that points to the sign-in screen; it carries no sign-in link.

### Optional email notifications

Every account has an email (the one it signed in with). Notifications use the D1 table
`subscribers` (migration `0003`; rows are created when an account first signs in), never returned by the API (the caller only
gets a masked copy of their own), and removed by "Stop emails" or the
one-click link in every message (`src/pages/api/trip-unsubscribe.ts`: GET shows
a button, POST deletes). Mail goes through Resend from
`src/utils/trip-mail.ts` on two triggers: a reply to your comment, and a
question added or decided. It is dormant, with no field shown, until two Worker
secrets exist: `RESEND_API_KEY` (send-only) and `MAIL_FROM` (an address on a
domain verified in Resend, e.g. `Oregon trip <trip@kenbrown.net>`). `MAIL_API`
is a test-only override of the Resend base URL; leave it unset in production.
