// Toy Feistel cipher: 16-bit block = two 8-bit halves, up to 8 rounds.
// Round i: L_i = R_{i-1},  R_i = L_{i-1} xor F(k_i, R_{i-1}).  F is NOT a permutation.

export const MAX_ROUNDS = 8;
export type Mode = 'encrypt' | 'decrypt';
export type State = { L: number; R: number };

// Fixed 8-bit table. The XOR of a linear map and a squared term is not a bijection (checked in the tests).
export const SBOX: number[] = Array.from({ length: 256 }, (_, x) => ((x * 167 + 13) ^ ((x * x) >> 3)) & 0xff);
const rotl8 = (x: number, n: number) => ((x << n) | (x >> (8 - n))) & 0xff;

/** Round function: S-box of (r xor k), then rotate left by 3. */
export const F = (k: number, r: number): number => rotl8(SBOX[(r ^ k) & 0xff], 3);

/** Two different inputs r1 != r2 with F(k, r1) = F(k, r2), plus how many distinct outputs F(k, .) has. */
export function findCollision(k: number): { r1: number; r2: number; out: number; distinct: number } {
	const seen = new Map<number, number>();
	let hit: { r1: number; r2: number; out: number } | null = null;
	for (let r = 0; r < 256; r++) {
		const o = F(k, r);
		const prev = seen.get(o);
		if (prev !== undefined) hit ??= { r1: prev, r2: r, out: o };
		else seen.set(o, r);
	}
	return { ...hit!, distinct: seen.size };
}

/** Round keys k_1..k_n (8 bits each) from a typed key: FNV-1a hash, then an xorshift32 stream. */
export function roundKeys(key: string, n: number): number[] {
	let h = 0x811c9dc5;
	for (const b of new TextEncoder().encode(key)) h = Math.imul(h ^ b, 0x01000193) >>> 0;
	let s = h || 0x9e3779b9;
	return Array.from({ length: n }, () => {
		s ^= s << 13; s >>>= 0;
		s ^= s >>> 17;
		s ^= s << 5; s >>>= 0;
		return (s >>> 8) & 0xff;
	});
}

export const split = (x: number): State => ({ L: (x >> 8) & 0xff, R: x & 0xff });
export const join = (s: State): number => (s.L << 8) | s.R;
const swap = (s: State): State => ({ L: s.R, R: s.L });

export const round = (s: State, k: number): State => ({ L: s.R, R: s.L ^ F(k, s.R) });

/** Round keys in the order the ladder uses them: k_1..k_n to encrypt, k_n..k_1 to decrypt. */
export const keyOrder = (keys: number[], mode: Mode): number[] => (mode === 'encrypt' ? keys : [...keys].reverse());

/**
 * The ladder. states[0] is the top, states[n] the state after n rounds.
 * Encrypt: states[0] = input, output = states[n] = (L_n, R_n).
 * Decrypt: the same ladder, but the halves are swapped on the way in and again on the way out.
 */
export function trace(mode: Mode, input: number, keys: number[]): { states: State[]; used: number[]; output: number } {
	const used = keyOrder(keys, mode);
	let s = mode === 'encrypt' ? split(input) : swap(split(input));
	const states = [s];
	for (const k of used) states.push((s = round(s, k)));
	return { states, used, output: join(mode === 'encrypt' ? s : swap(s)) };
}

export const encrypt = (m: number, keys: number[]) => trace('encrypt', m, keys).output;
export const decrypt = (c: number, keys: number[]) => trace('decrypt', c, keys).output;

export const popcount = (x: number) => { let n = 0; for (; x; x &= x - 1) n++; return n; };
/** Flip display bit i of a 16-bit value, i = 0 is the leftmost (most significant) bit. */
export const flipBit = (x: number, i: number) => x ^ (0x8000 >> i);

/** Per ladder state: which of the 16 bits differ between the plain run and the run with one input bit flipped. */
export function avalanche(mode: Mode, input: number, flip: number, keys: number[]): { masks: number[]; counts: number[]; output: number; outputMask: number } {
	const a = trace(mode, input, keys);
	const b = trace(mode, flipBit(input, flip), keys);
	const masks = a.states.map((s, i) => join(s) ^ join(b.states[i]));
	return { masks, counts: masks.map(popcount), output: b.output, outputMask: a.output ^ b.output };
}
