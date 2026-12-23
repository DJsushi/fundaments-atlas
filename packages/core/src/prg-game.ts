// Toy PRG attack game, played many times. Pure logic, no DOM.
// An output r of L bits is a plain number (first bit = most significant), L <= 32.

export type GenId = 'copy' | 'const1' | 'parity' | 'lfsr' | 'mix';
export type AdvId = 'halves' | 'lastOne' | 'evenWeight' | 'lfsrCheck' | 'brute' | 'alwaysFake' | 'alwaysRand' | 'coin';

export const ELLS = [4, 8, 16] as const;
export const GEN_IDS: GenId[] = ['copy', 'const1', 'parity', 'lfsr', 'mix'];

const TRIVIAL: AdvId[] = ['brute', 'alwaysFake', 'alwaysRand', 'coin'];
export const ADVS_FOR: Record<GenId, AdvId[]> = {
	copy: ['halves', ...TRIVIAL],
	const1: ['lastOne', ...TRIVIAL],
	parity: ['evenWeight', 'lastOne', ...TRIVIAL],
	lfsr: ['lfsrCheck', 'halves', ...TRIVIAL],
	mix: ['halves', 'lfsrCheck', ...TRIVIAL],
};

export const GEN_LABEL: Record<GenId, string> = {
	copy: 's ‖ s (copy the seed)',
	const1: 's ‖ 1 (append a 1)',
	parity: 's ‖ xor of s (checksum bit)',
	lfsr: 'LFSR (keep running the register)',
	mix: 'mixing function (toy hash of s)',
};
export const GEN_TEX: Record<GenId, string> = {
	copy: 'G(s) = s \\,\\|\\, s',
	const1: 'G(s) = s \\,\\|\\, 1',
	parity: 'G(s) = s \\,\\|\\, \\textstyle\\bigoplus_i s[i]',
	lfsr: 'G(s) = x_0 \\cdots x_{2\\ell-1},\\ x_i = s[i] \\text{ for } i<\\ell,\\ x_t = x_{t-\\ell} \\oplus x_{t-\\ell+1}',
	mix: 'G(s) = \\text{top } 2\\ell \\text{ bits of } h(s)',
};
export const ADV_LABEL: Record<AdvId, string> = {
	halves: 'say fake if the two halves are equal',
	lastOne: 'say fake if the last bit is 1',
	evenWeight: 'say fake if the number of 1 bits is even',
	lfsrCheck: 'say fake if the second half continues the register',
	brute: 'say fake if r = G(s) for some seed s (try all seeds)',
	alwaysFake: 'always say fake',
	alwaysRand: 'always say rand',
	coin: 'flip a coin',
};

export const outLen = (g: GenId, ell: number) => (g === 'const1' || g === 'parity' ? ell + 1 : 2 * ell);

const toBits = (x: number, len: number) => Array.from({ length: len }, (_, i) => Math.floor(x / 2 ** (len - 1 - i)) % 2);
const fromBits = (b: number[]) => b.reduce((v, x) => v * 2 + x, 0);
const parity = (x: number) => { x >>>= 0; x ^= x >>> 16; x ^= x >>> 8; x ^= x >>> 4; x ^= x >>> 2; x ^= x >>> 1; return x & 1; };

function fmix32(h: number) {
	h = (h ^ 0xa5a5a5a5) >>> 0;
	h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b);
	h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35);
	h ^= h >>> 16;
	return h >>> 0;
}

export function generate(g: GenId, ell: number, s: number): number {
	switch (g) {
		case 'copy': return s * 2 ** ell + s;
		case 'const1': return s * 2 + 1;
		case 'parity': return s * 2 + parity(s);
		case 'lfsr': {
			const x = toBits(s, ell);
			for (let t = ell; t < 2 * ell; t++) x.push(x[t - ell] ^ x[t - ell + 1]);
			return fromBits(x);
		}
		case 'mix': return Math.floor(fmix32(s) / 2 ** (32 - 2 * ell));
	}
}

export type Game = {
	gen: GenId; adv: AdvId; ell: number; L: number;
	G: (s: number) => number;
	/** probability that the adversary answers "fake" on input r */
	prob: (r: number) => number;
	pFake: number; // Pr[adversary says fake | fake world]
	pRand: number; // Pr[adversary says fake | random world]
	win: number; // exact Pr[win]
	advantage: number; // exact Pr[win] - 1/2
	imageSize: number | null; // only for the brute-force adversary
};

export function makeGame(gen: GenId, adv: AdvId, ell: number): Game {
	if (!ADVS_FOR[gen].includes(adv)) throw new Error(`adversary ${adv} does not fit generator ${gen}`);
	const L = outLen(gen, ell);
	const G = (s: number) => generate(gen, ell, s);
	const seeds = 2 ** ell;
	const img = adv === 'brute' ? new Set<number>() : null;
	if (img) for (let s = 0; s < seeds; s++) img.add(G(s));

	const prob = (r: number): number => {
		switch (adv) {
			case 'halves': return Math.floor(r / 2 ** (L / 2)) === r % 2 ** (L / 2) ? 1 : 0;
			case 'lastOne': return r % 2;
			case 'evenWeight': return 1 - parity(r);
			case 'lfsrCheck': {
				const x = toBits(r, L);
				for (let t = ell; t < L; t++) if (x[t] !== (x[t - ell] ^ x[t - ell + 1])) return 0;
				return 1;
			}
			case 'brute': return img!.has(r) ? 1 : 0;
			case 'alwaysFake': return 1;
			case 'alwaysRand': return 0;
			case 'coin': return 0.5;
		}
	};
	let sum = 0;
	for (let s = 0; s < seeds; s++) sum += prob(G(s));
	const pFake = sum / seeds;
	// Random world, in closed form (the tests check these against enumeration for small L).
	const pRand = { halves: 2 ** -ell, lfsrCheck: 2 ** -ell, lastOne: 0.5, evenWeight: 0.5, brute: (img?.size ?? 0) / 2 ** L, alwaysFake: 1, alwaysRand: 0, coin: 0.5 }[adv];
	const win = (pFake + (1 - pRand)) / 2;
	return { gen, adv, ell, L, G, prob, pFake, pRand, win, advantage: win - 0.5, imageSize: img?.size ?? null };
}

/** TeX for the exact advantage Pr[win] - 1/2, with the numbers of this game filled in. */
export function advantageTex(g: Game): string | null {
	switch (g.adv) {
		case 'halves': case 'lfsrCheck':
			return (g.gen === 'copy') === (g.adv === 'halves') && (g.gen === 'copy' || g.gen === 'lfsr') ? `\\tfrac12 - 2^{-${g.ell + 1}}` : null;
		case 'lastOne': return g.gen === 'const1' ? '\\tfrac14' : '0';
		case 'evenWeight': return g.gen === 'parity' ? '\\tfrac14' : '0';
		case 'brute': return `\\tfrac12\\bigl(1 - \\tfrac{${g.imageSize}}{2^{${g.L}}}\\bigr)`;
		default: return '0';
	}
}

export function mulberry32(seed: number) {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return (((t ^ (t >>> 14)) >>> 0)) / 4294967296;
	};
}

export type Store = { n: number; out: Uint8Array; cum: Uint32Array; lastR: number; rng: () => number };
export const CAP = 100_000;
export const newStore = (seed: number): Store => ({ n: 0, out: new Uint8Array(CAP), cum: new Uint32Array(CAP), lastR: 0, rng: mulberry32(seed) });
/** out bit 0: fake world; bit 1: adversary won */
export const WORLD_FAKE = 1, WON = 2;

/** Play up to `count` more games. Returns how many were played. */
export function play(game: Game, st: Store, count: number): number {
	const k = Math.min(count, CAP - st.n);
	const { rng } = st;
	for (let j = 0; j < k; j++) {
		const fake = rng() < 0.5;
		const r = fake ? game.G(Math.floor(rng() * 2 ** game.ell)) : Math.floor(rng() * 2 ** game.L);
		const saysFake = rng() < game.prob(r);
		const won = saysFake === fake;
		const i = st.n++;
		st.out[i] = (fake ? WORLD_FAKE : 0) | (won ? WON : 0);
		st.cum[i] = (i ? st.cum[i - 1] : 0) + (won ? 1 : 0);
		st.lastR = r;
	}
	return k;
}

/** Run indices (1-based) at which to plot the running win rate: all of them if few, else log-spaced. */
export function samplePoints(n: number, max = 140): number[] {
	if (n <= max) return Array.from({ length: n }, (_, i) => i + 1);
	const s = new Set<number>();
	for (let k = 0; k < max; k++) s.add(Math.max(1, Math.round(n ** (k / (max - 1)))));
	return [...s].sort((a, b) => a - b);
}
