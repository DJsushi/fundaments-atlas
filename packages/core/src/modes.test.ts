import test from 'node:test';
import assert from 'node:assert/strict';
import { createCipheriv, randomBytes } from 'node:crypto';
import {
	encryptBlock, decryptBlock, hexToBytes, toHex, pad, unpad, ecbEncrypt, cbcEncrypt, ctrCrypt, encrypt, decrypt,
	splitBlocks, flipBit, diffBlocks, xorBytes, counterBlock, makePadlock, encryptPixels, firstEqualBlock, concat, equalPrefixBlocks, recoverFromReuse,
} from './modes.ts';

const rnd = (n: number) => new Uint8Array(randomBytes(n));
const LENGTHS = [0, 1, 15, 16, 17, 31, 32, 33, 48, 100];

test('AES-128 FIPS-197 Appendix C.1', () => {
	const key = hexToBytes('000102030405060708090a0b0c0d0e0f');
	const pt = hexToBytes('00112233445566778899aabbccddeeff');
	const ct = hexToBytes('69c4e0d86a7b0430d8cdb78070b4c55a');
	assert.equal(toHex(encryptBlock(key, pt)), toHex(ct));
	assert.equal(toHex(decryptBlock(key, ct)), toHex(pt));
});

test('AES-128 matches node:crypto on random keys and blocks', () => {
	for (let i = 0; i < 25; i++) {
		const key = rnd(16);
		const block = rnd(16);
		const c = createCipheriv('aes-128-ecb', key, null);
		c.setAutoPadding(false);
		const ref = new Uint8Array(Buffer.concat([c.update(block), c.final()]));
		assert.equal(toHex(encryptBlock(key, block)), toHex(ref));
		assert.equal(toHex(decryptBlock(key, ref)), toHex(block));
	}
});

test('round trip for all modes and lengths', () => {
	for (const mode of ['ecb', 'cbc', 'ctr'] as const)
		for (const n of LENGTHS) {
			const key = rnd(16), iv = rnd(16), pt = rnd(n);
			const ct = encrypt(mode, key, iv, pt);
			const d = decrypt(mode, key, iv, ct);
			assert.ok(d.plain, `${mode} ${n}`);
			assert.equal(toHex(d.plain), toHex(pt), `${mode} ${n}`);
			assert.equal(d.padding, mode === 'ctr' ? 'none' : 'ok');
			assert.equal(ct.length, mode === 'ctr' ? n : n + (16 - (n % 16)));
		}
});

test('ECB: equal plaintext blocks give equal ciphertext blocks', () => {
	const key = rnd(16);
	const b = rnd(16);
	const ct = splitBlocks(ecbEncrypt(key, new Uint8Array([...b, ...rnd(16), ...b])));
	assert.equal(toHex(ct[0]), toHex(ct[2]));
	assert.notEqual(toHex(ct[0]), toHex(ct[1]));
	assert.deepEqual(firstEqualBlock(ct), [0, 1, 0, 3]);
});

test('CBC: ciphertext bit flip garbles block i and flips the same bit in block i+1 only', () => {
	const key = rnd(16), iv = rnd(16), pt = rnd(64); // padded: 5 blocks
	const ct = cbcEncrypt(key, iv, pt);
	const orig = splitBlocks(decrypt('cbc', key, iv, ct).raw);
	for (const [i, byte, bit] of [[0, 3, 0], [1, 15, 5], [2, 0, 7]]) {
		const bad = splitBlocks(decrypt('cbc', key, iv, flipBit(ct, i * 16 + byte, bit)).raw);
		assert.deepEqual(diffBlocks(orig, bad), [i, i + 1]);
		assert.notDeepEqual(orig[i], bad[i]);
		assert.deepEqual(xorBytes(orig[i + 1], bad[i + 1]), flipBit(new Uint8Array(16), byte, bit));
	}
	// last block: only that block changes
	const bad = splitBlocks(decrypt('cbc', key, iv, flipBit(ct, 4 * 16 + 2)).raw);
	assert.deepEqual(diffBlocks(orig, bad), [4]);
});

test('CBC: IV bit flip flips exactly that bit in plaintext block 1', () => {
	const key = rnd(16), iv = rnd(16), pt = rnd(40);
	const ct = cbcEncrypt(key, iv, pt);
	const orig = splitBlocks(decrypt('cbc', key, iv, ct).raw);
	const bad = splitBlocks(decrypt('cbc', key, flipBit(iv, 7, 3), ct).raw);
	assert.deepEqual(diffBlocks(orig, bad), [0]);
	assert.deepEqual(xorBytes(orig[0], bad[0]), flipBit(new Uint8Array(16), 7, 3));
});

test('CBC: tampering can break the padding', () => {
	const key = rnd(16), iv = rnd(16);
	const ct = cbcEncrypt(key, iv, new Uint8Array(20)); // 2 blocks, 12 padding bytes
	// flip a bit of the last padding byte through block 1 (bytes 12..15 of block 1 are padding)
	const d = decrypt('cbc', key, iv, flipBit(ct, 15, 0));
	assert.equal(d.padding, 'invalid');
	assert.equal(d.plain, null);
});

test('CTR: ciphertext bit flip flips exactly that plaintext bit', () => {
	const key = rnd(16), iv = rnd(16), pt = rnd(50);
	const ct = ctrCrypt(key, iv, pt);
	const bad = ctrCrypt(key, iv, flipBit(ct, 21, 2));
	assert.deepEqual(xorBytes(pt, bad), flipBit(new Uint8Array(50), 21, 2));
});

test('CTR: nonce reuse gives c xor c2 = m xor m2', () => {
	const key = rnd(16), iv = rnd(16), m = rnd(40), m2 = rnd(40);
	const x = xorBytes(ctrCrypt(key, iv, m), ctrCrypt(key, iv, m2));
	assert.equal(toHex(x), toHex(xorBytes(m, m2)));
});

test('CTR counter is IV + i mod 2^128', () => {
	const iv = hexToBytes('000000000000000000000000000000ff');
	assert.equal(toHex(counterBlock(iv, 1)), '00000000000000000000000000000100');
	assert.equal(toHex(counterBlock(hexToBytes('ffffffffffffffffffffffffffffffff'), 2)), '00000000000000000000000000000001');
	assert.equal(toHex(counterBlock(iv, 0)), toHex(iv));
});

test('padding: pad then unpad is identity for 0..33, bad padding is detected', () => {
	for (let n = 0; n <= 33; n++) {
		const m = rnd(n);
		const p = pad(m);
		assert.equal(p.length % 16, 0);
		assert.ok(p.length > n);
		const u = unpad(p);
		assert.ok(u.ok);
		if (u.ok) assert.equal(toHex(u.data), toHex(m));
	}
	assert.equal(unpad(pad(new Uint8Array(16))).ok, true);
	assert.equal(pad(new Uint8Array(16)).length, 32);
	const p = pad(rnd(5));
	assert.equal(unpad(flipBit(p, 15, 0)).ok, false); // last byte 0x0a -> 0x0b
	assert.equal(unpad(flipBit(p, 10, 1)).ok, false); // inner padding byte differs
	const z = pad(rnd(5)); z[15] = 0;
	assert.equal(unpad(z).ok, false);
	z[15] = 17;
	assert.equal(unpad(z).ok, false);
	assert.equal(unpad(new Uint8Array(0)).ok, false);
	assert.equal(unpad(new Uint8Array(15)).ok, false);
});

test('padlock image: ECB keeps repeats, CBC and CTR hide them', () => {
	const key = rnd(16), iv = rnd(16), img = makePadlock();
	const distinct = (b: Uint8Array) => new Set(splitBlocks(b).map(toHex)).size;
	const total = img.length / 16;
	const ecb = encryptPixels('ecb', key, iv, img);
	assert.equal(ecb.length, img.length);
	assert.ok(distinct(ecb) < total / 20);
	assert.ok(distinct(encryptPixels('cbc', key, iv, img)) > total * 0.99);
	assert.ok(distinct(encryptPixels('ctr', key, iv, img)) > total * 0.99);
});

test('CTR nonce reuse: known m recovers m2', () => {
	const key = rnd(16), iv = rnd(16), m = new TextEncoder().encode('ATTACK AT DAWN!!'), m2 = new TextEncoder().encode('RETREAT AT NOON!');
	const r = recoverFromReuse(ctrCrypt(key, iv, m), ctrCrypt(key, iv, m2), m);
	assert.equal(toHex(r), toHex(m2));
	// a fresh nonce for the second message breaks it
	assert.notEqual(toHex(recoverFromReuse(ctrCrypt(key, iv, m), ctrCrypt(key, rnd(16), m2), m)), toHex(m2));
});

test('CBC with the same IV: equal first blocks give equal first ciphertext blocks; a fresh IV hides it', () => {
	const key = rnd(16), iv = rnd(16), head = rnd(16);
	const m1 = concat(head, rnd(16)), m2 = concat(head, rnd(16));
	const c1 = splitBlocks(cbcEncrypt(key, iv, m1)), c2 = splitBlocks(cbcEncrypt(key, iv, m2));
	assert.equal(equalPrefixBlocks(c1, c2), 1);
	assert.equal(equalPrefixBlocks(splitBlocks(cbcEncrypt(key, iv, rnd(32))), c2), 0);
	assert.equal(equalPrefixBlocks(c1, splitBlocks(cbcEncrypt(key, rnd(16), m2))), 0);
});
