// The steps of the money-creation scene (MoneyFlow.astro).
// view: camera centre and zoom, in scene units. on: parts lit in that step.
// levels: where each gauge settles, 0 to 1. Illustrative, not data.
export type Levels = { pool: number; assets: number; goods: number; loss: number };
export type Step = {
	title: string;
	text: string;
	view: [x: number, y: number, zoom: number];
	on: string[];
	flows: Partial<Record<FlowKey, number>>; // coins or bonds per second
	levels: Levels;
};
export type FlowKey = 'issue' | 'sell' | 'create' | 'lend' | 'toAssets' | 'toGoods' | 'drain' | 'unlend';

export const steps: Step[] = [
	{
		title: 'The Treasury borrows',
		text: 'When Washington spends more than it collects, the Treasury sells bonds. Banks, dealers and investors buy them with dollars that already exist.',
		view: [180, 190, 1.45],
		on: ['treasury', 'bank', 'issue'],
		flows: { issue: 1.6 },
		levels: { pool: 0.25, assets: 0, goods: 0, loss: 0 },
	},
	{
		title: 'The Fed buys the bonds',
		text: 'It buys Treasuries and mortgage-backed securities from banks and dealers, not from the Treasury itself.',
		view: [268, 190, 1.36],
		on: ['bank', 'fed', 'sell'],
		flows: { sell: 1.6 },
		levels: { pool: 0.25, assets: 0, goods: 0, loss: 0 },
	},
	{
		title: 'The dollars are new',
		text: 'To pay for a $1 billion bond, the Fed credits the seller’s bank with $1 billion in reserves that did not exist before. It takes a keystroke, not a printing press. The Fed now owns the bond and owes the reserves.',
		view: [268, 180, 1.36],
		on: ['fed', 'bank', 'create', 'ledger'],
		flows: { create: 3 },
		levels: { pool: 0.3, assets: 0, goods: 0, loss: 0 },
	},
	{
		title: 'Banks lend, and money grows',
		text: 'Each new loan creates a new deposit, so the money supply (M2) can grow by more than the Fed added. The link is loose. Banks have had no reserve requirement since 2020, and they lend only when it looks profitable.',
		view: [262, 400, 1.36],
		on: ['bank', 'pool', 'lend'],
		flows: { create: 1.5, lend: 4 },
		levels: { pool: 0.7, assets: 0.1, goods: 0, loss: 0 },
	},
	{
		title: 'Assets tend to move first',
		text: 'New money reaches banks and investors before it reaches paychecks. Much of it goes into stocks, real estate and crypto, and those prices swell.',
		view: [170, 580, 1.35],
		on: ['pool', 'assets', 'toAssets'],
		flows: { lend: 2, toAssets: 5 },
		levels: { pool: 0.8, assets: 1, goods: 0.1, loss: 0.1 },
	},
	{
		title: 'Consumer prices follow',
		text: 'Later, some of the money arrives as wages and spending. If shops and factories can’t keep up, groceries and rent cost more. If they can, prices rise less.',
		view: [318, 580, 1.35],
		on: ['pool', 'goods', 'toGoods'],
		flows: { lend: 1.5, toAssets: 1.5, toGoods: 3 },
		levels: { pool: 0.85, assets: 1, goods: 1, loss: 0.5 },
	},
	{
		title: 'Each dollar buys less',
		text: 'When money grows faster than the things it can buy, the dollars you already hold lose purchasing power. Critics call this debasement.',
		view: [240, 740, 1.15],
		on: ['dollar', 'assets', 'goods', 'loses'],
		flows: { toAssets: 1.5, toGoods: 1.5 },
		levels: { pool: 0.85, assets: 1, goods: 1, loss: 1 },
	},
	{
		title: 'Undoing it hurts',
		text: 'The Fed can let bonds mature or sell them, and the reserves disappear. Higher rates slow lending too. Both can slow growth or bring on a recession, so critics say the long-run lean is toward more money.',
		view: [250, 290, 1.1],
		on: ['fed', 'bank', 'pool', 'drain', 'undo'],
		flows: { drain: 3, unlend: 3 },
		levels: { pool: 0.4, assets: 0.6, goods: 0.95, loss: 1 },
	},
];
