import test from 'node:test';
import assert from 'node:assert/strict';
import { drawUntilRepeat, expectedFirstRepeat, fmtProb, log2ForProbability, mulberry32, pCollision, pCollisionExact, pPreimage } from './birthday.ts';

test('matches the closed form 1 - e^(-q^2/2N)', () => {
	for (const [n, x] of [[32, 16], [64, 33], [128, 64], [128, 60], [160, 80], [256, 128], [256, 130]]) {
		const q = 2 ** x, N = 2 ** n;
		assert.ok(Math.abs(pCollision(n, x) - (1 - Math.exp(-(q * q) / (2 * N)))) < 1e-4, `n=${n} x=${x}`);
	}
});

test('approximation is close to the exact product for small N', () => {
	assert.ok(Math.abs(pCollisionExact(365, 23) - 0.5073) < 1e-3); // birthday paradox
	assert.ok(Math.abs(pCollision(Math.log2(365), Math.log2(23)) - 0.5073) < 0.01);
	for (const q of [50, 200, 400, 800]) {
		assert.ok(Math.abs(pCollisionExact(2 ** 16, q) - pCollision(16, Math.log2(q))) < 2e-3, `q=${q}`);
	}
	assert.equal(pCollisionExact(10, 11), 1);
});

test('collision is 50% near 1.18 sqrt(N) and 2^(n/2) is already likely', () => {
	assert.ok(Math.abs(log2ForProbability(64, 0.5) - (32 + Math.log2(Math.sqrt(2 * Math.LN2)))) < 1e-9);
	assert.ok(Math.abs(pCollision(64, log2ForProbability(64, 0.5)) - 0.5) < 1e-9);
	assert.ok(pCollision(64, 32) > 0.39 && pCollision(64, 32) < 0.40); // 1 - e^(-1/2)
	assert.ok(pPreimage(64, 32) < 1e-9); // same effort, no preimage
	assert.ok(Math.abs(pPreimage(64, 64) - (1 - Math.exp(-1))) < 1e-12);
	assert.equal(pCollision(64, 0), 0);
});

test('no overflow at 256 bits', () => {
	assert.ok(pCollision(256, 0.5) >= 0 && pCollision(256, 258) === 1);
	assert.ok(pPreimage(256, 0) > 0);
});

test('simulation: mean first repeat is near sqrt(pi N / 2)', () => {
	const rand = mulberry32(7), N = 2 ** 12, runs = 1500;
	let sum = 0;
	for (let i = 0; i < runs; i++) sum += drawUntilRepeat(N, rand);
	const mean = sum / runs;
	assert.ok(Math.abs(mean / expectedFirstRepeat(N) - 1) < 0.06, `mean ${mean}`);
});

test('fmtProb', () => {
	assert.equal(fmtProb(0.393), '39.3%');
	assert.equal(fmtProb(0.5), '50%');
	assert.equal(fmtProb(2 ** -33), 'about 2^-33');
	assert.equal(fmtProb(1), '> 99.99%');
});
