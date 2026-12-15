/**
 * Turns ```trip fenced blocks in Markdown posts into an animated route-replay
 * map. Registered in astro.config.mjs next to remark-motion-blocks.
 *
 *   ```trip
 *   data: /trips/at-north-trail-loop/trip.json
 *   map: topo
 *   caption: Fig. 1 — Appalachian Trail to North Trail Loop, Oct 29
 *   alt: A 5.6-mile loop from the Lehigh River bridge up the ridge and back.
 *   ```
 *
 * `data:` points at a trip.json under public/ (written by the trip-map skill),
 * `alt:` is required, `map:` (topo | streets) and `caption:` are optional.
 * A malformed block or a missing data file fails the build with the file and
 * line, the same way the motion blocks do.
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { renderTrip, type TripProps } from './render-trip';

interface MdNode {
	type: string;
	lang?: string | null;
	value?: string;
	children?: MdNode[];
	position?: { start: { line: number } };
}

const KEY = /^(data|map|caption|alt)\s*:\s*(.*)$/i;

export function parseTripBlock(src: string, root = process.cwd()): TripProps {
	const keys: Record<string, string> = {};
	for (const raw of src.split('\n')) {
		const line = raw.trim();
		if (!line) continue;
		const m = line.match(KEY);
		if (!m) throw new Error(`unrecognised line "${line}" (expected data:, map:, caption: or alt:)`);
		keys[m[1].toLowerCase()] = m[2].trim();
	}
	if (!keys.alt) throw new Error('missing "alt:" line (the sentence a screen reader hears)');
	if (!keys.data) throw new Error('missing "data:" line (path to the trip.json under public/)');
	if (!/^\/trips\/[a-z0-9-]+\/trip\.json$/.test(keys.data)) {
		throw new Error(`"data: ${keys.data}" should look like /trips/<slug>/trip.json`);
	}
	if (!existsSync(join(root, 'public', keys.data))) {
		throw new Error(`"data: ${keys.data}" not found in public/`);
	}
	const style = (keys.map ?? '').toLowerCase();
	if (style && style !== 'topo' && style !== 'streets') {
		throw new Error(`"map: ${keys.map}" should be topo or streets`);
	}
	return { src: keys.data, label: keys.alt, caption: keys.caption, style: (style || undefined) as TripProps['style'] };
}

export default function remarkTripBlocks() {
	return (tree: MdNode, file: { path?: string }) => {
		const walk = (node: MdNode) => {
			node.children?.forEach((child, i, siblings) => {
				if (child.type === 'code' && child.lang === 'trip') {
					try {
						siblings[i] = { type: 'html', value: renderTrip(parseTripBlock(child.value ?? '')) };
					} catch (err) {
						const where = `${file.path ?? 'unknown file'} (post body line ${child.position?.start.line ?? '?'})`;
						throw new Error(`${where}: \`\`\`trip block: ${(err as Error).message}`);
					}
				} else {
					walk(child);
				}
			});
		};
		walk(tree);
	};
}
