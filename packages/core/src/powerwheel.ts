// Pure logic for the PowerWheel widget: powers, orders, subgroups and brute-force discrete log in Z_N^x.

export const MODULI = [7, 11, 13, 17, 19, 23, 29, 31, 9, 15, 21] as const;

export const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

/** Elements of Z_n^x, ascending. */
export const units = (n: number): number[] => {
	const u: number[] = [];
	for (let i = 1; i < n; i++) if (gcd(i, n) === 1) u.push(i);
	return u;
};

/** Euler's totient (also the size of Z_n^x). */
export const phi = (n: number): number => units(n).length;

export const mulMod = (a: number, b: number, n: number) => (a * b) % n;

export const powMod = (b: number, k: number, n: number): number => {
	let r = 1 % n;
	for (let i = 0; i < k; i++) r = mulMod(r, b, n);
	return r;
};

/** 1, b, b^2, ... up to (not including) the return to 1: the elements of <b> in walk order. */
export const walk = (b: number, n: number): number[] => {
	const out = [1];
	for (let x = mulMod(b, 1, n); x !== 1; x = mulMod(x, b, n)) out.push(x);
	return out;
};

export const order = (b: number, n: number): number => walk(b, n).length;

export const orders = (n: number): Map<number, number> => new Map(units(n).map((u) => [u, order(u, n)]));

export const generators = (n: number): number[] => {
	const m = phi(n);
	return units(n).filter((u) => order(u, n) === m);
};

export const isCyclic = (n: number): boolean => generators(n).length > 0;

export const maxOrder = (n: number): number => Math.max(...orders(n).values());

/** Brute-force discrete log: tries k = 0, 1, 2, ... until b^k = y. `steps` is the number of exponents tried. */
export const bruteLog = (b: number, y: number, n: number): { k: number; steps: number } | null => {
	let x = 1;
	for (let k = 0, m = order(b, n); k < m; k++) {
		if (x === y) return { k, steps: k + 1 };
		x = mulMod(x, b, n);
	}
	return null;
};

export const divisors = (m: number): number[] => {
	const d: number[] = [];
	for (let i = 1; i <= m; i++) if (m % i === 0) d.push(i);
	return d;
};
