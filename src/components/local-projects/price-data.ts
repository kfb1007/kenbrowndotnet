// Monthly data from FRED, January 2020 to September 2026, downloaded
// 2026-12-22. Prices are indexed to January 2020 = 100; `fed` is trillions of
// dollars. Series: SPASTT01USM661N (OECD share prices), HPIPONM226S (FHFA home
// prices), CPIAUCSL (BLS), WALCL (Fed total assets, monthly average).
// null = not published (CPI for October 2025).
import data from './fed-prices.json';

export type SeriesKey = 'stocks' | 'homes' | 'consumer';
export const months: string[] = data.months;
export const fed: number[] = data.fed;
export const series: { key: SeriesKey; name: string; values: (number | null)[] }[] = [
	{ key: 'stocks', name: 'Stocks', values: data.stocks },
	{ key: 'homes', name: 'Homes', values: data.homes },
	{ key: 'consumer', name: 'Consumer prices', values: data.consumer },
];

const NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const monthName = (m: string) => `${NAMES[Number(m.slice(5)) - 1]} ${m.slice(0, 4)}`;

export function change(v: number | null) {
	if (v === null) return 'not published';
	const d = Math.round(v - 100);
	return d === 0 ? '0%' : d > 0 ? `+${d}%` : `\u2212${-d}%`;
}

export function phase(m: string) {
	if (m < '2020-03') return 'Before the pandemic purchases';
	if (m <= '2022-03') return 'The Fed is buying';
	if (m < '2022-06') return 'Purchases have stopped';
	if (m <= '2025-11') return 'The Fed is letting its holdings shrink';
	return 'The shrinking has ended';
}
