// Runs MoneyFlow.astro: coins and bonds along the channels, gauges that ease
// toward each step's levels, a camera that follows the money, and the lever.
import { type FlowKey, type Levels, steps } from './money-steps';

const root = document.querySelector<HTMLElement>('[data-money]')!;
const $ = <T extends Element>(s: string) => root.querySelector<T>(s)!;
const svg = $<SVGSVGElement>('[data-svg]');
const layer = $<SVGGElement>('[data-coins]');
const liquid = $<SVGPathElement>('[data-liquid]');
const bill = $<SVGGElement>('[data-bill]');
const typed = $<SVGTextElement>('[data-typed]');
const play = $<HTMLButtonElement>('[data-play]');
const back = $<HTMLButtonElement>('[data-back]');
const next = $<HTMLButtonElement>('[data-next]');
const list = $<HTMLElement>('[data-steps]');
const items = [...list.children] as HTMLElement[];
const levers = [...root.querySelectorAll<HTMLInputElement>('[name="fed-lever"]')];
const note = $<HTMLElement>('[data-lever-note]');
const parts = [...root.querySelectorAll<SVGGElement>('[data-part]')];
const swells = [...root.querySelectorAll<SVGGElement>('[data-swell]')].map((el, i) => {
	const [x, y] = el.dataset.at!.split(' ').map(Number);
	return { el, x, y, i, goods: el.dataset.swell === 'cart' };
});
const still = matchMedia('(prefers-reduced-motion: reduce)');
const W = 480;
const H = 880;
const AMOUNT = '+ $1,000,000,000';

// Each flow runs along a drawn channel, some of them backwards.
type Flow = { path: string; back?: boolean; bond?: boolean; spread: number; time: number };
const flows: Record<FlowKey, Flow> = {
	issue: { path: 'issue', bond: true, spread: 2, time: 2.4 },
	sell: { path: 'sell', bond: true, spread: 2, time: 2.4 },
	create: { path: 'create', spread: 5, time: 2.2 },
	lend: { path: 'lend', spread: 5, time: 1.2 },
	toAssets: { path: 'toAssets', spread: 10, time: 1.5 },
	toGoods: { path: 'toGoods', spread: 2, time: 2.6 },
	drain: { path: 'create', back: true, spread: 5, time: 2.2 },
	unlend: { path: 'lend', back: true, spread: 5, time: 1.4 },
};
const keys = Object.keys(flows) as FlowKey[];

// Sample each channel once; looking points up per frame would be slow.
const N = 60;
const tracks = new Map<string, { x: number; y: number; nx: number; ny: number }[]>();
for (const { path } of Object.values(flows)) {
	if (tracks.has(path)) continue;
	const p = $<SVGPathElement>(`#mf-${path}`);
	const len = p.getTotalLength();
	const pts = Array.from({ length: N + 1 }, (_, i) => p.getPointAtLength((i / N) * len));
	tracks.set(path, pts.map((pt, i) => {
		const a = pts[Math.max(0, i - 1)];
		const b = pts[Math.min(N, i + 1)];
		const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
		return { x: pt.x, y: pt.y, nx: -(b.y - a.y) / d, ny: (b.x - a.x) / d };
	}));
}

type Bit = { el: SVGElement; flow: Flow; t: number; off: number; spin: number; split: boolean };
let bits: Bit[] = [];
const due = Object.fromEntries(keys.map((k) => [k, 0])) as Record<FlowKey, number>;
let rates: Partial<Record<FlowKey, number>> = {};
let goal: Levels = { ...steps[0].levels };
const now: Levels = { ...goal };
let ripple = 0;

type View = { x: number; y: number; z: number };
const OVERVIEW: View = { x: W / 2, y: H / 2, z: 0 };
let from: View = OVERVIEW;
let to: View = OVERVIEW;
let cam: View = OVERVIEW;
let camT = 1;

let step = 0;
let mode: 'tour' | 'lever' = 'tour';
let lever = 0;
let playing = false;
let clock = 0; // seconds in the current step
let typedAt = -1;
let visible = false;
let raf = 0;
let prev = 0;

const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
// Long enough to read the step's text.
const hold = (i: number) => 3 + steps[i].text.split(' ').length * 0.27;

function add(key: FlowKey, t = 0) {
	if (bits.length > 140) return;
	const flow = flows[key];
	const el: SVGElement = document.createElementNS('http://www.w3.org/2000/svg', flow.bond ? 'rect' : 'circle');
	if (flow.bond) {
		el.setAttribute('class', 'bond');
		for (const [k, v] of Object.entries({ x: -9, y: -6, width: 18, height: 12, rx: 1.5 })) el.setAttribute(k, String(v));
	} else {
		el.setAttribute('class', 'coin');
		el.setAttribute('r', '5.5');
	}
	layer.appendChild(el);
	bits.push({ el, flow, t, off: (Math.random() * 2 - 1) * flow.spread, spin: Math.random() * 30 - 15, split: key === 'lend' });
}

function moveBits(dt: number) {
	for (const key of keys) {
		due[key] += (rates[key] ?? 0) * dt;
		while (due[key] >= 1) {
			due[key]--;
			add(key);
		}
	}
	for (const b of [...bits]) {
		b.t += dt / b.flow.time;
		// A loan makes a second deposit on its way down.
		if (b.split && b.t > 0.35) {
			b.split = false;
			add('lend', b.t);
			bits[bits.length - 1].split = false;
		}
	}
	bits = bits.filter((b) => {
		if (b.t < 1) return true;
		b.el.remove();
		if (b.flow === flows.lend) ripple = 1;
		return false;
	});
	for (const b of bits) {
		const at = (b.flow.back ? 1 - b.t : b.t) * N;
		const p = tracks.get(b.flow.path)![Math.min(N, Math.max(0, Math.round(at)))];
		const pop = Math.min(1, b.t * 8, (1 - b.t) * 8);
		const turn = b.flow.bond ? ` rotate(${b.spin * Math.sin(b.t * 6)})` : '';
		b.el.setAttribute('transform', `translate(${p.x + p.nx * b.off} ${p.y + p.ny * b.off})${turn} scale(${pop.toFixed(2)})`);
	}
}

function drawLevels(time: number) {
	const top = 512 - now.pool * 92;
	const wave = still.matches ? 0 : 2 + ripple * 3;
	let d = `M88 520V${top}`;
	for (let x = 88; x <= 392; x += 16) d += `L${x} ${(top + Math.sin(x / 26 + time * 2.4) * wave).toFixed(1)}`;
	liquid.setAttribute('d', `${d}V520z`);
	for (const s of swells) {
		const level = s.goods ? now.goods : now.assets;
		const breathe = still.matches ? 0 : Math.sin(time * 3 + s.i * 1.7) * 0.035 * level;
		const size = (s.goods ? 0.72 : 0.62) + level * (s.goods ? 0.42 : 0.6) + breathe;
		// Grow from the base, so a swollen house still stands on the ground.
		s.el.setAttribute('transform', `translate(${s.x} 694) scale(${size.toFixed(3)}) translate(${-s.x} -694)`);
	}
	bill.setAttribute('transform', `translate(240 802) scale(${(1 - now.loss * 0.38).toFixed(3)}) translate(-240 -802)`);
}

function drawCamera() {
	const k = ease(camT);
	cam = { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k, z: from.z + (to.z - from.z) * k };
	const w = svg.clientWidth || W;
	const h = svg.clientHeight || H;
	// z 0 shows the whole scene. Above that, z is relative to fitting its width.
	const all = Math.min(w / W, h / H);
	const near = Math.min(w / W, 1) * 1.02;
	const scale = cam.z === 0 ? all : all + (near * cam.z - all) * Math.min(1, cam.z);
	const vw = w / scale;
	const vh = h / scale;
	const pin = (c: number, size: number, max: number) => (size >= max ? max / 2 : Math.min(max - size / 2, Math.max(size / 2, c)));
	svg.setAttribute('viewBox', `${pin(cam.x, vw, W) - vw / 2} ${pin(cam.y, vh, H) - vh / 2} ${vw} ${vh}`);
}

function type() {
	if (typedAt < 0) return;
	const n = Math.floor((clock - typedAt) * 9);
	const cursor = clock % 1 < 0.5 && n < AMOUNT.length + 14 ? '_' : '';
	typed.textContent = AMOUNT.slice(0, Math.max(0, n)) + cursor;
}

function light(on: string[] | null) {
	for (const p of parts) {
		const lit = on === null ? p.dataset.part !== 'ledger' : on.includes(p.dataset.part!);
		p.classList.toggle('lit', lit);
		p.classList.toggle('dim', !lit && p.dataset.part !== 'ledger');
	}
}

function aim(view: View) {
	from = cam;
	to = view;
	camT = still.matches ? 1 : 0;
}

function clearBits() {
	bits.forEach((b) => b.el.remove());
	bits = [];
}

function settle() {
	// Without motion, jump straight to the end state of the step.
	Object.assign(now, goal);
	drawLevels(0);
	drawCamera();
}

function buttons() {
	play.textContent = playing ? 'Pause' : mode === 'tour' && step === steps.length - 1 ? 'Replay' : 'Play';
	back.disabled = mode === 'tour' && step === 0;
	next.disabled = mode === 'tour' && step === steps.length - 1;
	list.setAttribute('aria-live', playing ? 'off' : 'polite');
}

function show(i: number) {
	mode = 'tour';
	step = i;
	clock = 0;
	const s = steps[i];
	levers.forEach((l) => (l.checked = false));
	items.forEach((li, n) => {
		li.classList.toggle('on', n === i);
		const b = li.querySelector('button')!;
		if (n === i) b.setAttribute('aria-current', 'step');
		else b.removeAttribute('aria-current');
	});
	light(s.on);
	aim({ x: s.view[0], y: s.view[1], z: s.view[2] });
	rates = still.matches ? {} : s.flows;
	goal = { ...s.levels };
	if (i === 0) Object.assign(now, goal);
	typedAt = s.on.includes('ledger') && !still.matches ? 0.9 : -1;
	typed.textContent = typedAt < 0 ? AMOUNT : '';
	if (still.matches) settle();
	buttons();
}

const notes: Record<number, string> = {
	1: 'New reserves flow in. Asset prices swell first, consumer prices catch up, and each dollar buys less.',
	0: 'No new reserves. Money already in the system keeps moving, and the pressure on prices eases.',
	[-1]: 'Reserves drain back to the Fed and disappear. Asset prices sag. Consumer prices mostly stop rising rather than fall.',
};

function pull(v: number) {
	mode = 'lever';
	lever = v;
	playing = false;
	typedAt = -1;
	note.textContent = notes[v];
	light(null);
	aim(OVERVIEW);
	if (still.matches) {
		goal = v > 0 ? { pool: 0.95, assets: 1, goods: 1, loss: 1 } : v < 0 ? { pool: 0.3, assets: 0.4, goods: 0.9, loss: 0.9 } : { pool: 0.6, assets: 0.6, goods: 0.6, loss: 0.6 };
		settle();
	} else {
		rates =
			v > 0 ? { issue: 0.8, sell: 1.4, create: 3, lend: 3, toAssets: 4, toGoods: 1.6 }
			: v < 0 ? { drain: 3, unlend: 2.5, toGoods: 0.4 }
			: { issue: 0.5, toAssets: 0.6, toGoods: 0.8 };
	}
	buttons();
}

function runLever(dt: number) {
	const clamp = (n: number) => Math.min(1, Math.max(0, n));
	goal.pool = Math.min(0.97, Math.max(0.2, goal.pool + lever * dt * 0.09));
	// Assets track the money quickly. Consumer prices lag and rarely fall.
	goal.assets = clamp((goal.pool - 0.25) / 0.6);
	const pull = goal.assets - goal.goods;
	goal.goods = clamp(goal.goods + Math.max(-0.01, pull * 0.16) * dt);
	goal.loss = goal.goods;
}

function frame(t: number) {
	raf = requestAnimationFrame(frame);
	const dt = Math.min(0.05, (t - prev) / 1000);
	prev = t;
	clock += dt;
	if (mode === 'lever') runLever(dt);
	for (const k of Object.keys(now) as (keyof Levels)[]) now[k] += (goal[k] - now[k]) * Math.min(1, dt * 0.9);
	ripple = Math.max(0, ripple - dt * 1.5);
	camT = Math.min(1, camT + dt / 1.6);
	moveBits(dt);
	drawLevels(t / 1000);
	drawCamera();
	type();
	if (playing && clock > hold(step)) {
		if (step < steps.length - 1) show(step + 1);
		else {
			playing = false;
			buttons();
		}
	}
}

function wake() {
	const run = visible && !still.matches && !document.hidden;
	if (run && !raf) {
		prev = performance.now();
		raf = requestAnimationFrame(frame);
	} else if (!run && raf) {
		cancelAnimationFrame(raf);
		raf = 0;
	}
}

root.classList.add('js');
$<HTMLElement>('[data-controls]').hidden = false;
$<HTMLElement>('[data-lever]').hidden = false;
if (still.matches) play.hidden = true;
cam = { x: steps[0].view[0], y: steps[0].view[1], z: steps[0].view[2] };
show(0);
drawLevels(0);
drawCamera();

let touched = false;
new IntersectionObserver(
	([e]) => {
		visible = e.isIntersecting;
		if (e.intersectionRatio >= 0.5 && !touched && !still.matches) {
			touched = true;
			playing = true;
			clock = 0;
			buttons();
		}
		wake();
	},
	{ threshold: [0, 0.5] },
).observe(svg);
document.addEventListener('visibilitychange', wake);
new ResizeObserver(drawCamera).observe(svg);

const go = (i: number) => {
	touched = true;
	playing = false;
	clearBits();
	show(Math.min(steps.length - 1, Math.max(0, i)));
};
back.addEventListener('click', () => go(mode === 'lever' ? step : step - 1));
next.addEventListener('click', () => go(mode === 'lever' ? step : step + 1));
items.forEach((li, i) => li.querySelector('button')!.addEventListener('click', () => go(i)));
play.addEventListener('click', () => {
	touched = true;
	if (playing) playing = false;
	else {
		playing = true;
		if (mode === 'lever' || step === steps.length - 1) {
			clearBits();
			show(0);
		}
	}
	buttons();
});
levers.forEach((l) =>
	l.addEventListener('change', () => {
		touched = true;
		clearBits();
		pull(Number(l.value));
	}),
);
