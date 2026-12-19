/* Open questions, voting and the standing discussion for the Oregon trip page.
   Everything shown from other people is set with textContent, never innerHTML. */
(() => {
const A = window.TRIPAPP, S = A.S, DAYS = A.DAYS;
const API = "/api/trip";
const K = { voter: "trip27.voter", name: "trip27.name", pass: "trip27.pass" };
const store = (s) => ({
  get(k) { try { return s().getItem(k); } catch { return null; } },
  set(k, v) { try { s().setItem(k, v); } catch {} },
  del(k) { try { s().removeItem(k); } catch {} },
});
const ls = store(() => localStorage), ss = store(() => sessionStorage);
const me = { voter: ls.get(K.voter) || crypto.randomUUID(), name: ls.get(K.name) || "", pass: ls.get(K.pass) || "" };
ls.set(K.voter, me.voter);
let admin = ss.get("trip27.admin") || "";
let data = { questions: [], comments: [] }, last = "", loaded = false;
let replyOpen = null;
const $ = (id) => document.getElementById(id);
const joined = () => !!(me.name && (me.pass || admin));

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
      body: JSON.stringify({ action, passcode: me.pass, admin, voter: me.voter, name: me.name, ...extra }),
    });
    const j = await r.json().catch(() => ({ ok: false, error: "Something went wrong." }));
    if (r.status === 401) {
      if (admin) { admin = ""; ss.del("trip27.admin"); } else { me.pass = ""; ls.del(K.pass); }
      render(true);
    }
    return j;
  } catch { return { ok: false, error: "Could not reach the server. Check your connection." }; }
}

async function load() {
  try {
    const r = await fetch(API, { headers: { "x-voter": me.voter }, cache: "no-store" });
    const j = await r.json();
    if (!j.ok) throw 0;
    const s = JSON.stringify(j);
    loaded = true;
    if (s !== last) { last = s; data = j; render(); }
  } catch {
    if (!loaded) { $("qlist").replaceChildren(h("p", { class: "empty" }, "Questions and discussion are not available right now.")); $("dlist").replaceChildren(); }
  }
}

const when = (t) => new Date(t).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

/* join box */
function renderJoin() {
  const box = $("joinbox");
  if (!joined()) {
    const pass = h("input", { id: "j-pass", type: "password", autocomplete: "off", "data-key": "j-pass" });
    const passBox = eye(pass);
    const name = h("input", { id: "j-name", type: "text", maxlength: 40, autocomplete: "nickname", "data-key": "j-name", value: me.name });
    const go = h("button", { type: "submit", class: "primary" }, "Join");
    const mail = h("input", { id: "j-mail", type: "email", maxlength: 254, autocomplete: "email", required: !!data.mail, "data-key": "j-mail" });
    const f = h("form", { class: "panel", onsubmit: async (e) => {
      e.preventDefault();
      const n = name.value.trim(), p = pass.value.trim();
      if (!n) return say("Add your name first.", "err");
      const em = mail.value.trim();
      if (data.mail && !em) return say("Add your email to join.", "err");
      me.name = n; me.pass = p; go.disabled = true;
      const r = await api("check");
      if (r.ok && data.mail) {
        const m = await api("subscribe", { email: em });
        if (!m.ok) { go.disabled = false; me.pass = ""; return say(m.error || "That email did not work.", "err"); }
        say("You're in. Emails will go to " + m.email + ".");
      } else if (r.ok) say("You're in. Welcome, " + n + ".");
      go.disabled = false;
      if (r.ok) { ls.set(K.name, n); ls.set(K.pass, p); load(); render(true); }
      else { me.pass = ""; say(r.error || "That did not work.", "err"); }
    } },
      h("p", { class: "lede" }, "Reading is open to everyone. To vote or post, enter the trip passcode Ken gave you and the name to show."),
      h("div", { class: "row" },
        h("div", {}, h("label", { for: "j-pass" }, "Trip passcode"), passBox),
        h("div", {}, h("label", { for: "j-name" }, "Your name"), name),
        data.mail ? h("div", {}, h("label", { for: "j-mail" }, "Email"), mail) : null,
        h("div", {}, go)),
      data.mail ? h("p", { class: "fine" }, "Your email is required so you hear about replies, tags and new questions. Only Ken can see it, it is never shown on the page, and every email has an unsubscribe link.") : null);
    box.replaceChildren(f);
  } else {
    const name = h("input", { id: "j-name", type: "text", maxlength: 40, "data-key": "j-name", value: me.name });
    const save = h("button", { type: "submit", class: "small" }, "Save name");
    const org = admin
      ? h("div", { class: "who" }, h("span", {}, "Organizer tools are on. You can decide questions and remove comments."), h("button", { type: "button", class: "small quiet", onclick: () => { admin = ""; ss.del("trip27.admin"); render(true); } }, "Turn off"))
      : h("details", { class: "add", "data-key": "org" }, h("summary", {}, "Organizer"),
          h("form", { onsubmit: async (e) => {
            e.preventDefault();
            const v = $("o-pass").value.trim(); if (!v) return;
            admin = v;
            const r = await api("check");
            if (r.ok && r.admin) { ss.set("trip27.admin", v); say("Organizer tools on."); render(true); }
            else { admin = ""; say("That is not the organizer passcode.", "err"); }
          } }, h("label", { for: "o-pass" }, "Organizer passcode"), eye(h("input", { id: "o-pass", type: "password", autocomplete: "off" })), h("button", { type: "submit", class: "small" }, "Unlock")));
    box.replaceChildren(h("div", { class: "panel" },
      h("form", { class: "row", onsubmit: (e) => { e.preventDefault(); const n = name.value.trim(); if (!n) return; me.name = n; ls.set(K.name, n); say("Name saved."); render(true); } },
        h("div", {}, h("label", { for: "j-name" }, "Posting as"), name), h("div", {}, save),
        h("div", {}, h("button", { type: "button", class: "small quiet", onclick: () => { me.pass = ""; ls.del(K.pass); admin = ""; ss.del("trip27.admin"); render(true); } }, "Leave"))),
      mailRow(),
      org));
  }
}

/* optional email updates (only when the server has mail turned on) */
function mailRow() {
  if (!data.mail) return null;
  if (data.email) {
    return h("div", { class: "who" }, h("span", {}, "Email updates go to " + data.email + "."),
      h("button", { type: "button", class: "small quiet", onclick: async () => {
        const r = await api("unsubscribe_me");
        say(r.ok ? "Your email was removed." : (r.error || "That did not work."), r.ok ? "ok" : "err");
        load();
      } }, "Stop emails"));
  }
  const em = h("input", { id: "m-mail", type: "email", maxlength: 254, autocomplete: "email", placeholder: "you@example.com", "data-key": "m-mail" });
  return h("form", { class: "row", onsubmit: async (e) => {
    e.preventDefault();
    const v = em.value.trim(); if (!v) return;
    const r = await api("subscribe", { email: v });
    say(r.ok ? "Done. Emails will go to " + r.email + "." : (r.error || "That did not work."), r.ok ? "ok" : "err");
    if (r.ok) load();
  } },
    h("div", {}, h("label", { for: "m-mail" }, "Email me about replies, tags and new questions"), em),
    h("div", {}, h("button", { type: "submit", class: "small" }, "Save email")),
    h("p", { class: "fine" }, "Only Ken can see it, it is never shown on the page, and every email has an unsubscribe link."));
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
        title: joined() ? "" : "Join above to vote",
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
    if (!joined() && open) card.append(h("p", { class: "lock" }, "Join above to vote."));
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
  if (!joined()) box.replaceChildren(h("p", { class: "lock" }, "Join above to post."));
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
