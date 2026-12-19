// Unsubscribe link for the Oregon trip emails. A GET only shows a button (mail scanners
// open links); the POST, from the button or a mail client's one-click unsubscribe, acts.
import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";

export const prerender = false;

const HEAD = {
	"content-type": "text/html; charset=utf-8",
	"cache-control": "no-store",
	"x-content-type-options": "nosniff",
	"content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'",
	"referrer-policy": "no-referrer",
};
const wrap = (body: string) =>
	new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Oregon trip emails</title><style>body{font:18px/1.5 system-ui,sans-serif;max-width:32rem;margin:12vh auto;padding:0 16px;color:#1c1917;background:#f7f4ee}button{font:inherit;font-weight:600;padding:12px 18px;border-radius:10px;border:0;background:#ff7a3d;color:#1a0d05;cursor:pointer}</style>${body}`, { headers: HEAD });
const tok = (u: URL) => (u.searchParams.get("t") ?? "").replace(/[^a-f0-9]/g, "").slice(0, 64);

export const GET: APIRoute = async ({ request }) => {
	const t = tok(new URL(request.url));
	if (!t) return wrap("<h1>Link not valid</h1><p>This unsubscribe link is incomplete.</p>");
	return wrap(`<h1>Stop the Oregon trip emails?</h1><p>You will no longer get an email when someone replies to you or a question is added.</p><form method="post" action="/api/trip-unsubscribe?t=${t}"><button type="submit">Unsubscribe</button></form>`);
};

export const POST: APIRoute = async ({ request }) => {
	const t = tok(new URL(request.url));
	if (t) await (env as unknown as { DB: D1Database }).DB.prepare("DELETE FROM subscribers WHERE token = ?").bind(t).run();
	return wrap("<h1>You are unsubscribed</h1><p>Your email address was removed. You can still read and post on the trip page.</p>");
};
