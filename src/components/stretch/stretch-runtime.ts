import { createRing } from './timer-ring';

// Guided timer, version switch and photo viewer for /stretch/.
// Ported from stretch.kenbrown.net. Step `r` values index the table rows.

const GET_SET = 8;
// Table rows held still, which get the breathing guide. Cat-cow and thread the
// needle are counted in reps with their own pace.
const HOLDS = [0, 3, 4, 5, 6, 7];

interface Step { r: number; n: string; s: number; h: string }
interface Mode { rows: number[]; text: Record<number, string>; caption: string | null; steps: Step[] }

const MODES: Record<'after' | 'before', Mode> = {
	after: {
		rows: [0, 1, 2, 3, 4, 5, 6, 7],
		text: {},
		caption: null, // the caption as rendered
		steps: [
			{ r: 0, n: "Child's pose", s: 60, h: 'Hips back toward your heels' },
			{ r: 1, n: 'Cat-cow', s: 30, h: '10 slow reps, breathe with it' },
			{ r: 2, n: 'Thread the needle, left', s: 30, h: '6 reps, 5 sec each' },
			{ r: 2, n: 'Thread the needle, right', s: 30, h: '6 reps, 5 sec each' },
			{ r: 3, n: 'Figure-4, left', s: 45, h: 'Pull the thigh in gently' },
			{ r: 3, n: 'Figure-4, right', s: 45, h: 'Pull the thigh in gently' },
			{ r: 4, n: 'Low lunge, left', s: 45, h: 'Tuck your pelvis slightly' },
			{ r: 4, n: 'Low lunge, right', s: 45, h: 'Tuck your pelvis slightly' },
			{ r: 5, n: 'Hamstring, left', s: 30, h: 'Leg straight, strap on the foot' },
			{ r: 5, n: 'Hamstring, right', s: 30, h: 'Leg straight, strap on the foot' },
			{ r: 6, n: 'Knee-to-chest, left', s: 30, h: 'Other leg stays long' },
			{ r: 6, n: 'Knee-to-chest, right', s: 30, h: 'Other leg stays long' },
			{ r: 7, n: "Child's pose to finish", s: 45, h: 'Settle back and breathe' },
		],
	},
	before: {
		rows: [1, 2, 4],
		text: { 1: '10 reps × 2 sec', 2: '6 reps per side × 2 sec', 4: '1 per side × 20 sec' },
		caption: 'Warm-up version: keep it moving and short. Save the long holds for after the hike.',
		steps: [
			{ r: 1, n: 'Cat-cow', s: 20, h: '10 smooth reps' },
			{ r: 2, n: 'Thread the needle, left', s: 15, h: '6 reps, 2 sec each' },
			{ r: 2, n: 'Thread the needle, right', s: 15, h: '6 reps, 2 sec each' },
			{ r: 4, n: 'Low lunge, left', s: 20, h: 'Ease in, no bouncing' },
			{ r: 4, n: 'Low lunge, right', s: 20, h: 'Ease in, no bouncing' },
		],
	},
};

function init() {
	const root = document.querySelector<HTMLElement>('[data-stretch]');
	if (!root || root.dataset.ready) return;
	root.dataset.ready = '1';

	const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
	const rows = Array.from(root.querySelectorAll<HTMLTableRowElement>('tbody tr'));
	const rhCells = rows.map((r) => r.querySelector<HTMLElement>('.rh')!);
	const numCells = rows.map((r) => r.querySelector<HTMLElement>('.n')!);
	const afterText = rhCells.map((c) => c.textContent ?? '');
	const capEl = $('cap');
	const afterCaption = capEl.textContent ?? '';

	const btnAfter = $<HTMLButtonElement>('modeAfter');
	const btnBefore = $<HTMLButtonElement>('modeBefore');
	const startBtn = $<HTMLButtonElement>('startBtn');
	const totalEl = $('total');
	const bar = $('bar');
	const barLabel = $('barLabel');
	const barSub = $('barSub');
	const barTime = $('barTime');
	const ring = createRing($('arc'), $('breath'), $('barCue'));
	const pauseBtn = $<HTMLButtonElement>('pauseBtn');
	const skipBtn = $<HTMLButtonElement>('skipBtn');
	const stopBtn = $<HTMLButtonElement>('stopBtn');

	let mode: keyof typeof MODES = 'after';
	const fmt = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;

	function setMode(m: keyof typeof MODES) {
		mode = m;
		const cfg = MODES[m];
		let n = 0;
		rows.forEach((row, i) => {
			const show = cfg.rows.includes(i);
			row.hidden = !show;
			rhCells[i].textContent = cfg.text[i] ?? afterText[i];
			if (show) numCells[i].textContent = String(++n);
		});
		capEl.textContent = cfg.caption ?? afterCaption;
		btnAfter.setAttribute('aria-pressed', String(m === 'after'));
		btnBefore.setAttribute('aria-pressed', String(m === 'before'));
		const secs = cfg.steps.reduce((t, s) => t + s.s + GET_SET, 0);
		totalEl.textContent = `About ${Math.max(1, Math.round(secs / 60))} min`;
	}

	// Sound and screen wake lock: optional, fail quietly.
	let audio: AudioContext | null = null;
	function beep(freq: number, dur: number) {
		try {
			if (!audio) return;
			const o = audio.createOscillator();
			const g = audio.createGain();
			o.frequency.value = freq;
			o.type = 'sine';
			g.gain.value = 0.12;
			o.connect(g);
			g.connect(audio.destination);
			o.start();
			o.stop(audio.currentTime + dur);
		} catch {}
	}
	let lock: WakeLockSentinel | null = null;
	function acquire() {
		navigator.wakeLock?.request('screen').then((l) => (lock = l), () => {});
	}
	function release() {
		lock?.release().catch(() => {});
		lock = null;
	}

	// Timer
	type Item = { prep: boolean; s: number; step: Step };
	let queue: Item[] = [];
	let idx = 0;
	let remain = 0;
	let paused = false;
	let running = false;
	let timerId: number | undefined;

	document.addEventListener('visibilitychange', () => {
		if (running && document.visibilityState === 'visible') acquire();
	});

	const clearHighlight = () => rows.forEach((r) => r.classList.remove('on'));

	function render() {
		const it = queue[idx];
		if (!it) return;
		barLabel.textContent = it.prep ? 'Get set' : it.step.n;
		barSub.textContent = it.prep ? `Next: ${it.step.n}` : it.step.h;
		barTime.textContent = fmt(remain);
	}

	function begin(i: number) {
		idx = i;
		if (idx >= queue.length) return finish();
		const it = queue[idx];
		remain = it.s;
		clearHighlight();
		const row = rows[it.step.r];
		row.classList.add('on');
		const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		row.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
		ring.start(it.s, !it.prep && HOLDS.includes(it.step.r));
		beep(it.prep ? 520 : 760, 0.18);
		render();
	}

	function tick() {
		if (paused || !running) return;
		remain -= 1;
		if (remain <= 0) {
			beep(880, 0.25);
			begin(idx + 1);
			return;
		}
		ring.sync(queue[idx].s - remain);
		if (remain <= 3) beep(620, 0.08);
		render();
	}

	function start() {
		if (running) return;
		queue = [];
		MODES[mode].steps.forEach((step) => {
			queue.push({ prep: true, s: GET_SET, step });
			queue.push({ prep: false, s: step.s, step });
		});
		running = true;
		paused = false;
		try {
			const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
			audio = audio || new AC();
			if (audio.state === 'suspended') audio.resume();
		} catch {
			audio = null;
		}
		acquire();
		document.body.classList.add('stretch-running');
		bar.hidden = false;
		pauseBtn.hidden = false;
		skipBtn.hidden = false;
		pauseBtn.textContent = 'Pause';
		stopBtn.textContent = 'Stop';
		btnAfter.disabled = btnBefore.disabled = startBtn.disabled = true;
		begin(0);
		timerId = window.setInterval(tick, 1000);
	}

	function endRun() {
		running = false;
		window.clearInterval(timerId);
		release();
		ring.stop();
		clearHighlight();
		btnAfter.disabled = btnBefore.disabled = startBtn.disabled = false;
	}

	function finish() {
		endRun();
		barLabel.textContent = 'Routine complete';
		barSub.textContent = '';
		barTime.textContent = '0:00';
		pauseBtn.hidden = skipBtn.hidden = true;
		stopBtn.textContent = 'Close';
		beep(660, 0.2);
	}

	function closeBar() {
		endRun();
		bar.hidden = true;
		document.body.classList.remove('stretch-running');
	}

	btnAfter.addEventListener('click', () => setMode('after'));
	btnBefore.addEventListener('click', () => setMode('before'));
	startBtn.addEventListener('click', start);
	pauseBtn.addEventListener('click', () => {
		paused = !paused;
		pauseBtn.textContent = paused ? 'Resume' : 'Pause';
		if (paused) ring.pause();
		else ring.resume();
	});
	skipBtn.addEventListener('click', () => running && begin(idx + 1));
	stopBtn.addEventListener('click', closeBar);

	// Photo viewer
	const lb = $<HTMLDialogElement>('lb');
	const lbImg = $<HTMLImageElement>('lbImg');
	root.querySelectorAll<HTMLButtonElement>('button.photo').forEach((b) => {
		b.addEventListener('click', () => {
			const img = b.querySelector('img')!;
			lbImg.src = img.src;
			lbImg.alt = img.alt;
			lb.showModal();
		});
	});
	lb.addEventListener('click', () => lb.close());

	setMode('after');

	if ('serviceWorker' in navigator) {
		navigator.serviceWorker.register('/stretch/sw.js', { scope: '/stretch/' }).catch(() => {});
	}
}

init();
document.addEventListener('astro:page-load', init);
