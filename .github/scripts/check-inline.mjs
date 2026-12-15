#!/usr/bin/env node
// Fails if any built page has inline code the site CSP blocks.
//
// public/_headers has no 'unsafe-inline' in script-src or style-src, so
// browsers silently ignore inline <script>, <style>, style="" attributes,
// on*= handlers and javascript: URLs. This parses each page with parse5
// (the parser rehype uses), so text that only looks like markup, such as
// `style="..."` in prose or a code block, is not flagged, and every attribute
// form is caught: any quoting, any case, tags split over several lines.
//
// Usage: node .github/scripts/check-inline.mjs <dist-dir>
// <dist-dir>/admin is skipped: /admin has its own CSP (see public/_headers).

import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parse } from 'parse5';

const root = process.argv[2];
if (!root) {
	console.error('usage: check-inline.mjs <dist-dir>');
	process.exit(2);
}
const skip = new Set([join(root, 'admin')]);

function* htmlFiles(dir) {
	for (const entry of readdirSync(dir, { withFileTypes: true })) {
		const path = join(dir, entry.name);
		if (entry.isDirectory()) {
			if (!skip.has(path)) yield* htmlFiles(path);
		} else if (entry.name.endsWith('.html')) {
			yield path;
		}
	}
}

const URL_ATTRS = new Set(['href', 'src', 'action', 'formaction', 'xlink:href']);
// Script types that are data, not code, and so are not subject to script-src.
const DATA_SCRIPT_TYPES = new Set(['application/ld+json']);

function check(node, report) {
	const attrs = node.attrs ?? [];
	const where = node.sourceCodeLocation?.startLine;
	const tag = node.tagName;
	if (tag) {
		if (tag === 'style') report(where, '<style> block');
		if (tag === 'script') {
			const src = attrs.find((a) => a.name === 'src');
			const type = (attrs.find((a) => a.name === 'type')?.value ?? '').trim().toLowerCase();
			if (!src && !DATA_SCRIPT_TYPES.has(type)) report(where, 'inline <script>');
		}
		for (const { name, value } of attrs) {
			const attr = name.toLowerCase();
			if (attr === 'style') report(where, `style="" on <${tag}>`);
			// `open` (<details>, <dialog>) is the one non-handler on* attribute.
			else if (attr.startsWith('on') && attr !== 'open') report(where, `${attr}= handler on <${tag}>`);
			else if (URL_ATTRS.has(attr) && /^\s*javascript:/i.test(value)) report(where, `javascript: URL in ${attr} on <${tag}>`);
		}
	}
	for (const child of node.childNodes ?? []) check(child, report);
	if (node.content) check(node.content, report); // <template>
}

let problems = 0;
for (const file of htmlFiles(root)) {
	const doc = parse(readFileSync(file, 'utf8'), { sourceCodeLocationInfo: true });
	check(doc, (line, what) => {
		problems++;
		console.log(`${relative(process.cwd(), file)}:${line ?? '?'}: ${what}`);
	});
}

if (problems) {
	console.log(
		`::error::${problems} inline script/style use(s) found; the CSP blocks them (see CLAUDE.md, Security Headers)`,
	);
	process.exit(1);
}
console.log('no inline scripts or styles');
