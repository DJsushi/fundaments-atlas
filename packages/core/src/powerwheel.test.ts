import test from 'node:test';
import assert from 'node:assert/strict';
import { MODULI, bruteLog, generators, isCyclic, maxOrder, order, orders, phi, powMod, units, walk } from './powerwheel.ts';

const primes = MODULI.filter((n) => [7, 11, 13, 17, 19, 23, 29, 31].includes(n));

test('ord(b) divides |G| for every b, and b^ord = 1 with ord minimal', () => {
	for (const n of MODULI) {
		const m = units(n).length;
		for (const b of units(n)) {
			const o = order(b, n);
			assert.equal(m % o, 0, `ord(${b}) in Z_${n}`);
			assert.equal(powMod(b, o, n), 1);
			for (let k = 1; k < o; k++) assert.notEqual(powMod(b, k, n), 1);
		}
	}
});

test('number of generators of Z_p^x is phi(p-1)', () => {
	for (const p of primes) assert.equal(generators(p).length, phi(p - 1), `p = ${p}`);
});

test('powers of a generator enumerate all of Z_p^x', () => {
	for (const p of primes) {
		for (const g of generators(p)) assert.deepEqual([...walk(g, p)].sort((a, c) => a - c), units(p));
	}
});

test('Z_15^x and Z_21^x have no generator; Z_9^x does', () => {
	assert.equal(isCyclic(15), false);
	assert.equal(isCyclic(21), false);
	assert.equal(maxOrder(15), 4);
	assert.equal(isCyclic(9), true);
	assert.deepEqual([...orders(15)].map(([, o]) => o), [1, 4, 2, 4, 4, 2, 4, 2]);
});

test('lecture example: 3 generates Z_7^x, 2 generates a 3-element subgroup', () => {
	assert.deepEqual(walk(3, 7), [1, 3, 2, 6, 4, 5]);
	assert.deepEqual(walk(2, 7), [1, 2, 4]);
});

test('bruteLog finds the smallest k and counts k+1 tries', () => {
	for (const p of primes) {
		for (const b of units(p)) {
			walk(b, p).forEach((y, k) => assert.deepEqual(bruteLog(b, y, p), { k, steps: k + 1 }));
		}
	}
	assert.equal(bruteLog(2, 3, 7), null);
});
