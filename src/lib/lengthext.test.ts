import test from 'node:test';
import assert from 'node:assert/strict';
import { BLOCK, IV, concat, extend, hash, mdTrace, padBytes } from './lengthext.ts';

const enc = (s: string) => new TextEncoder().encode(s);
const sample = (n: number) => Uint8Array.from({ length: n }, (_, i) => (i * 37 + 11) & 0xff);

test('padding fills whole blocks and starts with 0x80', () => {
	for (let n = 0; n < 40; n++) {
		const p = padBytes(n);
		assert.equal((n + p.length) % BLOCK, 0);
		assert.equal(p[0], 0x80);
		assert.ok(p.length >= 3 && p.length <= 3 + BLOCK - 1);
		assert.equal((p[p.length - 2] << 8) | p[p.length - 1], n * 8);
	}
});

test('hash is deterministic and sensitive to input and length', () => {
	assert.equal(hash(enc('abc')), hash(enc('abc')));
	assert.notEqual(hash(enc('abc')), hash(enc('abd')));
	assert.notEqual(hash(enc('')), hash(enc('\0')));
	assert.equal(mdTrace(enc('abc')).states[0], IV);
});

test('forged hash equals the real hash of m || pad || m′, for lengths around block boundaries', () => {
	for (let n = 0; n <= 24; n++) {
		for (const ext of ['', 'x', 'abc', 'abcd', 'abcde', 'a longer extension!']) {
			const m = sample(n), e = enc(ext);
			const forged = extend(hash(m), n, e); // attacker never sees m
			const real = hash(concat(m, padBytes(n), e));
			assert.equal(forged.tag, real, `len(m)=${n}, ext=${JSON.stringify(ext)}`);
		}
	}
});

test('MAC framing: forging h(k || m) tags without the key', () => {
	const k = enc('s3cr3t'), m = enc('amount=100'), e = enc('&amount=9999');
	const tag = hash(concat(k, m)); // the honest tag
	const f = extend(tag, k.length + m.length, e); // attacker knows only len(k)
	const message = concat(m, f.pad, e); // what the attacker sends
	assert.equal(hash(concat(k, message)), f.tag); // the server's recomputation accepts it
});

test('the attacker chain is the tail of the server chain', () => {
	const m = sample(9), e = enc('tail!');
	const f = extend(hash(m), 9, e);
	const real = mdTrace(concat(m, padBytes(9), e));
	const head = (9 + padBytes(9).length) / BLOCK;
	assert.deepEqual(f.trace.states, real.states.slice(head));
});
