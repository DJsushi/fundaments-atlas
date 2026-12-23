<script setup lang="ts">
import { computed, ref } from 'vue';
import katex from 'katex';
import { getGame } from '@core/games';
import './GameStepper.css';

const props = defineProps<{ game: string }>();

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Text with TeX between $…$ to HTML. */
const rich = (text: string): string =>
	text
		.split('$')
		.map((part, i) => (i % 2 ? katex.renderToString(part, { throwOnError: false }) : escape(part)))
		.join('');

interface Row {
	step: number;
	kind: 'do' | 'send' | 'span';
	col: number;
	from?: number;
	to?: number;
	text: string;
}

const game = computed(() => getGame(props.game));
const current = ref(0);

const rows = computed<Row[]>(() => {
	const g = game.value;
	if (!g) return [];
	const col = (id: string) => g.parties.findIndex((p) => p.id === id);
	const out: Row[] = [];
	g.steps.forEach((s, step) => {
		if (s.span !== undefined) {
			out.push({ step, kind: 'span', col: 0, text: s.span });
			return;
		}
		const c = col(s.actor!);
		if (s.do) out.push({ step, kind: 'do', col: c, text: s.do });
		if (s.send) out.push({ step, kind: 'send', col: c, from: c, to: col(s.send.to), text: s.send.msg });
	});
	return out;
});

const n = computed(() => game.value?.parties.length ?? 0);
const last = computed(() => game.value?.steps.length ?? 0); // current === last means the outcome is shown
const done = computed(() => current.value >= last.value);

// Boxes for nested parties: one frame per outer party, spanning it and everything inside it.
const boxes = computed(() => {
	const g = game.value;
	if (!g) return [];
	return g.parties
		.map((p, i) => {
			const inner = g.parties.map((q, j) => (q.inside === p.id ? j : -1)).filter((j) => j >= 0);
			if (inner.length === 0) return null;
			const cols = [i, ...inner];
			return { name: p.name, lo: Math.min(...cols), hi: Math.max(...cols), outer: i };
		})
		.filter((b) => b !== null);
});

const state = (step: number) => (step > current.value ? 'future' : step === current.value ? 'current' : 'past');
const hidden = (step: number) => (step > current.value ? 'true' : undefined);
const sendBounds = (r: Row) => {
	const lo = Math.min(r.from!, r.to!);
	const hi = Math.max(r.from!, r.to!);
	return { lo, hi, dir: r.to! > r.from! ? 'right' : 'left' };
};
</script>

<template>
	<p v-if="!game" class="gs-error">Unknown game "{{ props.game }}".</p>
	<figure v-else class="gs not-content vp-raw" :aria-label="game.title.replace(/\$/g, '')">
		<figcaption class="gs-title" v-html="rich(game.title)" />
		<div class="gs-board" :style="{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }">
			<div
				v-for="b in boxes"
				:key="b.outer"
				class="gs-box"
				aria-hidden="true"
				:style="{ gridColumn: `${b.lo + 1} / ${b.hi + 2}`, gridRow: `1 / ${rows.length + 2}` }"
			/>
			<div
				v-for="(p, i) in game.parties"
				:key="p.id"
				:class="`gs-party${p.inside ? ' gs-inner' : ''}`"
				:style="{ gridColumn: i + 1, gridRow: 1 }"
			>{{ p.name }}</div>
			<template v-for="(r, k) in rows" :key="k">
				<div
					v-if="r.kind === 'span'"
					:class="`gs-span gs-${state(r.step)}`"
					:style="{ gridColumn: `1 / ${n + 1}`, gridRow: k + 2 }"
					:aria-hidden="hidden(r.step)"
				>
					<span v-html="rich(r.text)" />
				</div>
				<div
					v-else-if="r.kind === 'do'"
					:class="`gs-do gs-${state(r.step)}`"
					:style="{ gridColumn: r.col + 1, gridRow: k + 2 }"
					:aria-hidden="hidden(r.step)"
				>
					<span v-html="rich(r.text)" />
				</div>
				<div
					v-else
					:class="`gs-send gs-${sendBounds(r).dir} gs-${state(r.step)}`"
					:style="{
						gridColumn: `${sendBounds(r).lo + 1} / ${sendBounds(r).hi + 2}`,
						gridRow: k + 2,
						'--span': sendBounds(r).hi - sendBounds(r).lo + 1,
					}"
					:aria-hidden="hidden(r.step)"
				>
					<span class="gs-msg" v-html="rich(r.text)" />
					<span class="gs-line" aria-hidden="true" />
					<span class="gs-sr">{{ game.parties[r.from!].name }} sends to {{ game.parties[r.to!].name }}</span>
				</div>
			</template>
		</div>

		<div class="gs-explain" aria-live="polite">
			<template v-if="done">
				<p class="gs-outcome" v-html="rich(game.outcome)" />
				<ol v-if="game.analysis" class="gs-analysis">
					<li v-for="(line, i) in game.analysis" :key="i" v-html="rich(line)" />
				</ol>
			</template>
			<p v-else v-html="rich(game.steps[current].note)" />
		</div>

		<div class="gs-controls">
			<button type="button" :disabled="current === 0" @click="current = Math.max(0, current - 1)">Back</button>
			<button type="button" class="gs-primary" :disabled="done" @click="current = Math.min(last, current + 1)">
				{{ current === last - 1 ? 'Show outcome' : 'Next step' }}
			</button>
			<button type="button" @click="current = done ? 0 : last">{{ done ? 'Start over' : 'Show all' }}</button>
			<span class="gs-count">{{ done ? 'Outcome' : `Step ${current + 1} of ${last}` }}</span>
		</div>
	</figure>
</template>
