/**
 * Draws a trip card's recorded route over its photo (TripCard.astro markup).
 * With a mouse or keyboard it draws while the card is pointed at or focused.
 * On touch screens it draws once, when the card scrolls into view.
 * Anime.js loads only when the first card is about to draw.
 */
import type { JSAnimation } from 'animejs';

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

document.querySelectorAll<SVGSVGElement>('[data-trail]').forEach((svg) => {
	const card = svg.closest('a')!;
	const path = svg.querySelector('path')!;
	let run: JSAnimation | undefined;
	let wanted = false;

	const draw = async () => {
		if (wanted) return;
		wanted = true;
		if (!reduce.matches) {
			// If the library can't load, the route simply appears.
			const motion = await import('../../utils/motion').catch(() => null);
			if (!wanted) return;
			run?.revert();
			run = motion?.animate(motion.createDrawable(path), { draw: ['0 0', '0 1'], duration: 1800, ease: 'inOutQuad' });
		}
		svg.classList.add('is-lit');
	};
	const clear = () => {
		if (card.matches(':hover, :focus-visible')) return;
		wanted = false;
		svg.classList.remove('is-lit');
	};

	if (window.matchMedia('(hover: hover)').matches) {
		card.addEventListener('mouseenter', draw);
		card.addEventListener('mouseleave', clear);
	} else {
		new IntersectionObserver(([entry], io) => {
			if (!entry.isIntersecting) return;
			io.disconnect();
			draw();
		}, { threshold: 0.8 }).observe(svg);
	}
	card.addEventListener('focus', () => card.matches(':focus-visible') && draw());
	card.addEventListener('blur', () => window.matchMedia('(hover: hover)').matches && clear());
});
