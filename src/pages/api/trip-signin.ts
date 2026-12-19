// Sign-in form of the private Oregon trip page. A plain form post (the sign-in screen has
// no scripts): it asks for a one-time link and shows the same answer for any valid address.
import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { requestLogin, type AuthEnv } from "../../utils/trip-auth";
import { signinPage } from "../../utils/trip-pages";

export const prerender = false;

export const POST: APIRoute = async ({ request, locals }) => {
	const e = env as unknown as AuthEnv;
	const url = new URL(request.url);
	const origin = request.headers.get("origin");
	if (origin && origin !== url.origin) return signinPage({ error: "That did not work. Try again.", status: 403 });
	let email = "";
	try {
		const f = await request.formData();
		email = String(f.get("email") ?? "");
	} catch {
		return signinPage({ error: "That did not work. Try again.", status: 400 });
	}
	const bg = async (p: Promise<unknown>) => {
		const safe = p.catch(() => {});
		const c = (locals as any).cfContext;
		if (c && typeof c.waitUntil === "function") c.waitUntil(safe);
		else await safe;
	};
	const r = await requestLogin(e, request.headers.get("cf-connecting-ip") ?? "unknown", email, url.origin, bg);
	if (r === "invalid") return signinPage({ error: "That does not look like an email address.", status: 400 });
	if (r === "off") return signinPage({ error: "Sign-in is not switched on yet. Ask Ken.", status: 503 });
	if (r === "limited") return signinPage({ error: "Too many tries. Wait 10 minutes and try again.", status: 429 });
	return signinPage({ sentTo: email.trim().toLowerCase() });
};
