<script setup lang="ts">
import { computed, ref, shallowRef, triggerRef, useId } from 'vue';
import katex from 'katex';
import './AdvantageLab.css';
import {
	ADVS_FOR, ADV_LABEL, CAP, ELLS, GEN_IDS, GEN_LABEL, GEN_TEX, WON, WORLD_FAKE,
	advantageTex, makeGame, newStore, play, samplePoints, type AdvId, type GenId, type Store,
} from '@core/prg-game';

const tex = (s: string) => katex.renderToString(s, { throwOnError: false });

const f4 = (x: number) => (x >= 0 ? '+' : '−') + Math.abs(x).toFixed(4);
const pct = (a: number, b: number) => (b ? ((100 * a) / b).toFixed(1) + '%' : '–');
const bin = (r: number, len: number) => r.toString(2).padStart(len, '0').replace(/(.{4})(?=.)/g, '$1 ');
const STRIP = 48;

const W = 560, H = 210, ML = 30, MR = 8, MT = 10, MB = 26;

const gen = ref<GenId>('copy');
const adv = ref<AdvId>('halves');
const ell = ref<number>(8);
const store = shallowRef<Store | null>(null);
const id = useId();

const advOk = computed(() => (ADVS_FOR[gen.value].includes(adv.value) ? adv.value : ADVS_FOR[gen.value][0]));
const game = computed(() => makeGame(gen.value, advOk.value, ell.value));
const n = computed(() => store.value?.n ?? 0);

const reset = () => { store.value = null; };
const run = (k: number) => {
	if (!store.value) store.value = newStore((Math.random() * 2 ** 32) >>> 0);
	play(game.value, store.value, k);
	triggerRef(store);
};
const pickGen = (e: Event) => {
	const g = (e.target as HTMLSelectElement).value as GenId;
	gen.value = g;
	adv.value = ADVS_FOR[g][0];
	reset();
};
const pickAdv = (e: Event) => { adv.value = (e.target as HTMLSelectElement).value as AdvId; reset(); };
const pickEll = (l: number) => { ell.value = l; reset(); };

// strip of the last runs
const dots = computed(() => {
	const st = store.value;
	if (!st) return [];
	const from = Math.max(0, st.n - STRIP);
	return Array.from({ length: st.n - from }, (_, j) => {
		const i = from + j;
		const o = st.out[i];
		return { i, cx: 8 + j * 9.4, cy: o & WORLD_FAKE ? 12 : 34, fake: !!(o & WORLD_FAKE), won: !!(o & WON) };
	});
});

// running win rate chart
const xmax = computed(() => Math.max(10, 10 ** Math.ceil(Math.log10(Math.max(n.value, 1)))));
const X = (i: number) => ML + (Math.log10(i) / Math.log10(xmax.value)) * (W - ML - MR);
const Y = (p: number) => MT + (1 - p) * (H - MT - MB);
const hw = (i: number) => Math.min(0.5, 0.98 / Math.sqrt(i)); // 1.96 * 0.5 / sqrt(i)
const bandPath = computed(() => {
	const band = Array.from({ length: 60 }, (_, k) => 10 ** ((k / 59) * Math.log10(xmax.value)));
	return 'M' + band.map((i) => `${X(i).toFixed(1)} ${Y(0.5 + hw(i)).toFixed(1)}`).join('L') +
		'L' + [...band].reverse().map((i) => `${X(i).toFixed(1)} ${Y(0.5 - hw(i)).toFixed(1)}`).join('L') + 'Z';
});
const linePath = computed(() => {
	const st = store.value;
	if (!st || !st.n) return '';
	return 'M' + samplePoints(st.n).map((i) => `${X(i).toFixed(1)} ${Y(st.cum[i - 1] / i).toFixed(1)}`).join('L');
});
const endPt = computed(() => {
	const st = store.value;
	return st && st.n ? { cx: X(st.n), cy: Y(st.cum[st.n - 1] / st.n) } : null;
});
const ticks = computed(() => {
	const t: number[] = [];
	for (let v = 1; v <= xmax.value; v *= 10) t.push(v);
	return t;
});

// per-world tallies
const tally = computed(() => {
	let fakeN = 0, fakeW = 0, randN = 0, randW = 0;
	const st = store.value;
	if (st) for (let i = 0; i < st.n; i++) {
		const o = st.out[i];
		if (o & WORLD_FAKE) { fakeN++; if (o & WON) fakeW++; } else { randN++; if (o & WON) randW++; }
	}
	return { fakeN, fakeW, randN, randW };
});
const wins = computed(() => (store.value && n.value ? store.value.cum[n.value - 1] : 0));
const empAdv = computed(() => (n.value ? wins.value / n.value : 0.5) - 0.5);
const exactTex = computed(() => advantageTex(game.value));
const full = computed(() => n.value >= CAP);
const lastO = computed(() => (store.value && n.value ? store.value.out[n.value - 1] : 0));
const lastR = computed(() => store.value?.lastR ?? 0);
const tooFew = computed(() => Math.abs(empAdv.value) < 1.96 * 0.5 / Math.sqrt(n.value) && Math.abs(game.value.advantage) > 0.02);
</script>

<template>
	<div class="al not-content vp-raw">
		<p class="al-title">Advantage lab: play the PRG game many times</p>

		<div class="al-controls">
			<div class="al-field">
				<label :for="`${id}-g`">Generator G</label>
				<select :id="`${id}-g`" @change="pickGen">
					<option v-for="g in GEN_IDS" :key="g" :value="g" :selected="g === gen">{{ GEN_LABEL[g] }}</option>
				</select>
			</div>
			<div class="al-field">
				<label :for="`${id}-a`">Adversary A</label>
				<select :id="`${id}-a`" @change="pickAdv">
					<option v-for="a in ADVS_FOR[gen]" :key="a" :value="a" :selected="a === adv">{{ ADV_LABEL[a] }}</option>
				</select>
			</div>
			<fieldset class="al-field al-ell">
				<legend>Seed length ℓ</legend>
				<span class="al-seg">
					<button v-for="l in ELLS" :key="l" type="button" class="al-btn" :aria-pressed="l === ell" @click="pickEll(l)">{{ l }} bits</button>
				</span>
			</fieldset>
		</div>

		<p class="al-def"><span class="al-tex" v-html="tex(GEN_TEX[gen])" /> <span class="al-dim">with ℓ = {{ ell }}, so r has L = {{ game.L }} bits.</span></p>

		<div class="al-run">
			<button v-for="k in [1, 100, 10000]" :key="k" type="button" class="al-btn al-go" :disabled="full" @click="run(k)">Run {{ k === 10000 ? '10 000' : k }}</button>
			<button type="button" class="al-btn" :disabled="!n" @click="reset">Reset</button>
		</div>

		<svg class="al-strip" viewBox="0 0 460 46" role="img" :aria-label="`The last ${Math.min(n, STRIP)} runs. Top lane: fake world. Bottom lane: random world. Filled marks are correct answers, crossed marks are wrong ones.`">
			<line x1="0" x2="460" y1="23" y2="23" class="al-lane" />
			<g v-for="d in dots" :key="d.i" :class="d.won ? 'al-won' : 'al-lost'" :transform="`translate(${d.cx} ${d.cy})`">
				<circle v-if="d.fake" r="3.6" />
				<rect v-else x="-3.4" y="-3.4" width="6.8" height="6.8" transform="rotate(45)" />
				<path v-if="!d.won" d="M-1.8 -1.8L1.8 1.8M1.8 -1.8L-1.8 1.8" class="al-x" />
			</g>
		</svg>
		<p class="al-legend" aria-hidden="true">
			<span><svg viewBox="-5 -5 10 10" class="al-ic al-won"><circle r="3.6" /></svg> fake world (top lane)</span>
			<span><svg viewBox="-5 -5 10 10" class="al-ic al-won"><rect x="-3.4" y="-3.4" width="6.8" height="6.8" transform="rotate(45)" /></svg> random world (bottom lane)</span>
			<span><svg viewBox="-5 -5 10 10" class="al-ic al-won"><circle r="3.6" /></svg> filled: A was right</span>
			<span><svg viewBox="-5 -5 10 10" class="al-ic al-lost"><circle r="3.6" /><path d="M-1.8 -1.8L1.8 1.8M1.8 -1.8L-1.8 1.8" class="al-x" /></svg> crossed: A was wrong</span>
		</p>

		<svg class="al-chart" :viewBox="`0 0 ${W} ${H}`" role="img" aria-label="Running win rate against the number of runs, on a log axis, with the 95% noise band around 1/2 and the exact win probability.">
			<path :d="bandPath" class="al-band" />
			<g v-for="p in [0, 0.5, 1]" :key="p">
				<line :x1="ML" :x2="W - MR" :y1="Y(p)" :y2="Y(p)" :class="p === 0.5 ? 'al-half' : 'al-grid'" />
				<text :x="ML - 4" :y="Y(p) + 3.5" class="al-tick" text-anchor="end">{{ p === 0.5 ? '½' : p }}</text>
			</g>
			<g v-for="t in ticks" :key="t">
				<line :x1="X(t)" :x2="X(t)" :y1="H - MB" :y2="H - MB + 3" class="al-grid" />
				<text :x="X(t)" :y="H - MB + 14" class="al-tick" text-anchor="middle">{{ t >= 1000 ? t / 1000 + 'k' : t }}</text>
			</g>
			<text :x="W - MR" :y="H - 2" class="al-tick" text-anchor="end">number of runs (log scale)</text>
			<line :x1="ML" :x2="W - MR" :y1="Y(game.win)" :y2="Y(game.win)" class="al-exact" />
			<text :x="W - MR" :y="Y(game.win) + (game.win > 0.75 ? 12 : -4)" class="al-tick al-exact-label" text-anchor="end">exact {{ game.win.toFixed(3) }}</text>
			<path v-if="n > 0" :d="linePath" class="al-line" />
			<circle v-if="endPt" :cx="endPt.cx" :cy="endPt.cy" r="3.2" class="al-end" />
		</svg>
		<p class="al-legend" aria-hidden="true">
			<span><i class="al-key al-key-line" /> running win rate</span>
			<span><i class="al-key al-key-exact" /> exact Pr[win]</span>
			<span><i class="al-key al-key-band" /> where a pure guesser lands 95% of the time</span>
		</p>

		<p class="al-say" aria-live="polite">
			<template v-if="n === 0">Nothing played yet. The exact answer is already known: this adversary wins with probability {{ game.win.toFixed(4) }}, advantage {{ f4(game.advantage) }}.</template>
			<template v-else>After {{ n.toLocaleString('en') }} run{{ n === 1 ? '' : 's' }} A won {{ wins.toLocaleString('en') }} ({{ pct(wins, n) }}), an empirical advantage of {{ f4(empAdv) }} against the exact {{ f4(game.advantage) }}. Noise at this many runs is about ±{{ (0.5 / Math.sqrt(n)).toFixed(4) }}.{{ ' ' }}{{ tooFew ? 'Too few runs to tell it from guessing.' : '' }}</template>
		</p>

		<table class="al-table">
			<caption class="al-sr">Results by world</caption>
			<thead><tr><th scope="col">world</th><th scope="col">A right</th><th scope="col">rate</th><th scope="col">exact</th></tr></thead>
			<tbody>
				<tr><th scope="row">fake (r = G(s))</th><td>{{ tally.fakeW }} / {{ tally.fakeN }}</td><td>{{ pct(tally.fakeW, tally.fakeN) }}</td><td>{{ (100 * game.pFake).toFixed(1) }}%</td></tr>
				<tr><th scope="row">random (r uniform)</th><td>{{ tally.randW }} / {{ tally.randN }}</td><td>{{ pct(tally.randW, tally.randN) }}</td><td>{{ (100 * (1 - game.pRand)).toFixed(game.pRand < 0.001 || 1 - game.pRand > 0.999 ? 3 : 1) }}%</td></tr>
			</tbody>
		</table>

		<p class="al-adv">
			<span>Definition used on the page: Adv<sub>PRG</sub> = Pr[A wins] − ½.</span>{{ ' ' }}
			<span>Exact for this pair: <template v-if="exactTex"><span class="al-tex" v-html="tex(`\\mathrm{Adv} = ${exactTex}`)" /> = </template>{{ f4(game.advantage) }}.</span>
		</p>
		<p v-if="n > 0" class="al-dim">
			Last run: <strong>{{ lastO & WORLD_FAKE ? 'fake' : 'random' }} world</strong>, A saw <code>{{ bin(lastR, game.L) }}</code> and was <strong>{{ lastO & WON ? 'right' : 'wrong' }}</strong>.
			{{ game.adv === 'brute' ? ` (This adversary tried all ${(2 ** ell).toLocaleString('en')} seeds: fine for ℓ = ${ell}, hopeless for ℓ = 128.)` : '' }}
		</p>
		<p v-if="full" class="al-dim">Run limit of {{ CAP.toLocaleString('en') }} reached. Reset to start again.</p>
	</div>
</template>
