// Logic behind the CurveExplorer widget: elliptic curves over the reals (floating point) and
// the multiples of a point over F_p (reusing the bigint arithmetic of pk.ts). No DOM.
import { ecAdd, ecPoints, type Curve, type Pt } from './pk.ts';

// ───────────────────────── Over the reals ─────────────────────────

export interface RPt { x: number; y: number }
export interface View { xmin: number; xmax: number; ymax: number }
export const VIEW: View = { xmin: -3.5, xmax: 4.5, ymax: 3 };

/** The sliders move a and b in steps of 0.1, so a = A/10, b = B/10 with integers A, B. */
export const coeff = (A: number) => A / 10;
/** 1000·(4a³ + 27b²) as an exact integer. */
export const discTimes1000 = (A: number, B: number) => 4 * A ** 3 + 270 * B ** 2;
export const isSingular = (A: number, B: number) => discTimes1000(A, B) === 0;
/** Number of connected pieces over R: 2 when 4a³ + 27b² < 0 (three real roots), else 1. */
export const components = (A: number, B: number) => (discTimes1000(A, B) < 0 ? 2 : 1);

export const f = (a: number, b: number, x: number) => x * x * x + a * x + b;

/** Sorted distinct real roots of x³ + ax + b. */
export function realRoots(A: number, B: number): number[] {
	const a = coeff(A), b = coeff(B);
	if (A === 0 && B === 0) return [0];
	if (isSingular(A, B)) {
		const r = (-3 * b) / (2 * a); // double root; the simple root is −2r
		return [r, -2 * r].sort((u, v) => u - v);
	}
	const R = 2 + Math.max(Math.abs(a), Math.abs(b));
	const cuts = [-R];
	if (a < 0) cuts.push(-Math.sqrt(-a / 3), Math.sqrt(-a / 3));
	cuts.push(R);
	const roots: number[] = [];
	for (let i = 0; i + 1 < cuts.length; i++) {
		let lo = cuts[i], hi = cuts[i + 1];
		const flo = f(a, b, lo), fhi = f(a, b, hi);
		if (flo === 0) { roots.push(lo); continue; }
		if (flo * fhi > 0) continue;
		for (let k = 0; k < 80; k++) {
			const mid = (lo + hi) / 2;
			if (f(a, b, mid) * flo > 0) lo = mid; else hi = mid;
		}
		roots.push((lo + hi) / 2);
	}
	return roots;
}

/**
 * The real curve as polylines, one per connected piece. A bounded piece is a closed loop
 * (upper half left to right, lower half back); an unbounded one runs to view.xmax and stays open.
 * Sampling is dense near the roots, where the curve turns vertical.
 */
export function curvePieces(A: number, B: number, view: View = VIEW): { pts: RPt[]; closed: boolean }[] {
	const a = coeff(A), b = coeff(B);
	const roots = realRoots(A, B);
	const N = 160;
	const out: { pts: RPt[]; closed: boolean }[] = [];
	const edges = [...roots, Infinity];
	for (let i = 0; i < edges.length; i++) {
		const lo = edges[i], hi = edges[i + 1] ?? Infinity;
		if (lo === Infinity) break;
		const probe = hi === Infinity ? lo + 1 : (lo + hi) / 2;
		if (f(a, b, probe) <= 0 || lo > view.xmax) continue;
		const xs: number[] = [];
		const bounded = hi !== Infinity && hi <= view.xmax;
		if (bounded) for (let k = 0; k <= N; k++) xs.push(lo + ((hi - lo) * (1 - Math.cos((Math.PI * k) / N))) / 2);
		else {
			const T = Math.sqrt(view.xmax - lo);
			for (let k = 0; k <= N; k++) xs.push(lo + ((T * k) / N) ** 2);
		}
		const up = xs.map((x) => ({ x, y: Math.sqrt(Math.max(f(a, b, x), 0)) }));
		const down = up.map((p) => ({ x: p.x, y: -p.y })).reverse();
		out.push({ pts: [...up, ...down], closed: bounded });
	}
	return out;
}

export type Pieces = ReturnType<typeof curvePieces>;

/** The point of the curve nearest to (px, py) among the visible parts; y is recomputed exactly from x. */
export function project(A: number, B: number, pieces: Pieces, px: number, py: number, view: View = VIEW): RPt {
	const a = coeff(A), b = coeff(B);
	let best = { d: Infinity, x: 0, y: 0 };
	for (const { pts, closed } of pieces) {
		const n = closed ? pts.length : pts.length - 1;
		for (let i = 0; i < n; i++) {
			const u = pts[i], v = pts[(i + 1) % pts.length];
			if (Math.abs(u.y) > view.ymax && Math.abs(v.y) > view.ymax) continue;
			const dx = v.x - u.x, dy = v.y - u.y;
			const len2 = dx * dx + dy * dy;
			const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - u.x) * dx + (py - u.y) * dy) / len2));
			const x = u.x + t * dx, y = u.y + t * dy;
			const d = (x - px) ** 2 + (y - py) ** 2;
			if (d < best.d) best = { d, x, y };
		}
	}
	const sign = best.y > 0 ? 1 : best.y < 0 ? -1 : py >= 0 ? 1 : -1;
	return { x: best.x, y: sign * Math.sqrt(Math.max(f(a, b, best.x), 0)) };
}

/** Residual y² − (x³ + ax + b); about 0 for a point on the curve. */
export const residual = (A: number, B: number, P: RPt) => P.y * P.y - f(coeff(A), coeff(B), P.x);

export interface RealSum {
	kind: 'secant' | 'tangent' | 'inverse';
	/** slope of the chord or tangent (undefined for a vertical line) */
	m?: number;
	/** third intersection of the line with the curve (undefined for the vertical line) */
	third?: RPt;
	/** P + Q; null is the point at infinity O */
	sum: RPt | null;
}

/** P + Q on y² = x³ + ax + b over R, by the chord and tangent rule. P and Q must be on the curve. */
export function realAdd(A: number, B: number, P: RPt, Q: RPt): RealSum {
	const a = coeff(A);
	if (P.x === Q.x && (P.y !== Q.y || P.y === 0)) return { kind: 'inverse', sum: null };
	const tangent = P.x === Q.x;
	const m = tangent ? (3 * P.x * P.x + a) / (2 * P.y) : (Q.y - P.y) / (Q.x - P.x);
	const x3 = m * m - P.x - Q.x;
	const y3 = m * (P.x - x3) - P.y;
	return { kind: tangent ? 'tangent' : 'secant', m, third: { x: x3, y: -y3 }, sum: { x: x3, y: y3 } };
}

// ───────────────────────── Over F_p ─────────────────────────

export interface Preset { p: number; a: number; b: number; G: [number, number] }
export const PRESETS: Preset[] = [
	{ p: 17, a: 2, b: 2, G: [5, 1] },
	{ p: 23, a: 1, b: 1, G: [3, 10] },
	{ p: 89, a: 88, b: 0, G: [6, 11] }, // y² = x³ − x, the curve of the slides
];

export const toCurve = (p: number, a: number, b: number): Curve => ({ p: BigInt(p), a: BigInt(a), b: BigInt(b) });

/** G, 2G, …, ord(G)·G = O, as plain numbers (null for O). The list length is ord(G). */
export function multiples(c: Curve, G: Pt): ([number, number] | null)[] {
	const out: ([number, number] | null)[] = [];
	if (G === null) return [null];
	let R: Pt = G;
	for (;;) {
		out.push(R === null ? null : [Number(R.x), Number(R.y)]);
		if (R === null) break;
		R = ecAdd(c, R, G);
	}
	return out;
}

/** Number of group elements: finite points plus O. */
export const groupOrder = (c: Curve) => ecPoints(c).length + 1;
