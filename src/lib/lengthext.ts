// Toy Merkle–Damgård hash: 4-byte blocks, 32-bit state, Merkle padding m || 1 || 0^d || len(m).
// The compression function is NOT secure; it only has to look like f(state, block) -> state.

export const BLOCK = 4;
export const IV = 0x6a09e667;

const rotl = (x: number, r: number) => ((x << r) | (x >>> (32 - r))) >>> 0;

export function compress(s: number, block: Uint8Array): number {
	const w = ((block[0] << 24) | (block[1] << 16) | (block[2] << 8) | block[3]) >>> 0;
	let a = s >>> 0;
	for (let r = 0; r < 4; r++) {
		a = (Math.imul(a ^ w, 0x85ebca6b) + rotl(w, 5 * r + 1)) >>> 0;
		a = (a ^ (a >>> 13) ^ rotl(a, 7)) >>> 0;
	}
	return a;
}

/** Merkle padding for a total input of `total` bytes: 0x80, zeros, 16-bit big-endian bit length. */
export function padBytes(total: number): Uint8Array {
	const d = (BLOCK - ((total + 1 + 2) % BLOCK)) % BLOCK;
	const out = new Uint8Array(1 + d + 2);
	out[0] = 0x80;
	const bits = (total * 8) & 0xffff; // shortcut: inputs stay far below 8 KiB, so no wrap
	out[out.length - 2] = bits >>> 8;
	out[out.length - 1] = bits & 0xff;
	return out;
}

export const concat = (...parts: Uint8Array[]) => {
	const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
	let o = 0;
	for (const p of parts) { out.set(p, o); o += p.length; }
	return out;
};

export type Trace = {
	/** msg followed by its padding */
	padded: Uint8Array;
	blocks: Uint8Array[];
	/** states[0] is the start state, states[i] the state after block i */
	states: number[];
	hash: number;
};

/**
 * Hash `msg`, starting from `iv`, as if `prefixLen` bytes had been hashed before it
 * (they only matter for the length field). The plain hash is mdTrace(msg).
 */
export function mdTrace(msg: Uint8Array, iv = IV, prefixLen = 0): Trace {
	const padded = concat(msg, padBytes(prefixLen + msg.length));
	const blocks: Uint8Array[] = [];
	const states = [iv >>> 0];
	for (let i = 0; i < padded.length; i += BLOCK) {
		const b = padded.slice(i, i + BLOCK);
		blocks.push(b);
		states.push(compress(states[states.length - 1], b));
	}
	return { padded, blocks, states, hash: states[states.length - 1] };
}

export const hash = (msg: Uint8Array) => mdTrace(msg).hash;

/**
 * Length extension: knowing only tag = hash(x) and x.length, return the padding p and the tag of
 * x || p || ext. `trace` is the attacker's own chain, started at the tag.
 */
export function extend(tag: number, xLen: number, ext: Uint8Array) {
	const p = padBytes(xLen);
	const trace = mdTrace(ext, tag, xLen + p.length);
	return { pad: p, tag: trace.hash, trace };
}
