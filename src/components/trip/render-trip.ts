/**
 * Build-time HTML for a trip route-replay map. Behaviour lives in
 * trip-runtime.ts and styles in trip.css, both loaded by TripRuntime.astro.
 * Without JavaScript the figure shows its alt text, so nothing is lost.
 */
export interface TripProps {
	/** Path under public/, e.g. /trips/<slug>/trip.json */
	src: string;
	/** Text alternative: what a screen reader hears. */
	label: string;
	caption?: string;
	/** Overrides the style stored in trip.json. */
	style?: 'topo' | 'streets';
}

const esc = (s: string) =>
	s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function renderTrip({ src, label, caption, style }: TripProps): string {
	return (
		`<figure class="trip-fig not-prose" data-trip data-src="${esc(src)}"${style ? ` data-style="${style}"` : ''}>` +
		`<div class="trip-stage" role="region" aria-label="${esc(label)}">` +
		`<div class="trip-map" data-trip-map></div>` +
		`<p class="trip-fallback" data-trip-fallback>${esc(label)}</p>` +
		`<div class="trip-pop" data-trip-pop hidden></div>` +
		`</div>` +
		`<div class="trip-profile" data-trip-profile hidden></div>` +
		`<div class="trip-controls" data-trip-controls hidden>` +
		`<button type="button" class="trip-play" data-trip-play>Play</button>` +
		`<input type="range" class="trip-scrub" data-trip-scrub min="0" max="1000" value="1000" aria-label="Position along the route">` +
		`<span class="trip-readout meta-label" data-trip-readout aria-live="off"></span>` +
		`</div>` +
		`<ol class="trip-stops" data-trip-stops hidden></ol>` +
		(caption ? `<figcaption class="meta-label">${esc(caption)}</figcaption>` : '') +
		`</figure>`
	);
}
