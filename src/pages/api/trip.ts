// Shared state for the Oregon trip page (/trips/oregon-2027/): comments,
// open questions, options and votes, stored in D1.
//
// Reading is public. Writing needs the shared trip passcode (TRIP_PASSCODE).
// Deciding a question and moderating need the organizer passcode (TRIP_ADMIN).
// Both are Worker secrets; neither is in the repo or in any page.
import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { mailOn, validEmail, newToken, maskEmail, notifyReply, notifyMentions, notifyQuestion, type MailEnv } from "../../utils/trip-mail";

export const prerender = false;

interface TripEnv extends MailEnv {
	TRIP_PASSCODE?: string;
	TRIP_ADMIN?: string;
}

const HEAD = {
	"content-type": "application/json; charset=utf-8",
	"cache-control": "no-store",
	"x-content-type-options": "nosniff",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: HEAD });
const fail = (status: number, error: string) => json({ ok: false, error }, status);

const enc = new TextEncoder();
async function same(a: string, b: string): Promise<boolean> {
	const [x, y] = await Promise.all([a, b].map(async (s) => new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(s)))));
	let d = 0;
	for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i];
	return d === 0;
}

const clean = (v: unknown, max: number): string => (typeof v === "string" ? v.replace(/\r\n/g, "\n").trim().slice(0, max) : "");
const REF = /^(stop:\d{1,2}|day:[0-4]|q:[a-z0-9-]{1,40})$/;
const ID = /^[a-zA-Z0-9-]{8,64}$/;
const FAIL_WINDOW = 10 * 60 * 1000;
const FAIL_LIMIT = 15;

export const GET: APIRoute = async ({ request }) => {
	const e = env as unknown as TripEnv;
	const voter = request.headers.get("x-voter") ?? "";
	const [qs, os, vs, cs] = await Promise.all([
		e.DB.prepare("SELECT * FROM questions ORDER BY sort, created_at").all(),
		e.DB.prepare("SELECT * FROM options ORDER BY sort, created_at").all(),
		e.DB.prepare("SELECT question_id, voter_id, option_id, name FROM votes ORDER BY updated_at").all(),
		e.DB.prepare("SELECT id, parent_id, ref, voter_id, name, body, created_at, deleted FROM comments ORDER BY created_at").all(),
	]);
	const votes = vs.results as { question_id: string; voter_id: string; option_id: string; name: string }[];
	const questions = (qs.results as any[]).map((q) => {
		const mine = votes.find((v) => v.question_id === q.id && v.voter_id === voter)?.option_id ?? null;
		const options = (os.results as any[])
			.filter((o) => o.question_id === q.id)
			.map((o) => ({
				id: o.id,
				label: o.label,
				detail: o.detail,
				stats: o.stats,
				why: o.why,
				created_by: o.created_by,
				voters: votes.filter((v) => v.question_id === q.id && v.option_id === o.id).map((v) => v.name),
			}));
		return { id: q.id, title: q.title, detail: q.detail, status: q.status, decided_option: q.decided_option, created_by: q.created_by, mine, options };
	});
	const comments = (cs.results as any[])
		.filter((c) => !c.deleted || (cs.results as any[]).some((r) => r.parent_id === c.id && !r.deleted))
		.map((c) => ({
			id: c.id,
			parent_id: c.parent_id,
			ref: c.ref,
			name: c.deleted ? "" : c.name,
			body: c.deleted ? "" : c.body,
			deleted: !!c.deleted,
			created_at: c.created_at,
			mine: c.voter_id === voter,
		}));
	let email: string | null = null;
	if (voter && mailOn(e)) {
		try {
			const sub = await e.DB.prepare("SELECT email FROM subscribers WHERE voter_id = ? AND active = 1").bind(voter).first<{ email: string }>();
			if (sub) email = maskEmail(sub.email);
		} catch {
			// subscribers table not migrated yet: the page still works, just without the email row
		}
	}
	return json({ ok: true, mail: mailOn(e), email, questions, comments });
};

export const POST: APIRoute = async ({ request, locals }) => {
	const e = env as unknown as TripEnv;
	const siteOrigin = new URL(request.url).origin;
	// Send mail after the response when the runtime allows it, otherwise before returning.
	const bg = async (p: Promise<unknown>) => {
		const safe = p.catch(() => {});
		const c = (locals as any).cfContext;
		if (c && typeof c.waitUntil === "function") c.waitUntil(safe);
		else await safe;
	};
	if (!e.TRIP_PASSCODE || !e.TRIP_ADMIN) return fail(503, "The discussion is not set up yet.");
	const origin = request.headers.get("origin");
	if (origin && origin !== new URL(request.url).origin) return fail(403, "Wrong origin.");
	if (!(request.headers.get("content-type") ?? "").includes("application/json")) return fail(415, "JSON only.");
	let b: Record<string, any>;
	try {
		b = await request.json();
	} catch {
		return fail(400, "Bad request.");
	}
	const now = Date.now();
	const ip = request.headers.get("cf-connecting-ip") ?? "unknown";

	const recent = await e.DB.prepare("SELECT COUNT(*) AS n FROM auth_fails WHERE ip = ? AND ts > ?").bind(ip, now - FAIL_WINDOW).first<{ n: number }>();
	if ((recent?.n ?? 0) >= FAIL_LIMIT) return fail(429, "Too many wrong passcodes. Try again in 10 minutes.");

	// Stray spaces from pasting are ignored on both sides. The organizer passcode also works as a trip passcode.
	const given = typeof b.passcode === "string" ? b.passcode.trim() : "";
	const givenAdmin = typeof b.admin === "string" ? b.admin.trim() : "";
	const tripPass = e.TRIP_PASSCODE.trim();
	const adminPass = e.TRIP_ADMIN.trim();
	const admin = givenAdmin !== "" && (await same(givenAdmin, adminPass));
	const member = admin || (given !== "" && ((await same(given, tripPass)) || (await same(given, adminPass))));
	if (!member) {
		await e.DB.batch([
			e.DB.prepare("INSERT INTO auth_fails (ip, ts) VALUES (?, ?)").bind(ip, now),
			e.DB.prepare("DELETE FROM auth_fails WHERE ts < ?").bind(now - 24 * 3600 * 1000),
		]);
		return fail(401, "That passcode is not right.");
	}

	const action = clean(b.action, 30);
	const voter = clean(b.voter, 64);
	const name = clean(b.name, 40);
	const needPerson = () => ID.test(voter) && name.length > 0;

	if (action === "check") return json({ ok: true, admin });

	if (action === "comment") {
		if (!needPerson()) return fail(400, "Add your name first.");
		const body = clean(b.body, 2000);
		if (!body) return fail(400, "Write something first.");
		const ref = b.ref ? clean(b.ref, 40) : null;
		if (ref && !REF.test(ref)) return fail(400, "Bad topic.");
		let parent: string | null = null;
		const targets: string[] = [];
		if (b.parent) {
			parent = clean(b.parent, 64);
			const p = await e.DB.prepare("SELECT id, parent_id, voter_id FROM comments WHERE id = ?").bind(parent).first<{ id: string; parent_id: string | null; voter_id: string }>();
			if (!p) return fail(400, "That comment is gone.");
			targets.push(p.voter_id);
			if (p.parent_id) {
				parent = p.parent_id; // one level of replies
				const root = await e.DB.prepare("SELECT voter_id FROM comments WHERE id = ?").bind(parent).first<{ voter_id: string }>();
				if (root) targets.push(root.voter_id);
			}
		}
		const burst = await e.DB.prepare("SELECT COUNT(*) AS n FROM comments WHERE voter_id = ? AND created_at > ?").bind(voter, now - 60_000).first<{ n: number }>();
		if ((burst?.n ?? 0) >= 8) return fail(429, "Slow down a little.");
		const id = crypto.randomUUID();
		await e.DB.prepare("INSERT INTO comments (id, parent_id, ref, voter_id, name, body, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)").bind(id, parent, parent ? null : ref, voter, name, body, now).run();
		if (parent) await bg(notifyReply(e, siteOrigin, targets, voter, name, body));
		await bg(notifyMentions(e, siteOrigin, voter, parent ? targets : [], name, body));
		return json({ ok: true, id });
	}

	if (action === "vote") {
		if (!needPerson()) return fail(400, "Add your name first.");
		const q = await e.DB.prepare("SELECT status FROM questions WHERE id = ?").bind(clean(b.question, 64)).first<{ status: string }>();
		if (!q) return fail(404, "No such question.");
		if (q.status !== "open") return fail(409, "This question is already decided.");
		const o = await e.DB.prepare("SELECT id FROM options WHERE id = ? AND question_id = ?").bind(clean(b.option, 64), clean(b.question, 64)).first();
		if (!o) return fail(404, "No such option.");
		await e.DB.prepare(
			"INSERT INTO votes (question_id, voter_id, option_id, name, updated_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(question_id, voter_id) DO UPDATE SET option_id = excluded.option_id, name = excluded.name, updated_at = excluded.updated_at",
		).bind(clean(b.question, 64), voter, clean(b.option, 64), name, now).run();
		return json({ ok: true });
	}

	if (action === "unvote") {
		if (!ID.test(voter)) return fail(400, "Bad request.");
		const q = await e.DB.prepare("SELECT status FROM questions WHERE id = ?").bind(clean(b.question, 64)).first<{ status: string }>();
		if (!q || q.status !== "open") return fail(409, "This question is already decided.");
		await e.DB.prepare("DELETE FROM votes WHERE question_id = ? AND voter_id = ?").bind(clean(b.question, 64), voter).run();
		return json({ ok: true });
	}

	if (action === "add_question") {
		if (!needPerson()) return fail(400, "Add your name first.");
		const title = clean(b.title, 140);
		const detail = clean(b.detail, 1000);
		const labels = (Array.isArray(b.options) ? b.options : []).map((x: unknown) => clean(x, 140)).filter(Boolean).slice(0, 12);
		if (!title || labels.length < 2) return fail(400, "A question needs a title and at least two options.");
		const count = await e.DB.prepare("SELECT COUNT(*) AS n FROM questions").first<{ n: number }>();
		if ((count?.n ?? 0) >= 30) return fail(409, "That is plenty of questions for now.");
		const id = "q-" + crypto.randomUUID().slice(0, 8);
		await e.DB.batch([
			e.DB.prepare("INSERT INTO questions (id, title, detail, created_by, created_at, sort) VALUES (?, ?, ?, ?, ?, ?)").bind(id, title, detail, name, now, 100),
			...labels.map((l: string, i: number) => e.DB.prepare("INSERT INTO options (id, question_id, label, created_by, created_at, sort) VALUES (?, ?, ?, ?, ?, ?)").bind(crypto.randomUUID(), id, l, name, now, i)),
		]);
		await bg(notifyQuestion(e, siteOrigin, "added", voter, title, detail, ""));
		return json({ ok: true, id });
	}

	if (action === "add_option") {
		if (!needPerson()) return fail(400, "Add your name first.");
		const qid = clean(b.question, 64);
		const q = await e.DB.prepare("SELECT status FROM questions WHERE id = ?").bind(qid).first<{ status: string }>();
		if (!q || q.status !== "open") return fail(409, "This question is already decided.");
		const label = clean(b.label, 140);
		if (!label) return fail(400, "Describe the option first.");
		const n = await e.DB.prepare("SELECT COUNT(*) AS n FROM options WHERE question_id = ?").bind(qid).first<{ n: number }>();
		if ((n?.n ?? 0) >= 12) return fail(409, "That question has enough options.");
		await e.DB.prepare("INSERT INTO options (id, question_id, label, detail, created_by, created_at, sort) VALUES (?, ?, ?, ?, ?, ?, ?)").bind(crypto.randomUUID(), qid, label, clean(b.detail, 1000), name, now, 100 + (n?.n ?? 0)).run();
		return json({ ok: true });
	}

	if (action === "delete_own_comment") {
		if (!ID.test(voter)) return fail(400, "Bad request.");
		await e.DB.prepare("UPDATE comments SET deleted = 1 WHERE id = ? AND voter_id = ?").bind(clean(b.id, 64), voter).run();
		return json({ ok: true });
	}

	if (action === "subscribe") {
		if (!needPerson()) return fail(400, "Add your name first.");
		const email = clean(b.email, 254).toLowerCase();
		if (!validEmail(email)) return fail(400, "That does not look like an email address.");
		try {
		await e.DB.prepare(
			"INSERT INTO subscribers (voter_id, name, email, token, created_at, active) VALUES (?, ?, ?, ?, ?, 1) ON CONFLICT(voter_id) DO UPDATE SET name = excluded.name, email = excluded.email, active = 1",
		).bind(voter, name, email, newToken(), now).run();
		} catch {
			return fail(503, "Email updates are not ready yet. Try again later.");
		}
		return json({ ok: true, email: maskEmail(email) });
	}
	if (action === "unsubscribe_me") {
		if (!ID.test(voter)) return fail(400, "Bad request.");
		await e.DB.prepare("DELETE FROM subscribers WHERE voter_id = ?").bind(voter).run();
		return json({ ok: true });
	}

	// Everything below is organizer only.
	if (!admin) return fail(403, "Organizer passcode needed.");

	if (action === "decide") {
		const qid = clean(b.question, 64);
		const o = await e.DB.prepare("SELECT id, label FROM options WHERE id = ? AND question_id = ?").bind(clean(b.option, 64), qid).first<{ id: string; label: string }>();
		if (!o) return fail(404, "No such option.");
		await e.DB.prepare("UPDATE questions SET status = 'decided', decided_option = ? WHERE id = ?").bind(clean(b.option, 64), qid).run();
		const qr = await e.DB.prepare("SELECT title FROM questions WHERE id = ?").bind(qid).first<{ title: string }>();
		if (qr) await bg(notifyQuestion(e, siteOrigin, "decided", "", qr.title, "", o.label));
		return json({ ok: true });
	}
	if (action === "reopen") {
		await e.DB.prepare("UPDATE questions SET status = 'open', decided_option = NULL WHERE id = ?").bind(clean(b.question, 64)).run();
		return json({ ok: true });
	}
	if (action === "delete_comment") {
		await e.DB.prepare("UPDATE comments SET deleted = 1 WHERE id = ?").bind(clean(b.id, 64)).run();
		return json({ ok: true });
	}
	if (action === "delete_option") {
		const id = clean(b.id, 64);
		await e.DB.batch([
			e.DB.prepare("DELETE FROM votes WHERE option_id = ?").bind(id),
			e.DB.prepare("DELETE FROM options WHERE id = ?").bind(id),
		]);
		return json({ ok: true });
	}
	if (action === "delete_question") {
		const id = clean(b.id, 64);
		await e.DB.batch([
			e.DB.prepare("DELETE FROM votes WHERE question_id = ?").bind(id),
			e.DB.prepare("DELETE FROM options WHERE question_id = ?").bind(id),
			e.DB.prepare("DELETE FROM questions WHERE id = ?").bind(id),
		]);
		return json({ ok: true });
	}

	return fail(400, "Unknown action.");
};
