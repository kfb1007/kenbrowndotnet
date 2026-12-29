// Sends Ken's Morning Brief email through Resend, so its links arrive unchanged (Gmail's
// connector rewrites them). Dormant (404) until the BRIEF_MAIL secret exists.
// BRIEF_MAIL is JSON: {"key": "<64 hex>", "to": "<address>", "replyTo": "<address>"}.
// The recipient comes only from that secret, never from the request.
import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { validEmail, type MailEnv } from "../../utils/trip-mail";
import { sha256hex } from "../../utils/trip-auth";

export const prerender = false;

// Its own sender name; MAIL_FROM is the Oregon trip's. Any address on this domain works in Resend.
const FROM = "Morning Brief <brief@kenbrown.net>";
const MAX = 300_000;
const json = (body: unknown, status = 200) =>
	new Response(JSON.stringify(body), {
		status,
		headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" },
	});
const fail = (status: number, error: string) => json({ ok: false, error }, status);

function config(raw?: string) {
	try {
		const c = JSON.parse(raw ?? "") as { key?: unknown; to?: unknown; replyTo?: unknown };
		if (typeof c.key !== "string" || !/^[a-f0-9]{64}$/.test(c.key)) return null;
		if (typeof c.to !== "string" || !validEmail(c.to)) return null;
		const replyTo = typeof c.replyTo === "string" && validEmail(c.replyTo) ? c.replyTo : undefined;
		return { key: c.key, to: c.to, replyTo };
	} catch {
		return null;
	}
}

export const POST: APIRoute = async ({ request }) => {
	const e = env as unknown as MailEnv & { BRIEF_MAIL?: string };
	const c = config(e.BRIEF_MAIL);
	if (!c) return fail(404, "Not found.");

	const given = (request.headers.get("authorization") ?? "").replace(/^Bearer /, "");
	// Compare hashes, so timing says nothing about the key.
	if ((await sha256hex(given)) !== (await sha256hex(c.key))) return fail(401, "Not allowed.");
	if (!e.RESEND_API_KEY) return fail(503, "RESEND_API_KEY is not set.");

	if (Number(request.headers.get("content-length") ?? 0) > MAX) return fail(413, "Too large.");
	const raw = await request.text();
	if (raw.length > MAX) return fail(413, "Too large.");
	let b: { subject?: unknown; html?: unknown; text?: unknown };
	try {
		b = JSON.parse(raw) ?? {};
	} catch {
		return fail(400, "Send JSON.");
	}
	const subject = typeof b.subject === "string" ? b.subject.replace(/\s+/g, " ").trim().slice(0, 150) : "";
	const html = typeof b.html === "string" ? b.html : "";
	const text = typeof b.text === "string" ? b.text : "";
	if (!subject || !html || !text) return fail(400, "subject, html and text are required.");

	try {
		const r = await fetch((e.MAIL_API || "https://api.resend.com") + "/emails", {
			method: "POST",
			headers: {
				authorization: `Bearer ${e.RESEND_API_KEY}`,
				"content-type": "application/json",
				// The same email sent twice within a day is delivered once.
				"idempotency-key": `brief-${await sha256hex(raw)}`,
			},
			body: JSON.stringify({ from: FROM, to: [c.to], reply_to: c.replyTo, subject, html, text }),
		});
		if (!r.ok) {
			console.error("brief mail failed", r.status);
			return fail(502, `Mail service said ${r.status}.`);
		}
		const { id } = (await r.json()) as { id?: string };
		return json({ ok: true, id });
	} catch (err) {
		console.error("brief mail error", String(err));
		return fail(502, "Mail service unreachable.");
	}
};
