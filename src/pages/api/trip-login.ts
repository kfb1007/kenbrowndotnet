// Sign-in link landing page for the Oregon trip page. GET only shows a button (mail
// scanners open links); the POST spends the one-time link, opens a session and goes to the page.
import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { redeem, sessionCookie, SESSION_MS, type AuthEnv } from "../../utils/trip-auth";

export const prerender = false;

const HEAD = {
	"content-type": "text/html; charset=utf-8",
	"cache-control": "no-store",
	"x-content-type-options": "nosniff",
	"content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'",
	"referrer-policy": "no-referrer",
};
const wrap = (body: string, status = 200) =>
	new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Oregon trip sign-in</title><style>body{font:18px/1.5 system-ui,sans-serif;max-width:32rem;margin:12vh auto;padding:0 16px;color:#1c1917;background:#f7f4ee}button{font:inherit;font-weight:600;padding:12px 18px;border-radius:10px;border:0;background:#ff7a3d;color:#1a0d05;cursor:pointer}a{color:#8a3324}</style>${body}`, { status, headers: HEAD });
const tok = (u: URL) => (u.searchParams.get("t") ?? "").replace(/[^a-f0-9]/g, "").slice(0, 80);

export const GET: APIRoute = async ({ request }) => {
	const t = tok(new URL(request.url));
	if (!t) return wrap('<h1>Link not valid</h1><p>This sign-in link is incomplete. <a href="/trips/oregon-2027/">Back to the trip page</a> to ask for a new one.</p>', 400);
	return wrap(`<h1>Sign in to the Oregon trip page</h1><form method="post" action="/api/trip-login?t=${t}"><button type="submit">Sign in</button></form>`);
};

export const POST: APIRoute = async ({ request }) => {
	const e = env as unknown as AuthEnv;
	const t = tok(new URL(request.url));
	const r = t ? await redeem(e, t).catch(() => null) : null;
	if (!r) return wrap('<h1>This link has expired or was already used</h1><p><a href="/trips/oregon-2027/">Back to the trip page</a> to ask for a new one.</p>', 400);
	const h = new Headers({ location: "/trips/oregon-2027/#discussion", "cache-control": "no-store" });
	h.append("set-cookie", sessionCookie(request, r.session, Math.floor(SESSION_MS / 1000)));
	return new Response(null, { status: 303, headers: h });
};
