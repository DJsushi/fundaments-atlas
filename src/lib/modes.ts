// Pure AES-128 and ECB/CBC/CTR modes for the modes playground (W2). No DOM, no WebCrypto.
// Notation follows slides/04_block_modes: block size 16 bytes (l = 128), CBC and CTR with an IV.
// CBC: y0 = IV, y_i = E(k, y_{i-1} xor x_i), message is padded with PKCS#7; the sender transmits IV || y_1 ... y_j.
// CTR: keystream block z_i = E(k, IV [+] [i]) for i = 0, 1, ... where [+] is addition mod 2^128 (big-endian).

export const BLOCK = 16;
export type Mode = 'ecb' | 'cbc' | 'ctr';

// ---------- AES-128 ----------

const SBOX = new Uint8Array(256);
const INV_SBOX = new Uint8Array(256);
{
	// Generate the S-box from the multiplicative inverse in GF(2^8) plus the affine map.
	const rotl8 = (x: number, s: number) => ((x << s) | (x >> (8 - s))) & 0xff;
	let p = 1;
	let q = 1;
	do {
		p = (p ^ ((p << 1) & 0xff) ^ (p & 0x80 ? 0x1b : 0)) & 0xff; // p *= 3
		q = (q ^ (q << 1)) & 0xff; // q /= 3
		q = (q ^ (q << 2)) & 0xff;
		q = (q ^ (q << 4)) & 0xff;
		if (q & 0x80) q ^= 0x09;
		SBOX[p] = q ^ rotl8(q, 1) ^ rotl8(q, 2) ^ rotl8(q, 3) ^ rotl8(q, 4) ^ 0x63;
	} while (p !== 1);
	SBOX[0] = 0x63;
	for (let i = 0; i < 256; i++) INV_SBOX[SBOX[i]] = i;
}

const xtime = (a: number) => ((a << 1) ^ (a & 0x80 ? 0x1b : 0)) & 0xff;
function gmul(a: number, b: number): number {
	let r = 0;
	while (b) {
		if (b & 1) r ^= a;
		a = xtime(a);
		b >>= 1;
	}
	return r;
}

let cachedKey: Uint8Array | null = null;
let cachedRk: Uint8Array | null = null;
function roundKeys(key: Uint8Array): Uint8Array {
	if (key.length !== 16) throw new Error('AES-128 key must be 16 bytes');
	if (cachedKey && cachedRk && cachedKey.every((v, i) => v === key[i])) return cachedRk;
	const w = new Uint8Array(176);
	w.set(key);
	let rcon = 1;
	for (let i = 16; i < 176; i += 4) {
		let t = [w[i - 4], w[i - 3], w[i - 2], w[i - 1]];
		if (i % 16 === 0) {
			t = [SBOX[t[1]] ^ rcon, SBOX[t[2]], SBOX[t[3]], SBOX[t[0]]];
			rcon = xtime(rcon);
		}
		for (let j = 0; j < 4; j++) w[i + j] = w[i - 16 + j] ^ t[j];
	}
	cachedKey = Uint8Array.from(key);
	cachedRk = w;
	return w;
}

function addRoundKey(s: Uint8Array, rk: Uint8Array, round: number) {
	for (let i = 0; i < 16; i++) s[i] ^= rk[round * 16 + i];
}
// State is column-major: byte i is row i%4, column floor(i/4), as in FIPS-197.
function shiftRows(s: Uint8Array, inverse: boolean) {
	const o = Uint8Array.from(s);
	for (let r = 1; r < 4; r++)
		for (let c = 0; c < 4; c++) {
			const from = r + 4 * ((c + r) % 4);
			const to = r + 4 * c;
			if (inverse) s[from] = o[to];
			else s[to] = o[from];
		}
}
function mixColumns(s: Uint8Array, inverse: boolean) {
	const m = inverse ? [14, 11, 13, 9] : [2, 3, 1, 1];
	for (let c = 0; c < 4; c++) {
		const a = [s[4 * c], s[4 * c + 1], s[4 * c + 2], s[4 * c + 3]];
		for (let r = 0; r < 4; r++)
			s[4 * c + r] =
				gmul(a[0], m[(4 - r) % 4]) ^ gmul(a[1], m[(5 - r) % 4]) ^ gmul(a[2], m[(6 - r) % 4]) ^ gmul(a[3], m[(7 - r) % 4]);
	}
}

export function encryptBlock(key: Uint8Array, block: Uint8Array): Uint8Array {
	if (block.length !== 16) throw new Error('block must be 16 bytes');
	const rk = roundKeys(key);
	const s = Uint8Array.from(block);
	addRoundKey(s, rk, 0);
	for (let r = 1; r <= 10; r++) {
		for (let i = 0; i < 16; i++) s[i] = SBOX[s[i]];
		shiftRows(s, false);
		if (r < 10) mixColumns(s, false);
		addRoundKey(s, rk, r);
	}
	return s;
}

export function decryptBlock(key: Uint8Array, block: Uint8Array): Uint8Array {
	if (block.length !== 16) throw new Error('block must be 16 bytes');
	const rk = roundKeys(key);
	const s = Uint8Array.from(block);
	addRoundKey(s, rk, 10);
	for (let r = 9; r >= 0; r--) {
		shiftRows(s, true);
		for (let i = 0; i < 16; i++) s[i] = INV_SBOX[s[i]];
		addRoundKey(s, rk, r);
		if (r > 0) mixColumns(s, true);
	}
	return s;
}

// ---------- bytes helpers ----------

export function xorBytes(a: Uint8Array, b: Uint8Array): Uint8Array {
	const n = Math.min(a.length, b.length);
	const out = new Uint8Array(n);
	for (let i = 0; i < n; i++) out[i] = a[i] ^ b[i];
	return out;
}

export function toHex(bytes: Uint8Array): string {
	return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function hexToBytes(hex: string): Uint8Array {
	const clean = hex.replace(/\s+/g, '');
	if (clean.length % 2 || /[^0-9a-fA-F]/.test(clean)) throw new Error('invalid hex');
	return Uint8Array.from(clean.match(/../g) ?? [], (h) => parseInt(h, 16));
}

export function concat(...parts: Uint8Array[]): Uint8Array {
	const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
	let o = 0;
	for (const p of parts) {
		out.set(p, o);
		o += p.length;
	}
	return out;
}

/** Split into blocks of `size` bytes; the last one may be shorter. */
export function splitBlocks(data: Uint8Array, size = BLOCK): Uint8Array[] {
	const out: Uint8Array[] = [];
	for (let i = 0; i < data.length; i += size) out.push(data.slice(i, i + size));
	return out;
}

/** Copy of `data` with one bit flipped (bit 0 = lowest bit of the byte). */
export function flipBit(data: Uint8Array, byteIndex: number, bit = 0): Uint8Array {
	if (byteIndex < 0 || byteIndex >= data.length || bit < 0 || bit > 7) throw new RangeError('bit out of range');
	const out = Uint8Array.from(data);
	out[byteIndex] ^= 1 << bit;
	return out;
}

/** Indexes of blocks that differ (also blocks present in only one list). */
export function diffBlocks(a: Uint8Array[], b: Uint8Array[]): number[] {
	const out: number[] = [];
	for (let i = 0; i < Math.max(a.length, b.length); i++) {
		const x = a[i];
		const y = b[i];
		if (!x || !y || x.length !== y.length || x.some((v, j) => v !== y[j])) out.push(i);
	}
	return out;
}

/** Indexes of bytes that differ (also bytes present in only one array). */
export function diffBytes(a: Uint8Array, b: Uint8Array): number[] {
	const out: number[] = [];
	for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) out.push(i);
	return out;
}

/** Group equal blocks: result[i] is the index of the first block equal to block i. */
export function firstEqualBlock(blocks: Uint8Array[]): number[] {
	const seen = new Map<string, number>();
	return blocks.map((b, i) => {
		const h = toHex(b);
		if (!seen.has(h)) seen.set(h, i);
		return seen.get(h) as number;
	});
}

// ---------- PKCS#7 ----------

export function pad(data: Uint8Array): Uint8Array {
	const n = BLOCK - (data.length % BLOCK); // 1..16, a full block of 0x10 when already aligned
	const out = new Uint8Array(data.length + n);
	out.set(data);
	out.fill(n, data.length);
	return out;
}

export type Unpadded = { ok: true; data: Uint8Array } | { ok: false; reason: string };

export function unpad(data: Uint8Array): Unpadded {
	if (data.length === 0 || data.length % BLOCK !== 0) return { ok: false, reason: 'length is not a positive multiple of 16' };
	const n = data[data.length - 1];
	if (n < 1 || n > BLOCK) return { ok: false, reason: `last byte 0x${n.toString(16).padStart(2, '0')} is not in 0x01..0x10` };
	for (let i = data.length - n; i < data.length; i++)
		if (data[i] !== n) return { ok: false, reason: `padding bytes are not all 0x${n.toString(16).padStart(2, '0')}` };
	return { ok: true, data: data.slice(0, data.length - n) };
}

// ---------- modes ----------

function requireBlocks(ct: Uint8Array) {
	if (ct.length % BLOCK !== 0) throw new Error('ciphertext length must be a multiple of 16');
}

/** ECB: c_i = E(k, x_i). Input is padded. */
export function ecbEncrypt(key: Uint8Array, pt: Uint8Array): Uint8Array {
	return concat(...splitBlocks(pad(pt)).map((b) => encryptBlock(key, b)));
}
/** Returns the padded plaintext (before unpadding). */
export function ecbDecryptRaw(key: Uint8Array, ct: Uint8Array): Uint8Array {
	requireBlocks(ct);
	return concat(...splitBlocks(ct).map((b) => decryptBlock(key, b)));
}

/** CBC: y0 = IV, y_i = E(k, y_{i-1} xor x_i). Returns y_1 ... y_j (the IV is sent separately in front). */
export function cbcEncrypt(key: Uint8Array, iv: Uint8Array, pt: Uint8Array): Uint8Array {
	let prev = iv;
	const out: Uint8Array[] = [];
	for (const x of splitBlocks(pad(pt))) {
		prev = encryptBlock(key, xorBytes(prev, x));
		out.push(prev);
	}
	return concat(...out);
}
/** Returns the padded plaintext (before unpadding). */
export function cbcDecryptRaw(key: Uint8Array, iv: Uint8Array, ct: Uint8Array): Uint8Array {
	requireBlocks(ct);
	let prev = iv;
	const out: Uint8Array[] = [];
	for (const y of splitBlocks(ct)) {
		out.push(xorBytes(decryptBlock(key, y), prev));
		prev = y;
	}
	return concat(...out);
}

/** Counter value IV + i mod 2^128, big-endian. */
export function counterBlock(iv: Uint8Array, i: number): Uint8Array {
	const out = Uint8Array.from(iv);
	let carry = i;
	for (let p = 15; p >= 0 && carry > 0; p--) {
		const s = out[p] + (carry & 0xff);
		out[p] = s & 0xff;
		carry = Math.floor(carry / 256) + (s >> 8);
	}
	return out;
}
/** CTR: z_i = E(k, IV + [i]), c = m xor keystream. No padding. Encryption and decryption are the same. */
export function ctrCrypt(key: Uint8Array, iv: Uint8Array, data: Uint8Array): Uint8Array {
	const out = new Uint8Array(data.length);
	for (let b = 0; b * BLOCK < data.length; b++) {
		const z = encryptBlock(key, counterBlock(iv, b));
		for (let j = 0; j < BLOCK && b * BLOCK + j < data.length; j++) out[b * BLOCK + j] = data[b * BLOCK + j] ^ z[j];
	}
	return out;
}

export function encrypt(mode: Mode, key: Uint8Array, iv: Uint8Array, pt: Uint8Array): Uint8Array {
	return mode === 'ecb' ? ecbEncrypt(key, pt) : mode === 'cbc' ? cbcEncrypt(key, iv, pt) : ctrCrypt(key, iv, pt);
}

export type Decrypted = {
	/** Decrypted bytes before unpadding (equal to `plain` for CTR). */
	raw: Uint8Array;
	/** Plaintext after unpadding, or null when the padding is invalid. */
	plain: Uint8Array | null;
	padding: 'ok' | 'invalid' | 'none';
	reason?: string;
};

export function decrypt(mode: Mode, key: Uint8Array, iv: Uint8Array, ct: Uint8Array): Decrypted {
	if (mode === 'ctr') {
		const raw = ctrCrypt(key, iv, ct);
		return { raw, plain: raw, padding: 'none' };
	}
	const raw = mode === 'ecb' ? ecbDecryptRaw(key, ct) : cbcDecryptRaw(key, iv, ct);
	const u = unpad(raw);
	return u.ok ? { raw, plain: u.data, padding: 'ok' } : { raw, plain: null, padding: 'invalid', reason: u.reason };
}

// ---------- test image ----------

export const IMG_SIZE = 96;
export const IMG_BG = [243, 245, 248];
export const IMG_FG = [26, 39, 71];

/** A flat two-colour padlock as RGBA bytes (4 bytes per pixel, so one cipher block = 4 pixels). */
export function makePadlock(size = IMG_SIZE): Uint8Array {
	const px = new Uint8Array(size * size * 4);
	const rect = (x0: number, y0: number, x1: number, y1: number, c: number[]) => {
		for (let y = y0; y < y1; y++)
			for (let x = x0; x < x1; x++) px.set([c[0], c[1], c[2], 255], (y * size + x) * 4);
	};
	rect(0, 0, size, size, IMG_BG);
	rect(28, 10, 68, 22, IMG_FG); // shackle top
	rect(28, 10, 40, 50, IMG_FG); // shackle left
	rect(56, 10, 68, 50, IMG_FG); // shackle right
	rect(12, 44, 84, 88, IMG_FG); // body
	rect(43, 56, 53, 66, IMG_BG); // keyhole head
	rect(46, 66, 50, 78, IMG_BG); // keyhole stem
	return px;
}

/** Encrypt RGBA pixels as raw bytes, keep the same length (drop padding), show every pixel opaque. */
export function encryptPixels(mode: Mode, key: Uint8Array, iv: Uint8Array, rgba: Uint8Array): Uint8Array {
	const out = encrypt(mode, key, iv, rgba).slice(0, rgba.length);
	for (let i = 3; i < out.length; i += 4) out[i] = 255;
	return out;
}

// ---------- IV / nonce reuse ----------

/** Number of leading blocks that are equal in both lists. */
export function equalPrefixBlocks(a: Uint8Array[], b: Uint8Array[]): number {
	let i = 0;
	while (i < a.length && i < b.length && a[i].length === b[i].length && a[i].every((v, j) => v === b[i][j])) i++;
	return i;
}

/** CTR with a reused nonce: from c, c' and a known m, recover (the first |m| bytes of) m' = c xor c' xor m. */
export function recoverFromReuse(c1: Uint8Array, c2: Uint8Array, knownM: Uint8Array): Uint8Array {
	return xorBytes(xorBytes(c1, c2), knownM);
}
