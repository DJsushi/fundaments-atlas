import test from 'node:test';
import assert from 'node:assert/strict';
import { F, SBOX, findCollision, roundKeys, encrypt, decrypt, trace, split, avalanche, flipBit, popcount, keyOrder, MAX_ROUNDS } from './feistel.ts';

const KEYS = ['', 'atlas', 'correct horse', 'k'];

test('F is not a permutation: it has a collision for every round key', () => {
	assert.ok(new Set(SBOX).size < 256);
	for (let k = 0; k < 256; k++) {
		const c = findCollision(k);
		assert.notEqual(c.r1, c.r2);
		assert.equal(F(k, c.r1), F(k, c.r2));
		assert.ok(c.distinct < 256);
	}
});

test('decrypt(encrypt(m)) = m for every block, round count 1..8 and several keys', () => {
	for (const key of KEYS)
		for (let n = 1; n <= MAX_ROUNDS; n++) {
			const ks = roundKeys(key, n);
			for (let m = 0; m < 0x10000; m++) assert.equal(decrypt(encrypt(m, ks), ks), m, `${key} n=${n} m=${m}`);
		}
});

test('encrypt is a permutation of the 16-bit blocks even though F is not', () => {
	const ks = roundKeys('atlas', 4);
	assert.equal(new Set(Array.from({ length: 0x10000 }, (_, m) => encrypt(m, ks))).size, 0x10000);
});

test('one round: L_1 = R_0, the right half shows up in the left output', () => {
	const ks = roundKeys('atlas', 1);
	for (let m = 0; m < 0x10000; m += 7) assert.equal(split(encrypt(m, ks)).L, split(m).R);
});

test('decryption uses the round keys in reverse order', () => {
	const ks = roundKeys('atlas', 5);
	assert.deepEqual(keyOrder(ks, 'decrypt'), [...ks].reverse());
	assert.deepEqual(trace('decrypt', 0x1234, ks).used, [...ks].reverse());
});

test('round keys depend on the key text and are reproducible', () => {
	assert.deepEqual(roundKeys('atlas', 8), roundKeys('atlas', 8));
	assert.notDeepEqual(roundKeys('atlas', 8), roundKeys('atlas!', 8));
	assert.deepEqual(roundKeys('atlas', 3), roundKeys('atlas', 8).slice(0, 3));
});

test('avalanche: after round 1 a left-half flip changes exactly one bit, later rounds spread it', () => {
	const ks = roundKeys('atlas', 8);
	const a = avalanche('encrypt', 0x1234, 0, ks);
	assert.deepEqual(a.counts.slice(0, 2), [1, 1]);
	assert.equal(a.output, encrypt(flipBit(0x1234, 0), ks));
	let total = 0;
	for (let m = 0; m < 0x10000; m += 251) for (let i = 0; i < 16; i++) total += popcount(avalanche('encrypt', m, i, ks).outputMask);
	const mean = total / (Math.ceil(0x10000 / 251) * 16);
	assert.ok(mean > 6 && mean < 10, `mean diffusion ${mean}`);
});
