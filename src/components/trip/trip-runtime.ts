/**
 * Client behaviour for ```trip maps (render-trip.ts markup). Loaded on every
 * post page by TripRuntime.astro but imports Leaflet only when a page actually
 * has a trip figure, so other pages pay nothing.
 *
 * At rest the whole route shows. Play walks it: the line draws, the marker
 * moves, and each photo, Live Photo clip or video pops up where it was taken.
 * The slider scrubs; clicking a stop jumps to it. Reduced motion skips the walk.
 * Recorded tracks also get an elevation profile (trip-profile.ts) that follows along.
 */
interface Stop {
	idx: number; lat: number; lon: number;
	kind: 'photo' | 'live' | 'video' | 'place';
	title?: string; time?: string | null; sub?: string; note?: string;
	src?: string; thumb?: string; clip?: string;
}
interface Area { title: string; lat: number; lon: number; radius_m: number }
interface Trip {
	title: string; kind: 'track' | 'stops'; style: 'topo' | 'streets';
	route: [number, number][]; dist_mi: number[]; elev_ft: number[]; time: string[];
	stops: Stop[]; areas: Area[];
}

const TILES = {
	topo: {
		url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
		maxZoom: 17,
		attribution: 'Map data © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, SRTM · Style © <a href="https://opentopomap.org">OpenTopoMap</a> (CC-BY-SA)',
	},
	streets: {
		url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
		maxZoom: 19,
		attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
	},
} as const;

const OX = '#8a3324';
const reduce = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (s = '') => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

async function setup(fig: HTMLElement) {
	const [{ default: L }] = await Promise.all([import('leaflet'), import('leaflet/dist/leaflet.css')]);
	const trip: Trip = await (await fetch(fig.dataset.src!)).json();
	const style = (fig.dataset.style as Trip['style']) || trip.style || 'streets';
	const N = trip.route.length;

	const el = fig.querySelector<HTMLElement>('[data-trip-map]')!;
	fig.querySelector('[data-trip-fallback]')?.remove();
	const map = L.map(el, { scrollWheelZoom: false, zoomSnap: 0.25, zoomControl: false });
	L.control.zoom({ position: 'bottomleft' }).addTo(map);
	const t = TILES[style];
	L.tileLayer(t.url, { maxZoom: t.maxZoom, attribution: t.attribution }).addTo(map);
	// Wheel zoom only after the reader engages, so the page scroll never gets trapped.
	el.addEventListener('click', () => map.scrollWheelZoom.enable(), { once: true });

	const pts = trip.route.map(([a, b]) => L.latLng(a, b));
	map.fitBounds(L.latLngBounds(pts), { padding: [28, 28] });
	trip.areas?.forEach((a) =>
		L.circle([a.lat, a.lon], { radius: a.radius_m, color: OX, weight: 1.5, dashArray: '5 5', fillOpacity: 0.12 })
			// Leaflet inserts tooltip strings as HTML; titles can come from a KMZ.
			.bindTooltip(esc(a.title)).addTo(map),
	);
	L.polyline(pts, { color: '#fff', weight: 7, opacity: 0.85, interactive: false }).addTo(map);
	L.polyline(pts, { color: OX, weight: 3, opacity: 0.35, interactive: false }).addTo(map);
	const doneCasing = L.polyline([], { color: '#fff', weight: 8, interactive: false }).addTo(map);
	const done = L.polyline([], { color: OX, weight: 4.5, interactive: false }).addTo(map);

	const stops = [...trip.stops].sort((a, b) => a.idx - b.idx);
	const pins = stops.map((s, j) => {
		const square = s.kind === 'video';
		const icon = L.divIcon({ className: `trip-pin${square ? ' is-square' : ''}`, iconSize: [14, 14] });
		const m = L.marker([s.lat, s.lon], { icon, keyboard: true, title: s.title || s.time || 'Stop' }).addTo(map);
		m.on('click', () => { pause(); setProg(s.idx, j); });
		return m;
	});
	const walker = L.marker(pts[N - 1], { icon: L.divIcon({ className: 'trip-walker', iconSize: [18, 18] }), interactive: false, zIndexOffset: 1000 }).addTo(map);

	// controls
	const controls = fig.querySelector<HTMLElement>('[data-trip-controls]')!;
	const playBtn = fig.querySelector<HTMLButtonElement>('[data-trip-play]')!;
	const scrub = fig.querySelector<HTMLInputElement>('[data-trip-scrub]')!;
	const readout = fig.querySelector<HTMLElement>('[data-trip-readout]')!;
	const pop = fig.querySelector<HTMLElement>('[data-trip-pop]')!;
	const list = fig.querySelector<HTMLOListElement>('[data-trip-stops]')!;
	controls.hidden = false;

	list.innerHTML = stops.map((s, j) => {
		const img = s.thumb ? `<img src="${esc(s.thumb)}" alt="" loading="lazy">` : '';
		return `<li><button type="button" data-j="${j}">${img}<span><b>${esc(s.title || '')}</b>${s.time ? `<span class="meta-label">${esc(s.time)}</span>` : ''}</span></button></li>`;
	}).join('');
	list.hidden = stops.length === 0;
	list.addEventListener('click', (e) => {
		const b = (e.target as HTMLElement).closest('button');
		if (b) { pause(); const j = Number(b.dataset.j); setProg(stops[j].idx, j); }
	});

	const read = (i: number) => {
		const parts: string[] = [];
		if (trip.dist_mi?.length) parts.push(`${trip.dist_mi[i].toFixed(trip.kind === 'track' ? 1 : 0)} mi`);
		if (trip.elev_ft?.length) parts.push(`${trip.elev_ft[i].toLocaleString()} ft`);
		if (trip.time?.length) parts.push(trip.time[i]);
		return parts.join(' · ');
	};

	// Recorded tracks only: a list of stops has no elevation worth plotting.
	let profile: ReturnType<typeof import('./trip-profile').createProfile> | undefined;
	const profileBox = fig.querySelector<HTMLElement>('[data-trip-profile]');
	if (profileBox && trip.kind === 'track' && trip.elev_ft?.length === N && trip.dist_mi?.length === N) {
		// The map still works if this extra can't load.
		import('./trip-profile').then(({ createProfile }) => {
			profile = createProfile(profileBox, { mi: trip.dist_mi, ft: trip.elev_ft, stops }, seek);
			profile.update(Math.floor(prog));
		}).catch((err) => console.error('trip profile', err));
	}

	let shown = -2;
	function showPop(j: number) {
		if (j === shown) return;
		shown = j;
		pop.querySelector('video')?.pause();
		if (j < 0) { pop.hidden = true; pop.innerHTML = ''; return; }
		profile?.pop(j);
		const s = stops[j];
		let media = '';
		if (s.kind === 'live' || s.kind === 'video') {
			media = `<video src="${esc(s.clip!)}" poster="${esc(s.src || s.thumb || '')}" muted autoplay loop playsinline${s.kind === 'video' ? ' controls' : ''}></video>`;
		} else if (s.src) {
			media = `<img src="${esc(s.src)}" alt="${esc(s.title || 'Trip photo')}">`;
		}
		pop.innerHTML = `${media}<p class="trip-pop-title">${esc(s.title || '')}</p>` +
			(s.time ? `<p class="meta-label trip-pop-time">${esc(s.time)}</p>` : '') +
			(s.sub ? `<p class="trip-pop-sub">${esc(s.sub)}</p>` : '');
		const x = map.latLngToContainerPoint([s.lat, s.lon]).x;
		pop.classList.toggle('is-left', x > el.clientWidth / 2);
		pop.hidden = false;
		if (reduce()) pop.querySelector('video')?.pause();
	}

	let prog = N - 1;
	function setProg(p: number, popAt?: number) {
		prog = Math.max(0, Math.min(N - 1, p));
		const i = Math.floor(prog);
		done.setLatLngs(pts.slice(0, i + 1));
		doneCasing.setLatLngs(pts.slice(0, i + 1));
		walker.setLatLng(pts[i]);
		pins.forEach((m, j) => m.setOpacity(stops[j].idx <= i ? 1 : 0.35));
		[...list.children].forEach((li, j) => li.classList.toggle('is-ahead', stops[j].idx > i));
		readout.textContent = read(i);
		profile?.update(i);
		scrub.value = String(Math.round((prog / (N - 1)) * 1000));
		if (popAt !== undefined) showPop(popAt);
		else {
			let cur = -1;
			stops.forEach((s, j) => { if (s.idx <= i) cur = j; });
			showPop(playing ? cur : -1);
		}
	}

	let playing = false, last = 0, hold = 0;
	const speed = N / 16; // whole route in about 16 s plus pauses at stops
	function pause() { playing = false; playBtn.textContent = 'Play'; }
	function tick(now: number) {
		if (!playing) return;
		const dt = Math.min(64, now - (last || now));
		last = now;
		if (hold > 0) hold -= dt;
		else {
			const prev = Math.floor(prog);
			let next = prog + (dt / 1000) * speed;
			for (const s of stops) {
				if (s.idx > prev && s.idx <= next) { next = s.idx; hold = s.kind === 'video' ? 6000 : s.kind === 'live' ? 3200 : 1600; break; }
			}
			if (next >= N - 1) { next = N - 1; playing = false; playBtn.textContent = 'Replay'; }
			setProg(next);
		}
		requestAnimationFrame(tick);
	}
	playBtn.addEventListener('click', () => {
		if (playing) return pause();
		if (reduce()) { playing = true; setProg(N - 1); playing = false; return; }
		if (prog >= N - 1) prog = 0;
		playing = true; playBtn.textContent = 'Pause'; last = 0; hold = 0;
		requestAnimationFrame(tick);
	});
	// `playing` is on for one update so the nearest stop's photo shows.
	function seek(p: number) { pause(); playing = true; setProg(p); playing = false; }
	scrub.addEventListener('input', () => seek((Number(scrub.value) / 1000) * (N - 1)));
	setProg(N - 1);
}

function init() {
	document.querySelectorAll<HTMLElement>('[data-trip]').forEach((fig) => {
		if (fig.dataset.tripBound) return;
		fig.dataset.tripBound = 'true';
		// Build the map when it's about to scroll into view.
		const io = new IntersectionObserver((entries) => {
			if (!entries.some((e) => e.isIntersecting)) return;
			io.disconnect();
			setup(fig).catch((err) => {
				console.error('trip map', err);
				fig.classList.add('is-failed');
			});
		}, { rootMargin: '300px' });
		io.observe(fig);
	});
}

// This site has no ClientRouter, so astro:page-load never fires: run now
// (module scripts are deferred, so the DOM is ready). init() skips figures
// it has already bound, so the listener is harmless if a router is added.
init();
document.addEventListener('astro:page-load', init);
