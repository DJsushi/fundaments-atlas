<script setup lang="ts">
import { computed, h, onBeforeUnmount, ref, useId, watch } from 'vue';
import katex from 'katex';
import './PowerWheel.css';
import { MODULI, bruteLog, generators, order, orders, phi, powMod, units, walk } from '@core/powerwheel';

const Tex = (props: { tex: string }) => h('span', { class: 'pw-tex', innerHTML: katex.renderToString(props.tex, { throwOnError: false }) });
Tex.props = ['tex'];

const isPrime = (n: number) => units(n).length === n - 1;
const PRIMES = MODULI.filter(isPrime);
const COMPOSITES = MODULI.filter((n) => !isPrime(n)).sort((a, b) => a - b);

/** Smallest generator, or (if the group is not cyclic) the smallest element of maximal order. */
const defaultBase = (n: number) => {
	const o = orders(n);
	const top = Math.max(...o.values());
	return units(n).find((u) => o.get(u) === top)!;
};

const C = 180; // centre of the wheel (viewBox 0 0 360 360)
const R = 140;
const plural = (k: number, w: string) => `${k} ${k === 1 ? w : w === 'try' ? 'tries' : w + 's'}`;

const id = useId();
const markerId = 'pw' + id.replace(/[^a-zA-Z0-9]/g, '');
const idx = (s: string) => `${id}-${s}`;

const n = ref(7);
const b = ref(3);
const t = ref(order(3, 7)); // hops shown; starts complete so the static page shows the whole walk
const playing = ref(false);
const secret = ref(4);
const tries = ref<{ k: number; v: number }[]>([]);
const seq = ref(0);
const kText = ref('');

const us = computed(() => units(n.value));
const m = computed(() => us.value.length);
const ords = computed(() => orders(n.value));
const gens = computed(() => generators(n.value));
const w = computed(() => walk(b.value, n.value));
const o = computed(() => w.value.length);
const cyclic = computed(() => gens.value.length > 0);
const maxOrd = computed(() => Math.max(...ords.value.values()));
const y = computed(() => powMod(b.value, secret.value % o.value, n.value));
const k0 = computed(() => secret.value % o.value);
const found = computed(() => tries.value.some((x) => x.v === y.value));
const byOrder = computed(() => {
	const c = new Map<number, number>();
	for (const v of ords.value.values()) c.set(v, (c.get(v) ?? 0) + 1);
	return [...c].sort((a, c2) => a[0] - c2[0]);
});

const resetDlog = () => { tries.value = []; seq.value = 0; kText.value = ''; };
const choose = (nn: number, bb: number) => {
	n.value = nn; b.value = bb; t.value = order(bb, nn); playing.value = false; resetDlog();
};

let timer: ReturnType<typeof setInterval> | undefined;
const stop = () => { if (timer !== undefined) clearInterval(timer); timer = undefined; };
watch(playing, (p) => {
	stop();
	if (p) timer = setInterval(() => { t.value++; }, 650);
});
watch([playing, t, o], () => { if (playing.value && t.value >= o.value) playing.value = false; });
onBeforeUnmount(stop);

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const play = () => {
	if (playing.value) { playing.value = false; return; }
	if (reduced()) { t.value = o.value; return; }
	t.value = t.value >= o.value ? 0 : t.value;
	playing.value = true;
};
const step = () => { playing.value = false; t.value = t.value >= o.value ? 0 : t.value + 1; };

const tryK = (k: number) => {
	if (tries.value.length < 200) tries.value = [...tries.value, { k, v: powMod(b.value, k % o.value, n.value) }];
};
const newTarget = () => { secret.value = o.value > 1 ? 1 + Math.floor(Math.random() * (o.value - 1)) : 0; resetDlog(); };
const guessK = computed(() => (/^\d{1,6}$/.test(kText.value.trim()) ? Number(kText.value.trim()) : null));
const last = computed(() => tries.value[tries.value.length - 1]);
const guess = computed(() => (last.value ? last.value.v : null));
const tryGuess = () => { if (guessK.value !== null) tryK(guessK.value); };
const tryNext = () => { tryK(seq.value); seq.value++; };

const modTex = computed(() => `\\mathbb Z_{${n.value}}^\\times`);
const shown = computed(() => w.value.slice(0, Math.min(t.value, o.value - 1) + 1));
const hopsDone = computed(() => t.value >= o.value);
const lastRows = computed(() => {
	const a = tries.value.slice(-6);
	return a.map((x, i) => ({ ...x, no: tries.value.length - a.length + i + 1 }));
});

// ---- wheel geometry ----
const genSet = computed(() => new Set(gens.value));
const nodeR = computed(() => (m.value <= 10 ? 17 : m.value <= 20 ? 14 : 12));
const at = (v: number) => {
	const th = (2 * Math.PI * us.value.indexOf(v)) / m.value;
	return [C + R * Math.sin(th), C - R * Math.cos(th)] as const;
};
const visited = computed(() => new Set(w.value.slice(0, Math.min(t.value, o.value - 1) + 1)));
const current = computed(() => w.value[t.value % o.value]);

const hops = computed(() => Array.from({ length: t.value }, (_, i) => {
	const [px, py] = at(w.value[i]);
	const [qx, qy] = at(w.value[(i + 1) % o.value]);
	const dx = qx - px, dy = qy - py;
	const d = Math.hypot(dx, dy);
	const last = i === t.value - 1;
	if (d < 1) {
		// b = 1: the walk stays at 1, drawn as a small loop outside the wheel
		const ux = (px - C) / R, uy = (py - C) / R;
		return { i, loop: { cx: px + ux * (nodeR.value + 7), cy: py + uy * (nodeR.value + 7) }, d: '', last: true };
	}
	const cx = (px + qx) / 2 - (dy / d) * 0.22 * d, cy = (py + qy) / 2 + (dx / d) * 0.22 * d;
	const unit = (ax: number, ay: number) => { const l = Math.hypot(ax, ay); return [ax / l, ay / l] as const; };
	const [sx, sy] = unit(cx - px, cy - py);
	const [ex, ey] = unit(cx - qx, cy - qy);
	const nr = nodeR.value;
	return { i, loop: null, last, d: `M${px + sx * nr},${py + sy * nr} Q${cx},${cy} ${qx + ex * (nr + 1)},${qy + ey * (nr + 1)}` };
}));

const nodes = computed(() => us.value.map((u) => {
	const [x, yy] = at(u);
	const nr = nodeR.value;
	const lx = C + (x - C) * ((R + nr + 10) / R), ly = C + (yy - C) * ((R + nr + 10) / R);
	return {
		u, x, yy, lx, ly,
		tags: [u === b.value ? 'b' : '', u === y.value ? 'y' : ''].filter(Boolean).join(', '),
		cls: `pw-node${visited.value.has(u) ? ' is-visited' : ''}${u === current.value ? ' is-current' : ''}${u === b.value ? ' is-base' : ''}`,
		title: `${u}: order ${order(u, n.value)}${genSet.value.has(u) ? ', generator' : ''}. Click to use as b.`,
	};
}));

const cells = computed(() => us.value.map((u) => {
	const ou = ords.value.get(u)!;
	const g = ou === m.value;
	const inSub = w.value.includes(u);
	return {
		u, ou, g,
		label: `${u}, order ${ou}${g ? ', generator' : ''}${inSub ? ', in the subgroup of the base' : ''}${u === b.value ? ', current base' : ''}`,
		cls: `pw-cell${inSub ? ' is-in' : ''}${u === b.value ? ' is-base' : ''}`,
		lvl: 6 + 30 * (ou / maxOrd.value),
	};
}));
</script>

<template>
	<div class="pw not-content vp-raw">
		<p class="pw-title">Powers on a wheel: orders, generators and <Tex tex="\langle b \rangle" /></p>

		<div class="pw-controls">
			<label class="pw-field" :for="idx('n')"><span>Group</span>
				<select :id="idx('n')" @change="(e) => { const nn = Number((e.target as HTMLSelectElement).value); choose(nn, defaultBase(nn)); }">
					<optgroup label="Prime p (always cyclic)"><option v-for="p in PRIMES" :key="p" :value="p" :selected="p === n">{{ `p = ${p}` }}</option></optgroup>
					<optgroup label="Composite N"><option v-for="c in COMPOSITES" :key="c" :value="c" :selected="c === n">{{ `N = ${c}` }}</option></optgroup>
				</select>
			</label>
			<label class="pw-field" :for="idx('b')"><span>Base b</span>
				<select :id="idx('b')" @change="(e) => choose(n, Number((e.target as HTMLSelectElement).value))">
					<option v-for="u in us" :key="u" :value="u" :selected="u === b">{{ `${u}  (order ${ords.get(u)})` }}</option>
				</select>
			</label>
			<div class="pw-btns">
				<button type="button" @click="step">{{ hopsDone ? 'Restart' : 'Step' }}</button>
				<button type="button" :aria-pressed="playing" @click="play">{{ playing ? 'Pause' : 'Play' }}</button>
				<button type="button" :disabled="hopsDone" @click="playing = false; t = o">Show all</button>
			</div>
		</div>

		<div class="pw-body">
			<svg class="pw-svg" viewBox="0 0 360 360" role="img"
				:aria-label="`Wheel with the ${m} elements of the group; ${t} of ${o} hops of the powers of ${b} drawn`">
				<defs>
					<marker :id="markerId" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto">
						<path d="M0,0.5 L8,4 L0,7.5 z" class="pw-head" />
					</marker>
				</defs>
				<circle :cx="C" :cy="C" :r="R" class="pw-track" />
				<template v-for="hp in hops" :key="hp.i">
					<circle v-if="hp.loop" class="pw-arrow is-last" :cx="hp.loop.cx" :cy="hp.loop.cy" :r="8" />
					<path v-else :class="`pw-arrow${hp.last ? ' is-last' : ''}`" :marker-end="`url(#${markerId})`" :d="hp.d" />
				</template>
				<g v-for="nd in nodes" :key="nd.u" :class="nd.cls" @click="choose(n, nd.u)">
					<title>{{ nd.title }}</title>
					<circle v-if="genSet.has(nd.u)" class="pw-gen" :cx="nd.x" :cy="nd.yy" :r="nodeR + 3.5" />
					<circle v-if="nd.u === guess" class="pw-guess" :cx="nd.x" :cy="nd.yy" :r="nodeR + 3.5" />
					<rect v-if="nd.u === y" class="pw-target" :x="nd.x - nodeR - 2" :y="nd.yy - nodeR - 2" :width="2 * nodeR + 4" :height="2 * nodeR + 4" :rx="4" />
					<circle class="pw-dot" :cx="nd.x" :cy="nd.yy" :r="nodeR" />
					<text class="pw-num" :x="nd.x" :y="nd.yy" :font-size="nodeR > 13 ? 13 : 11.5">{{ nd.u }}</text>
					<text v-if="nd.tags" class="pw-tag" :x="nd.lx" :y="nd.ly">{{ nd.tags }}</text>
				</g>
				<text class="pw-centre" :x="C" :y="C - 4">{{ `${o} of ${m}` }}</text>
				<text class="pw-centre pw-centre-sub" :x="C" :y="C + 14">elements in ⟨b⟩</text>
			</svg>

			<div class="pw-side">
				<div class="pw-read" aria-live="polite">
					<p>
						<Tex :tex="`\\mathrm{ord}(${b}) = ${o}`" /> in <Tex :tex="modTex" />, so <Tex :tex="`${b}^{${o}} = 1`" /> and the walk <Tex :tex="`1 \\to ${b} \\to \\dots`" /> closes after {{ plural(o, 'hop') }}.
					</p>
					<p>
						Lagrange: <Tex :tex="`${o} \\mid ${m}`" /> because <Tex :tex="`${m} = ${m / o} \\cdot ${o}`" />. <template v-if="o === m">The powers cover all of <Tex tex="G" />, so <Tex :tex="`${b}`" /> <strong>is a generator</strong>.</template><template v-else><Tex :tex="`\\langle ${b} \\rangle`" /> holds {{ o }} of the {{ m }} elements, so <Tex :tex="`${b}`" /> <strong>is not a generator</strong>.</template>
					</p>
					<p class="pw-now">
						<template v-if="t === 0">Press Step or Play to follow the powers of <Tex :tex="`${b}`" /> from <Tex tex="1" />.</template>
						<template v-else-if="!hopsDone">Hop {{ t }} of {{ o }}: now at <Tex :tex="`${b}^{${t}} = ${w[t]}`" />.</template>
						<template v-else>Back at <Tex tex="1" /> after {{ plural(o, 'hop') }}: the visited set is <Tex :tex="`\\langle ${b} \\rangle`" />.</template>
					</p>
				</div>

				<p class="pw-label"><Tex :tex="`\\langle ${b} \\rangle`" /> so far, in walk order</p>
				<ol class="pw-walk" aria-label="Powers visited so far">
					<li v-for="(v, i) in shown" :key="i" :class="i === shown.length - 1 && !hopsDone ? 'is-now' : ''">
						<span class="pw-pow">{{ b }}<sup>{{ i }}</sup></span>
						<span class="pw-val">{{ v }}</span>
					</li>
				</ol>
			</div>
		</div>

		<div class="pw-sec">
			<p class="pw-label">All elements of <Tex :tex="modTex" />, shaded and numbered by order. Click one to make it the base.</p>
			<ul class="pw-grid">
				<li v-for="c in cells" :key="c.u">
					<button type="button" :aria-pressed="c.u === b" :aria-label="c.label" :class="c.cls" :style="{ '--pw-lvl': c.lvl }" @click="choose(n, c.u)">
						<span class="pw-cv">{{ c.u }}<span v-if="c.g" class="pw-star" aria-hidden="true"> ★</span></span>
						<span class="pw-co">ord {{ c.ou }}</span>
					</button>
				</li>
			</ul>
			<p class="pw-legend">
				Stronger shading means higher order. ★ marks a generator. A solid frame means the element lies in <Tex :tex="`\\langle ${b} \\rangle`" />. The thick frame is <Tex tex="b" />.
			</p>
			<p class="pw-text">
				Elements by order: <span v-for="([d, c], i) in byOrder" :key="d"><template v-if="i > 0">, </template><span class="pw-nb">order {{ d }}: {{ c }}</span></span>.
			</p>
			<p class="pw-text">
				<template v-if="cyclic"><Tex :tex="modTex" /> is cyclic: it has {{ plural(gens.length, 'generator') }} ({{ gens.join(', ') }}), and <Tex :tex="`\\varphi(${m}) = ${phi(m)}`" />{{ gens.length === phi(m) ? ', the same number' : '' }}.</template>
				<template v-else>No element has order <Tex :tex="`|G| = ${m}`" />; the largest order is {{ maxOrd }}. So <Tex :tex="modTex" /> is <strong>not cyclic</strong> and has no generator.</template>
			</p>
		</div>

		<div class="pw-sec">
			<p class="pw-label">Discrete logarithm by brute force</p>
			<p class="pw-text">
				Hidden target: <Tex :tex="`y = ${b}^k = ${y}`" /><template v-if="found">, with <Tex :tex="`k = ${k0}`" /></template><template v-else>, <Tex tex="k" /> not yet known</template>. Find <Tex tex="k" /> by trying exponents. The target is marked <strong>y</strong> on the wheel and your latest guess has a dashed ring.
			</p>
			<div class="pw-controls">
				<label class="pw-field" :for="idx('k')"><span>Your guess for k</span>
					<input :id="idx('k')" v-model="kText" type="text" inputmode="numeric" autocomplete="off" :spellcheck="false"
						@keydown.enter="tryGuess" />
				</label>
				<div class="pw-btns">
					<button type="button" :disabled="guessK === null" @click="tryGuess">Try this k</button>
					<button type="button" :disabled="found" @click="tryNext">Try next k ({{ seq }})</button>
					<button type="button" @click="newTarget">New target</button>
				</div>
			</div>
			<table v-if="tries.length > 0" class="pw-tries">
				<caption class="pw-sr">Exponents tried, last six</caption>
				<thead><tr><th scope="col">try</th><th scope="col">k</th><th scope="col">b<sup>k</sup></th><th scope="col">equals y?</th></tr></thead>
				<tbody>
					<tr v-for="x in lastRows" :key="x.no" :class="x.v === y ? 'is-hit' : ''">
						<td>{{ x.no }}</td><td>{{ x.k }}</td><td>{{ x.v }}</td><td>{{ x.v === y ? '✓ yes' : '✗ no' }}</td>
					</tr>
				</tbody>
			</table>
			<p class="pw-text" aria-live="polite">
				<template v-if="found">Found <Tex :tex="`${b}^{${k0}} = ${y}`" /> after {{ plural(tries.length, 'try') }}. Brute force needs up to {{ o }} tries here (about {{ Math.ceil(o / 2) }} on average). Reading the exponents in order, k = {{ k0 }} costs exactly {{ bruteLog(b, y, n)?.steps ?? 0 }} tries. In a group with 2<sup>256</sup> elements the same search never ends.</template>
				<template v-else-if="tries.length === 0">No tries yet. The exponent is somewhere in <Tex :tex="`0, \\dots, ${o - 1}`" />, so at most {{ plural(o, 'try') }} are needed here.</template>
				<template v-else>{{ plural(tries.length, 'try') }} so far, none matches <Tex :tex="`y = ${y}`" />.</template>
			</p>
		</div>
	</div>
</template>
