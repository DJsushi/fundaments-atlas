import test from 'node:test';
import assert from 'node:assert/strict';
import { bestGuess, bits, ctDistribution, cribFragment, expandKey, makeKey, padDistribution, posterior, scanCrib, show, toBytes, xorBytes } from './padlab.ts';

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const close = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-12, `${a} vs ${b}`);

test('uniform key: P(c|m) is identical for every m and equals 2^-n', () => {
	for (const n of [3, 4]) {
		const pad = padDistribution(n, 'uniform');
		const ref = ctDistribution(pad, 0);
		for (let m = 0; m < 2 ** n; m++) {
			const d = ctDistribution(pad, m);
			d.forEach((p, c) => close(p, ref[c]));
			d.forEach((p) => close(p, 2 ** -n));
			close(sum(d), 1);
		}
		const g = bestGuess(ctDistribution(pad, 1), ctDistribution(pad, 2));
		close(g.success, 0.5);
		close(posterior(ctDistribution(pad, 1), ctDistribution(pad, 2), 5)!, 0.5);
	}
});

test('biased key: P(c|m) differs between messages and the best guess beats 1/2', () => {
	const pad = padDistribution(3, 'biased', { bias: 0.5 });
	close(sum(pad), 1);
	const p0 = ctDistribution(pad, 0b101);
	const p1 = ctDistribution(pad, 0b010);
	assert.notDeepEqual(p0, p1);
	const g = bestGuess(p0, p1);
	// P0 peaks at c=101, P1 at c=010; the other six ciphertexts are equally likely under both.
	close(g.tv, 0.5 - 0.5 / 7);
	close(g.success, 0.5 + g.tv / 2);
	assert.ok(g.success > 0.7);
	assert.equal(g.guess[0b101], 'm0');
	assert.equal(g.guess[0b010], 'm1');
	// the same message twice cannot be told apart
	close(bestGuess(p0, p0).success, 0.5);
});

test('bias equal to 2^-n is the uniform key', () => {
	padDistribution(3, 'biased', { bias: 1 / 8 }).forEach((p) => close(p, 1 / 8));
});

test('short key with repeated bits: only 2^j pads, and a message pair can be told apart perfectly', () => {
	assert.equal(expandKey(0b10, 2, 3), 0b101);
	const pad = padDistribution(3, 'short', { keyBits: 2 });
	close(sum(pad), 1);
	assert.equal(pad.filter((p) => p > 0).length, 4);
	// pad bit 3 equals pad bit 1, so c1 xor c3 = m1 xor m3 gives the messages 000 and 011 away
	const g = bestGuess(ctDistribution(pad, 0b000), ctDistribution(pad, 0b011));
	close(g.success, 1);
	assert.equal(bits(0b011, 4), '0011');
});

test('two-time pad: c1 xor c2 equals m1 xor m2', () => {
	const m1 = toBytes('MEET AT THE BRIDGE');
	const m2 = toBytes('SEND MONEY TO ROME');
	const k = makeKey(32, 7);
	const c1 = xorBytes(m1, k);
	const c2 = xorBytes(m2, k);
	assert.deepEqual(xorBytes(c1, c2), xorBytes(m1, m2));
});

test('crib at the correct offset recovers the fragment of the other message, and the scan ranks it first', () => {
	const t1 = 'MEET AT THE OLD BRIDGE AT DAWN';
	const t2 = 'SEND ALL MONEY TO OUR COURIER ';
	const k = makeKey(t1.length, 12345);
	const x = xorBytes(xorBytes(toBytes(t1), k), xorBytes(toBytes(t2), k));
	const crib = ' THE ';
	const at = t1.indexOf(crib);
	const frag = cribFragment(x, crib, at);
	assert.equal(String.fromCharCode(...frag), t2.slice(at, at + crib.length));
	assert.equal(Array.from(frag, show).join(''), t2.slice(at, at + crib.length));
	const scores = scanCrib(x, crib);
	assert.equal(scores.indexOf(Math.max(...scores)), at);
	// a wrong offset gives other text
	assert.notEqual(String.fromCharCode(...cribFragment(x, crib, at + 3)), t2.slice(at + 3, at + 8));
});
