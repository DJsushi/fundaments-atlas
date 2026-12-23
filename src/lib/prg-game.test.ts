import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ADVS_FOR, ELLS, GEN_IDS, makeGame, newStore, outLen, play, generate, samplePoints, WON, type GenId } from './prg-game.ts';

const rate = (g: ReturnType<typeof makeGame>, n: number, seed: number) => {
	const st = newStore(seed);
	play(g, st, n);
	return st.cum[n - 1] / n;
};

test('exact win probability matches a Monte-Carlo estimate for every (G, adversary) pair', () => {
	const N = 40_000;
	for (const gen of GEN_IDS) for (const ell of [4, 8]) for (const adv of ADVS_FOR[gen]) {
		const g = makeGame(gen, adv, ell);
		const mc = rate(g, N, 12345);
		assert.ok(Math.abs(mc - g.win) < 0.015, `${gen}/${adv}/l=${ell}: exact ${g.win}, MC ${mc}`);
	}
});

test('closed-form random-world acceptance equals enumeration over all r (small L)', () => {
	for (const gen of GEN_IDS) for (const ell of [4, 8]) for (const adv of ADVS_FOR[gen]) {
		const g = makeGame(gen, adv, ell);
		let sum = 0;
		for (let r = 0; r < 2 ** g.L; r++) sum += g.prob(r);
		assert.ok(Math.abs(sum / 2 ** g.L - g.pRand) < 1e-12, `${gen}/${adv}/l=${ell}`);
	}
});

test('"always" and coin adversaries have advantage exactly 0', () => {
	for (const gen of GEN_IDS) for (const ell of ELLS) for (const adv of ['alwaysFake', 'alwaysRand', 'coin'] as const) {
		assert.equal(makeGame(gen, adv, ell).advantage, 0, `${gen}/${adv}/l=${ell}`);
	}
});

test('equal-halves test on s || s has advantage 1/2 - 2^-(l+1)', () => {
	for (const ell of ELLS) {
		const g = makeGame('copy', 'halves', ell);
		assert.equal(g.pFake, 1);
		assert.equal(g.pRand, 2 ** -ell);
		assert.equal(g.advantage, 0.5 - 2 ** -(ell + 1));
	}
});

test('other textbook distinguishers: s||1 and parity give 1/4, LFSR check matches the copy formula', () => {
	for (const ell of ELLS) {
		assert.equal(makeGame('const1', 'lastOne', ell).advantage, 0.25);
		assert.equal(makeGame('parity', 'evenWeight', ell).advantage, 0.25);
		assert.equal(makeGame('lfsr', 'lfsrCheck', ell).advantage, 0.5 - 2 ** -(ell + 1));
		assert.equal(makeGame('parity', 'lastOne', ell).advantage, 0); // wrong test: last bit is uniform in both worlds
	}
});

test('brute force over all seeds wins unless the seed space covers the output space', () => {
	const g = makeGame('mix', 'brute', 8);
	assert.equal(g.pFake, 1);
	assert.equal(g.imageSize, 256); // distinct outputs of 2^8 seeds
	assert.ok(Math.abs(g.advantage - 0.5 * (1 - 256 / 2 ** 16)) < 1e-12);
});

test('generators produce L-bit outputs and the LFSR recurrence holds', () => {
	for (const gen of GEN_IDS as GenId[]) for (const ell of ELLS) for (const s of [0, 1, 2 ** ell - 1, 5]) {
		const r = generate(gen, ell, s);
		assert.ok(Number.isInteger(r) && r >= 0 && r < 2 ** outLen(gen, ell), `${gen} ${ell} ${s}`);
	}
	assert.equal(generate('copy', 4, 0b1011), 0b10111011);
	assert.equal(generate('lfsr', 4, 0b1000), 0b10001001); // x4=x0^x1=1, x5=x1^x2=0, x6=x2^x3=0, x7=x3^x4=1
});

test('play is deterministic per seed and records outcomes', () => {
	const g = makeGame('copy', 'halves', 8);
	const a = newStore(7), b = newStore(7);
	play(g, a, 500); play(g, b, 500);
	assert.deepEqual(a.out.slice(0, 500), b.out.slice(0, 500));
	const wins = a.out.slice(0, 500).filter((o) => o & WON).length;
	assert.equal(wins, a.cum[499]);
	assert.deepEqual(samplePoints(5), [1, 2, 3, 4, 5]);
	assert.equal(samplePoints(10_000).at(-1), 10_000);
});
