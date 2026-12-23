// The private Clement Street card at /clement-street/. Nothing is served without a valid
// access code, checked here on every request, the photographs and music included.
//
// This repo is public, so the card's files are committed only in encrypted form
// (public/clement-street/*.bin, made by tools/clement/encrypt.mjs). The key is in the D1
// table clement_settings. Codes are made and switched off at /clement-street/codes by the
// organizer (the same sign-in as the Oregon trip page).
import { getUser, isOrganizer, sha256hex, type AuthEnv } from "./trip-auth";

export const CLEMENT = /^\/clement-street(\/|$)/;

const BASE = "/clement-street/";
const COOKIE = "clement_c";
const COOKIE_SEC = 180 * 24 * 3600;
const WINDOW = 10 * 60 * 1000;
const FAIL_LIMIT = 15;
// No 0/O, 1/I/L: codes get read aloud and typed by hand. 12 characters is about 59 bits.
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const CODE_LEN = 12;

const FILES: Record<string, { bin: string; type: string }> = {
	"": { bin: "index.html.bin", type: "text/html; charset=utf-8" },
	"o-holy-night.mp3": { bin: "o-holy-night.mp3.bin", type: "audio/mpeg" },
};

type ClementEnv = AuthEnv & { ASSETS: { fetch(r: Request): Promise<Response> } };

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const PRIVATE = { "cache-control": "private, no-store", "x-robots-tag": "noindex, nofollow", "x-content-type-options": "nosniff", "strict-transport-security": "max-age=31536000; includeSubDomains" };

const CSS = `*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px 16px;font:18px/1.5 "Source Sans 3",system-ui,sans-serif;color:#1c1917;background:#f7f4ee}main{width:100%;max-width:27rem}main.wide{max-width:44rem}h1{font:700 30px/1.2 "Source Serif 4",Georgia,serif;margin:0 0 8px}p{margin:0 0 16px;color:#57534e}label{display:block;font-weight:600;font-size:16px;margin:0 0 6px}input{font:inherit;width:100%;min-height:48px;padding:10px 12px;border:1px solid #8c8478;border-radius:6px;background:#fff;color:#1c1917}.code{letter-spacing:.08em;text-transform:uppercase}input:focus-visible,button:focus-visible,a:focus-visible{outline:3px solid #8a3324;outline-offset:2px}button{font:inherit;font-weight:600;min-height:48px;padding:8px 20px;margin-top:14px;border:0;border-radius:6px;background:#8a3324;color:#fff;cursor:pointer}button.quiet{margin:0;min-height:44px;background:none;color:#8a3324;border:1px solid #8a3324}a{color:#8a3324}.err{color:#8f1d1d;margin:12px 0 0}.new{background:#fff;border:1px solid #cfc8ba;border-radius:6px;padding:16px 18px;margin:0 0 28px}.new b{display:block;font-size:24px;letter-spacing:.06em}.new input{margin-top:4px;font-size:16px}ul{list-style:none;margin:28px 0 0;padding:0}li{display:flex;gap:16px;align-items:center;justify-content:space-between;padding:14px 0;border-top:1px solid #ded8cc}li span{display:block;font-size:16px;color:#57534e}li form{flex:none}`;

function page(title: string, body: string, status = 200, wide = false): Response {
	return new Response(
		`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)}</title><style>${CSS}</style><main${wide ? ' class="wide"' : ""}>${body}</main></html>`,
		{
			status,
			headers: {
				...PRIVATE,
				"content-type": "text/html; charset=utf-8",
				"content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
				"referrer-policy": "same-origin",
			},
		},
	);
}

const codePage = (error = "", status = 200) =>
	page(
		"Private page",
		`<h1>This page is private</h1><p>Enter the access code Ken sent you.</p><form method="post" action="${BASE}"><label for="c">Access code</label><input class="code" id="c" name="code" autocomplete="off" autocapitalize="characters" spellcheck="false" required maxlength="40" autofocus${error ? ' aria-describedby="err"' : ""}><button type="submit">Open the page</button>${error ? `<p class="err" id="err" role="alert">${esc(error)}</p>` : ""}</form>`,
		status,
	);

const normalize = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 40);
const pretty = (s: string) => s.match(/.{1,4}/g)!.join("-");

function newCode(): string {
	let out = "";
	while (out.length < CODE_LEN) {
		// Drop bytes past the last full multiple of the alphabet so every letter is equally likely.
		for (const b of crypto.getRandomValues(new Uint8Array(CODE_LEN))) {
			if (b < 256 - (256 % ALPHABET.length) && out.length < CODE_LEN) out += ALPHABET[b % ALPHABET.length];
		}
	}
	return out;
}

const cookieCode = (req: Request) => {
	const m = /(?:^|;\s*)clement_c=([A-Z0-9]{1,40})(?:;|$)/.exec(req.headers.get("cookie") ?? "");
	return m ? m[1] : "";
};

async function codeId(e: ClementEnv, code: string): Promise<string | null> {
	if (code.length !== CODE_LEN) return null;
	const r = await e.DB.prepare("SELECT id FROM clement_codes WHERE code_hash = ? AND revoked_at IS NULL").bind(await sha256hex(code)).first<{ id: string }>();
	return r?.id ?? null;
}

/** Check a code someone typed or followed in a link; remember it in a cookie if it is good. */
async function enter(e: ClementEnv, req: Request, raw: string): Promise<Response> {
	const ip = "clement:" + (req.headers.get("cf-connecting-ip") ?? "unknown");
	const now = Date.now();
	const recent = await e.DB.prepare("SELECT COUNT(*) AS n FROM auth_fails WHERE ip = ? AND ts > ?").bind(ip, now - WINDOW).first<{ n: number }>();
	if ((recent?.n ?? 0) >= FAIL_LIMIT) return codePage("Too many tries. Wait 10 minutes and try again.", 429);
	const code = normalize(raw);
	if (!(await codeId(e, code))) {
		await e.DB.prepare("INSERT INTO auth_fails (ip, ts) VALUES (?, ?)").bind(ip, now).run();
		return codePage("That code does not work. Check it, or ask Ken for a new one.", 403);
	}
	const secure = new URL(req.url).protocol === "https:" ? "; Secure" : "";
	return new Response(null, {
		status: 303,
		headers: { ...PRIVATE, location: BASE, "referrer-policy": "no-referrer", "set-cookie": `${COOKIE}=${code}; Path=/clement-street; Max-Age=${COOKIE_SEC}; HttpOnly; SameSite=Lax${secure}` },
	});
}

async function decrypt(e: ClementEnv, origin: string, bin: string): Promise<Uint8Array> {
	const k = await e.DB.prepare("SELECT value FROM clement_settings WHERE name = 'file_key'").first<{ value: string }>();
	if (!k) throw new Error("clement: no file key");
	const r = await e.ASSETS.fetch(new Request(`${origin}${BASE}${bin}`));
	if (!r.ok) throw new Error(`clement: ${bin} ${r.status}`);
	const data = new Uint8Array(await r.arrayBuffer());
	const key = await crypto.subtle.importKey("raw", Uint8Array.from(k.value.match(/../g)!, (h) => parseInt(h, 16)), "AES-GCM", false, ["decrypt"]);
	return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: data.subarray(0, 12), additionalData: new TextEncoder().encode(bin) }, key, data.subarray(12)));
}

async function serve(e: ClementEnv, req: Request, name: string): Promise<Response> {
	const f = FILES[name];
	const body = await decrypt(e, new URL(req.url).origin, f.bin);
	const h = new Headers({ ...PRIVATE, "content-type": f.type, "referrer-policy": "no-referrer" });
	if (name === "") {
		// The card has one inline script. Allow exactly that script, by hash.
		const hashes: string[] = [];
		for (const part of new TextDecoder().decode(body).split("<script>").slice(1)) {
			const script = part.slice(0, part.indexOf("</script>"));
			const d = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(script)));
			hashes.push(`'sha256-${btoa(String.fromCharCode(...d))}'`);
		}
		h.set("content-security-policy", `default-src 'none'; script-src ${hashes.join(" ") || "'none'"}; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src data:; media-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`);
	}
	// Safari plays audio only from a server that answers byte ranges.
	h.set("accept-ranges", "bytes");
	const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") ?? "");
	if (m && (m[1] || m[2])) {
		const size = body.length;
		const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]));
		const end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
		if (start > end) {
			h.set("content-range", `bytes */${size}`);
			return new Response(null, { status: 416, headers: h });
		}
		h.set("content-range", `bytes ${start}-${end}/${size}`);
		return new Response(req.method === "HEAD" ? null : body.slice(start, end + 1), { status: 206, headers: h });
	}
	return new Response(req.method === "HEAD" ? null : body, { headers: h });
}

const day = (ms: number) => new Date(ms).toLocaleString("en-US", { timeZone: "America/New_York", dateStyle: "medium", timeStyle: "short" });

/** Ken's page for making codes and switching them off. */
async function codes(e: ClementEnv, req: Request, url: URL): Promise<Response> {
	const user = await getUser(e, req);
	if (!user || !(await isOrganizer(e, user.email))) {
		return page("Access codes", `<h1>Access codes</h1><p>Only Ken can manage codes. <a href="/trips/oregon-2027/">Sign in on the Oregon trip page</a>, then come back here.</p>`, 403);
	}
	let made = "";
	if (req.method === "POST") {
		if (req.headers.get("origin") !== url.origin) return page("Access codes", "<h1>That did not work</h1><p>Go back and try again.</p>", 403);
		const f = await req.formData();
		const now = Date.now();
		const off = String(f.get("off") ?? "");
		if (off) {
			await e.DB.prepare("UPDATE clement_codes SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL").bind(now, off).run();
			return new Response(null, { status: 303, headers: { ...PRIVATE, location: `${BASE}codes` } });
		}
		const label = String(f.get("label") ?? "").trim().slice(0, 60) || "No name";
		const code = newCode();
		await e.DB.prepare("INSERT INTO clement_codes (id, code_hash, label, created_at) VALUES (?, ?, ?, ?)").bind(crypto.randomUUID(), await sha256hex(code), label, now).run();
		made = `<div class="new"><p>Code for ${esc(label)}. Copy it now, because it is not shown again.</p><b>${pretty(code)}</b><p></p><label for="l">Or send this link, which opens the page directly</label><input id="l" readonly value="${esc(`${url.origin}/clement-street?code=${pretty(code)}`)}"></div>`;
	}
	const { results } = await e.DB.prepare("SELECT id, label, created_at, last_opened_at, revoked_at FROM clement_codes ORDER BY created_at DESC LIMIT 200").all<{ id: string; label: string; created_at: number; last_opened_at: number | null; revoked_at: number | null }>();
	const rows = results
		.map((r) => `<li><div>${esc(r.label)}<span>Made ${day(r.created_at)}. ${r.last_opened_at ? `Last opened ${day(r.last_opened_at)}.` : "Not opened yet."}</span></div>${r.revoked_at ? "<span>Switched off</span>" : `<form method="post" action="${BASE}codes"><input type="hidden" name="off" value="${esc(r.id)}"><button class="quiet" type="submit" aria-label="Switch off the code for ${esc(r.label)}">Switch off</button></form>`}</li>`)
		.join("");
	return page("Access codes", `<h1>Clement Street access codes</h1><p>Make one code per person, so you can see who opened the page and switch off one without affecting the rest.</p>${made}<form method="post" action="${BASE}codes"><label for="n">Who is it for?</label><input id="n" name="label" required maxlength="60" autocomplete="off"><button type="submit">Make a code</button></form>${rows ? `<ul>${rows}</ul>` : ""}`, 200, true);
}

export async function clement(req: Request, env: unknown, ctx: { waitUntil(p: Promise<unknown>): void }): Promise<Response> {
	const e = env as ClementEnv;
	const url = new URL(req.url);
	const rest = url.pathname.slice(BASE.length);
	const read = req.method === "GET" || req.method === "HEAD";
	try {
		if (rest === "codes" && (read || req.method === "POST")) return await codes(e, req, url);
		if (rest === "" && req.method === "POST") {
			const f = await req.formData().catch(() => null);
			return await enter(e, req, String(f?.get("code") ?? ""));
		}
		if (!read) return new Response("Not allowed.", { status: 405, headers: PRIVATE });
		const linked = url.searchParams.get("code");
		if (rest === "" && linked) return await enter(e, req, linked);
		const id = await codeId(e, cookieCode(req));
		if (!id) return rest === "" ? codePage() : new Response("Access code required.", { status: 401, headers: PRIVATE });
		if (url.pathname === "/clement-street") return new Response(null, { status: 303, headers: { ...PRIVATE, location: BASE } });
		if (!Object.hasOwn(FILES, rest)) return new Response("Not found.", { status: 404, headers: PRIVATE });
		if (rest === "") ctx.waitUntil(e.DB.prepare("UPDATE clement_codes SET last_opened_at = ? WHERE id = ?").bind(Date.now(), id).run().catch(() => {}));
		return await serve(e, req, rest);
	} catch (err) {
		// Fail closed: a missing table, key or file shows this, never the card.
		console.error("clement", err instanceof Error ? err.message : "error");
		return page("Not available", "<h1>This page is not available right now</h1><p>Try again in a few minutes.</p>", 503);
	}
}
