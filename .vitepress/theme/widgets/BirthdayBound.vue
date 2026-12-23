<script setup lang="ts">
import { computed, ref, useId } from 'vue';
import katex from 'katex';
import './BirthdayBound.css';
import { drawUntilRepeat, expectedFirstRepeat, fmtProb, log2ForProbability, pCollision, pPreimage } from '@core/birthday';

const tex = (s: string) => katex.renderToString(s, { throwOnError: false });

const MAX_SIM_BITS = 24;
const PRESETS: [string, number][] = [['Toy 16', 16], ['MD5 128', 128], ['SHA-1 160', 160], ['SHA-256 256', 256]];

// plot geometry (viewBox units)
const W = 480, H = 290, L = 42, R = 14, T = 22, B = 44;

/** "4.3 × 10^9" for q = 2^x, as TeX */
function texCount(x: number): string {
	const e10 = x * Math.LOG10E * Math.LN2;
	const e = Math.floor(e10);
	const m = 10 ** (e10 - e);
	if (e < 4) return String(Math.round(2 ** x)).replace(/\B(?=(\d{3})+$)/g, '\\,');
	return `${m.toFixed(1)} \\times 10^{${e}}`;
}
const texExp = (x: number) => (Number.isInteger(x) ? String(x) : x.toFixed(1));

const id = useId();
const n = ref(64);
const x = ref(32);
const runs = ref<{ n: number; k: number }[]>([]);

const xMax = computed(() => n.value + 2);
const xc = computed(() => Math.min(x.value, xMax.value));
const sx = (v: number) => L + (v / xMax.value) * (W - L - R);
const sy = (p: number) => T + (1 - p) * (H - T - B);
const path = (f: (v: number) => number) =>
	Array.from({ length: 161 }, (_, i) => {
		const v = (i / 160) * xMax.value;
		return `${i ? 'L' : 'M'}${sx(v).toFixed(1)} ${sy(f(v)).toFixed(1)}`;
	}).join('');

const pc = computed(() => pCollision(n.value, xc.value));
const pp = computed(() => pPreimage(n.value, xc.value));
const step = computed(() => (n.value <= 16 ? 2 : n.value <= 40 ? 8 : n.value <= 100 ? 16 : 32));
const ticks = computed(() => Array.from({ length: Math.floor(xMax.value / step.value) + 1 }, (_, i) => i * step.value));
const prePath = computed(() => path((v) => pPreimage(n.value, v)));
const colPath = computed(() => path((v) => pCollision(n.value, v)));

const setFromPointer = (e: PointerEvent) => {
	const svg = (e.currentTarget as SVGElement).ownerSVGElement ?? (e.currentTarget as SVGSVGElement);
	const r = svg.getBoundingClientRect();
	const u = ((e.clientX - r.left) / r.width) * W;
	x.value = Math.round(Math.min(xMax.value, Math.max(0, ((u - L) / (W - L - R)) * xMax.value)) * 10) / 10;
};
const onDown = (e: PointerEvent) => {
	(e.currentTarget as Element).setPointerCapture(e.pointerId);
	setFromPointer(e);
};
const onMove = (e: PointerEvent) => {
	if (e.buttons) setFromPointer(e);
};
const onX = (e: Event) => { x.value = +(e.target as HTMLInputElement).value; };
const onN = (e: Event) => {
	const v = +(e.target as HTMLInputElement).value;
	n.value = v;
	x.value = Math.min(x.value, v + 2);
};

const myRuns = computed(() => runs.value.filter((r) => r.n === n.value));
const N = computed(() => 2 ** n.value);
const mean = computed(() => (myRuns.value.length ? myRuns.value.reduce((s, r) => s + r.k, 0) / myRuns.value.length : 0));
const canSim = computed(() => n.value <= MAX_SIM_BITS);
const run = (count: number) => {
	const nn = n.value, NN = N.value;
	runs.value = [...runs.value.filter((r) => r.n === nn), ...Array.from({ length: count }, () => ({ n: nn, k: drawUntilRepeat(NN) }))].slice(-200);
};

const gap = computed(() => Math.max(0, n.value - n.value / 2));
const label = computed(() => `Collision probability against log base 2 of the number of attempts, for a ${n.value}-bit hash. At q = 2 to the ${texExp(xc.value)}: collision ${fmtProb(pc.value)}, preimage ${fmtProb(pp.value)}.`);
</script>

<template>
	<div class="bb not-content vp-raw">
		<p class="bb-title">Birthday bound: collisions against preimages</p>

		<div class="bb-controls">
			<div class="bb-field">
				<label :for="`${id}-n`">Hash output length <span v-html="tex('\\ell')" /> = <b>{{ n }}</b> bits</label>
				<input :id="`${id}-n`" type="range" :min="8" :max="256" :step="1" :value="n" @input="onN" />
			</div>
			<div class="bb-field">
				<label :for="`${id}-x`">Attempts <span v-html="tex(`q = 2^{${texExp(xc)}}`)" /></label>
				<input :id="`${id}-x`" type="range" :min="0" :max="xMax" :step="0.1" :value="xc" @input="onX" />
			</div>
		</div>

		<div class="bb-presets" role="group" aria-label="Presets">
			<button v-for="[name, v] in PRESETS" :key="name" type="button" :aria-pressed="n === v" @click="n = v; x = v / 2">{{ name }}</button>
			<button type="button" @click="x = n / 2">Jump to <span v-html="tex('q = 2^{\\ell/2}')" /></button>
		</div>

		<svg class="bb-plot" :viewBox="`0 0 ${W} ${H}`" role="img" :aria-label="label">
			<g v-for="p in [0, 0.5, 1]" :key="p">
				<line class="bb-grid" :x1="L" :x2="W - R" :y1="sy(p)" :y2="sy(p)" />
				<text class="bb-tick" :x="L - 6" :y="sy(p) + 4" text-anchor="end">{{ p * 100 }}%</text>
			</g>
			<g v-for="t in ticks" :key="t">
				<line class="bb-axis" :x1="sx(t)" :x2="sx(t)" :y1="H - B" :y2="H - B + 4" />
				<text class="bb-tick" :x="sx(t)" :y="H - B + 17" text-anchor="middle">{{ t }}</text>
			</g>
			<line class="bb-axis" :x1="L" :x2="W - R" :y1="H - B" :y2="H - B" />
			<text class="bb-tick" :x="(L + W - R) / 2" :y="H - 6" text-anchor="middle">x, where the number of attempts is q = 2<tspan dy="-5" font-size="10">x</tspan></text>

			<line class="bb-guide" :x1="sx(n / 2)" :x2="sx(n / 2)" :y1="T - 4" :y2="H - B" />
			<text class="bb-guide-label" :x="sx(n / 2)" :y="T - 8" text-anchor="middle">2<tspan dy="-5" font-size="10">ℓ/2</tspan><tspan dy="5"> collision</tspan></text>
			<line class="bb-guide" :x1="sx(n)" :x2="sx(n)" :y1="T - 4" :y2="H - B" />
			<text class="bb-guide-label" :x="sx(n) + 6" :y="T - 8" text-anchor="end">2<tspan dy="-5" font-size="10">ℓ</tspan><tspan dy="5"> preimage</tspan></text>

			<path class="bb-curve bb-curve-pre" :d="prePath" />
			<path class="bb-curve bb-curve-col" :d="colPath" />

			<path v-for="(r, i) in myRuns.slice(-60)" :key="i" class="bb-sim" :d="`M${sx(Math.log2(r.k))} ${H - B - 1} l-3.5 -7 h7 z`" />

			<line class="bb-cursor" :x1="sx(xc)" :x2="sx(xc)" :y1="T" :y2="H - B" />
			<circle class="bb-dot bb-dot-col" :cx="sx(xc)" :cy="sy(pc)" :r="5" />
			<rect class="bb-dot bb-dot-pre" :x="sx(xc) - 4.5" :y="sy(pp) - 4.5" :width="9" :height="9" />

			<text class="bb-name bb-name-col" :x="sx(log2ForProbability(n, 0.5)) - 8" :y="sy(0.5) + 4" text-anchor="end">collision</text>
			<text class="bb-name bb-name-pre" :x="sx(n + Math.log2(Math.LN2)) - 8" :y="sy(0.5) + 4" text-anchor="end">guessing a preimage</text>

			<rect class="bb-hit" :x="L" :y="T" :width="W - L - R" :height="H - T - B" @pointerdown="onDown" @pointermove="onMove" />
		</svg>
		<p class="bb-legend">
			<span><svg width="26" height="10" aria-hidden="true"><line x1="0" x2="26" y1="5" y2="5" class="bb-curve bb-curve-col" /><circle cx="13" cy="5" r="4" class="bb-dot-col" /></svg> any collision among q values</span>
			<span><svg width="26" height="10" aria-hidden="true"><line x1="0" x2="26" y1="5" y2="5" class="bb-curve bb-curve-pre" /><rect x="9" y="1" width="8" height="8" class="bb-dot-pre" /></svg> hitting one fixed target</span>
		</p>

		<p class="bb-read" aria-live="polite">
			For <span v-html="tex(`\\ell = ${n}`)" /> and <span v-html="tex(`q = 2^{${texExp(xc)}} \\approx ${texCount(xc)}`)" /> attempts the chance of some collision is <b>{{ fmtProb(pc) }}</b>, but the chance of hitting one given hash value is {{ fmtProb(pp) }}.
			A 50% collision needs only <span v-html="tex(`q \\approx 2^{${log2ForProbability(n, 0.5).toFixed(1)}}`)" />, while a preimage needs about <span v-html="tex(`2^{${n}}`)" />: <span v-html="tex(`2^{${gap.toFixed(0)}}`)" /> times more.
		</p>

		<div class="bb-sim-box">
			<p class="bb-sub">Try it: draw random {{ n }}-bit values until one repeats</p>
			<template v-if="canSim">
				<div class="bb-presets">
					<button type="button" @click="run(10)">Run 10 times</button>
					<button type="button" :disabled="!myRuns.length" @click="runs = []">Clear</button>
				</div>
				<p class="bb-read" aria-live="polite">
					<template v-if="myRuns.length">
						{{ myRuns.length }} run{{ myRuns.length === 1 ? '' : 's' }}, last: {{ myRuns.slice(-8).map((r) => r.k).join(', ') }} draws. Mean {{ mean.toFixed(0) }}, theory <span v-html="tex('\\sqrt{\\pi N/2}')" /> = {{ expectedFirstRepeat(N).toFixed(0) }}. Each run is a triangle on the axis.
					</template>
					<template v-else>Each run ends at the first repeated value. Theory says about <span v-html="tex('\\sqrt{\\pi N/2}')" /> = {{ expectedFirstRepeat(N).toFixed(0) }} draws on average.</template>
				</p>
			</template>
			<p v-else class="bb-read">Set <span v-html="tex('\\ell')" /> to {{ MAX_SIM_BITS }} or less to run it here: the browser needs about <span v-html="tex('2^{\\ell/2}')" /> draws per run.</p>
		</div>
	</div>
</template>
