/* Tour of the Flourishing Flashcards page, built the same way as the Oregon trip tour.
   Shows on every visit until the person ticks "Don't show me this tour again";
   "Take the tour" in the header always replays it.
   No inline styles: the card is docked by CSS and the highlighted part gets a class. */
(() => {
const KEY = "flourishing-flashcards.tour.off";
const get = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const set = (on) => { try { if (on) localStorage.setItem(KEY, "1"); else localStorage.removeItem(KEY); } catch {} };
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s) => document.querySelector(s);

const STEPS = [
  { at: "#modes", title: "Pick how to study", text: "Flip shows a term, then its meaning. Fill in, Choice and Match quiz you. Mixed, where you start, deals a set of 20 items that blends all four." },
  { at: "#chips", title: "Choose a topic", text: "Study one topic, or All of them. Still learning only keeps just the cards you haven't marked Got it yet." },
  { at: "#stage", title: "This is your card", text: "Tap a flip card to see the answer. On quiz items, type or pick your answer right on the card and it tells you at once whether you got it." },
  { at: "#controls", opt: true, title: "Rate yourself", text: "After you flip a card, tap Got it if you knew it or Still learning if you didn't. Missed quiz answers land in the Still learning pile too." },
  { at: ".meta", title: "Track your progress", text: "See where you are in the set and your score. The green bar fills as you master cards. Your progress is saved in this browser, so it is still here next time." },
  { at: ".nav", title: "Move through the deck", text: "Previous and Next step through the cards, and the arrow keys do the same. Shuffle reorders the deck; in Mixed it deals a new set." },
  { at: ".export", title: "Take the cards with you", text: "Download every card as a CSV for Excel, Google Sheets or Anki. It includes your Got it and Still learning marks." },
];

let i = 0, card = null, hl = null, opener = null, steps = STEPS;
// Optional steps show only when their part of the page is visible (the rating buttons appear only on flip cards).
const visible = (s) => { const e = $(s.at); return !!e && !e.hidden; };

function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

function clear() { if (hl) { hl.classList.remove("tour-hl"); hl = null; } }

function close() {
  clear();
  if (card) { card.remove(); card = null; }
  document.removeEventListener("keydown", onKey, true);
  if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
}

// Escape closes the tour. Keys pressed inside the tour card stay there, so the deck's
// shortcuts (arrows, 1 and 2) don't move or rate cards behind it.
function onKey(e) {
  if (e.key === "Escape") { e.preventDefault(); close(); return; }
  if (card && card.contains(e.target)) e.stopPropagation();
}

function show(n) {
  i = n;
  const s = steps[i], target = $(s.at);
  clear();
  if (target && !target.hidden) {
    hl = target; hl.classList.add("tour-hl");
    const big = target.getBoundingClientRect().height > innerHeight * 0.6;
    target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: big ? "start" : "center" });
  }
  const last = i === steps.length - 1;
  const next = el("button", "btn primary", last ? "Done" : "Next");
  next.type = "button";
  next.addEventListener("click", () => (last ? close() : show(i + 1)));
  const back = el("button", "btn", "Back");
  back.type = "button"; back.disabled = i === 0;
  back.addEventListener("click", () => show(i - 1));
  const skip = el("button", "btn quiet", "Skip tour");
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
  opener = document.activeElement && document.activeElement !== document.body ? document.activeElement : $("#tour-open");
  document.addEventListener("keydown", onKey, true);
  show(0);
}

const btn = document.getElementById("tour-open");
if (btn) btn.addEventListener("click", start);
if (!get() && !location.hash) setTimeout(start, reduce ? 300 : 1800);
})();
