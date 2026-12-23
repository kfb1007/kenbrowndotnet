// Worker entry. Wraps the Astro handler so that everything under /trips/oregon-2027/
// (the page, scripts, map data, photos) is only served to a signed-in person.
// The Clement Street card (/clement-street/) needs an access code; see utils/clement.ts.
// Everything else goes straight to Astro, unchanged.
import { handle } from "@astrojs/cloudflare/handler";
import { getUser, type AuthEnv } from "./utils/trip-auth";
import { signinPage } from "./utils/trip-pages";
import { clement, CLEMENT } from "./utils/clement";

const GATED = /^\/trips\/oregon-2027(\/|$)/;

export default {
	async fetch(request: Request, env: Env, ctx: ExecutionContext) {
		const url = new URL(request.url);
		if (CLEMENT.test(url.pathname)) return clement(request, env, ctx);
		if (GATED.test(url.pathname)) {
			const user = await getUser(env as unknown as AuthEnv, request);
			if (!user) {
				const isPage = request.method === "GET" && /^\/trips\/oregon-2027(\/(index\.html)?)?$/.test(url.pathname);
				if (isPage) return signinPage();
				return new Response("Sign in required.", { status: 401, headers: { "cache-control": "no-store", "x-robots-tag": "noindex" } });
			}
			if (url.pathname === "/trips/oregon-2027") return Response.redirect(url.origin + "/trips/oregon-2027/", 301);
			const r = await handle(request, env, ctx);
			const h = new Headers(r.headers);
			h.set("cache-control", "private, no-store");
			h.set("x-robots-tag", "noindex");
			return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h });
		}
		return handle(request, env, ctx);
	},
} satisfies ExportedHandler<Env>;
