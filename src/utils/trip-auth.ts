// Email sign-in for the Oregon trip page. Invite-only: an address may sign in if the
// organizer invited it, or if it belongs to an admin in the watch app's users table.
// WATCH_DB is the watch app's D1 database. It is only ever read (SELECT), never written.
import { newToken, mailOn, validEmail, sendLoginLink, type MailEnv } from "./trip-mail";

export interface AuthEnv extends MailEnv {
	WATCH_DB?: D1Database;
}
export interface TripUser {
	id: string;
	email: string;
	name: string;
}

export const COOKIE = "trip27_s";
export const SESSION_MS = 90 * 24 * 3600 * 1000;
export const LINK_MS = 15 * 60 * 1000;

const enc = new TextEncoder();
export async function sha256hex(s: string): Promise<string> {
	const d = new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(s)));
	return [...d].map((x) => x.toString(16).padStart(2, "0")).join("");
}

const cookieOf = (req: Request, name: string) => {
	for (const part of (req.headers.get("cookie") ?? "").split(";")) {
		const i = part.indexOf("=");
		if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
	}
	return "";
};

export const sessionCookie = (req: Request, value: string, maxAgeSec: number) =>
	`${COOKIE}=${value}; Path=/; Max-Age=${maxAgeSec}; HttpOnly; SameSite=Lax${new URL(req.url).protocol === "https:" ? "; Secure" : ""}`;

export async function getUser(e: AuthEnv, req: Request): Promise<TripUser | null> {
	const raw = cookieOf(req, COOKIE);
	if (!/^[a-f0-9]{64}$/.test(raw)) return null;
	try {
		return await e.DB.prepare(
			"SELECT u.id, u.email, u.name FROM trip_sessions s JOIN trip_users u ON u.id = s.user_id WHERE s.id_hash = ? AND s.expires_at > ?",
		).bind(await sha256hex(raw), Date.now()).first<TripUser>();
	} catch {
		return null;
	}
}

interface Watch { id: string; name: string; admin: boolean }
async function watchUser(e: AuthEnv, email: string): Promise<Watch | null> {
	if (!e.WATCH_DB) return null;
	try {
		const r = await e.WATCH_DB.prepare("SELECT id, display_name, is_admin FROM users WHERE lower(email) = ?").bind(email).first<{ id: string; display_name: string; is_admin: number }>();
		return r ? { id: r.id, name: r.display_name, admin: !!r.is_admin } : null;
	} catch {
		return null; // watch database unreachable or changed: fall back to the invite list only
	}
}

/** Everyone already known to the site, for the organizer's invite picker: trip accounts plus
 *  watch app users (read with SELECT only). Emails go only to the organizer. */
export async function knownPeople(e: AuthEnv): Promise<{ email: string; name: string }[]> {
	const byEmail = new Map<string, string>();
	const trip = await e.DB.prepare("SELECT email, name FROM trip_users").all<{ email: string; name: string }>();
	for (const r of trip.results) byEmail.set(r.email.toLowerCase(), r.name);
	if (e.WATCH_DB) {
		try {
			const w = await e.WATCH_DB.prepare("SELECT email, display_name FROM users LIMIT 1000").all<{ email: string; display_name: string }>();
			for (const r of w.results) {
				const em = (r.email || "").toLowerCase();
				if (em && !byEmail.has(em)) byEmail.set(em, r.display_name || "");
			}
		} catch {
			// watch database unreachable: list trip accounts only
		}
	}
	return [...byEmail].map(([email, name]) => ({ email, name: name.slice(0, 40) })).sort((a, b) => (a.name || a.email).localeCompare(b.name || b.email));
}

/** Who may sign in with this address, and what to call them. Null means not invited. */
export async function allowed(e: AuthEnv, email: string): Promise<{ name: string; watchId: string | null } | null> {
	const inv = await e.DB.prepare("SELECT name FROM trip_invites WHERE email = ?").bind(email).first<{ name: string }>();
	const w = await watchUser(e, email);
	if (!inv && !(w && w.admin)) return null;
	const name = (inv?.name || w?.name || email.split("@")[0]).slice(0, 40);
	return { name, watchId: w?.id ?? null };
}

export async function makeLoginToken(e: AuthEnv, email: string): Promise<string> {
	const token = newToken();
	const now = Date.now();
	await e.DB.batch([
		e.DB.prepare("INSERT INTO trip_login_tokens (token_hash, email, expires_at, created_at) VALUES (?, ?, ?, ?)").bind(await sha256hex(token), email, now + LINK_MS, now),
		e.DB.prepare("DELETE FROM trip_login_tokens WHERE created_at < ?").bind(now - 24 * 3600 * 1000),
	]);
	return token;
}

/** Spend a sign-in link and open a session. Returns the cookie value, or null if the link is bad. */
export async function redeem(e: AuthEnv, token: string): Promise<{ session: string; user: TripUser; isNew: boolean } | null> {
	const now = Date.now();
	const h = await sha256hex(token);
	const t = await e.DB.prepare("UPDATE trip_login_tokens SET used_at = ? WHERE token_hash = ? AND used_at IS NULL AND expires_at > ? RETURNING email").bind(now, h, now).first<{ email: string }>();
	if (!t) return null;
	const ok = await allowed(e, t.email);
	if (!ok) return null; // invite withdrawn since the link was sent
	let user = await e.DB.prepare("SELECT id, email, name FROM trip_users WHERE email = ?").bind(t.email).first<TripUser>();
	let isNew = false;
	if (!user) {
		isNew = true;
		user = { id: crypto.randomUUID(), email: t.email, name: ok.name };
		await e.DB.prepare("INSERT INTO trip_users (id, email, name, watch_user_id, created_at) VALUES (?, ?, ?, ?, ?)").bind(user.id, user.email, user.name, ok.watchId, now).run();
		// Notification emails start on for a new account; "Stop emails" removes the row for good.
		await e.DB.prepare("INSERT OR IGNORE INTO subscribers (voter_id, name, email, token, created_at, active) VALUES (?, ?, ?, ?, ?, 1)").bind(user.id, user.name, user.email, newToken(), now).run();
	}
	const session = newToken().slice(0, 64);
	await e.DB.prepare("INSERT INTO trip_sessions (id_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)").bind(await sha256hex(session), user.id, now + SESSION_MS, now).run();
	return { session, user, isNew };
}

/** The organizer is whoever is an admin in the watch app, checked on every request. */
export async function isOrganizer(e: AuthEnv, email: string): Promise<boolean> {
	const w = await watchUser(e, email.toLowerCase());
	return !!(w && w.admin);
}

const WINDOW = 10 * 60 * 1000;
const IP_LIMIT = 15;

/** Ask for a sign-in link. The caller shows the same answer whether or not the address is invited. */
export async function requestLogin(e: AuthEnv, ip: string, rawEmail: string, origin: string, bg: (p: Promise<unknown>) => Promise<void>): Promise<"ok" | "invalid" | "off" | "limited"> {
	const email = rawEmail.trim().toLowerCase().slice(0, 254);
	if (!validEmail(email)) return "invalid";
	if (!mailOn(e)) return "off";
	const now = Date.now();
	const recent = await e.DB.prepare("SELECT COUNT(*) AS n FROM auth_fails WHERE ip = ? AND ts > ?").bind(ip, now - WINDOW).first<{ n: number }>();
	if ((recent?.n ?? 0) >= IP_LIMIT) return "limited";
	await e.DB.batch([
		e.DB.prepare("INSERT INTO auth_fails (ip, ts) VALUES (?, ?)").bind(ip, now),
		e.DB.prepare("DELETE FROM auth_fails WHERE ts < ?").bind(now - 24 * 3600 * 1000),
	]);
	const sent = await e.DB.prepare("SELECT COUNT(*) AS n FROM trip_login_tokens WHERE email = ? AND created_at > ?").bind(email, now - WINDOW).first<{ n: number }>();
	if ((sent?.n ?? 0) < 3) {
		const who = await allowed(e, email);
		if (who) {
			const token = await makeLoginToken(e, email);
			await bg(sendLoginLink(e, origin, email, token, who.name));
		}
	}
	return "ok";
}
