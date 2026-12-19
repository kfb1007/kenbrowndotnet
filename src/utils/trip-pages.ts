// Plain HTML pages for the private Oregon trip page: the sign-in screen shown before
// anything else. No scripts at all, so the CSP can forbid them.
export const PAGE_HEAD = {
	"content-type": "text/html; charset=utf-8",
	"cache-control": "no-store",
	"x-content-type-options": "nosniff",
	"content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
	"referrer-policy": "same-origin",
	"x-robots-tag": "noindex",
};

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const CSS = `*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px 16px;font:18px/1.5 "Source Sans 3",system-ui,sans-serif;color:#1c1917;background:#f7f4ee}main{width:100%;max-width:26rem;background:#fff;border:1px solid #ded8cc;border-radius:14px;padding:28px 24px;box-shadow:0 6px 24px #0000000f}h1{font:700 28px/1.2 "Source Serif 4",Georgia,serif;margin:0 0 6px}p{margin:0 0 16px;color:#57534e}label{display:block;font-weight:600;font-size:15px;margin:0 0 6px;color:#1c1917}input{font:inherit;width:100%;min-height:48px;padding:10px 12px;border:1px solid #cfc8ba;border-radius:10px;background:#fff;color:#1c1917}input:focus-visible,button:focus-visible{outline:3px solid #ff7a3d;outline-offset:2px}button{font:inherit;font-weight:600;width:100%;min-height:48px;margin-top:14px;border:0;border-radius:10px;background:#ff7a3d;color:#1a0d05;cursor:pointer}.err{color:#b3261e;font-size:16px;margin:12px 0 0}.fine{font-size:14px;margin:18px 0 0}`;

export function signinPage(opts: { sentTo?: string; error?: string; status?: number } = {}): Response {
	const body = opts.sentTo
		? `<h1>Check your email</h1><p>If <b>${esc(opts.sentTo)}</b> is on the invite list, a sign-in link is on its way. It works once and lasts 15 minutes. Check spam if it does not arrive.</p><form method="get" action="/trips/oregon-2027/"><button type="submit">Back</button></form>`
		: `<h1>Oregon trip, Aug 12 to 16, 2027</h1><p>This is a private page for the people on the trip. Sign in with the email address Ken invited and we will send you a one-time link. No password.</p><form method="post" action="/api/trip-signin"><label for="e">Your email</label><input id="e" name="email" type="email" autocomplete="email" required maxlength="254" autofocus><button type="submit">Email me a sign-in link</button>${opts.error ? `<p class="err" role="alert">${esc(opts.error)}</p>` : ""}</form><p class="fine">Not invited? Ask Ken.</p>`;
	return new Response(
		`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Oregon trip sign-in</title><style>${CSS}</style><main>${body}</main></html>`,
		{ status: opts.status ?? 200, headers: PAGE_HEAD },
	);
}
