// The parts of Anime.js this site uses. Import from here, not from 'animejs',
// so a dynamic import() of this file loads only these parts.
export { animate, createTimeline } from 'animejs';
export { createDrawable } from 'animejs/svg';

export const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
