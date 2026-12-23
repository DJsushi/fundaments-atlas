import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import katex from 'katex';
import type { ComponentChildren } from 'preact';
import './CurveExplorer.css';
import {
	PRESETS, VIEW, coeff, components, curvePieces, discTimes1000, isSingular, multiples, project, realAdd, residual, toCurve, type RPt,
} from '../../lib/curve-explorer.ts';
import { curveError, curveInfo, hasse, type Pt } from '../../lib/pk.ts';

const tex = (s: string) => ({ __html: katex.renderToString(s, { throwOnError: false }) });
const Tex = ({ s }: { s: string }) => <span dangerouslySetInnerHTML={tex(s)} />;
const num = (v: number) => (Math.abs(v) < 0.005 ? 0 : v).toFixed(2).replace('-', '−');
const signed = (v: number) => (v < 0 ? '−' : '') + Math.abs(v).toFixed(1);
const pt = (P: RPt) => `(${num(P.x)}, ${num(P.y)})`;

// ───────────────────────── real view ─────────────────────────

const S = 60; // px per unit; the viewBox is 8 × 6 units
const W = (VIEW.xmax - VIEW.xmin) * S;
const H = 2 * VIEW.ymax * S;
const sx = (x: number) => +((x - VIEW.xmin) * S).toFixed(2);
const sy = (y: number) => +((VIEW.ymax - y) * S).toFixed(2);
const inView = (P: RPt) => P.x >= VIEW.xmin && P.x <= VIEW.xmax && Math.abs(P.y) <= VIEW.ymax;
const neg = (P: RPt): RPt => ({ x: P.x, y: -P.y });
const dist = (P: RPt, Q: RPt) => Math.hypot(P.x - Q.x, P.y - Q.y);

const START = { A: -30, B: 10 }; // y² = x³ − 3x + 1: two pieces
const startPieces = curvePieces(START.A, START.B);
const START_P = project(START.A, START.B, startPieces, -1.2, 1.1);
const START_Q = project(START.A, START.B, startPieces, 2.6, -2.2);

type Which = 'P' | 'Q';

function pathOf(pieces: ReturnType<typeof curvePieces>) {
	return pieces.map(({ pts, closed }) => 'M' + pts.map((p) => `${sx(p.x)} ${sy(p.y)}`).join('L') + (closed ? 'Z' : '')).join('');
}

function Label({ x, y, children, cls = '' }: { x: number; y: number; children: string; cls?: string }) {
	return <text class={`ce-lab ${cls}`} x={sx(x) + 10} y={sy(y) - 9}>{children}</text>;
}

function RealView() {
	const [A, setA] = useState(START.A);
	const [B, setB] = useState(START.B);
	const [P, setP] = useState<RPt>(START_P);
	const [Q, setQ] = useState<RPt>(START_Q);
	const [drag, setDrag] = useState<Which | null>(null);
	const svgRef = useRef<SVGSVGElement>(null);

	const pieces = useMemo(() => curvePieces(A, B), [A, B]);
	const a = coeff(A), b = coeff(B);
	const singular = isSingular(A, B);
	const D = discTimes1000(A, B) / 1000;

	function reproject(nA: number, nB: number) {
		const np = curvePieces(nA, nB);
		const keep = (R: RPt) => project(nA, nB, np, R.x, Math.max(-VIEW.ymax, Math.min(VIEW.ymax, R.y)));
		setP(keep(P));
		setQ(keep(Q));
	}
	const change = (nA: number, nB: number) => { setA(nA); setB(nB); reproject(nA, nB); };

	function place(which: Which, target: RPt, snap: boolean) {
		let R = project(A, B, pieces, target.x, target.y);
		const other = which === 'P' ? Q : P;
		if (snap) {
			if (dist(R, other) < 0.12) R = other;
			else if (other.y !== 0 && dist(R, neg(other)) < 0.12) R = neg(other);
		}
		(which === 'P' ? setP : setQ)(R);
	}

	function onMove(e: PointerEvent) {
		if (!drag || !svgRef.current) return;
		const r = svgRef.current.getBoundingClientRect();
		const x = VIEW.xmin + ((e.clientX - r.left) / r.width) * (VIEW.xmax - VIEW.xmin);
		const y = VIEW.ymax - ((e.clientY - r.top) / r.height) * 2 * VIEW.ymax;
		place(drag, { x, y }, true);
	}

	function onKey(which: Which, e: KeyboardEvent) {
		const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
		if (!d) return;
		e.preventDefault();
		const cur = which === 'P' ? P : Q;
		const step = e.shiftKey ? 0.4 : 0.1;
		for (const mult of [1, 2, 4, 8, 16]) {
			const cand = project(A, B, pieces, cur.x + d[0] * step * mult, cur.y + d[1] * step * mult);
			if (dist(cand, cur) > 1e-6) { (which === 'P' ? setP : setQ)(cand); break; }
		}
	}

	const sum = singular ? null : realAdd(A, B, P, Q);
	const line = (() => {
		if (!sum) return null;
		if (sum.kind === 'inverse') return { x1: sx(P.x), y1: 0, x2: sx(P.x), y2: H };
		const m = sum.m as number;
		const y = (x: number) => P.y + m * (x - P.x);
		return { x1: sx(VIEW.xmin), y1: sy(y(VIEW.xmin)), x2: sx(VIEW.xmax), y2: sy(y(VIEW.xmax)) };
	})();
	const same = P.x === Q.x && P.y === Q.y;

	const eqn = `y^2 = x^3${a === 0 ? '' : (a < 0 ? ' - ' : ' + ') + (Math.abs(a) === 1 ? '' : Math.abs(a).toFixed(1)) + 'x'}${b === 0 ? '' : (b < 0 ? ' - ' : ' + ') + Math.abs(b).toFixed(1)}`;

	let text: ComponentChildren;
	if (singular) {
		text = <>This curve is singular: <Tex s="4a^3 + 27b^2 = 0" />, so the cubic has a repeated root, the curve has a node or a cusp, and tangents there are not defined. The chord-and-tangent rule does not give a group, so nothing is constructed.</>;
	} else if (sum && sum.kind === 'inverse') {
		text = <>Q = {'−'}P: the line through P = {pt(P)} and Q = {pt(Q)} is vertical, with no third intersection. By convention it meets the curve at the point at infinity, so <strong>P + Q = O</strong>.</>;
	} else if (sum && sum.sum && sum.third) {
		const R = sum.sum;
		const tol = 1e-6 * (1 + Math.abs(R.x) ** 3);
		text = (
			<>
				{sum.kind === 'tangent' ? <>P = Q, so the chord turns into the tangent at P (slope m = {num(sum.m as number)}). </> : <>The chord through P = {pt(P)} and Q = {pt(Q)} has slope m = {num(sum.m as number)}. </>}
				It meets the curve again at {pt(sum.third)}; reflecting in the x-axis gives <strong>P + {sum.kind === 'tangent' ? 'P' : 'Q'} = {pt(R)}</strong>{inView(R) ? '' : ' (outside the plot)'}. Check: y{'²'} = {num(R.y * R.y)} and x{'³'} + ax + b = {num(R.y * R.y - residual(A, B, R))}{Math.abs(residual(A, B, R)) < tol ? ', equal.' : '.'}
			</>
		);
	}

	const pcls = (w: Which) => `ce-pt ce-pt-${w}${drag === w ? ' is-drag' : ''}`;

	return (
		<>
			<div class="ce-controls">
				<label class="ce-field">
					<span>a = {signed(a)}</span>
					<input type="range" min={-50} max={50} step={1} value={A} onInput={(e) => change(+e.currentTarget.value, B)} />
				</label>
				<label class="ce-field">
					<span>b = {signed(b)}</span>
					<input type="range" min={-50} max={50} step={1} value={B} onInput={(e) => change(A, +e.currentTarget.value)} />
				</label>
			</div>
			<p class="ce-eq">
				<Tex s={eqn} /> <span class="ce-dim">with</span> <Tex s={`4a^3 + 27b^2 = ${D.toFixed(2)}`} />{' '}
				<span class={`ce-badge${singular ? ' is-bad' : ''}`}>{singular ? 'singular' : components(A, B) === 2 ? 'smooth, two pieces' : 'smooth, one piece'}</span>
			</p>
			<svg
				ref={svgRef}
				class="ce-svg"
				viewBox={`0 0 ${W} ${H}`}
				role="group"
				aria-label="Plot of the curve over the real numbers with draggable points P and Q"
				onPointerMove={onMove}
				onPointerUp={() => setDrag(null)}
				onPointerCancel={() => setDrag(null)}
			>
				<defs>
					<clipPath id="ce-clip"><rect width={W} height={H} /></clipPath>
				</defs>
				<rect class="ce-bg" width={W} height={H} />
				{Array.from({ length: 9 }, (_, i) => VIEW.xmin + 0.5 + i).filter((x) => x <= VIEW.xmax).map((x) => (
					<g key={`x${x}`}>
						<line class={x === 0 ? 'ce-axis' : 'ce-grid'} x1={sx(x)} x2={sx(x)} y1={0} y2={H} />
						{x !== 0 && <text class="ce-tick" x={sx(x)} y={H - 4} text-anchor="middle">{String(x).replace('-', '−')}</text>}
					</g>
				))}
				{[-2, -1, 0, 1, 2].map((y) => (
					<g key={`y${y}`}>
						<line class={y === 0 ? 'ce-axis' : 'ce-grid'} x1={0} x2={W} y1={sy(y)} y2={sy(y)} />
						{y !== 0 && <text class="ce-tick" x={4} y={sy(y) - 3}>{String(y).replace('-', '−')}</text>}
					</g>
				))}
				<g clip-path="url(#ce-clip)">
					<path class="ce-curve" d={pathOf(pieces)} />
					{line && <line class={`ce-line${sum && sum.kind === 'secant' ? '' : ' is-dashed'}`} {...line} />}
					{sum && sum.third && sum.sum && inView(sum.third) && (
						<>
							<line class="ce-reflect" x1={sx(sum.third.x)} x2={sx(sum.sum.x)} y1={sy(sum.third.y)} y2={sy(sum.sum.y)} />
							<circle class="ce-third" cx={sx(sum.third.x)} cy={sy(sum.third.y)} r={5.5} />
						</>
					)}
					{sum && sum.sum && inView(sum.sum) && <circle class="ce-sum" cx={sx(sum.sum.x)} cy={sy(sum.sum.y)} r={6.5} />}
				</g>
				{sum && sum.third && inView(sum.third) && <Label x={sum.third.x} y={sum.third.y}>{'−(P+Q)'}</Label>}
				{sum && sum.sum && inView(sum.sum) && <Label x={sum.sum.x} y={sum.sum.y} cls="ce-lab-sum">{same ? '2P' : 'P+Q'}</Label>}
				{sum && sum.kind === 'inverse' && (
					<text class="ce-lab ce-lab-sum" x={sx(P.x) + 10} y={sy(VIEW.ymax) + 22}>P + Q = O</text>
				)}
				{(['Q', 'P'] as Which[]).map((w) => {
					const R = w === 'P' ? P : Q;
					const merged = same && w === 'Q';
					return (
						<g
							key={w}
							class={pcls(w)}
							tabIndex={0}
							role="slider"
							aria-label={`Point ${w} on the curve; arrow keys move it along the curve`}
							aria-valuetext={`${w} = ${pt(R)}`}
							aria-valuenow={Math.round(R.x * 100) / 100}
							aria-valuemin={VIEW.xmin}
							aria-valuemax={VIEW.xmax}
							onKeyDown={(e) => onKey(w, e as KeyboardEvent)}
							onPointerDown={(e) => { (e.currentTarget as Element).closest('svg')?.setPointerCapture(e.pointerId); setDrag(w); e.preventDefault(); }}
						>
							<circle class="ce-hit" cx={sx(R.x)} cy={sy(R.y)} r={16} />
							{w === 'P' ? <circle class="ce-dot" cx={sx(R.x)} cy={sy(R.y)} r={6} /> : <rect class="ce-dot" x={sx(R.x) - 5.5} y={sy(R.y) - 5.5} width={11} height={11} />}
							{!(same && w === 'P') && <Label x={R.x} y={R.y} cls="ce-lab-pt">{merged ? 'P = Q' : w}</Label>}
						</g>
					);
				})}
			</svg>
			<div class="ce-actions">
				<button type="button" onClick={() => setQ(P)}>Double P (Q := P)</button>
				<button type="button" onClick={() => setQ(neg(P))}>Q := {'−'}P</button>
				<button type="button" onClick={() => { setP(START_P); setQ(START_Q); setA(START.A); setB(START.B); }}>Reset</button>
			</div>
			<p class="ce-text" aria-live="polite">{text}</p>
			<p class="ce-help">Drag P and Q along the curve, or focus a point and use the arrow keys (Shift for bigger steps). Dragging a point onto the other one, or onto its mirror image, snaps to P = Q or Q = {'−'}P.</p>
		</>
	);
}

// ───────────────────────── F_p view ─────────────────────────

const GRID = 440;
const PAD = 30;
const FW = GRID + PAD + 38;
const FH = GRID + PAD + 8;

function bestG(c: ReturnType<typeof toCurve>): [number, number] | null {
	const info = curveInfo(c);
	let best = -1, bi = -1;
	info.orders.forEach((o, i) => { if (o > best) { best = o; bi = i; } });
	const P = info.points[bi];
	return P ? [Number(P.x), Number(P.y)] : null;
}

function FpView() {
	const [pi, setPi] = useState(0);
	const [a, setA] = useState(PRESETS[0].a);
	const [b, setB] = useState(PRESETS[0].b);
	const [G, setG] = useState<[number, number] | null>(PRESETS[0].G);
	const [k, setK] = useState(1);
	const [play, setPlay] = useState(false);
	const [reduce, setReduce] = useState(false);
	const p = PRESETS[pi].p;

	useEffect(() => { setReduce(matchMedia('(prefers-reduced-motion: reduce)').matches); }, []);

	const c = useMemo(() => toCurve(p, a, b), [p, a, b]);
	const err = useMemo(() => curveError(c.a, c.b, c.p), [c]);
	const info = useMemo(() => (err ? null : curveInfo(c)), [c, err]);
	const gPt: Pt = G ? { x: BigInt(G[0]), y: BigInt(G[1]) } : null;
	const mult = useMemo(() => (info && G ? multiples(c, gPt) : []), [info, c, G]);
	const ord = mult.length;
	const n = info ? Number(info.order) : 0;
	const kk = Math.min(k, Math.max(ord, 1));

	useEffect(() => {
		if (!play) return;
		const id = setInterval(() => setK((v) => Math.min(v + 1, ord)), 450);
		return () => clearInterval(id);
	}, [play, ord]);

	useEffect(() => { if (play && kk >= ord) setPlay(false); }, [play, kk, ord]);

	function pickPreset(i: number) {
		setPi(i); setA(PRESETS[i].a); setB(PRESETS[i].b); setG(PRESETS[i].G); setK(1); setPlay(false);
	}
	function pickCurve(na: number, nb: number) {
		setA(na); setB(nb); setK(1); setPlay(false);
		const nc = toCurve(p, na, nb);
		if (curveError(nc.a, nc.b, nc.p)) return;
		const stays = G && curveInfo(nc).points.some((q) => q && q.x === BigInt(G[0]) && q.y === BigInt(G[1]));
		if (!stays) setG(bestG(nc));
	}
	function pickG(g: [number, number]) { setG(g); setK(1); setPlay(false); }

	const cell = GRID / p;
	const px = (x: number) => PAD + (x + 0.5) * cell;
	const py = (y: number) => GRID - (y + 0.5) * cell;
	const r = Math.min(cell * 0.36, 6.5);
	const tickStep = p <= 24 ? 1 : 10;
	const showNums = cell >= 14;
	const reached = mult.slice(0, kk);
	const cur = mult[kk - 1];
	const ordOf = (q: Pt) => {
		const i = info!.points.findIndex((z) => z && q && z.x === q.x && z.y === q.y);
		return i < 0 ? 0 : info!.orders[i];
	};
	const bound = hasse(c.p, BigInt(n));
	const done = ord > 0 && kk === ord;
	const Ox = PAD + GRID + 6, Oy = 4;

	return (
		<>
			<div class="ce-controls">
				<label class="ce-field">
					<span>Field size p</span>
					<select value={pi} onChange={(e) => pickPreset(+e.currentTarget.value)}>
						{PRESETS.map((q, i) => <option value={i}>{`p = ${q.p}`}</option>)}
					</select>
				</label>
				<label class="ce-field">
					<span>a = {a}</span>
					<input type="range" min={0} max={p - 1} value={a} onInput={(e) => pickCurve(+e.currentTarget.value, b)} />
				</label>
				<label class="ce-field">
					<span>b = {b}</span>
					<input type="range" min={0} max={p - 1} value={b} onInput={(e) => pickCurve(a, +e.currentTarget.value)} />
				</label>
			</div>
			<p class="ce-eq">
				<Tex s={`E: y^2 = x^3 ${a ? `+ ${a}x ` : ''}${b ? `+ ${b} ` : ''}\\pmod{${p}}`} />{' '}
				{info && <span class="ce-dim">with <Tex s={`|E| = ${n}`} /> (Hasse bound: {bound.lo.toFixed(1)} to {bound.hi.toFixed(1)})</span>}
			</p>
			{err || !info ? (
				<p class="ce-warn"><strong>Singular curve.</strong> {err} </p>
			) : (
				<>
					<div class="ce-controls">
						<label class="ce-field ce-wide">
							<span>Base point G</span>
							<select value={G ? `${G[0]},${G[1]}` : ''} onChange={(e) => pickG(e.currentTarget.value.split(',').map(Number) as [number, number])}>
								{info.points.map((q, i) => q && <option value={`${q.x},${q.y}`}>{`(${q.x}, ${q.y}), order ${info.orders[i]}`}</option>)}
							</select>
						</label>
						<label class="ce-field ce-wide">
							<span>Multiples shown: k = {kk} of {ord}</span>
							<input type="range" min={1} max={Math.max(ord, 1)} value={kk} onInput={(e) => { setK(+e.currentTarget.value); setPlay(false); }} />
						</label>
					</div>
					<div class="ce-actions">
						<button type="button" disabled={kk >= ord} onClick={() => setK(kk + 1)}>Step: add G</button>
						{!reduce && <button type="button" onClick={() => { if (kk >= ord) setK(1); setPlay(!play); }}>{play ? 'Pause' : 'Play'}</button>}
						<button type="button" onClick={() => { setK(1); setPlay(false); }}>Back to G</button>
					</div>
					<svg class="ce-svg" viewBox={`0 0 ${FW} ${FH}`} role="img" aria-label={`All ${n - 1} finite points of the curve over F_${p} on a ${p} by ${p} grid, with the multiples of G up to ${kk}G marked`}>
						<defs>
							<marker id="ce-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
								<path d="M0 0L10 5L0 10z" class="ce-arrowhead" />
							</marker>
						</defs>
						<rect class="ce-bg" x={PAD} y={0} width={GRID} height={GRID} />
						{Array.from({ length: Math.floor((p - 1) / tickStep) + 1 }, (_, i) => i * tickStep).map((v) => (
							<g key={v}>
								<line class="ce-grid" x1={px(v)} x2={px(v)} y1={0} y2={GRID} />
								<line class="ce-grid" x1={PAD} x2={PAD + GRID} y1={py(v)} y2={py(v)} />
								<text class="ce-tick" x={px(v)} y={GRID + 14} text-anchor="middle">{v}</text>
								<text class="ce-tick" x={PAD - 4} y={py(v) + 3} text-anchor="end">{v}</text>
							</g>
						))}
						<text class="ce-axis-lab" x={PAD + GRID / 2} y={FH - 2} text-anchor="middle">x</text>
						<text class="ce-axis-lab" x={8} y={GRID / 2} text-anchor="middle">y</text>
						{/* arrows between consecutive multiples, faint */}
						{reached.slice(1).map((m, i) => {
							const from = reached[i];
							if (!from) return null;
							const to = m ? { x: px(m[0]), y: py(m[1]) } : { x: Ox + 11, y: Oy + 12 };
							return <line key={i} class="ce-step" x1={px(from[0])} y1={py(from[1])} x2={to.x} y2={to.y} marker-end="url(#ce-arrow)" />;
						})}
						{/* every point of the curve */}
						{info.points.map((q) => q && (
							<circle key={`${q.x},${q.y}`} class="ce-fp" cx={px(Number(q.x))} cy={py(Number(q.y))} r={r * 0.62} onClick={() => pickG([Number(q.x), Number(q.y)])}>
								<title>{`(${q.x}, ${q.y}), order ${ordOf(q)}. Click to use as G.`}</title>
							</circle>
						))}
						{/* the identity element has no grid position */}
						<g class={`ce-O${done ? ' is-on' : ''}`}>
							<rect x={Ox} y={Oy} width={22} height={24} rx={4} />
							<text x={Ox + 11} y={Oy + 17} text-anchor="middle">O</text>
						</g>
						{reached.map((m, i) => m && (
							<g key={i}>
								<circle class={`ce-mult${i === kk - 1 ? ' is-cur' : ''}`} cx={px(m[0])} cy={py(m[1])} r={i === kk - 1 ? r * 1.25 : r}>
									<title>{`${i + 1}G = (${m[0]}, ${m[1]})`}</title>
								</circle>
								{(showNums || i === kk - 1 || i === 0) && <text class={`ce-num${i === kk - 1 ? ' is-cur' : ''}`} x={px(m[0]) + r + 2} y={py(m[1]) - r - 1}>{i === 0 ? 'G' : i + 1}</text>}
							</g>
						))}
						{cur && <circle class="ce-ring" cx={px(cur[0])} cy={py(cur[1])} r={r * 1.25 + 4} />}
					</svg>
					<p class="ce-text" aria-live="polite">
						{cur ? <><strong>{kk === 1 ? 'G' : `${kk}G`} = ({cur[0]}, {cur[1]})</strong>. </> : <><strong>{ord}G = O</strong>, the point at infinity: the walk closed after {ord} steps. </>}
						{done ? <>All {ord} elements of <Tex s="\langle G\rangle" /> were visited once. </> : <>{ord - kk} more {ord - kk === 1 ? 'step' : 'steps'} until O. </>}
						<br />
						<Tex s={`\\operatorname{ord}(G) = ${ord}`} />, <Tex s={`|E| = ${n}`} />: {n % ord === 0 ? <>{ord} divides {n}, cofactor <Tex s={`h = ${n / ord}`} />{ord === n ? ', so G generates the whole group.' : ', so G generates a proper subgroup.'}</> : 'order mismatch.'}
					</p>
					<p class="ce-help">Consecutive multiples land far apart and in no visible pattern, although each is just the previous one plus G. From a point kG alone, nothing on the grid tells you k: finding it is the discrete logarithm problem. Click any dot to make it G.</p>
				</>
			)}
		</>
	);
}

// ───────────────────────── widget ─────────────────────────

export default function CurveExplorer() {
	const [tab, setTab] = useState<'real' | 'fp'>('real');
	const tabs: ['real' | 'fp', string][] = [['real', 'Over the reals'], ['fp', 'Over Fₚ']];
	return (
		<div class="ce not-content">
			<div class="ce-head">
				<span class="ce-title">Curve explorer</span>
				<div class="ce-tabs" role="tablist" aria-label="View">
					{tabs.map(([id, label]) => (
						<button
							type="button" role="tab" id={`ce-tab-${id}`} aria-selected={tab === id} aria-controls="ce-panel" tabIndex={tab === id ? 0 : -1}
							onClick={() => setTab(id)}
							onKeyDown={(e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const o = tab === 'real' ? 'fp' : 'real'; setTab(o); document.getElementById(`ce-tab-${o}`)?.focus(); } }}
						>{label}</button>
					))}
				</div>
			</div>
			<div id="ce-panel" role="tabpanel" aria-labelledby={`ce-tab-${tab}`}>
				{tab === 'real' ? <RealView /> : <FpView />}
			</div>
		</div>
	);
}
