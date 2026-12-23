// Pure logic for the PadLab widget: one-time pad ciphertext distributions and the two-time pad crib attack.

export type KeyKind = 'uniform' | 'biased' | 'short';

/** n-bit string of x, most significant bit first. */
export const bits = (x: number, n: number): string => x.toString(2).padStart(n, '0');

/** A j-bit key repeated cyclically to n bits (key bits reused). */
export function expandKey(k: number, j: number, n: number): number {
	const s = bits(k, j);
	return parseInt(Array.from({ length: n }, (_, i) => s[i % j]).join(''), 2);
}

/**
 * Distribution of the pad (the n-bit mask that is XORed onto the message) as an array indexed by pad value.
 * uniform: n key bits, every pad 2^-n. biased: the all-zero key has probability `bias`, the rest share the remainder.
 * short: only `keyBits` random bits, repeated to length n, so only 2^keyBits pads are possible.
 */
export function padDistribution(n: number, kind: KeyKind, opts: { bias?: number; keyBits?: number } = {}): number[] {
	const size = 2 ** n;
	if (kind === 'biased') {
		const p = Math.min(1, Math.max(0, opts.bias ?? 1 / size));
		return Array.from({ length: size }, (_, k) => (k === 0 ? p : (1 - p) / (size - 1)));
	}
	const j = kind === 'short' ? Math.min(n, Math.max(1, opts.keyBits ?? n)) : n;
	const d = new Array<number>(size).fill(0);
	for (let k = 0; k < 2 ** j; k++) d[expandKey(k, j, n)] += 2 ** -j;
	return d;
}

/** P(c | m) for E(k,m) = m xor k: the ciphertext c needs pad c xor m. */
export const ctDistribution = (pad: number[], m: number): number[] => pad.map((_, c) => pad[c ^ m]);

export type Guess = { success: number; advantage: number; tv: number; guess: ('m0' | 'm1' | 'tie')[] };

/** Best distinguisher between m0 and m1 with equal priors: for each c, guess the message more likely to give c. */
export function bestGuess(p0: number[], p1: number[]): Guess {
	let tv = 0;
	const guess = p0.map((a, c) => {
		tv += Math.abs(a - p1[c]) / 2;
		return a > p1[c] + 1e-12 ? 'm0' : p1[c] > a + 1e-12 ? 'm1' : 'tie';
	}) as Guess['guess'];
	return { success: 0.5 + tv / 2, advantage: tv / 2, tv, guess };
}

/** P(m0 | c) with prior 1/2 each; null when c is impossible under both. */
export function posterior(p0: number[], p1: number[], c: number): number | null {
	const s = p0[c] + p1[c];
	return s === 0 ? null : p0[c] / s;
}

// ---------- two-time pad ----------

export const CRIB_OK = /[^A-Z ]/g;
/** Uppercase, keep only A-Z and space. */
export const sanitize = (s: string, max: number): string => s.toUpperCase().replace(CRIB_OK, '').slice(0, max);

export const toBytes = (s: string): Uint8Array => Uint8Array.from(s, (ch) => ch.charCodeAt(0));
export const toHex = (b: Uint8Array): string => Array.from(b, (v) => v.toString(16).padStart(2, '0')).join('');

export function xorBytes(a: Uint8Array, b: Uint8Array): Uint8Array {
	const n = Math.min(a.length, b.length);
	return Uint8Array.from({ length: n }, (_, i) => a[i] ^ b[i]);
}

/** Deterministic key bytes (mulberry32), so server and browser render the same start state. */
export function makeKey(len: number, seed: number): Uint8Array {
	let a = seed >>> 0;
	return Uint8Array.from({ length: len }, () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) & 255;
	});
}

/** Slide x = c1 xor c2 against a guessed word: the bytes of the other message at that spot. */
export function cribFragment(x: Uint8Array, crib: string, offset: number): Uint8Array {
	const w = toBytes(crib);
	return Uint8Array.from({ length: w.length }, (_, i) => x[offset + i] ^ w[i]);
}

// Share of each symbol in English text (space about 18%), used only to rank offsets.
const FREQ: Record<string, number> = { ' ': 18.0 };
'E12.7 T9.1 A8.2 O7.5 I7.0 N6.7 S6.3 H6.1 R6.0 D4.3 L4.0 C2.8 U2.8 M2.4 W2.4 F2.2 G2.0 Y2.0 P1.9 B1.5 V1.0 K0.8 J0.15 X0.15 Q0.1 Z0.07'
	.split(' ')
	.forEach((e) => (FREQ[e[0]] = 0.82 * parseFloat(e.slice(1))));

/** Mean log2 odds that the bytes are English rather than uniform over the 27 symbols. Positive means English-like. */
export function englishScore(frag: Uint8Array): number {
	if (!frag.length) return 0;
	let s = 0;
	for (const v of frag) s += Math.log2(((FREQ[String.fromCharCode(v)] ?? 0.2) / 100) * 27);
	return s / frag.length;
}

export const isReadable = (v: number): boolean => v === 32 || (v >= 65 && v <= 90);
export const show = (v: number): string => (isReadable(v) ? String.fromCharCode(v) : '·');

/** Score of every offset where the crib fits inside x. */
export function scanCrib(x: Uint8Array, crib: string): number[] {
	return Array.from({ length: Math.max(0, x.length - crib.length + 1) }, (_, o) => englishScore(cribFragment(x, crib, o)));
}
