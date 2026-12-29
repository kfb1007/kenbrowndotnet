/**
 * Build-time outline of a trip's recorded track, for TripCard. Reads
 * public/trips/<slug>/trip.json; trips without a recorded track return null.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

type Point = [number, number];
const SIZE = 300;

/** Douglas-Peucker: drops points that sit within `tol` of the line around them. */
function simplify(pts: Point[], tol: number): Point[] {
	if (pts.length < 3) return pts;
	const [ax, ay] = pts[0];
	const [bx, by] = pts[pts.length - 1];
	const len = Math.hypot(bx - ax, by - ay);
	let far = 0;
	let at = 0;
	for (let i = 1; i < pts.length - 1; i++) {
		const [x, y] = pts[i];
		const d = len ? Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / len : Math.hypot(x - ax, y - ay);
		if (d > far) [far, at] = [d, i];
	}
	if (far <= tol) return [pts[0], pts[pts.length - 1]];
	return [...simplify(pts.slice(0, at + 1), tol).slice(0, -1), ...simplify(pts.slice(at), tol)];
}

export function trailPath(slug: string, root = process.cwd()): { viewBox: string; d: string } | null {
	const file = join(root, 'public', 'trips', slug, 'trip.json');
	if (!existsSync(file)) return null;
	const trip = JSON.parse(readFileSync(file, 'utf8')) as { kind: string; route: Point[] };
	if (trip.kind !== 'track' || trip.route.length < 2) return null;

	const k = Math.cos((trip.route[0][0] * Math.PI) / 180);
	const raw = trip.route.map(([lat, lon]): Point => [lon * k, -lat]);
	const x0 = Math.min(...raw.map((p) => p[0]));
	const y0 = Math.min(...raw.map((p) => p[1]));
	const w = Math.max(...raw.map((p) => p[0])) - x0;
	const h = Math.max(...raw.map((p) => p[1])) - y0;
	const s = SIZE / (Math.max(w, h) || 1);
	const pts = simplify(raw.map(([x, y]): Point => [(x - x0) * s, (y - y0) * s]), 0.8);
	return {
		viewBox: `-6 -6 ${Math.round(w * s) + 12} ${Math.round(h * s) + 12}`,
		d: 'M' + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L'),
	};
}
