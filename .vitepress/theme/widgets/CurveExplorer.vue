<script setup lang="ts">
import { computed, h, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import katex from 'katex';
import './CurveExplorer.css';
import {
	PRESETS, VIEW, coeff, components, curvePieces, discTimes1000, isSingular, multiples, project, realAdd, residual, toCurve, type RPt,
} from '@core/curve-explorer';
import { curveError, curveInfo, hasse, type Pt } from '@core/pk';

const Tex = (props: { s: string }) => h('span', { innerHTML: katex.renderToString(props.s, { throwOnError: false }) });
Tex.props = ['s'];
const Label = (props: { x: number; y: number; cls?: string }, { slots }: { slots: any }) =>
	h('text', { class: `ce-lab ${props.cls ?? ''}`, x: sx(props.x) + 10, y: sy(props.y) - 9 }, slots.default?.());
Label.props = ['x', 'y', 'cls'];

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
const POINTS: Which[] = ['Q', 'P'];
const XTICKS = Array.from({ length: 9 }, (_, i) => VIEW.xmin + 0.5 + i).filter((x) => x <= VIEW.xmax);
const YTICKS = [-2, -1, 0, 1, 2];
const minus = (v: number) => String(v).replace('-', '−');

function pathOf(pieces: ReturnType<typeof curvePieces>) {
	return pieces.map(({ pts, closed }) => 'M' + pts.map((p) => `${sx(p.x)} ${sy(p.y)}`).join('L') + (closed ? 'Z' : '')).join('');
}

const tab = ref<'real' | 'fp'>('real');
const tabs: ['real' | 'fp', string][] = [['real', 'Over the reals'], ['fp', 'Over Fₚ']];
const otherTab = () => (tab.value === 'real' ? 'fp' : 'real');
function onTabKey(e: KeyboardEvent) {
	if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
	const o = otherTab();
	tab.value = o;
	document.getElementById(`ce-tab-${o}`)?.focus();
}

const A = ref(START.A);
const B = ref(START.B);
const P = ref<RPt>(START_P);
const Q = ref<RPt>(START_Q);
const drag = ref<Which | null>(null);
const svgRef = ref<SVGSVGElement | null>(null);

const pieces = computed(() => curvePieces(A.value, B.value));
const ca = computed(() => coeff(A.value));
const cb = computed(() => coeff(B.value));
const singular = computed(() => isSingular(A.value, B.value));
const D = computed(() => discTimes1000(A.value, B.value) / 1000);
const badge = computed(() => (singular.value ? 'singular' : components(A.value, B.value) === 2 ? 'smooth, two pieces' : 'smooth, one piece'));
const curvePath = computed(() => pathOf(pieces.value));

function reproject(nA: number, nB: number) {
	const np = curvePieces(nA, nB);
	const keep = (R: RPt) => project(nA, nB, np, R.x, Math.max(-VIEW.ymax, Math.min(VIEW.ymax, R.y)));
	P.value = keep(P.value);
	Q.value = keep(Q.value);
}
const change = (nA: number, nB: number) => { A.value = nA; B.value = nB; reproject(nA, nB); };

function place(which: Which, target: RPt, snap: boolean) {
	let R = project(A.value, B.value, pieces.value, target.x, target.y);
	const other = which === 'P' ? Q.value : P.value;
	if (snap) {
		if (dist(R, other) < 0.12) R = other;
		else if (other.y !== 0 && dist(R, neg(other)) < 0.12) R = neg(other);
	}
	(which === 'P' ? P : Q).value = R;
}

function onMove(e: PointerEvent) {
	if (!drag.value || !svgRef.value) return;
	const r = svgRef.value.getBoundingClientRect();
	const x = VIEW.xmin + ((e.clientX - r.left) / r.width) * (VIEW.xmax - VIEW.xmin);
	const y = VIEW.ymax - ((e.clientY - r.top) / r.height) * 2 * VIEW.ymax;
	place(drag.value, { x, y }, true);
}

function onKey(which: Which, e: KeyboardEvent) {
	const d = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] } as Record<string, number[]>)[e.key];
	if (!d) return;
	e.preventDefault();
	const cur = which === 'P' ? P.value : Q.value;
	const step = e.shiftKey ? 0.4 : 0.1;
	for (const mult of [1, 2, 4, 8, 16]) {
		const cand = project(A.value, B.value, pieces.value, cur.x + d[0] * step * mult, cur.y + d[1] * step * mult);
		if (dist(cand, cur) > 1e-6) { (which === 'P' ? P : Q).value = cand; break; }
	}
}

function onDown(w: Which, e: PointerEvent) {
	(e.currentTarget as Element).closest('svg')?.setPointerCapture(e.pointerId);
	drag.value = w;
	e.preventDefault();
}

const pos = (w: Which) => (w === 'P' ? P.value : Q.value);
const pcls = (w: Which) => `ce-pt ce-pt-${w}${drag.value === w ? ' is-drag' : ''}`;
const reset = () => { P.value = START_P; Q.value = START_Q; A.value = START.A; B.value = START.B; };

const sum = computed(() => (singular.value ? null : realAdd(A.value, B.value, P.value, Q.value)));
const line = computed(() => {
	const s = sum.value;
	if (!s) return null;
	if (s.kind === 'inverse') return { x1: sx(P.value.x), y1: 0, x2: sx(P.value.x), y2: H };
	const m = s.m as number;
	const y = (x: number) => P.value.y + m * (x - P.value.x);
	return { x1: sx(VIEW.xmin), y1: sy(y(VIEW.xmin)), x2: sx(VIEW.xmax), y2: sy(y(VIEW.xmax)) };
});
const same = computed(() => P.value.x === Q.value.x && P.value.y === Q.value.y);
// check line under the sum text: is y² equal to x³ + ax + b at the sum point
const check = computed(() => {
	const R = sum.value?.sum;
	if (!R) return null;
	const res = residual(A.value, B.value, R);
	return { y2: num(R.y * R.y), rhs: num(R.y * R.y - res), equal: Math.abs(res) < 1e-6 * (1 + Math.abs(R.x) ** 3) };
});
const eqn = computed(() => {
	const a = ca.value, b = cb.value;
	return `y^2 = x^3${a === 0 ? '' : (a < 0 ? ' - ' : ' + ') + (Math.abs(a) === 1 ? '' : Math.abs(a).toFixed(1)) + 'x'}${b === 0 ? '' : (b < 0 ? ' - ' : ' + ') + Math.abs(b).toFixed(1)}`;
});

// ───────────────────────── F_p view ─────────────────────────

const GRID = 440;
const PAD = 30;
const FW = GRID + PAD + 38;
const FH = GRID + PAD + 8;
const Ox = PAD + GRID + 6, Oy = 4;

function bestG(c: ReturnType<typeof toCurve>): [number, number] | null {
	const info = curveInfo(c);
	let best = -1, bi = -1;
	info.orders.forEach((o, i) => { if (o > best) { best = o; bi = i; } });
	const P = info.points[bi];
	return P ? [Number(P.x), Number(P.y)] : null;
}

const pi = ref(0);
const fa = ref(PRESETS[0].a);
const fb = ref(PRESETS[0].b);
const G = ref<[number, number] | null>(PRESETS[0].G);
const k = ref(1);
const play = ref(false);
const reduce = ref(false);
const p = computed(() => PRESETS[pi.value].p);

onMounted(() => { reduce.value = matchMedia('(prefers-reduced-motion: reduce)').matches; });

const c = computed(() => toCurve(p.value, fa.value, fb.value));
const err = computed(() => curveError(c.value.a, c.value.b, c.value.p));
const info = computed(() => (err.value ? null : curveInfo(c.value)));
const mult = computed(() => (info.value && G.value ? multiples(c.value, { x: BigInt(G.value[0]), y: BigInt(G.value[1]) } as Pt) : []));
const ord = computed(() => mult.value.length);
const n = computed(() => (info.value ? Number(info.value.order) : 0));
const kk = computed(() => Math.min(k.value, Math.max(ord.value, 1)));

let timer: ReturnType<typeof setInterval> | undefined;
const stop = () => { if (timer !== undefined) clearInterval(timer); timer = undefined; };
watch(play, (v) => {
	stop();
	if (v) timer = setInterval(() => { k.value = Math.min(k.value + 1, ord.value); }, 450);
});
watch([play, kk, ord], () => { if (play.value && kk.value >= ord.value) play.value = false; });
watch(tab, () => { play.value = false; });
onBeforeUnmount(stop);

function pickPreset(i: number) {
	pi.value = i; fa.value = PRESETS[i].a; fb.value = PRESETS[i].b; G.value = PRESETS[i].G; k.value = 1; play.value = false;
}
function pickCurve(na: number, nb: number) {
	fa.value = na; fb.value = nb; k.value = 1; play.value = false;
	const nc = toCurve(p.value, na, nb);
	if (curveError(nc.a, nc.b, nc.p)) return;
	const g = G.value;
	const stays = g && curveInfo(nc).points.some((q) => q && q.x === BigInt(g[0]) && q.y === BigInt(g[1]));
	if (!stays) G.value = bestG(nc);
}
function pickG(g: [number, number]) { G.value = g; k.value = 1; play.value = false; }
const onPickG = (e: Event) => pickG((e.target as HTMLSelectElement).value.split(',').map(Number) as [number, number]);
const togglePlay = () => { if (kk.value >= ord.value) k.value = 1; play.value = !play.value; };

const cell = computed(() => GRID / p.value);
const px = (x: number) => PAD + (x + 0.5) * cell.value;
const py = (y: number) => GRID - (y + 0.5) * cell.value;
const r = computed(() => Math.min(cell.value * 0.36, 6.5));
const tickStep = computed(() => (p.value <= 24 ? 1 : 10));
const showNums = computed(() => cell.value >= 14);
const fticks = computed(() => Array.from({ length: Math.floor((p.value - 1) / tickStep.value) + 1 }, (_, i) => i * tickStep.value));
const reached = computed(() => mult.value.slice(0, kk.value));
const cur = computed(() => mult.value[kk.value - 1]);
const ordOf = (q: NonNullable<Pt>) => {
	const i = info.value!.points.findIndex((z) => z && z.x === q.x && z.y === q.y);
	return i < 0 ? 0 : info.value!.orders[i];
};
const bound = computed(() => hasse(c.value.p, BigInt(n.value)));
const done = computed(() => ord.value > 0 && kk.value === ord.value);
const fpEq = computed(() => `E: y^2 = x^3 ${fa.value ? `+ ${fa.value}x ` : ''}${fb.value ? `+ ${fb.value} ` : ''}\\pmod{${p.value}}`);
// faint arrows between consecutive multiples
const arrows = computed(() => reached.value.slice(1).flatMap((m, i) => {
	const from = reached.value[i];
	if (!from) return [];
	const to = m ? { x: px(m[0]), y: py(m[1]) } : { x: Ox + 11, y: Oy + 12 };
	return [{ i, x1: px(from[0]), y1: py(from[1]), x2: to.x, y2: to.y }];
}));
const fpoints = computed(() => (info.value?.points ?? []).flatMap((q, i) => (q ? [{ i, q, x: Number(q.x), y: Number(q.y) }] : [])));
const rmults = computed(() => reached.value.flatMap((m, i) => (m ? [{ i, m }] : [])));
</script>

<template>
	<div class="ce not-content vp-raw">
		<div class="ce-head">
			<span class="ce-title">Curve explorer</span>
			<div class="ce-tabs" role="tablist" aria-label="View">
				<button v-for="[id, label] in tabs" :key="id" type="button" role="tab" :id="`ce-tab-${id}`" :aria-selected="tab === id" aria-controls="ce-panel"
					:tabindex="tab === id ? 0 : -1" @click="tab = id" @keydown="onTabKey">{{ label }}</button>
			</div>
		</div>
		<div id="ce-panel" role="tabpanel" :aria-labelledby="`ce-tab-${tab}`">
			<template v-if="tab === 'real'">
				<div class="ce-controls">
					<label class="ce-field">
						<span>a = {{ signed(ca) }}</span>
						<input type="range" :min="-50" :max="50" :step="1" :value="A" @input="change(+($event.target as HTMLInputElement).value, B)" />
					</label>
					<label class="ce-field">
						<span>b = {{ signed(cb) }}</span>
						<input type="range" :min="-50" :max="50" :step="1" :value="B" @input="change(A, +($event.target as HTMLInputElement).value)" />
					</label>
				</div>
				<p class="ce-eq">
					<Tex :s="eqn" /> <span class="ce-dim">with</span> <Tex :s="`4a^3 + 27b^2 = ${D.toFixed(2)}`" /> <span :class="`ce-badge${singular ? ' is-bad' : ''}`">{{ badge }}</span>
				</p>
				<svg
					ref="svgRef"
					class="ce-svg"
					:viewBox="`0 0 ${W} ${H}`"
					role="group"
					aria-label="Plot of the curve over the real numbers with draggable points P and Q"
					@pointermove="onMove"
					@pointerup="drag = null"
					@pointercancel="drag = null"
				>
					<defs>
						<clipPath id="ce-clip"><rect :width="W" :height="H" /></clipPath>
					</defs>
					<rect class="ce-bg" :width="W" :height="H" />
					<g v-for="x in XTICKS" :key="`x${x}`">
						<line :class="x === 0 ? 'ce-axis' : 'ce-grid'" :x1="sx(x)" :x2="sx(x)" :y1="0" :y2="H" />
						<text v-if="x !== 0" class="ce-tick" :x="sx(x)" :y="H - 4" text-anchor="middle">{{ minus(x) }}</text>
					</g>
					<g v-for="y in YTICKS" :key="`y${y}`">
						<line :class="y === 0 ? 'ce-axis' : 'ce-grid'" :x1="0" :x2="W" :y1="sy(y)" :y2="sy(y)" />
						<text v-if="y !== 0" class="ce-tick" :x="4" :y="sy(y) - 3">{{ minus(y) }}</text>
					</g>
					<g clip-path="url(#ce-clip)">
						<path class="ce-curve" :d="curvePath" />
						<line v-if="line" :class="`ce-line${sum && sum.kind === 'secant' ? '' : ' is-dashed'}`" v-bind="line" />
						<template v-if="sum && sum.third && sum.sum && inView(sum.third)">
							<line class="ce-reflect" :x1="sx(sum.third.x)" :x2="sx(sum.sum.x)" :y1="sy(sum.third.y)" :y2="sy(sum.sum.y)" />
							<circle class="ce-third" :cx="sx(sum.third.x)" :cy="sy(sum.third.y)" :r="5.5" />
						</template>
						<circle v-if="sum && sum.sum && inView(sum.sum)" class="ce-sum" :cx="sx(sum.sum.x)" :cy="sy(sum.sum.y)" :r="6.5" />
					</g>
					<Label v-if="sum && sum.third && inView(sum.third)" :x="sum.third.x" :y="sum.third.y">{{ '−(P+Q)' }}</Label>
					<Label v-if="sum && sum.sum && inView(sum.sum)" :x="sum.sum.x" :y="sum.sum.y" cls="ce-lab-sum">{{ same ? '2P' : 'P+Q' }}</Label>
					<text v-if="sum && sum.kind === 'inverse'" class="ce-lab ce-lab-sum" :x="sx(P.x) + 10" :y="sy(VIEW.ymax) + 22">P + Q = O</text>
					<g
						v-for="w in POINTS"
						:key="w"
						:class="pcls(w)"
						tabindex="0"
						role="slider"
						:aria-label="`Point ${w} on the curve; arrow keys move it along the curve`"
						:aria-valuetext="`${w} = ${pt(pos(w))}`"
						:aria-valuenow="Math.round(pos(w).x * 100) / 100"
						:aria-valuemin="VIEW.xmin"
						:aria-valuemax="VIEW.xmax"
						@keydown="onKey(w, $event)"
						@pointerdown="onDown(w, $event)"
					>
						<circle class="ce-hit" :cx="sx(pos(w).x)" :cy="sy(pos(w).y)" :r="16" />
						<circle v-if="w === 'P'" class="ce-dot" :cx="sx(pos(w).x)" :cy="sy(pos(w).y)" :r="6" />
						<rect v-else class="ce-dot" :x="sx(pos(w).x) - 5.5" :y="sy(pos(w).y) - 5.5" :width="11" :height="11" />
						<Label v-if="!(same && w === 'P')" :x="pos(w).x" :y="pos(w).y" cls="ce-lab-pt">{{ same && w === 'Q' ? 'P = Q' : w }}</Label>
					</g>
				</svg>
				<div class="ce-actions">
					<button type="button" @click="Q = P">Double P (Q := P)</button>
					<button type="button" @click="Q = neg(P)">Q := −P</button>
					<button type="button" @click="reset">Reset</button>
				</div>
				<p class="ce-text" aria-live="polite">
					<template v-if="singular">This curve is singular: <Tex s="4a^3 + 27b^2 = 0" />, so the cubic has a repeated root, the curve has a node or a cusp, and tangents there are not defined. The chord-and-tangent rule does not give a group, so nothing is constructed.</template>
					<template v-else-if="sum && sum.kind === 'inverse'">Q = −P: the line through P = {{ pt(P) }} and Q = {{ pt(Q) }} is vertical, with no third intersection. By convention it meets the curve at the point at infinity, so <strong>P + Q = O</strong>.</template>
					<template v-else-if="sum && sum.sum && sum.third && check">
						<template v-if="sum.kind === 'tangent'">P = Q, so the chord turns into the tangent at P (slope m = {{ num(sum.m as number) }}). </template><template v-else>The chord through P = {{ pt(P) }} and Q = {{ pt(Q) }} has slope m = {{ num(sum.m as number) }}. </template>
						It meets the curve again at {{ pt(sum.third) }}; reflecting in the x-axis gives <strong>P + {{ sum.kind === 'tangent' ? 'P' : 'Q' }} = {{ pt(sum.sum) }}</strong>{{ inView(sum.sum) ? '' : ' (outside the plot)' }}. Check: y² = {{ check.y2 }} and x³ + ax + b = {{ check.rhs }}{{ check.equal ? ', equal.' : '.' }}
					</template>
				</p>
				<p class="ce-help">Drag P and Q along the curve, or focus a point and use the arrow keys (Shift for bigger steps). Dragging a point onto the other one, or onto its mirror image, snaps to P = Q or Q = −P.</p>
			</template>

			<template v-else>
				<div class="ce-controls">
					<label class="ce-field">
						<span>Field size p</span>
						<select @change="pickPreset(+($event.target as HTMLSelectElement).value)">
							<option v-for="(q, i) in PRESETS" :key="i" :value="i" :selected="i === pi">{{ `p = ${q.p}` }}</option>
						</select>
					</label>
					<label class="ce-field">
						<span>a = {{ fa }}</span>
						<input type="range" :min="0" :max="p - 1" :value="fa" @input="pickCurve(+($event.target as HTMLInputElement).value, fb)" />
					</label>
					<label class="ce-field">
						<span>b = {{ fb }}</span>
						<input type="range" :min="0" :max="p - 1" :value="fb" @input="pickCurve(fa, +($event.target as HTMLInputElement).value)" />
					</label>
				</div>
				<p class="ce-eq">
					<Tex :s="fpEq" /> <span v-if="info" class="ce-dim">with <Tex :s="`|E| = ${n}`" /> (Hasse bound: {{ bound.lo.toFixed(1) }} to {{ bound.hi.toFixed(1) }})</span>
				</p>
				<p v-if="err || !info" class="ce-warn"><strong>Singular curve.</strong> {{ err }} </p>
				<template v-else>
					<div class="ce-controls">
						<label class="ce-field ce-wide">
							<span>Base point G</span>
							<select @change="onPickG">
								<template v-for="(q, i) in info.points" :key="i">
									<option v-if="q" :value="`${q.x},${q.y}`" :selected="!!G && Number(q.x) === G[0] && Number(q.y) === G[1]">{{ `(${q.x}, ${q.y}), order ${info.orders[i]}` }}</option>
								</template>
							</select>
						</label>
						<label class="ce-field ce-wide">
							<span>Multiples shown: k = {{ kk }} of {{ ord }}</span>
							<input type="range" :min="1" :max="Math.max(ord, 1)" :value="kk" @input="k = +($event.target as HTMLInputElement).value; play = false" />
						</label>
					</div>
					<div class="ce-actions">
						<button type="button" :disabled="kk >= ord" @click="k = kk + 1">Step: add G</button>
						<button v-if="!reduce" type="button" @click="togglePlay">{{ play ? 'Pause' : 'Play' }}</button>
						<button type="button" @click="k = 1; play = false">Back to G</button>
					</div>
					<svg class="ce-svg" :viewBox="`0 0 ${FW} ${FH}`" role="img" :aria-label="`All ${n - 1} finite points of the curve over F_${p} on a ${p} by ${p} grid, with the multiples of G up to ${kk}G marked`">
						<defs>
							<marker id="ce-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
								<path d="M0 0L10 5L0 10z" class="ce-arrowhead" />
							</marker>
						</defs>
						<rect class="ce-bg" :x="PAD" :y="0" :width="GRID" :height="GRID" />
						<g v-for="v in fticks" :key="v">
							<line class="ce-grid" :x1="px(v)" :x2="px(v)" :y1="0" :y2="GRID" />
							<line class="ce-grid" :x1="PAD" :x2="PAD + GRID" :y1="py(v)" :y2="py(v)" />
							<text class="ce-tick" :x="px(v)" :y="GRID + 14" text-anchor="middle">{{ v }}</text>
							<text class="ce-tick" :x="PAD - 4" :y="py(v) + 3" text-anchor="end">{{ v }}</text>
						</g>
						<text class="ce-axis-lab" :x="PAD + GRID / 2" :y="FH - 2" text-anchor="middle">x</text>
						<text class="ce-axis-lab" :x="8" :y="GRID / 2" text-anchor="middle">y</text>
						<line v-for="a in arrows" :key="a.i" class="ce-step" :x1="a.x1" :y1="a.y1" :x2="a.x2" :y2="a.y2" marker-end="url(#ce-arrow)" />
						<circle v-for="f in fpoints" :key="f.i" class="ce-fp" :cx="px(f.x)" :cy="py(f.y)" :r="r * 0.62" @click="pickG([f.x, f.y])">
							<title>{{ `(${f.q.x}, ${f.q.y}), order ${ordOf(f.q)}. Click to use as G.` }}</title>
						</circle>
						<g :class="`ce-O${done ? ' is-on' : ''}`">
							<rect :x="Ox" :y="Oy" :width="22" :height="24" :rx="4" />
							<text :x="Ox + 11" :y="Oy + 17" text-anchor="middle">O</text>
						</g>
						<g v-for="{ i, m } in rmults" :key="i">
							<circle :class="`ce-mult${i === kk - 1 ? ' is-cur' : ''}`" :cx="px(m[0])" :cy="py(m[1])" :r="i === kk - 1 ? r * 1.25 : r">
								<title>{{ `${i + 1}G = (${m[0]}, ${m[1]})` }}</title>
							</circle>
							<text v-if="showNums || i === kk - 1 || i === 0" :class="`ce-num${i === kk - 1 ? ' is-cur' : ''}`" :x="px(m[0]) + r + 2" :y="py(m[1]) - r - 1">{{ i === 0 ? 'G' : i + 1 }}</text>
						</g>
						<circle v-if="cur" class="ce-ring" :cx="px(cur[0])" :cy="py(cur[1])" :r="r * 1.25 + 4" />
					</svg>
					<p class="ce-text" aria-live="polite">
						<template v-if="cur"><strong>{{ kk === 1 ? 'G' : `${kk}G` }} = ({{ cur[0] }}, {{ cur[1] }})</strong>. </template><template v-else><strong>{{ ord }}G = O</strong>, the point at infinity: the walk closed after {{ ord }} steps. </template>
						<template v-if="done">All {{ ord }} elements of <Tex s="\langle G\rangle" /> were visited once. </template><template v-else>{{ ord - kk }} more {{ ord - kk === 1 ? 'step' : 'steps' }} until O. </template>
						<br />
						<Tex :s="`\\operatorname{ord}(G) = ${ord}`" />, <Tex :s="`|E| = ${n}`" />: <template v-if="n % ord === 0">{{ ord }} divides {{ n }}, cofactor <Tex :s="`h = ${n / ord}`" />{{ ord === n ? ', so G generates the whole group.' : ', so G generates a proper subgroup.' }}</template><template v-else>order mismatch.</template>
					</p>
					<p class="ce-help">Consecutive multiples land far apart and in no visible pattern, although each is just the previous one plus G. From a point kG alone, nothing on the grid tells you k: finding it is the discrete logarithm problem. Click any dot to make it G.</p>
				</template>
			</template>
		</div>
	</div>
</template>
