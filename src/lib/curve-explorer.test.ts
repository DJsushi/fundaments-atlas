import test from 'node:test';
import assert from 'node:assert/strict';
import {
	PRESETS, VIEW, components, coeff, curvePieces, groupOrder, isSingular, multiples, project, realAdd, realRoots, residual, toCurve, f,
	type RPt,
} from './curve-explorer.ts';
import { ecMul, ecPoints, onCurve, curveInfo, type Pt } from './pk.ts';

// Independent brute-force count with plain numbers: solutions of y² ≡ x³ + ax + b, plus O.
const bruteCount = (p: number, a: number, b: number) => {
	let n = 1;
	for (let x = 0; x < p; x++) for (let y = 0; y < p; y++) if ((y * y - (x ** 3 + a * x + b)) % p === 0) n++;
	return n;
};

test('F_p: every point lies on the curve and the count matches brute force', () => {
	for (const { p, a, b } of PRESETS) {
		const c = toCurve(p, a, b);
		const pts = ecPoints(c);
		for (const P of pts) assert.ok(onCurve(c, P));
		assert.equal(pts.length + 1, bruteCount(p, a, b));
		assert.equal(groupOrder(c), bruteCount(p, a, b));
	}
});

test('F_p: multiples of G reach O after ord(G) steps and ord(G) divides #E', () => {
	for (const { p, a, b, G } of PRESETS) {
		const c = toCurve(p, a, b);
		const g: Pt = { x: BigInt(G[0]), y: BigInt(G[1]) };
		assert.ok(onCurve(c, g));
		const n = groupOrder(c);
		const ms = multiples(c, g);
		const ord = ms.length;
		assert.equal(ms[ord - 1], null);
		assert.ok(ms.slice(0, -1).every((m) => m !== null), 'O appears only at the end');
		assert.equal(n % ord, 0);
		ms.forEach((m, i) => {
			const R = ecMul(c, BigInt(i + 1), g);
			assert.deepEqual(R === null ? null : [Number(R.x), Number(R.y)], m);
			if (m) assert.ok(onCurve(c, { x: BigInt(m[0]), y: BigInt(m[1]) }));
		});
	}
});

test('F_p: order of every point divides #E (all presets)', () => {
	for (const { p, a, b } of PRESETS) {
		const c = toCurve(p, a, b);
		const info = curveInfo(c);
		for (const P of info.points) assert.equal(multiples(c, P).length > 0 && Number(info.order) % multiples(c, P).length, 0);
	}
});

let seed = 7;
const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);

test('real: P + Q satisfies the curve equation, for secant, tangent and inverse', () => {
	let checked = 0;
	for (let i = 0; i < 300; i++) {
		const A = Math.round(rnd() * 100 - 50), B = Math.round(rnd() * 100 - 50);
		if (isSingular(A, B)) continue;
		const pieces = curvePieces(A, B);
		const P = project(A, B, pieces, VIEW.xmin + rnd() * 8, rnd() * 6 - 3);
		const Q = project(A, B, pieces, VIEW.xmin + rnd() * 8, rnd() * 6 - 3);
		assert.ok(Math.abs(residual(A, B, P)) < 1e-9 && Math.abs(residual(A, B, Q)) < 1e-9);
		const neg = (R: RPt) => ({ x: R.x, y: -R.y });
		for (const [U, V, kind] of [[P, Q, P.x === Q.x ? 'tangent' : 'secant'], [P, P, 'tangent'], [P, neg(P), 'inverse']] as const) {
			const s = realAdd(A, B, U, V);
			if (P.y === 0 && U === P && V === P || kind === 'inverse') { assert.equal(s.sum, null); continue; }
			assert.equal(s.kind, kind);
			assert.ok(s.sum && s.third);
			const tol = 1e-8 * (1 + Math.abs(s.sum.x) ** 3 + Math.abs(s.sum.y) ** 2);
			assert.ok(Math.abs(residual(A, B, s.sum)) < tol, `sum on curve a=${A} b=${B}`);
			assert.ok(Math.abs(residual(A, B, s.third)) < tol, 'third point on curve');
			assert.equal(s.third.y, -s.sum.y);
			// the three points of the line are collinear: slope P→third equals m
			if (U.x !== s.third.x) assert.ok(Math.abs((s.third.y - U.y) / (s.third.x - U.x) - (s.m as number)) < 1e-6 * (1 + Math.abs(s.m as number)));
			checked++;
		}
	}
	assert.ok(checked > 300);
});

test('real: P + Q = Q + P and the point at infinity is the inverse case', () => {
	const A = -20, B = 10;
	const pieces = curvePieces(A, B);
	const P = project(A, B, pieces, -1.5, 1.5), Q = project(A, B, pieces, 2.5, -2);
	const s = realAdd(A, B, P, Q).sum!, t = realAdd(A, B, Q, P).sum!;
	assert.ok(Math.abs(s.x - t.x) < 1e-9 && Math.abs(s.y - t.y) < 1e-9);
	assert.equal(realAdd(A, B, P, { x: P.x, y: -P.y }).sum, null);
});

test('real: singular test is exact, components and roots', () => {
	assert.ok(isSingular(0, 0));
	assert.ok(isSingular(-30, 20)); // y² = x³ − 3x + 2 = (x − 1)²(x + 2)
	assert.ok(!isSingular(-10, 0));
	assert.equal(components(-30, 0), 2);
	assert.equal(components(10, 10), 1);
	assert.deepEqual(realRoots(-30, 20).map((r) => Math.round(r * 1e9) / 1e9), [-2, 1]);
	for (const [A, B, n] of [[-30, 0, 3], [10, 10, 1], [-30, 10, 3]] as const) {
		const roots = realRoots(A, B);
		assert.equal(roots.length, n);
		for (const r of roots) assert.ok(Math.abs(f(coeff(A), coeff(B), r)) < 1e-9);
	}
});

test('real: two-component curve has a closed loop and an open branch, no point joins the gap', () => {
	const pieces = curvePieces(-30, 0); // y² = x³ − 3x, roots −√3, 0, √3
	assert.equal(pieces.length, 2);
	assert.deepEqual(pieces.map((p) => p.closed), [true, false]);
	for (const { pts } of pieces) for (const P of pts) assert.ok(P.x <= 0 + 1e-12 || P.x >= Math.sqrt(3) - 1e-12);
});
