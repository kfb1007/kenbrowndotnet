// Optional email notifications for the Oregon trip page, sent through Resend.
// Dormant unless RESEND_API_KEY and MAIL_FROM are set as Worker secrets.
export interface MailEnv {
	DB: D1Database;
	RESEND_API_KEY?: string;
	MAIL_FROM?: string;
	MAIL_API?: string; // test override for the Resend base URL
}

export const mailOn = (e: MailEnv) => !!(e.RESEND_API_KEY && e.MAIL_FROM);

const EMAIL = /^[^\s@<>"',;]{1,64}@[^\s@<>"',;]{1,190}\.[^\s@<>"',;]{2,}$/;
export const validEmail = (s: string) => s.length <= 254 && EMAIL.test(s);
export const newToken = () => crypto.randomUUID().replace(/-/g, "") + crypto.randomUUID().replace(/-/g, "");
export const maskEmail = (s: string) => {
	const [u, d] = s.split("@");
	return `${u.slice(0, 1)}***@${d}`;
};

interface Out { to: string; token: string; subject: string; text: string }
const oneLine = (s: string) => s.replace(/\s+/g, " ").trim().slice(0, 150);
const snip = (s: string, n = 500) => (s.length > n ? s.slice(0, n) + "..." : s);

async function send(e: MailEnv, origin: string, msgs: Out[]) {
	if (!mailOn(e) || !msgs.length) return;
	const base = e.MAIL_API || "https://api.resend.com";
	for (let i = 0; i < msgs.length; i += 100) {
		const batch = msgs.slice(i, i + 100).map((m) => {
			const unsub = `${origin}/api/trip-unsubscribe?t=${m.token}`;
			return {
				from: e.MAIL_FROM,
				to: [m.to],
				subject: m.subject,
				text: `${m.text}\n\n--\nYou get these because you added your email on the Oregon trip page.\nUnsubscribe: ${unsub}\n`,
				headers: { "List-Unsubscribe": `<${unsub}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
			};
		});
		try {
			const r = await fetch(base + "/emails/batch", {
				method: "POST",
				headers: { authorization: `Bearer ${e.RESEND_API_KEY}`, "content-type": "application/json" },
				body: JSON.stringify(batch),
			});
			if (!r.ok) console.error("trip mail failed", r.status);
		} catch (err) {
			console.error("trip mail error", String(err));
		}
	}
}

const page = (origin: string) => `${origin}/trips/oregon-2027/#discussion`;

/** Tell the authors of the comments that were replied to, except the replier. */
export async function notifyReply(e: MailEnv, origin: string, targets: string[], replier: string, name: string, body: string) {
	const ids = [...new Set(targets)].filter((v) => v && v !== replier);
	if (!ids.length || !mailOn(e)) return;
	const rows = await e.DB.prepare(`SELECT email, token FROM subscribers WHERE active = 1 AND voter_id IN (${ids.map(() => "?").join(",")})`).bind(...ids).all<{ email: string; token: string }>();
	await send(e, origin, rows.results.map((r) => ({
		to: r.email, token: r.token,
		subject: oneLine(`${name} replied to your comment (Oregon trip)`),
		text: `${name} wrote:\n\n${snip(body)}\n\nRead and reply: ${page(origin)}`,
	})));
}

/** Tell everyone who opted in that a question was added or decided. */
export async function notifyQuestion(e: MailEnv, origin: string, kind: "added" | "decided", except: string, title: string, detail: string, decision: string) {
	if (!mailOn(e)) return;
	const rows = await e.DB.prepare("SELECT email, token FROM subscribers WHERE active = 1 AND voter_id != ?").bind(except).all<{ email: string; token: string }>();
	const subject = kind === "added" ? `New question on the Oregon trip: ${title}` : `Decided: ${title}`;
	const text = kind === "added"
		? `A new question needs votes:\n\n${title}\n${detail ? "\n" + snip(detail) + "\n" : ""}\nVote here: ${origin}/trips/oregon-2027/#questions`
		: `The group question is decided:\n\n${title}\n\nDecision: ${decision}\n\nSee it here: ${origin}/trips/oregon-2027/#questions`;
	await send(e, origin, rows.results.map((r) => ({ to: r.email, token: r.token, subject: oneLine(subject), text })));
}

const reEsc = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Tell subscribers who were tagged with @Name in a comment (not the author, not people already told of a reply). */
export async function notifyMentions(e: MailEnv, origin: string, poster: string, skip: string[], name: string, body: string) {
	if (!mailOn(e) || !body.includes("@")) return;
	const rows = await e.DB.prepare("SELECT voter_id, name, email, token FROM subscribers WHERE active = 1").all<{ voter_id: string; name: string; email: string; token: string }>();
	const hit = rows.results.filter((r) => r.voter_id !== poster && !skip.includes(r.voter_id) && r.name &&
		new RegExp("(^|[^\\w])@" + reEsc(r.name) + "(?![\\w])", "i").test(body));
	await send(e, origin, hit.map((r) => ({
		to: r.email, token: r.token,
		subject: oneLine(`${name} tagged you (Oregon trip)`),
		text: `${name} tagged you:\n\n${snip(body)}\n\nRead and reply: ${page(origin)}`,
	})));
}

/** The sign-in link email. Sent straight to the invited address; it is not a notification. */
export async function sendLoginLink(e: MailEnv, origin: string, to: string, token: string, name: string) {
	if (!mailOn(e)) return false;
	try {
		const r = await fetch((e.MAIL_API || "https://api.resend.com") + "/emails", {
			method: "POST",
			headers: { authorization: `Bearer ${e.RESEND_API_KEY}`, "content-type": "application/json" },
			body: JSON.stringify({
				from: e.MAIL_FROM,
				to: [to],
				subject: "Your sign-in link for the Oregon trip page",
				text: `Hi ${name},\n\nUse this link to sign in to the Oregon trip page. It works once and expires in 15 minutes:\n\n${origin}/api/trip-login?t=${token}\n\nIf you did not ask for it, ignore this email.\n`,
			}),
		});
		if (!r.ok) console.error("login mail failed", r.status);
		return r.ok;
	} catch (err) {
		console.error("login mail error", String(err));
		return false;
	}
}

/** The invitation email: points to the sign-in screen, where they ask for their own one-time link.
 *  It carries no sign-in link, so a forwarded or old invite cannot be used to sign in. */
export async function sendInvite(e: MailEnv, origin: string, to: string, name: string, from: string) {
	if (!mailOn(e)) return false;
	try {
		const r = await fetch((e.MAIL_API || "https://api.resend.com") + "/emails", {
			method: "POST",
			headers: { authorization: `Bearer ${e.RESEND_API_KEY}`, "content-type": "application/json" },
			body: JSON.stringify({
				from: e.MAIL_FROM,
				to: [to],
				subject: oneLine(`${from} invited you to the Oregon trip page`),
				text: `Hi${name ? " " + name : ""},\n\n${from} invited you to the private page for the Oregon trip (Aug 12 to 16, 2027): the map, the plan, open questions and the group discussion.\n\nTo get in, open ${origin}/trips/oregon-2027/ and enter this email address (${to}). We will email you a one-time sign-in link. There is no password.\n`,
			}),
		});
		if (!r.ok) console.error("invite mail failed", r.status);
		return r.ok;
	} catch (err) {
		console.error("invite mail error", String(err));
		return false;
	}
}
