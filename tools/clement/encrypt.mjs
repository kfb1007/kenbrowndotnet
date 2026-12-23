#!/usr/bin/env node
// Encrypts the Clement Street card's files into public/clement-street/*.bin, so this
// public repo never holds the photographs in the clear.
//
// Usage: CLEMENT_KEY=<64 hex characters> node tools/clement/encrypt.mjs <folder>
// <folder> holds index.html and o-holy-night.mp3; keep it outside the repo. The key must
// match the file_key row of clement_settings in D1. Never commit either one.
import { createCipheriv, randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const key = Buffer.from(process.env.CLEMENT_KEY ?? "", "hex");
const dir = process.argv[2];
if (key.length !== 32 || !dir) {
	console.error("usage: CLEMENT_KEY=<64 hex characters> node tools/clement/encrypt.mjs <folder>");
	process.exit(2);
}
for (const name of ["index.html", "o-holy-night.mp3"]) {
	const bin = `${name}.bin`;
	const iv = randomBytes(12);
	const c = createCipheriv("aes-256-gcm", key, iv).setAAD(Buffer.from(bin));
	const out = Buffer.concat([iv, c.update(readFileSync(join(dir, name))), c.final(), c.getAuthTag()]);
	writeFileSync(join(import.meta.dirname, "../../public/clement-street", bin), out);
	console.log(bin, out.length);
}
