/* Open questions, voting and the standing discussion for the Oregon trip page.
   Everything shown from other people is set with textContent, never innerHTML. */
(() => {
const A = window.TRIPAPP, S = A.S, DAYS = A.DAYS;
const API = "/api/trip";
const store = (s) => ({
  get(k) { try { return s().getItem(k); } catch { return null; } },
  set(k, v) { try { s().setItem(k, v); } catch {} },
  del(k) { try { s().removeItem(k); } catch {} },
});
const ls = store(() => localStorage), ss = store(() => sessionStorage);
const me = { name: "" }; // set from the server once signed in
let invites = [], sentTo = "";
let admin = ss.get("trip27.admin") || "";
let data = { questions: [], comments: [] }, last = "", loaded = false;
let replyOpen = null;
const $ = (id) => document.getElementById(id);
const joined = () => !!data.me;

const h = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [a, v] of Object.entries(props)) {
    if (a === "class") e.className = v;
    else if (a.startsWith("on")) e.addEventListener(a.slice(2), v);
    else if (v === true) e.setAttribute(a, "");
    else if (v !== false && v != null) e.setAttribute(a, v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) e.append(c);
  return e;
};

/* Passcode field with an eye button that shows or hides what was typed. */
const SVGNS = "http://www.w3.org/2000/svg";
function eye(input) {
  const mk = (t, a) => { const e = document.createElementNS(SVGNS, t); for (const k in a) e.setAttribute(k, a[k]); return e; };
  const svg = mk("svg", { viewBox: "0 0 24 24", width: "22", height: "22", fill: "none", stroke: "currentColor", "stroke-width": "2", "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" });
  svg.append(mk("path", { d: "M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" }), mk("circle", { cx: "12", cy: "12", r: "3" }), mk("path", { class: "slash", d: "M3 3l18 18" }));
  const b = h("button", { type: "button", class: "eye", "aria-label": "Show passcode", "aria-pressed": "false", title: "Show passcode" }, svg);
  b.addEventListener("click", () => {
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    b.setAttribute("aria-pressed", show ? "true" : "false");
    b.setAttribute("aria-label", show ? "Hide passcode" : "Show passcode");
    b.title = show ? "Hide passcode" : "Show passcode";
    b.classList.toggle("on", show);
    input.focus({ preventScroll: true });
  });
  return h("div", { class: "pw" }, input, b);
}

/* messages */
let toastTimer = 0;
function say(text, kind = "ok") {
  let t = $("toast");
  if (!t) { t = h("div", { id: "toast", class: "toast", role: "status" }); document.body.append(t); }
  t.className = "toast " + kind; t.textContent = text; t.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, kind === "err" ? 7000 : 3000);
}

async function api(action, extra = {}) {
  try {
    const r = await fetch(API, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action, admin, ...extra }),
    });
    const j = await r.json().catch(() => ({ ok: false, error: "Something went wrong." }));
    if (r.status === 401) {
      if (admin && /organizer/i.test(j.error || "")) { admin = ""; ss.del("trip27.admin"); render(true); }
      else load(); // the session ended: show the sign-in box again
    }
    return j;
  } catch { return { ok: false, error: "Could not reach the server. Check your connection." }; }
}

async function load() {
  try {
    const r = await fetch(API, { cache: "no-store" });
    const j = await r.json();
    if (!j.ok) throw 0;
    const s = JSON.stringify(j);
    loaded = true;
    me.name = j.me ? j.me.name : "";
    if (s !== last) { last = s; data = j; if (admin && j.me && !invites.length) await loadInvites(); render(); }
  } catch {
    if (!loaded) { $("qlist").replaceChildren(h("p", { class: "empty" }, "Questions and discussion are not available right now.")); $("dlist").replaceChildren(); }
  }
}

const when = (t) => new Date(t).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

/* sign in (email link), account row, organizer tools */
function renderJoin() {
  const box = $("joinbox");
  if (!joined()) {
    if (!data.mail && loaded) { box.replaceChildren(h("p", { class: "lock" }, "Sign-in is not switched on yet. You can read everything; posting and voting open soon.")); return; }
    const mail = h("input", { id: "j-mail", type: "email", maxlength: 254, autocomplete: "email", required: true, "data-key": "j-mail" });
    const go = h("button", { type: "submit", class: "primary" }, "Email me a sign-in link");
    const f = h("form", { class: "panel", onsubmit: async (e) => {
      e.preventDefault();
      const em = mail.value.trim(); if (!em) return;
      go.disabled = true;
      const r = await api("login_request", { email: em });
      go.disabled = false;
      if (r.ok) { sentTo = em; render(true); } else say(r.error || "That did not work.", "err");
    } },
      h("p", { class: "lede" }, "Anyone can read. To vote or post, sign in with the email address Ken invited. We email you a one-time link, so there is no password to remember."),
      sentTo
        ? h("p", { class: "lede" }, "If " + sentTo + " is on the invite list, a sign-in link is on its way. It works once and lasts 15 minutes. Check spam if it does not arrive.")
        : null,
      h("div", { class: "row" },
        h("div", {}, h("label", { for: "j-mail" }, "Your email"), mail),
        h("div", {}, go)));
    box.replaceChildren(f);
  } else {
    const name = h("input", { id: "j-name", type: "text", maxlength: 40, "data-key": "j-name", value: me.name });
    const save = h("button", { type: "submit", class: "small" }, "Save name");
    const org = admin ? organizerPanel() : h("details", { class: "add", "data-key": "org" }, h("summary", {}, "Organizer"),
      h("form", { class: "acct-org", onsubmit: async (e) => {
        e.preventDefault();
        const v = $("o-pass").value.trim(); if (!v) return;
        admin = v;
        const r = await api("check");
        if (r.ok) { ss.set("trip27.admin", v); await loadInvites(); say("Organizer tools on."); render(true); }
        else { admin = ""; say("That is not the organizer passcode.", "err"); }
      } }, h("label", { for: "o-pass" }, "Organizer passcode"), eye(h("input", { id: "o-pass", type: "password", autocomplete: "off" })), h("button", { type: "submit", class: "small" }, "Unlock")));
    box.replaceChildren(h("div", { class: "panel acct" },
      h("div", { class: "acct-top" },
        h("form", { class: "acct-name", onsubmit: async (e) => {
          e.preventDefault(); const n = name.value.trim(); if (!n) return;
          const r = await api("set_name", { name: n });
          if (r.ok) { say("Name saved."); await load(); } else say(r.error || "That did not work.", "err");
        } }, h("div", { class: "grow" }, h("label", { for: "j-name" }, "Signed in as"), name), save),
        h("button", { type: "button", class: "small quiet", onclick: async () => { await api("logout"); admin = ""; ss.del("trip27.admin"); invites = []; await load(); render(true); } }, "Sign out")),
      mailRow(),
      h("div", { class: "acct-sec" }, org)));
  }
}

async function loadInvites() {
  const r = await api("invites");
  invites = r.ok ? r.invites : [];
}
function organizerPanel() {
  const em = h("input", { id: "iv-mail", type: "email", maxlength: 254, required: true, autocomplete: "off" });
  const nm = h("input", { id: "iv-name", type: "text", maxlength: 40, autocomplete: "off" });
  return h("div", { class: "who" },
    h("span", {}, "Organizer tools are on. You can decide questions, remove comments and invite people."),
    h("button", { type: "button", class: "small quiet", onclick: () => { admin = ""; ss.del("trip27.admin"); invites = []; render(true); } }, "Turn off"),
    h("div", { class: "invites" },
      h("h3", {}, "Invited travelers"),
      invites.length
        ? h("ul", {}, invites.map((i) => h("li", {}, (i.name ? i.name + " " : "") + "<" + i.email + ">", " ",
            h("button", { type: "button", class: "small quiet danger", onclick: async () => {
              if (!confirm("Remove " + i.email + "? They are signed out.")) return;
              const r = await api("invite_remove", { email: i.email });
              if (!r.ok) say(r.error, "err"); await loadInvites(); render(true);
            } }, "Remove"))))
        : h("p", { class: "fine" }, "No one invited yet."),
      h("form", { class: "row", onsubmit: async (e) => {
        e.preventDefault();
        const r = await api("invite_add", { email: em.value.trim(), inviteName: nm.value.trim() });
        if (!r.ok) return say(r.error || "That did not work.", "err");
        say("Invited. They can now ask for a sign-in link."); await loadInvites(); render(true);
      } },
        h("div", {}, h("label", { for: "iv-mail" }, "Email to invite"), em),
        h("div", {}, h("label", { for: "iv-name" }, "Name (optional)"), nm),
        h("div", {}, h("button", { type: "submit", class: "small" }, "Invite")))));
}

/* optional email updates (only when the server has mail turned on) */
function mailRow() {
  if (!data.mail) return null;
  if (data.email) {
    return h("div", { class: "who acct-sec" }, h("span", {}, "Email updates go to " + data.email + "."),
      h("button", { type: "button", class: "small quiet", onclick: async () => {
        const r = await api("unsubscribe_me");
        say(r.ok ? "Email updates are off." : (r.error || "That did not work."), r.ok ? "ok" : "err");
        load();
      } }, "Stop emails"));
  }
  return h("div", { class: "who acct-sec" }, h("span", {}, "Email updates are off."),
    h("button", { type: "button", class: "small quiet", onclick: async () => {
      const r = await api("subscribe");
      say(r.ok ? "Email updates are on." : (r.error || "That did not work."), r.ok ? "ok" : "err");
      load();
    } }, "Turn on"));
}

/* open questions */
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
function renderQuestions() {
  const list = $("qlist");
  if (!data.questions.length) { list.replaceChildren(h("p", { class: "empty" }, "No open questions yet.")); }
  else list.replaceChildren(...data.questions.map((q) => {
    const total = q.options.reduce((n, o) => n + o.voters.length, 0);
    const open = q.status === "open";
    const card = h("article", { class: "q", id: "q-" + q.id },
      h("h3", {}, q.title, h("span", { class: "chip" + (open ? "" : " decided") }, open ? "Open" : "Decided")),
      q.detail ? h("p", { class: "detail" }, q.detail) : null);
    q.options.forEach((o) => {
      const n = o.voters.length, pct = total ? Math.round((n / total) * 100) : 0;
      const mine = q.mine === o.id, win = q.decided_option === o.id;
      const bar = h("div", { class: "bar", "aria-hidden": "true" }, h("i", { "data-st": `width:${pct}%` }));
      const vote = h("button", {
        type: "button", class: mine ? "primary" : "", "aria-pressed": mine ? "true" : "false", disabled: !open || !joined(),
        title: joined() ? "" : "Sign in above to vote",
        onclick: async () => {
          const r = mine ? await api("unvote", { question: q.id }) : await api("vote", { question: q.id, option: o.id });
          if (!r.ok) say(r.error, "err"); await load();
        },
      }, mine ? "Your vote" : "Vote");
      const acts = h("div", { class: "acts" }, vote,
        admin && open ? h("button", { type: "button", class: "small", onclick: async () => { if (!confirm("Make this the decision?")) return; const r = await api("decide", { question: q.id, option: o.id }); if (!r.ok) say(r.error, "err"); await load(); } }, "Decide") : null,
        admin ? h("button", { type: "button", class: "small danger", onclick: async () => { if (!confirm("Delete this option and its votes?")) return; const r = await api("delete_option", { id: o.id }); if (!r.ok) say(r.error, "err"); await load(); } }, "Delete") : null);
      const el = h("div", { class: "opt" + (mine ? " mine" : "") + (win ? " win" : "") },
        h("div", {}, h("h4", {}, o.label, win ? " (decision)" : ""), o.detail ? h("p", {}, o.detail) : null, o.stats ? h("p", { class: "st" }, o.stats) : null, o.why ? h("p", { class: "st" }, o.why) : null,
          o.created_by && o.created_by !== "Ken" ? h("p", { class: "by" }, "Suggested by " + o.created_by) : null),
        acts, bar,
        h("div", { class: "tally" }, h("b", {}, plural(n, "vote") + (total ? ` (${pct}%)` : "")), n ? ": " + o.voters.join(", ") : ""));
      card.append(el);
    });
    if (!joined() && open) card.append(h("p", { class: "lock" }, "Sign in above to vote."));
    if (open && joined()) {
      card.append(h("details", { class: "add", "data-key": "ao-" + q.id }, h("summary", {}, "Suggest another option"),
        h("form", { onsubmit: async (e) => {
          e.preventDefault();
          const l = $("ao-l-" + q.id), d = $("ao-d-" + q.id);
          const r = await api("add_option", { question: q.id, label: l.value, detail: d.value });
          if (!r.ok) return say(r.error, "err");
          l.value = ""; d.value = ""; say("Option added."); await load();
        } },
          h("div", {}, h("label", { for: "ao-l-" + q.id }, "Option"), h("input", { id: "ao-l-" + q.id, "data-key": "ao-l-" + q.id, maxlength: 140, required: true })),
          h("div", {}, h("label", { for: "ao-d-" + q.id }, "Details (optional)"), h("textarea", { id: "ao-d-" + q.id, "data-key": "ao-d-" + q.id, maxlength: 1000 })),
          h("div", {}, h("button", { type: "submit", class: "small primary" }, "Add option")))));
    }
    card.append(h("div", { class: "acts" },
      admin && !open ? h("button", { type: "button", class: "small", onclick: async () => { const r = await api("reopen", { question: q.id }); if (!r.ok) say(r.error, "err"); await load(); } }, "Reopen") : null,
      admin ? h("button", { type: "button", class: "small danger", onclick: async () => { if (!confirm("Delete this whole question?")) return; const r = await api("delete_question", { id: q.id }); if (!r.ok) say(r.error, "err"); await load(); } }, "Delete question") : null));
    return card;
  }));

  const add = $("qadd");
  if (!joined()) { add.replaceChildren(); return; }
  add.replaceChildren(h("details", { class: "add", "data-key": "nq" }, h("summary", {}, "Propose a new question"),
    h("form", { class: "panel", onsubmit: async (e) => {
      e.preventDefault();
      const r = await api("add_question", { title: $("nq-t").value, detail: $("nq-d").value, options: $("nq-o").value.split("\n") });
      if (!r.ok) return say(r.error, "err");
      $("nq-t").value = ""; $("nq-d").value = ""; $("nq-o").value = ""; say("Question added."); await load();
    } },
      h("div", {}, h("label", { for: "nq-t" }, "Question"), h("input", { id: "nq-t", "data-key": "nq-t", maxlength: 140, required: true })),
      h("div", {}, h("label", { for: "nq-d" }, "Details (optional)"), h("textarea", { id: "nq-d", "data-key": "nq-d", maxlength: 1000 })),
      h("div", {}, h("label", { for: "nq-o" }, "Options, one per line (at least two)"), h("textarea", { id: "nq-o", "data-key": "nq-o", required: true })),
      h("div", {}, h("button", { type: "submit", class: "small primary" }, "Add question")))));
}

/* @mentions: names come from people who have posted or voted */
const knownNames = () => {
  const seen = new Map();
  const add = (n) => { if (n && typeof n === "string") { const k = n.trim().toLowerCase(); if (k && !seen.has(k)) seen.set(k, n.trim()); } };
  data.comments.forEach((c) => { if (!c.deleted) add(c.name); });
  data.questions.forEach((q) => q.options.forEach((o) => o.voters.forEach(add)));
  add(me.name);
  return [...seen.values()];
};
const reEsc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function bodyNodes(text) {
  const names = knownNames().sort((a, b) => b.length - a.length);
  if (!names.length) return [text];
  const re = new RegExp("(^|[^\\w])@(" + names.map(reEsc).join("|") + ")(?![\\w])", "gi");
  const out = []; let i = 0, m;
  while ((m = re.exec(text))) {
    const at = m.index + m[1].length;
    if (at > i) out.push(text.slice(i, at));
    out.push(h("span", { class: "mention" + (m[2].toLowerCase() === me.name.trim().toLowerCase() ? " me" : "") }, "@" + m[2]));
    i = at + 1 + m[2].length;
  }
  if (i < text.length) out.push(text.slice(i));
  return out;
}
function attachMentions(ta) {
  const list = h("div", { class: "mlist", role: "listbox", hidden: true });
  let items = [], idx = 0;
  const close = () => { list.hidden = true; items = []; };
  const pick = (name) => {
    const pos = ta.selectionStart, before = ta.value.slice(0, pos), after = ta.value.slice(pos);
    const m = /(^|\s)@([^\n@]{0,40})$/.exec(before); if (!m) return close();
    const start = before.length - m[2].length - 1;
    ta.value = before.slice(0, start) + "@" + name + " " + after;
    const np = start + name.length + 2; ta.setSelectionRange(np, np); close(); ta.focus();
  };
  const paint = () => list.replaceChildren(...items.map((n, i) => h("button", { type: "button", role: "option", class: "mopt" + (i === idx ? " on" : ""), "aria-selected": i === idx ? "true" : "false", onmousedown: (e) => { e.preventDefault(); pick(n); } }, "@" + n)));
  const update = () => {
    const before = ta.value.slice(0, ta.selectionStart), m = /(^|\s)@([^\n@]{0,40})$/.exec(before);
    if (!m) return close();
    const q = m[2].toLowerCase(), mine = me.name.trim().toLowerCase();
    items = knownNames().filter((n) => n.toLowerCase() !== mine && n.toLowerCase().startsWith(q)).slice(0, 6);
    if (!items.length) return close();
    idx = Math.min(idx, items.length - 1); paint(); list.hidden = false;
  };
  ta.addEventListener("input", update);
  ta.addEventListener("click", update);
  ta.addEventListener("blur", () => setTimeout(close, 120));
  ta.addEventListener("keydown", (e) => {
    if (list.hidden) return;
    if (e.key === "ArrowDown") { e.preventDefault(); idx = (idx + 1) % items.length; paint(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); idx = (idx - 1 + items.length) % items.length; paint(); }
    else if (e.key === "Enter" || e.key === "Tab") { e.preventDefault(); pick(items[idx]); }
    else if (e.key === "Escape") { e.preventDefault(); close(); }
  });
  ta.setAttribute("aria-autocomplete", "list");
  return list;
}

/* discussion */
function renderDiscussion() {
  const box = $("dcompose");
  if (!joined()) box.replaceChildren(h("p", { class: "lock" }, "Sign in above to post."));
  else {
    const ta = h("textarea", { id: "c-body", "data-key": "c-body", maxlength: 2000, required: true, placeholder: "Question, suggestion or note for the group. Type @ to tag someone." });
    const mlist = attachMentions(ta);
    box.replaceChildren(h("form", { class: "panel", onsubmit: async (e) => {
      e.preventDefault();
      const r = await api("comment", { body: ta.value });
      if (!r.ok) return say(r.error, "err");
      ta.value = ""; say("Posted."); await load();
    } },
      h("div", {}, h("label", { for: "c-body" }, "Your comment"), ta, mlist),
      h("div", {}, h("button", { type: "submit", class: "primary" }, "Post"))));
  }

  const top = data.comments.filter((c) => !c.parent_id).sort((a, b) => b.created_at - a.created_at);
  const replies = (id) => data.comments.filter((c) => c.parent_id === id).sort((a, b) => a.created_at - b.created_at);
  const node = (c, isReply) => {
    const el = h("div", { class: "cm", id: "c-" + c.id });
    el.append(h("div", { class: "meta" }, c.deleted ? null : h("b", {}, c.name), h("span", {}, when(c.created_at)),));
    el.append(c.deleted ? h("p", { class: "body gone" }, "Deleted") : h("p", { class: "body" }, bodyNodes(c.body)));
    const acts = h("div", { class: "acts" });
    if (!c.deleted && joined() && !isReply) acts.append(h("button", { type: "button", class: "small quiet", onclick: () => { replyOpen = replyOpen === c.id ? null : c.id; renderDiscussion(); } }, "Reply"));
    if (!c.deleted && (c.mine || admin)) acts.append(h("button", { type: "button", class: "small quiet danger", onclick: async () => {
      if (!confirm("Delete this comment?")) return;
      const r = c.mine && !admin ? await api("delete_own_comment", { id: c.id }) : await api("delete_comment", { id: c.id });
      if (!r.ok) say(r.error, "err"); await load();
    } }, "Delete"));
    if (acts.children.length) el.append(acts);
    if (!isReply && replyOpen === c.id) {
      const ta = h("textarea", { id: "r-" + c.id, "data-key": "r-" + c.id, maxlength: 2000, required: true, "aria-label": "Your reply" });
      const rlist = attachMentions(ta);
      el.append(h("form", { onsubmit: async (e) => {
        e.preventDefault();
        const r = await api("comment", { body: ta.value, parent: c.id });
        if (!r.ok) return say(r.error, "err");
        replyOpen = null; say("Posted."); await load();
      } }, ta, rlist, h("div", {}, h("button", { type: "submit", class: "small primary" }, "Send reply"))));
    }
    if (!isReply) { const rs = replies(c.id); if (rs.length) el.append(h("div", { class: "re" }, rs.map((x) => node(x, true)))); }
    return el;
  };
  $("dlist").replaceChildren(...(top.length ? top.map((c) => node(c, false)) : [h("p", { class: "empty" }, "No comments yet. Start the thread.")]));
}

/* draft-safe render */
function render(force) {
  const keep = {}, opened = {};
  document.querySelectorAll("[data-key]").forEach((e) => { if (e.tagName === "DETAILS") opened[e.dataset.key] = e.open; else keep[e.dataset.key] = e.value; });
  const ae = document.activeElement, fk = ae && ae.dataset && ae.dataset.key, pos = ae && ae.selectionStart;
  renderJoin(); renderQuestions(); renderDiscussion();
  document.querySelectorAll("[data-key]").forEach((e) => {
    const k = e.dataset.key;
    if (e.tagName === "DETAILS") { if (opened[k]) e.open = true; }
    else if (keep[k] != null && keep[k] !== "" && e.tagName !== "SELECT") e.value = keep[k];
    else if (keep[k] != null && e.tagName === "SELECT" && !force) { e.value = keep[k]; }
  });
  if (fk) { const e = document.querySelector(`[data-key="${CSS.escape(fk)}"]`); if (e) { e.focus(); try { if (pos != null) e.setSelectionRange(pos, pos); } catch {} } }
}


load();
setInterval(() => { if (!document.hidden) load(); }, 30000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) load(); });
})();
