// Birthday bound. Everything takes the hash length n (bits, N = 2^n) and x = log2(q), so 256-bit
// hashes never overflow. Closed form used on the page: Pr[collision] ~ 1 - e^(-q(q-1)/2N).

/** Approximate collision probability after q = 2^x draws from N = 2^n values. */
export function pCollision(n: number, x: number): number {
	if (x <= 0) return 0; // one draw cannot collide
	const t = 2 ** (2 * x - n - 1) * (1 - 2 ** -x); // q(q-1)/2N
	return -Math.expm1(-t);
}

/** Probability that q = 2^x random guesses hit one fixed target among N = 2^n values. */
export function pPreimage(n: number, x: number): number {
	return -Math.expm1(-(2 ** (x - n)));
}

/** Exact 1 - prod(1 - i/N) for integer q and N (small N only: loops over q). */
export function pCollisionExact(N: number, q: number): number {
	if (q > N) return 1;
	let none = 1;
	for (let i = 1; i < q; i++) {
		none *= 1 - i / N;
		if (none < 1e-18) return 1;
	}
	return 1 - none;
}

/** log2(q) at which the approximation reaches probability p (0 < p < 1). */
export function log2ForProbability(n: number, p: number): number {
	return (n + 1 + Math.log2(-Math.log1p(-p))) / 2;
}

/** Mean number of draws until the first repeat, about sqrt(pi N / 2). */
export const expectedFirstRepeat = (N: number) => Math.sqrt((Math.PI * N) / 2);

/** Small seedable generator, so tests are reproducible. */
export function mulberry32(seed: number): () => number {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/** Draw uniformly from {0..N-1} until a value repeats; returns how many draws that took. */
export function drawUntilRepeat(N: number, rand: () => number = Math.random): number {
	const seen = new Set<number>();
	for (let k = 1; ; k++) {
		const v = Math.floor(rand() * N);
		if (seen.has(v)) return k;
		seen.add(v);
	}
}

/** Probability as text: percent when readable, a power of two when tiny. */
export function fmtProb(p: number): string {
	if (p >= 0.9999) return '> 99.99%';
	if (p >= 0.001) {
		const s = (p * 100).toPrecision(3);
		return `${s.includes('.') ? s.replace(/\.?0+$/, '') : s}%`;
	}
	if (p <= 0) return '0';
	return `about 2^${Math.round(Math.log2(p))}`;
}
