(() => {
"use strict";
const CARDS = [
["Ends & happiness","End (telos)","The goal for which an action is done. Every action and choice aims at some good.","NE I.1; ST I-II q.1 a.1"],
["Ends & happiness","Final end","The end wanted for itself alone, for whose sake everything else is wanted. Without one, desire would never stop and nothing would begin.","NE I.2; ST I-II q.1 a.4"],
["Ends & happiness","Teleology","Explaining a thing by its purpose: the acorn by the oak it becomes, a human being by the life it is meant to live.","NE I.7"],
["Ends & happiness","Eudaimonia","Happiness as flourishing: a fully realized life, not a good mood. Everyone agrees on the name; they disagree on what it consists in.","NE I.4, 1095a17–22"],
["Ends & happiness","Aristotle’s definition of happiness","Activity of the soul in accord with virtue, over a complete life.","NE I.7, 1098a16–18"],
["Ends & happiness","Why isn’t pleasure the final end?","A life of pleasure alone suits cattle, not humans. Pleasures often end sadly, bring guilt, and leave the intellect unfilled.","NE I.5, 1095b19–20; ST I-II q.2 a.6"],
["Ends & happiness","Why isn’t wealth the final end?","Wealth is always wanted for something else. Once we have it, we see how little it satisfies and want more.","NE I.5, 1096a5–7; ST I-II q.2 a.1"],
["Ends & happiness","Why aren’t honor and fame happiness?","Honor comes from outside and follows goodness rather than causing it. Fame is unstable and can be ruined by false report.","ST I-II q.2 a.2–3"],
["Ends & happiness","Four reasons created goods fail","They can be lost, bad people have them, they can harm us when misused, and they come by luck.","ST I-II q.2 a.4"],
["Ends & happiness","Participated vs. universal good","Created things only share in goodness, as a hot pan shares the fire’s heat. Only God is goodness itself, so only God fully satisfies the will.","ST I-II q.2 a.8"],
["Ends & happiness","Imperfect happiness","The happiness possible in this life: contemplation first, then virtuous action, lived with friends. It can be lost.","ST I-II q.3 a.5; q.4 a.8; q.5 a.3"],
["Ends & happiness","Perfect happiness","The vision of the divine essence, seeing God “face to face.” It fully stills desire and cannot be lost.","ST I-II q.3 a.8; 1 Cor 13:12"],
["Ends & happiness","Is happiness created or uncreated?","Both, from two angles. Its object, God, is uncreated. Our possession of God is a created act in us, as a miser wants both money and his having of it.","ST I-II q.3 a.1"],
["Ends & happiness","Augustine’s formula for happiness","Happy is the one who has all he wants and wants nothing amiss. Having what is wrongly wanted is depravity; wanting the good without having it is frustration.","Augustine, De Trinitate XIII.5; ST I-II q.5 a.8 ad 3"],

["Human nature","Function argument (ergon)","Things flourish by doing their characteristic activity well, as a lyre player by playing well. The characteristic human activity is reason.","NE I.7, 1097b22–1098a18"],
["Human nature","Reason","The power to know truth and direct action, working through intellect and will. It includes ordering the emotions, not just logic.","NE I.7, I.13"],
["Human nature","Intellect","The power that grasps what is true. Aquinas calls it the highest human power, where happiness essentially lies.","ST I-II q.3 a.4"],
["Human nature","Will","The rational appetite: it desires what the intellect presents as good. In happiness, delight comes to rest in the will.","ST I-II q.3 a.4"],
["Human nature","Speculative vs. practical intellect","Knowing for its own sake (contemplation) vs. knowing in order to act well (prudence).","NE VI; ST I-II q.3 a.5"],
["Human nature","Truth","The agreement of the mind with reality. The intellect’s object is the universal true, as the will’s is the universal good.","ST I-II q.2 a.8"],
["Human nature","Contemplation","Loving attention to truth, above all to God. The highest activity open to us and a foretaste of heaven.","NE X.7; ST I-II q.3 a.5"],
["Human nature","Social (political) animal","Humans need others to flourish, so friendship is part of the good life, not an extra.","Politics I.2, 1253a2; NE IX.9"],

["Virtue & vice","Habit (hexis / habitus)","A stable disposition built by repeated acts. “Second nature,” not mere routine.","NE II.1; ST I-II q.49"],
["Virtue & vice","Virtue (aretē)","A good habit that lets us think, choose and feel well reliably, easily, and with pleasure, or at least without pain.","NE II.6, 1106b36–1107a2"],
["Virtue & vice","The mean","Moral virtue lies between excess and deficiency. Courage sits between rashness and cowardice.","NE II.6"],
["Virtue & vice","Vice","A bad habit formed by repeated bad choices. It makes wrongdoing easy and feeds self-deception.","NE II.1; ST I-II q.71"],
["Virtue & vice","Prudence (phronēsis)","Practical wisdom: knowing the right thing to do, at the right time, in the right way.","NE VI.5; ST II-II q.47"],
["Virtue & vice","Charity (caritas)","Love of God for his own sake, overflowing into love of neighbor. Aquinas calls it friendship with God. It is an act of the will, not just a feeling.","ST II-II q.23 a.1"],
["Virtue & vice","Benevolence","Literally “willing the good”: wanting another’s good for their own sake. The core of love.","ST I-II q.26 a.4"],
["Virtue & vice","Spiritual apathy (acedia, sloth)","Sorrow at a spiritual good, like God or a friendship, because of what it demands. It shows up as laziness or as restless busyness.","ST II-II q.35; De Malo q.11"],
["Virtue & vice","Remedies for apathy","Value the friendship, do the loving act even without the feeling, practice stability of place, and persevere.","Evagrius, On the Eight Thoughts; Rule of St. Benedict 58"],
["Virtue & vice","Envy","Sorrow at another’s good, seen as lessening my own standing.","ST II-II q.36 a.1"],
["Virtue & vice","Zeal (emulation)","Sorrow that I lack a good someone else has, which moves me to imitate them. Unlike envy, it is compatible with love.","ST II-II q.36 a.2; Rhetoric II.11"],
["Virtue & vice","Envy’s offspring","Gossip, detraction, joy at another’s misfortune, grief at their prosperity, and finally hatred.","ST II-II q.36 a.4 ad 3"],
["Virtue & vice","Detraction","Damaging someone’s reputation by revealing true faults without good reason. Calumny does the same harm with falsehoods.","ST II-II q.73"],
["Virtue & vice","Fraternal correction","Correcting a friend’s fault out of charity. Needs clear judgment, a loving motive, the friend’s trust, the right moment in private, and reasonable hope it will help.","ST II-II q.33"],

["Friendship","Friendship (philia)","Mutual goodwill that both people know about, based on some likeness between them.","NE VIII.2, 1155b27–1156a5"],
["Friendship","Three kinds of friendship","Utility and pleasure friendships are incomplete, common and quick to end. Virtue friendship is complete, rare and lasting.","NE VIII.3"],
["Friendship","Complete (virtue) friendship","Loving the friend’s character for their own sake. Both must be pursuing the good, though not yet fully virtuous.","NE VIII.3, 1156b7–32"],
["Friendship","Loving vs. being loved","Friendship consists more in loving than in being loved, so loving is the virtue of friends.","NE VIII.8, 1159a27–35"],

["Passions","Passion","A movement of the sensory appetite (desire, fear, anger, joy, sorrow) toward a perceived good or away from an evil. Neither good nor bad in itself.","ST I-II q.22–24"],
["Passions","Political rule of reason","Reason rules the body like a master but the passions like a statesman ruling free citizens: they can push back, so they must be trained.","Politics I.5, 1254b2–6; ST I-II q.17 a.7"],
["Passions","Habituation","We become just by doing just acts. The action comes first, and the feeling follows.","NE II.1, 1103a31–b2"],
["Passions","Pleasure as the sign of virtue","Taking pleasure or pain in good acts shows whether a virtue has formed.","NE II.3, 1104b3–9"],
["Passions","Four characters","Vicious: thinks bad is good. Incontinent: knows better, passion wins. Continent: reason wins a struggle. Virtuous: reason and passion agree.","NE VII"],
["Passions","Antecedent vs. consequent passion","Before judgment, a passion can cloud reason and lessens blame. After judgment, it adds energy and makes the act better.","ST I-II q.24 a.3 ad 1; q.77 a.6"],

["Metaphysics & grace","Act vs. potency","Being something actually vs. being able to become it. Happiness must be an act, an operation, not a mere possibility.","ST I-II q.3 a.2"],
["Metaphysics & grace","First cause","The uncaused source of all things. The mind keeps asking “why” until it reaches it, as with the cause of an eclipse.","ST I-II q.3 a.8"],
["Metaphysics & grace","Grace","God’s free gift that raises human nature to an end beyond its own powers. The starting point of the movement toward happiness.","ST I-II q.5 a.5"],
["Metaphysics & grace","Merit","Good works done in cooperation with grace, which are rewarded with happiness. Truly ours, but first God’s.","ST I-II q.5 a.7"]
];

const CLOZE = [
["Ends & happiness","Every action and choice aims at some ___.",["good"],"NE I.1"],
["Ends & happiness","The end wanted for itself alone, for whose sake everything else is wanted, is the ___ end.",["final","last","ultimate"],"NE I.2; ST I-II q.1 a.4"],
["Ends & happiness","Aristotle’s word for happiness as flourishing is ___.",["eudaimonia"],"NE I.4"],
["Ends & happiness","Happiness is activity of the soul in accord with ___, over a complete life.",["virtue"],"NE I.7, 1098a16–18"],
["Ends & happiness","Aristotle says a life devoted to pleasure alone is fit for ___.",["cattle","cows","cow","beasts","animals"],"NE I.5, 1095b19–20"],
["Ends & happiness","Wealth cannot be the final end because it is only ever a ___ to something else.",["means"],"NE I.5; ST I-II q.2 a.1"],
["Ends & happiness","Perfect happiness is the ___ of the divine essence.",["vision","sight"],"ST I-II q.3 a.8"],
["Ends & happiness","Augustine: happy is he who has all he wants and wants nothing ___.",["amiss","wrong","wrongly"],"De Trinitate XIII.5"],
["Human nature","The characteristic activity of a human being is ___.",["reason","reasoning","thinking"],"NE I.7"],
["Human nature","The intellect’s object is the true; the will’s object is the ___.",["good"],"ST I-II q.2 a.8"],
["Human nature","Aquinas holds that the essence of happiness is an act of the ___, with delight following in the will.",["intellect","mind"],"ST I-II q.3 a.4"],
["Virtue & vice","A virtue is a good ___ built up by repeated acts.",["habit","disposition"],"NE II.1"],
["Virtue & vice","Courage is the mean between rashness and ___.",["cowardice"],"NE II.6"],
["Virtue & vice","Practical wisdom, knowing what to do in the moment, is the virtue of ___.",["prudence","phronesis"],"NE VI.5; ST II-II q.47"],
["Virtue & vice","Aquinas calls charity the ___ of man for God.",["friendship"],"ST II-II q.23 a.1"],
["Virtue & vice","Sorrow at a spiritual good because of what it demands of us is called ___.",["acedia","sloth","apathy","spiritualapathy"],"ST II-II q.35"],
["Virtue & vice","Sorrow at another’s good, seen as lessening my own, is ___.",["envy"],"ST II-II q.36 a.1"],
["Virtue & vice","Sorrow that I lack a good, which moves me to imitate the one who has it, is ___.",["zeal","emulation"],"ST II-II q.36 a.2"],
["Virtue & vice","The Benedictine remedy for running from what love asks is stability of ___.",["place"],"Rule of St. Benedict 58"],
["Friendship","Friendship consists more in ___ than in being loved.",["loving"],"NE VIII.8"],
["Friendship","Aristotle’s three kinds of friendship are based on utility, pleasure and ___.",["virtue","character","goodness"],"NE VIII.3"],
["Passions","Reason rules the body despotically but rules the passions ___.",["politically"],"Politics I.5; ST I-II q.17 a.7"],
["Passions","We become just by doing ___ acts.",["just"],"NE II.1"],
["Passions","The person who does the good while still fighting the opposing desire is called ___.",["continent","selfcontrolled"],"NE VII"],
["Metaphysics & grace","Happiness must be an ___, an operation, not a mere potency.",["act","operation","activity"],"ST I-II q.3 a.2"],
["Metaphysics & grace","God’s free gift that raises nature to an end beyond its powers is ___.",["grace"],"ST I-II q.5 a.5"],
["Metaphysics & grace","Good works done in cooperation with grace and rewarded with happiness are called ___.",["merits","merit"],"ST I-II q.5 a.7"]
];

const MODES = [["flip","Flip"],["cloze","Fill in"],["mc","Choice"],["match","Match"],["mix","Mixed"]];
const TYPE_LABEL = { flip: "Flip card", cloze: "Fill in", mc: "Multiple choice", match: "Matching" };
const MIX_SIZE = 20;
const KEY = "flourishing-flashcards-status";
let status = {};
try { status = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { status = {}; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(status)); } catch (e) {} };

const cats = ["All", ...new Set(CARDS.map(c => c[0]))];
let mode = "mix", cat = "All", learningOnly = false, idx = 0, deck = [];
let order = CARDS.map((_, i) => i), clozeOrder = CLOZE.map((_, i) => i);
let quiz = { right: 0, total: 0 }, current = null;

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const norm = s => s.toLowerCase().replace(/[^a-z]/g, "");
const isQuestion = i => CARDS[i][1].endsWith("?");

MODES.forEach(([id, label]) => {
  const b = document.createElement("button");
  b.className = "mode"; b.type = "button"; b.id = "mode-" + id; b.textContent = label;
  b.onclick = () => { mode = id; build(); };
  $("modes").appendChild(b);
});
const chips = $("chips");
cats.forEach(c => {
  const b = document.createElement("button");
  b.className = "chip"; b.type = "button"; b.textContent = c; b.id = "chip-" + c.replace(/\W+/g, "-");
  b.onclick = () => { cat = c; build(); };
  chips.appendChild(b);
});
const lb = document.createElement("button");
lb.className = "chip learn"; lb.type = "button"; lb.id = "chip-learning"; lb.textContent = "Still learning only";
lb.onclick = () => { learningOnly = !learningOnly; build(); };
chips.appendChild(lb);

function cardPool() { return order.filter(i => (cat === "All" || CARDS[i][0] === cat) && (!learningOnly || status[i] !== "got")); }
function clozePool() { return clozeOrder.filter(i => cat === "All" || CLOZE[i][0] === cat); }

function mixDeck() {
  const cards = shuffle(cardPool()), nonQ = cards.filter(i => !isQuestion(i)), clz = shuffle(clozePool());
  const src = { flip: cards, cloze: clz, mc: nonQ, match: nonQ.length >= 2 ? [0] : [] };
  const ptr = { flip: 0, cloze: 0, mc: 0, match: 0 };
  const types = Object.keys(src).filter(t => src[t].length);
  if (!types.length) return [];
  const out = [];
  let last = null;
  for (let k = 0; k < MIX_SIZE; k++) {
    let options = types.filter(t => t !== last && (t !== "match" || k % 4 === 3));
    if (!options.length) options = types.filter(t => t !== "match") .length ? types.filter(t => t !== "match") : types;
    const t = options[Math.floor(Math.random() * options.length)];
    const list = src[t];
    out.push({ t, i: list[ptr[t] % list.length] });
    ptr[t]++; last = t;
  }
  return out;
}

function build() {
  MODES.forEach(([id]) => $("mode-" + id).setAttribute("aria-pressed", id === mode));
  [...chips.children].forEach(b => { if (b !== lb) b.setAttribute("aria-pressed", b.textContent === cat); });
  lb.setAttribute("aria-pressed", learningOnly);
  lb.hidden = mode === "cloze";
  if (mode === "mix") deck = mixDeck();
  else if (mode === "cloze") deck = clozePool().map(i => ({ t: "cloze", i }));
  else if (mode === "flip") deck = cardPool().map(i => ({ t: "flip", i }));
  else if (mode === "mc") deck = cardPool().filter(i => !isQuestion(i)).map(i => ({ t: "mc", i }));
  else deck = cardPool().filter(i => !isQuestion(i)).map(i => ({ t: "match", i }));
  idx = 0; quiz = { right: 0, total: 0 };
  $("prev").hidden = mode === "match";
  $("shuffle").textContent = mode === "mix" ? "New set" : "Shuffle";
  render();
}

function item() { return deck[idx]; }

function updateMeta() {
  const mastered = Object.values(status).filter(v => v === "got").length;
  $("fill").style.width = (mastered / CARDS.length * 100) + "%";
  $("score").textContent = mode === "flip" ? mastered + " of " + CARDS.length + " mastered" : quiz.right + " of " + quiz.total + " correct";
  if (!deck.length) { $("pos").textContent = "No cards"; return; }
  if (mode === "mix") $("pos").textContent = idx >= deck.length ? "Set complete" : "Item " + (idx + 1) + " of " + deck.length;
  else if (mode === "match") $("pos").textContent = deck.length + " terms in this set";
  else $("pos").textContent = (mode === "flip" ? "Card " : "Question ") + (idx + 1) + " of " + deck.length;
}

function setKeys(t) {
  $("keys").textContent = {
    flip: "Keyboard: Space flips, arrow keys move, 1 = still learning, 2 = got it.",
    cloze: "Type the missing word and press Enter. Minor spelling variants are accepted.",
    mc: "Keyboard: 1–4 picks an answer, right arrow moves on.",
    match: "Tap a term, then tap the definition that goes with it."
  }[t] || "";
}

function render() {
  const stage = $("stage");
  current = null;
  const need = mode === "match" ? 2 : 1;
  const ok = deck.length >= need;
  ["prev", "next", "shuffle"].forEach(id => $(id).disabled = !ok);
  updateMeta();
  if (!ok) {
    $("controls").hidden = true; setKeys("");
    stage.innerHTML = '<div class="empty">' + (learningOnly ? "Nothing left to learn here. Turn off “Still learning only” to review everything." : "Not enough cards in this topic for this mode. Choose another topic or All.") + "</div>";
    return;
  }
  if (mode === "mix" && idx >= deck.length) { renderSummary(stage); return; }
  const it = item();
  $("controls").hidden = it.t !== "flip";
  $("next").textContent = mode === "match" ? "New round" : (mode === "mix" && idx === deck.length - 1 ? "Finish" : "Next");
  setKeys(it.t);
  const tag = mode === "mix" ? '<span class="type">' + TYPE_LABEL[it.t] + "</span>" : "";
  ({ flip: renderFlip, cloze: renderCloze, mc: renderMC, match: renderMatch })[it.t](stage, it.i, tag);
}

function renderSummary(stage) {
  $("controls").hidden = true; setKeys(""); $("next").textContent = "Next";
  $("next").disabled = true;
  const pct = quiz.total ? Math.round(quiz.right / quiz.total * 100) : 0;
  stage.innerHTML =
    '<div class="panel summary"><span class="cat">Set complete</span><p class="big">' + quiz.right + " / " + quiz.total + '</p>' +
    '<p class="def">' + (quiz.total ? pct + "% correct. " : "") + 'Anything you missed is now in your “Still learning” pile.</p>' +
    '<div class="row"><button class="btn primary" id="again" type="button">New mixed set</button>' +
    '<button class="btn" id="drill" type="button">Drill what I missed</button></div></div>';
  $("again").onclick = build;
  $("drill").onclick = () => { learningOnly = true; build(); };
}

function cardHeader(c, sub, tag) { return '<div class="hdr"><span class="cat">' + esc(c) + (sub ? " · " + sub : "") + "</span>" + tag + "</div>"; }

function renderFlip(stage, i, tag) {
  const [c, term, def, cite] = CARDS[i];
  const st = status[i] === "got" ? '<span class="status got">Got it</span>' : status[i] === "learning" ? '<span class="status learning">Still learning</span>' : "";
  stage.innerHTML =
    '<div class="card" id="card" tabindex="0" role="button" aria-label="Flashcard: ' + esc(term) + '. Press to flip.">' +
      '<div class="face front">' + cardHeader(c, "", tag) + st + '<p class="term">' + esc(term) + '</p><span class="hint">Tap to see the answer' + (mode === "mix" ? ", then rate yourself below" : "") + '</span></div>' +
      '<div class="face back" aria-live="polite"><span class="cat">' + esc(c) + '</span><p class="term">' + esc(term) + '</p><p class="def">' + esc(def) + '</p><span class="cite">' + esc(cite) + "</span></div>" +
    "</div>";
  $("card").onclick = flip;
}

function renderCloze(stage, ci, tag) {
  const [c, text, answers, cite] = CLOZE[ci];
  const [before, after] = text.split("___");
  stage.innerHTML =
    '<div class="panel">' + cardHeader(c, "fill in the blank", tag) +
    '<p class="ask">' + esc(before) + '<input class="blank" id="cloze-answer" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Missing word">' + esc(after) + "</p>" +
    '<div class="row"><button class="btn primary" id="cloze-check" type="button">Check</button><button class="btn" id="cloze-reveal" type="button">Show answer</button></div>' +
    '<p class="feedback" id="cloze-fb" aria-live="polite"></p><span class="cite">' + esc(cite) + "</span></div>";
  const input = $("cloze-answer"), fb = $("cloze-fb");
  let scored = false;
  const finish = ok => {
    input.classList.remove("right", "wrong"); input.classList.add(ok ? "right" : "wrong");
    if (!scored) { scored = true; quiz.total++; if (ok) quiz.right++; updateMeta(); }
  };
  $("cloze-check").onclick = () => {
    if (!input.value.trim()) { fb.className = "feedback wrong"; fb.textContent = "Type an answer first."; input.focus(); return; }
    const ok = answers.includes(norm(input.value));
    finish(ok);
    fb.className = "feedback " + (ok ? "right" : "wrong");
    fb.textContent = ok ? "Correct." + (answers.length > 1 ? " Also accepted: " + answers.filter(a => a !== norm(input.value)).join(", ") + "." : "") : "Not quite. Try again, or show the answer.";
  };
  $("cloze-reveal").onclick = () => { input.value = answers[0]; finish(false); fb.className = "feedback"; fb.textContent = "Answer: " + answers.join(" / "); };
  input.addEventListener("input", () => { if (fb.textContent === "Type an answer first.") fb.textContent = ""; });
  input.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); $("cloze-check").click(); } });
}

function renderMC(stage, i, tag) {
  const [c, term, def, cite] = CARDS[i];
  const pick = (from, n) => shuffle(from.filter(j => j !== i && !isQuestion(j))).slice(0, n);
  let d = pick(CARDS.map((_, j) => j).filter(j => CARDS[j][0] === c), 3);
  if (d.length < 3) d = d.concat(pick(CARDS.map((_, j) => j).filter(j => !d.includes(j)), 3 - d.length));
  const opts = shuffle([i, ...d]);
  current = { answer: i, done: false };
  stage.innerHTML =
    '<div class="panel">' + cardHeader(c, "which term fits?", tag) + '<p class="def">' + esc(def) + "</p>" +
    '<div class="opts">' + opts.map((j, k) => '<button class="opt" type="button" id="opt-' + k + '" data-j="' + j + '"><b>' + (k + 1) + "</b><span>" + esc(CARDS[j][1]) + "</span></button>").join("") + "</div>" +
    '<p class="feedback" id="mc-fb" aria-live="polite"></p><span class="cite">' + esc(cite) + "</span></div>";
  stage.querySelectorAll(".opt").forEach(b => b.onclick = () => answerMC(+b.dataset.j));
}

function answerMC(j) {
  if (!current || current.done) return;
  current.done = true;
  const ok = j === current.answer;
  quiz.total++; if (ok) quiz.right++;
  if (!ok) { status[current.answer] = "learning"; save(); }
  document.querySelectorAll(".opt").forEach(b => {
    const v = +b.dataset.j; b.disabled = true;
    if (v === current.answer) b.classList.add("right"); else if (v === j) b.classList.add("wrong");
  });
  const fb = $("mc-fb");
  fb.className = "feedback " + (ok ? "right" : "wrong");
  fb.textContent = ok ? "Correct." : "The answer is “" + CARDS[current.answer][1] + ".” Added to your still-learning pile.";
  updateMeta();
}

function renderMatch(stage, _i, tag) {
  const pool = cardPool().filter(i => !isQuestion(i));
  const set = shuffle(pool.slice()).slice(0, Math.min(4, pool.length));
  const terms = shuffle(set.slice()), defs = shuffle(set.slice());
  let sel = null, left = set.length;
  stage.innerHTML =
    '<div class="panel">' + cardHeader(cat === "All" ? "Mixed topics" : cat, "match each term", tag) +
    '<div class="mterms">' + terms.map(j => '<button class="mterm" type="button" id="mt-' + j + '" data-j="' + j + '">' + esc(CARDS[j][1]) + "</button>").join("") + "</div>" +
    '<div class="mdefs">' + defs.map(j => '<button class="mdef" type="button" id="md-' + j + '" data-j="' + j + '">' + esc(CARDS[j][2]) + "</button>").join("") + "</div>" +
    '<p class="feedback" id="m-fb" aria-live="polite">Tap a term first.</p></div>';
  const fb = $("m-fb");
  stage.querySelectorAll(".mterm").forEach(b => b.onclick = () => {
    if (b.classList.contains("done")) return;
    stage.querySelectorAll(".mterm").forEach(x => x.classList.remove("sel"));
    b.classList.add("sel"); sel = +b.dataset.j; fb.className = "feedback"; fb.textContent = "Now tap its definition.";
  });
  stage.querySelectorAll(".mdef").forEach(b => b.onclick = () => {
    if (b.classList.contains("done")) return;
    if (sel === null) { fb.className = "feedback wrong"; fb.textContent = "Tap a term first."; return; }
    const j = +b.dataset.j;
    quiz.total++;
    if (j === sel) {
      quiz.right++; left--;
      const t = $("mt-" + sel);
      t.classList.remove("sel"); t.classList.add("done"); t.disabled = true;
      b.classList.add("done"); b.disabled = true;
      b.insertAdjacentHTML("afterbegin", '<span class="tag">' + esc(CARDS[j][1]) + "</span>");
      sel = null;
      fb.className = "feedback right";
      fb.textContent = left ? "Correct. Pick the next term." : (mode === "mix" ? "All matched. Tap Next to continue." : "Round complete. Tap New round for another set.");
    } else {
      b.classList.add("shake"); setTimeout(() => b.classList.remove("shake"), 600);
      status[sel] = "learning"; save();
      fb.className = "feedback wrong"; fb.textContent = "Not that one. Try another definition.";
    }
    updateMeta();
  });
}

function flip() { const c = $("card"); if (c) c.classList.toggle("flipped"); }
function move(d) {
  if (!deck.length) return;
  if (mode === "mix") idx = Math.max(0, Math.min(deck.length, idx + d));
  else idx = (idx + d + deck.length) % deck.length;
  render();
}
function mark(v) {
  if (!deck.length || idx >= deck.length) return;
  const i = item().i;
  status[i] = v; save();
  if (mode === "mix") { quiz.total++; if (v === "got") quiz.right++; move(1); return; }
  if (learningOnly && v === "got") { deck.splice(idx, 1); if (idx >= deck.length) idx = 0; render(); }
  else move(1);
}

$("prev").onclick = () => move(-1);
$("next").onclick = () => mode === "match" ? render() : move(1);
$("learn").onclick = () => mark("learning");
$("got").onclick = () => mark("got");
$("shuffle").onclick = () => { shuffle(order); shuffle(clozeOrder); build(); };
document.addEventListener("keydown", e => {
  if (e.target.tagName === "INPUT" || !deck.length || idx >= deck.length) return;
  const t = item().t;
  if (t === "flip") {
    if (e.key === " " || e.key === "Enter") { if (e.target.tagName === "BUTTON") return; e.preventDefault(); flip(); }
    else if (e.key === "1") mark("learning");
    else if (e.key === "2") mark("got");
  } else if (t === "mc" && /^[1-4]$/.test(e.key) && current) {
    const b = $("opt-" + (+e.key - 1)); if (b) answerMC(+b.dataset.j);
  }
  if (e.key === "ArrowRight" && mode !== "match") move(1);
  else if (e.key === "ArrowLeft" && mode !== "match") move(-1);
});

function csvCell(v) {
  const s = String(v == null ? "" : v);
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
function exportCSV() {
  const label = { got: "Got it", learning: "Still learning" };
  const rows = [["Type", "Topic", "Front", "Back", "Accepted answers", "Source", "My status"]];
  CARDS.forEach(([topic, term, def, cite], i) => rows.push(["Term", topic, term, def, "", cite, label[status[i]] || ""]));
  CLOZE.forEach(([topic, text, answers, cite]) => rows.push(["Fill in the blank", topic, text, answers[0], answers.join(" / "), cite, ""]));
  const csv = "﻿" + rows.map(r => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url; a.download = "flourishing-flashcards.csv";
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  $("export-note").textContent = "Downloaded flourishing-flashcards.csv (" + (rows.length - 1) + " items).";
}
$("export-csv").onclick = exportCSV;

build();
})();
