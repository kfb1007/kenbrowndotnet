// Builds one narration track plus a timing file from tools/narration/script.json.
// Needs: node 18+, ffmpeg and ffprobe on PATH, and a key in your shell (never in a file).
// ElevenLabs (used when ELEVENLABS_API_KEY is set):
//   ELEVENLABS_API_KEY=... node tools/narration/build-audio.mjs --list-voices
//   ELEVENLABS_API_KEY=... ELEVENLABS_VOICE_ID=<id> node tools/narration/build-audio.mjs
//   Optional: ELEVENLABS_MODEL (default eleven_multilingual_v2).
// OpenAI (used when only OPENAI_API_KEY is set):
//   OPENAI_API_KEY=... node tools/narration/build-audio.mjs
// --mock makes silent placeholder clips (no key, no network) to test timing.
// Unchanged stops are reused from tools/narration/cache, so edits only re-generate what changed.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const outDir = path.join(root, "public/trips/oregon-2027/narration");
const cache = path.join(here, "cache");
const mock = process.argv.includes("--mock");
const GAP = 0.8; // seconds of quiet after each stop
const xiKey = process.env.ELEVENLABS_API_KEY;
const oaKey = process.env.OPENAI_API_KEY;
const provider = xiKey ? "elevenlabs" : "openai";
const MODEL = provider === "elevenlabs" ? (process.env.ELEVENLABS_MODEL || "eleven_multilingual_v2") : (process.env.TTS_MODEL || "gpt-4o-mini-tts");
if (process.argv.includes("--list-voices")) {
  if (!xiKey) { console.error("Set ELEVENLABS_API_KEY in your shell."); process.exit(1); }
  const r = await fetch("https://api.elevenlabs.io/v1/voices", { headers: { "xi-api-key": xiKey } });
  if (!r.ok) { console.error(`Voices API ${r.status}: ${(await r.text()).slice(0, 200)}`); process.exit(1); }
  for (const v of (await r.json()).voices) console.log(`${v.voice_id}  ${v.name}`);
  process.exit(0);
}
if (!mock && !xiKey && !oaKey) { console.error("Set ELEVENLABS_API_KEY (or OPENAI_API_KEY) in your shell, or use --mock."); process.exit(1); }
if (!mock && provider === "elevenlabs" && !process.env.ELEVENLABS_VOICE_ID) { console.error("Set ELEVENLABS_VOICE_ID (run with --list-voices to see yours)."); process.exit(1); }

const { voice: openaiVoice, stops } = JSON.parse(fs.readFileSync(path.join(here, "script.json"), "utf8"));
const voice = provider === "elevenlabs" ? process.env.ELEVENLABS_VOICE_ID : openaiVoice;
fs.mkdirSync(cache, { recursive: true });
fs.mkdirSync(outDir, { recursive: true });
const run = (cmd, args) => execFileSync(cmd, args, { stdio: ["ignore", "pipe", "pipe"] }).toString();
const dur = (f) => parseFloat(run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]));

async function clip(s) {
  const h = crypto.createHash("sha256").update(JSON.stringify([mock, provider, MODEL, voice, s.text])).digest("hex").slice(0, 16);
  const raw = path.join(cache, `${String(s.i).padStart(2, "0")}-${h}.${mock ? "wav" : "mp3"}`);
  if (fs.existsSync(raw)) return raw;
  if (mock) {
    run("ffmpeg", ["-y", "-f", "lavfi", "-i", `sine=frequency=220:sample_rate=44100:duration=${Math.max(4, s.text.length / 15).toFixed(2)}`, "-af", "volume=0.05", raw]);
    return raw;
  }
  const r = provider === "elevenlabs"
    ? await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}?output_format=mp3_44100_128`, {
        method: "POST",
        headers: { "xi-api-key": xiKey, "Content-Type": "application/json" },
        body: JSON.stringify({ text: s.text, model_id: MODEL }),
      })
    : await fetch("https://api.openai.com/v1/audio/speech", {
        method: "POST",
        headers: { Authorization: `Bearer ${oaKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model: MODEL, voice, input: s.text, response_format: "mp3", instructions: "Warm, clear travel guide. Unhurried pace." }),
      });
  if (!r.ok) throw new Error(`Speech API ${r.status} for stop ${s.i}: ${(await r.text()).slice(0, 200)}`);
  fs.writeFileSync(raw, Buffer.from(await r.arrayBuffer()));
  return raw;
}

const segs = [], starts = [];
let t = 0;
for (const s of stops) {
  const raw = await clip(s);
  const seg = raw.replace(/\.(mp3|wav)$/, ".seg.wav");
  run("ffmpeg", ["-y", "-i", raw, "-ar", "44100", "-ac", "1", "-af", `apad=pad_dur=${GAP}`, seg]);
  starts.push(+t.toFixed(2));
  t += dur(seg);
  segs.push(seg);
  console.log(`stop ${s.i + 1}/${stops.length} at ${starts.at(-1)}s`);
}
const list = path.join(cache, "concat.txt");
fs.writeFileSync(list, segs.map((f) => `file '${f.replace(/'/g, "'\\''")}'`).join("\n"));
const mp3 = path.join(outDir, "trip.mp3");
run("ffmpeg", ["-y", "-f", "concat", "-safe", "0", "-i", list, "-c:a", "libmp3lame", "-b:a", "64k", mp3]);
const total = dur(mp3);
fs.writeFileSync(path.join(outDir, "narration.json"), JSON.stringify({ file: "narration/trip.mp3", starts, duration: +total.toFixed(2), mock }, null, 1) + "\n");
console.log(`wrote ${path.relative(root, mp3)} (${(total / 60).toFixed(1)} min, ${(fs.statSync(mp3).size / 1e6).toFixed(1)} MB)`);
