/**
 * The ring around the stretch timer: it empties as the step runs down, and on
 * holds the disc inside swells and settles at a slow breathing pace.
 * stretch-runtime.ts keeps the time; this only draws it.
 * With reduced motion the ring steps once a second and nothing breathes.
 */
import type { Timeline } from 'animejs';
import { calm, createTimeline } from '../../utils/motion';

const REST = 40; // disc radius at rest, in the SVG's units
const FULL = 50;
const BREATH = 8; // seconds in and out, before rounding to fit the hold

export function createRing(arc: Element, breath: Element, cue: HTMLElement) {
	let tl: Timeline | undefined;
	let secs = 0;
	const empty = (part: number) => arc.setAttribute('stroke-dashoffset', String(Math.min(1, Math.max(0, part))));

	function stop() {
		tl?.pause();
		tl = undefined;
		cue.textContent = '';
		breath.setAttribute('r', String(REST));
		empty(1);
	}

	return {
		start(seconds: number, breathe: boolean) {
			stop();
			secs = seconds;
			empty(0);
			if (calm()) return;
			// Fit whole breaths, so a hold always ends on an exhale.
			const breaths = Math.max(1, Math.round(secs / BREATH));
			const half = secs / breaths / 2;
			const now = { t: 0 };
			tl = createTimeline();
			tl.add(now, {
				t: [0, secs],
				duration: secs * 1000,
				ease: 'linear',
				onUpdate: () => {
					empty(now.t / secs);
					if (!breathe) return;
					const text = Math.floor(now.t / half) % 2 && now.t < secs ? 'Breathe out' : now.t < secs ? 'Breathe in' : '';
					if (cue.textContent !== text) cue.textContent = text;
				},
			}, 0);
			if (breathe) {
				tl.add(breath, { r: [REST, FULL], duration: half * 1000, ease: 'inOutSine', loop: breaths * 2 - 1, alternate: true }, 0);
			}
		},
		/** Called each second. Catches up after the tab was in the background. */
		sync(elapsed: number) {
			if (!tl) return empty(elapsed / secs);
			if (Math.abs(tl.currentTime / 1000 - elapsed) > 1.2) tl.seek(elapsed * 1000);
		},
		pause: () => tl?.pause(),
		resume: () => tl?.resume(),
		stop,
	};
}
