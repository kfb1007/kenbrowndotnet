// Drafts the narration script from the trip data. Edit script.json by hand afterwards.
// Usage: node tools/narration/make-script.mjs [--force]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const out = path.join(here, "script.json");
if (fs.existsSync(out) && !process.argv.includes("--force")) {
  console.error("script.json already exists (your edits). Use --force to overwrite it.");
  process.exit(1);
}
const TRIP = new Function(fs.readFileSync(path.join(root, "public/trips/oregon-2027/stops.js"), "utf8") + ";return TRIP")();
const DAY = { Mon: "Monday", Tue: "Tuesday", Wed: "Wednesday", Thu: "Thursday", Fri: "Friday", Sat: "Saturday", Sun: "Sunday" };
const MON = { Aug: "August" };
const longDate = (s) => s.replace(/^(\w{3}) (\w{3}) (\d+)$/, (_, d, m, n) => `${DAY[d] || d}, ${MON[m] || m} ${n}`);
const hm = (m) => (m >= 60 ? `${Math.floor(m / 60)} hour${m >= 120 ? "s" : ""}${m % 60 ? ` ${m % 60} minutes` : ""}` : `${m} minutes`);

const stops = TRIP.stops.map((s, i) => {
  const p = [];
  if (i === 0) p.push("Oregon and Northern California, August 12 to 16, 2027. Five days for Ken, Ben and Kate.");
  if (i === 0 || s.d !== TRIP.stops[i - 1].d) p.push(`Day ${s.d + 1}, ${longDate(TRIP.days[s.d][0])}. ${TRIP.days[s.d][1]}.`);
  if (s.depart) p.push(`An early start: leave at ${s.depart}.`);
  p.push(`${s.n}.`);
  if (s.f === "o") p.push("This stop is optional.");
  if (s.f === "a") p.push("This is the alternative to the jet boat.");
  if (s.what) p.push(s.what);
  if (s.trail) p.push(`The hike is rated ${s.trail.diff.toLowerCase()}: ${s.trail.mi} miles, ${s.trail.ft} feet of climb, ${s.trail.type.toLowerCase()}, about ${hm(s.trail.min)}.`);
  if (s.arr) p.push(s.leave ? `Plan on ${s.arr} to ${s.leave}.` : `Arrive about ${s.arr}.`);
  if (i === TRIP.stops.length - 1) p.push("That is the trip. Safe travels.");
  return { i, name: s.n, text: p.join(" ") };
});
fs.writeFileSync(out, JSON.stringify({ voice: "onyx", stops }, null, 2) + "\n");
console.log(`wrote ${stops.length} stops to ${path.relative(root, out)}`);
