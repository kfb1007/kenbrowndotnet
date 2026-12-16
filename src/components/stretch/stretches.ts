// The Post-Hike Back Routine (moved from stretch.kenbrown.net, Dec 2026).
// Rows render in src/pages/stretch/index.astro; the timer steps live in
// stretch-runtime.ts and refer to rows by index.

export interface Stretch {
	name: string;
	cue: string;
	hold: string;
	img: string; // file in public/stretch/img/
	bg: string; // matches the illustration's own background
	alt: string;
	trailside?: boolean;
	photos: string; // image search query
	video: string; // video search query
}

export const stretches: Stretch[] = [
	{ name: "Child's pose", cue: 'Hips back toward your heels, arms long.', hold: '1 × 60 sec', img: 'p1', bg: '#FEFEFD', alt: "Child's pose", photos: "child's pose stretch", video: "child's pose stretch how to" },
	{ name: 'Cat-cow', cue: 'Round up, then dip, moving with your breath.', hold: '10 reps × 2-3 sec', img: 'p2', bg: '#F3DABF', alt: 'Cat-cow', photos: 'cat cow stretch exercise', video: 'cat cow stretch how to' },
	{ name: 'Thread the needle', cue: 'Slide one arm under your chest and rotate.', hold: '6 reps per side × 5 sec', img: 'p3', bg: '#FEFEFD', alt: 'Thread the needle', trailside: true, photos: 'thread the needle stretch exercise', video: 'thread the needle stretch how to' },
	{ name: 'Figure-4 stretch', cue: 'Ankle over the opposite knee, pull the thigh in.', hold: '1 per side × 45 sec', img: 'p4', bg: '#FFFFFF', alt: 'Figure-4 stretch', trailside: true, photos: 'figure 4 stretch lying on back', video: 'figure 4 stretch how to' },
	{ name: 'Low lunge (hip flexor)', cue: 'Back knee down, tuck your pelvis slightly.', hold: '1 per side × 45 sec', img: 'p5', bg: '#E1E0E0', alt: 'Low lunge', trailside: true, photos: 'low lunge hip flexor stretch', video: 'low lunge hip flexor stretch how to' },
	{ name: 'Hamstring stretch', cue: 'Strap or towel around the foot, leg straight up.', hold: '1 per side × 30 sec', img: 'p6', bg: '#FFFFFF', alt: 'Hamstring stretch with strap', photos: 'lying hamstring stretch with strap', video: 'lying hamstring stretch with strap' },
	{ name: 'Knee-to-chest', cue: 'Hug one knee in, keep the other leg long.', hold: '1 per side × 30 sec', img: 'p7', bg: '#FEFEFD', alt: 'Knee-to-chest', photos: 'single knee to chest stretch', video: 'single knee to chest stretch how to' },
	{ name: "Child's pose to finish", cue: 'Settle back and breathe.', hold: '1 × 30-60 sec', img: 'p1', bg: '#FEFEFD', alt: "Child's pose", photos: "child's pose stretch", video: "child's pose stretch how to" },
];

export const photosUrl = (q: string) => `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(q)}`;
export const videoUrl = (q: string) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
