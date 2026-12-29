/**
 * Elevation profile under a ```trip map. trip-runtime.ts owns the position and
 * calls update(); pointing at the profile calls back with a route index.
 */
import { animate, calm } from '../../utils/motion';

const NS = 'http://www.w3.org/2000/svg';
const HEIGHT = 170;
const PAD = { top: 12, right: 10, bottom: 26, left: 46 };

export interface ProfileData { mi: number[]; ft: number[]; stops: { idx: number }[] }

function make<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>, text?: string) {
	const el = document.createElementNS(NS, tag);
	for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
	if (text) el.textContent = text;
	return el;
}

/** Round step that splits `span` into about `n` parts. */
function niceStep(span: number, n: number) {
	const raw = span / n;
	const mag = 10 ** Math.floor(Math.log10(raw));
	return [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw)!;
}

export function createProfile(box: HTMLElement, { mi, ft, stops }: ProfileData, onSeek: (i: number) => void) {
	const last = mi.length - 1;
	const low = Math.min(...ft);
	const high = Math.max(...ft);
	const step = niceStep(high - low || 1, 3);
	const floor = Math.floor(low / step) * step;
	const ceil = Math.max(floor + step, Math.ceil(high / step) * step);
	const fmt = (n: number) => n.toLocaleString('en-US');

	const svg = make('svg', {
		role: 'img',
		'aria-label': `Elevation profile. Starts at ${fmt(ft[0])} feet, lowest ${fmt(low)}, highest ${fmt(high)}, over ${mi[last].toFixed(1)} miles.`,
		height: HEIGHT,
	});
	box.replaceChildren(svg);
	box.hidden = false;

	let pts: [number, number][] = [];
	let at = last;
	let width = 0;
	let done: SVGPathElement, area: SVGPathElement, cursor: SVGLineElement, dot: SVGCircleElement;
	let pins: SVGCircleElement[] = [];
	const base = HEIGHT - PAD.bottom;
	const line = (n: number) => 'M' + pts.slice(0, n).map((p) => p.join(' ')).join('L');

	function draw() {
		const w = box.clientWidth;
		if (!w || w === width) return;
		width = w;
		const x = (m: number) => PAD.left + (m / (mi[last] || 1)) * (w - PAD.left - PAD.right);
		const y = (f: number) => PAD.top + (1 - (f - floor) / (ceil - floor)) * (base - PAD.top);
		pts = mi.map((m, i) => [+x(m).toFixed(1), +y(ft[i]).toFixed(1)]);
		svg.setAttribute('viewBox', `0 0 ${w} ${HEIGHT}`);
		svg.replaceChildren();
		for (let f = floor; f <= ceil; f += step) {
			svg.appendChild(make('line', { class: 'grid', x1: PAD.left, x2: w - PAD.right, y1: y(f), y2: y(f) }));
			svg.appendChild(make('text', { x: PAD.left - 8, y: y(f) + 4, 'text-anchor': 'end' }, fmt(f)));
		}
		const miStep = niceStep(mi[last] || 1, 5);
		for (let m = 0; m <= mi[last]; m += miStep) {
			svg.appendChild(make('text', { x: x(m), y: HEIGHT - 6, 'text-anchor': 'middle' }, m ? String(+m.toFixed(2)) : '0 mi'));
		}
		area = make('path', { class: 'area' });
		done = make('path', { class: 'done' });
		cursor = make('line', { class: 'cursor', y1: PAD.top, y2: base });
		dot = make('circle', { class: 'dot', r: 6 });
		pins = stops.map((s) => make('circle', { class: 'pin', cx: pts[s.idx][0], cy: pts[s.idx][1], r: 4 }));
		for (const el of [area, make('path', { class: 'rest', d: line(pts.length) }), done, ...pins, cursor, dot]) svg.appendChild(el);
		update(at);
	}

	function update(i: number) {
		at = i;
		if (!pts.length) return;
		const [x, y] = pts[i];
		const d = line(i + 1);
		done.setAttribute('d', d);
		area.setAttribute('d', `${d}L${x} ${base}L${pts[0][0]} ${base}Z`);
		cursor.setAttribute('x1', String(x));
		cursor.setAttribute('x2', String(x));
		dot.setAttribute('cx', String(x));
		dot.setAttribute('cy', String(y));
	}

	/** Bounce a stop's pin as the walk reaches it. */
	function pop(j: number) {
		if (pins[j] && !calm()) animate(pins[j], { r: [9, 4], duration: 700, ease: 'outElastic(1, .5)' });
	}

	const seek = (e: PointerEvent) => {
		const px = e.clientX - svg.getBoundingClientRect().left;
		let best = 0;
		pts.forEach((p, i) => { if (Math.abs(p[0] - px) < Math.abs(pts[best][0] - px)) best = i; });
		onSeek(best);
	};
	svg.addEventListener('pointerdown', (e) => { svg.setPointerCapture(e.pointerId); seek(e); });
	svg.addEventListener('pointermove', (e) => { if (svg.hasPointerCapture(e.pointerId)) seek(e); });

	draw();
	new ResizeObserver(draw).observe(box);
	return { update, pop };
}
