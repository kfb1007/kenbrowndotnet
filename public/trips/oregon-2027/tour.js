/* Tour of the Oregon trip page. Shows on every visit until the person ticks "Don't show me this tour again";
   "Take the tour" in the header always replays it.
   No inline styles: the card is docked by CSS and the highlighted part gets a class. */
(() => {
const KEY = "trip27.tour.off";
const get = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const set = (on) => { try { if (on) localStorage.setItem(KEY, "1"); else localStorage.removeItem(KEY); } catch {} };
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s) => document.querySelector(s);

const STEPS = [
  { at: "#join", title: "Your account", text: "You are signed in. Change the name shown on your posts, turn email updates on or off, or sign out. Next time, open this page and ask for a new link if your sign-in has expired." },
  { at: ".controls", title: "Watch the trip", text: "Press Play to follow the route stop by stop, or use Back and Next to step through at your own pace. The numbered pins are the stops." },
  { at: "#narr", opt: true, title: "Hear the trip narrated", text: "Turn Narration on to have a guide talk you through every stop while the map follows along. Play pauses and resumes it, and Back and Next skip the narration to that stop. It stays off until you turn it on, so check your sound." },
  { at: "#days", title: "Jump to any day", text: "Pick a day to fly the map there, or choose Whole trip to see everything at once." },
  { at: "#card", title: "Every stop has a card", text: "It shows the photo, timing, hike stats and what comes next." },
  { at: "#cal", title: "The trip calendar", text: "Each day laid out by the hour. Tap a stop to jump the map to it. Striped blocks are drives." },
  { at: "#questions", title: "Vote on open questions", text: "Pick your option on each question. You can change your vote until Ken marks the question decided. Use \"Suggest another option\" or \"Propose a new question\" to add your own." },
    { at: "#discussion", title: "Join the discussion", text: "One open thread for the whole trip. Write a comment about anything, and press Reply under someone else's comment to answer them." },
];

let i = 0, card = null, hl = null, opener = null, steps = STEPS;
// Optional steps show only when their part of the page is visible (Narration appears only once its audio exists).
const visible = (s) => { const e = $(s.at); return !!e && !e.hidden; };

function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

function clear() { if (hl) { hl.classList.remove("tour-hl"); hl = null; } }

function close() {
  clear();
  if (card) { card.remove(); card = null; }
  document.removeEventListener("keydown", onKey, true);
  if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
}

function onKey(e) {
  if (e.key === "Escape") { e.preventDefault(); close(); }
}

function show(n) {
  i = n;
  const s = steps[i], target = $(s.at);
  clear();
  if (target) {
    hl = target; hl.classList.add("tour-hl");
    const big = target.getBoundingClientRect().height > innerHeight * 0.6;
    target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: big ? "start" : "center" });
  }
  const last = i === steps.length - 1;
  const next = el("button", "primary", last ? "Done" : "Next");
  next.type = "button";
  next.addEventListener("click", () => (last ? close() : show(i + 1)));
  const back = el("button", "", "Back");
  back.type = "button"; back.disabled = i === 0;
  back.addEventListener("click", () => show(i - 1));
  const skip = el("button", "quiet", "Skip tour");
  skip.type = "button";
  skip.addEventListener("click", () => close());

  const fresh = el("div", "tour", null);
  fresh.setAttribute("role", "dialog");
  fresh.setAttribute("aria-labelledby", "tour-title");
  fresh.setAttribute("aria-describedby", "tour-text");
  const count = el("p", "tour-n", `Step ${i + 1} of ${steps.length}`);
  const title = el("h2", "tour-t", s.title); title.id = "tour-title";
  const text = el("p", "tour-x", s.text); text.id = "tour-text";
  const row = el("div", "tour-r", null);
  row.append(skip, back, next);
  const off = el("label", "tour-off", null);
  const box = el("input", "", null); box.type = "checkbox"; box.checked = !!get();
  box.addEventListener("change", () => set(box.checked));
  off.append(box, document.createTextNode(" Don't show me this tour again"));
  fresh.append(count, title, text, row, off);
  if (card) card.replaceWith(fresh); else document.body.append(fresh);
  card = fresh;
  next.focus({ preventScroll: true });
}

function start() {
  if (card) return;
  steps = STEPS.filter((s) => !s.opt || visible(s));
  // The map plays by itself; hold it while the tour talks.
  const play = document.getElementById("play");
  if (play && play.textContent === "Pause") play.click();
  opener = document.activeElement && document.activeElement !== document.body ? document.activeElement : $("#tour-open");
  document.addEventListener("keydown", onKey, true);
  show(0);
}

const btn = document.getElementById("tour-open");
if (btn) btn.addEventListener("click", start);
if (!get() && !location.hash) setTimeout(start, reduce ? 300 : 1800);
})();
