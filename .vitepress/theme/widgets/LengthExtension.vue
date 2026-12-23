<script setup lang="ts">
import { computed, defineComponent, h, ref, useId, type PropType } from 'vue';
import katex from 'katex';
import './LengthExtension.css';
import { BLOCK, concat, extend, mdTrace, type Trace } from '@core/lengthext';

const tex = (s: string) => katex.renderToString(s, { throwOnError: false });

type Kind = 'secret' | 'pub' | 'pad' | 'ext';
type Mode = 'plain' | 'mac';
const enc = new TextEncoder();
const hex2 = (b: number) => b.toString(16).padStart(2, '0');
const hex8 = (s: number) => s.toString(16).padStart(8, '0');
const KIND_NAME: Record<Kind, string> = { secret: 'secret', pub: 'public message', pad: 'padding', ext: "appended m′" };
const DEFAULTS: Record<Mode, [string, string, string]> = { plain: ['hunter2!', '', '-ok'], mac: ['s3cr3t', 'amount=100', '&amount=9999'] };

const Chain = defineComponent({
	props: {
		trace: { type: Object as PropType<Trace>, required: true },
		kinds: { type: Array as PropType<Kind[]>, required: true },
		/** blocks before this index are "hidden" (their states are masked unless revealed) */
		hiddenBlocks: { type: Number, required: true },
		reveal: { type: Boolean, required: true },
		/** state index that holds the tag the attacker knows, if inside this chain */
		tagAt: { type: Number, default: undefined },
		startLabel: { type: String, required: true },
	},
	setup(p) {
		return () => {
			const { trace, kinds, hiddenBlocks, reveal, tagAt, startLabel } = p;
			const maskState = (i: number) => !reveal && i > 0 && i <= hiddenBlocks && i !== tagAt;
			return h('ol', { class: 'le-chain' }, [
				h('li', { class: 'le-row le-start' }, [
					h('span', { class: 'le-lab' }, startLabel),
					h('span', { class: 'le-state is-known' }, hex8(trace.states[0])),
				]),
				...trace.blocks.map((b, i) => {
					const masked = maskState(i + 1);
					const isTag = tagAt === i + 1;
					return h('li', { key: i, class: `le-row${i < hiddenBlocks ? ' is-head' : ''}` }, [
						h('span', { class: 'le-lab' }, `B${i + 1}`),
						h('span', { class: 'le-cells' }, Array.from(b, (v, j) => {
							const k = kinds[i * BLOCK + j];
							const hidden = k === 'secret' && !reveal;
							return h('span', { key: j, class: `le-cell le-${k}`, title: KIND_NAME[k] }, hidden ? '••' : hex2(v));
						})),
						h('span', { class: 'le-f', 'aria-hidden': 'true' }, 'f →'),
						h('span', { class: `le-state${masked ? ' is-masked' : ' is-known'}${isTag ? ' is-tag' : ''}` }, [
							h('span', { class: 'le-hex' }, masked ? '••••••••' : hex8(trace.states[i + 1])),
							isTag ? h('span', { class: 'le-flag' }, '◆ tag h(m), public') : null,
						]),
					]);
				}),
			]);
		};
	},
});

const Cells = defineComponent({
	props: { bytes: { type: Object as PropType<Uint8Array>, required: true }, kind: { type: String as PropType<Kind>, required: true } },
	setup(p) {
		return () => h('span', { class: 'le-cells' }, Array.from(p.bytes, (v, i) =>
			h('span', { key: i, class: `le-cell le-${p.kind}`, title: KIND_NAME[p.kind] }, hex2(v))));
	},
});

const id = useId();
const mode = ref<Mode>('plain');
const secret = ref(DEFAULTS.plain[0]);
const pub = ref(DEFAULTS.plain[1]);
const ext = ref(DEFAULTS.plain[2]);
const reveal = ref(false);

const sec = computed(() => enc.encode(secret.value));
const pb = computed(() => (mode.value === 'mac' ? enc.encode(pub.value) : new Uint8Array(0)));
const e = computed(() => enc.encode(ext.value));
const X = computed(() => concat(sec.value, pb.value));
const server = computed(() => mdTrace(X.value)); // what the honest server hashed
const tag = computed(() => server.value.hash);
const atk = computed(() => extend(tag.value, X.value.length, e.value)); // the attacker never touches `sec`
const full = computed(() => concat(X.value, atk.value.pad, e.value));
const real = computed(() => mdTrace(full.value));
const head = computed(() => (X.value.length + atk.value.pad.length) / BLOCK);
const ok = computed(() => atk.value.tag === real.value.hash);

const kindsReal = computed<Kind[]>(() => [
	...Array<Kind>(sec.value.length).fill('secret'), ...Array<Kind>(pb.value.length).fill('pub'),
	...Array<Kind>(atk.value.pad.length).fill('pad'), ...Array<Kind>(e.value.length).fill('ext'),
	...Array<Kind>(real.value.padded.length - full.value.length).fill('pad'),
]);
const kindsAtk = computed<Kind[]>(() => [
	...Array<Kind>(e.value.length).fill('ext'),
	...Array<Kind>(atk.value.trace.padded.length - e.value.length).fill('pad'),
]);

const pickMode = (m: Mode) => {
	mode.value = m;
	[secret, pub, ext].forEach((r, i) => { r.value = DEFAULTS[m][i]; });
};
const s = computed(() => (mode.value === 'mac' ? 'k' : 'm'));
const hashed = computed(() => (mode.value === 'mac' ? 'k \\| m' : 'm'));
const step3 = computed(() => (mode.value === 'mac' ? "k \\| m \\| \\mathrm{pad} \\| m'" : "m \\| \\mathrm{pad} \\| m'"));
</script>

<template>
	<div class="le not-content vp-raw">
		<p class="le-title">Length extension on a toy Merkle–Damgård hash</p>
		<p class="le-dim">Blocks of 4 bytes, 32-bit state, padding byte 80, zeros, then the length in bits (2 bytes). Shown in hex.</p>

		<div class="le-modes" role="group" aria-label="Framing">
			<button type="button" :aria-pressed="mode === 'plain'" @click="pickMode('plain')">Hash of a secret m</button>
			<button type="button" :aria-pressed="mode === 'mac'" @click="pickMode('mac')">Server uses h(k ‖ m) as a MAC</button>
		</div>

		<div class="le-inputs">
			<div class="le-field">
				<label :for="`${id}-s`">{{ mode === 'mac' ? 'Secret key k' : 'Secret m' }}</label>
				<input :id="`${id}-s`" v-model="secret" :type="reveal ? 'text' : 'password'" autocomplete="off" maxlength="12" />
			</div>
			<div v-if="mode === 'mac'" class="le-field">
				<label :for="`${id}-p`">Public message m</label>
				<input :id="`${id}-p`" v-model="pub" type="text" maxlength="12" />
			</div>
			<div class="le-field">
				<label :for="`${id}-e`">Appended m′ (attacker)</label>
				<input :id="`${id}-e`" v-model="ext" type="text" maxlength="12" />
			</div>
			<label class="le-check"><input v-model="reveal" type="checkbox" /> Show the secret (the attacker cannot)</label>
		</div>

		<p class="le-sub">1. What the attacker holds</p>
		<p class="le-read">
			The tag <code>{{ hex8(tag) }}</code> and the length of the hashed string: <span v-html="tex(`\\mathrm{len}(${hashed}) = ${X.length}`)" /> bytes{{ mode === 'mac' ? ' (key length is usually known)' : '' }}. That fixes the padding the server added:
		</p>
		<p class="le-pad"><Cells :bytes="atk.pad" kind="pad" /> <span class="le-dim">{{ atk.pad.length }} bytes, depends only on the length</span></p>

		<p class="le-sub">2. Attacker: start the chain at the tag, skip {{ s }}</p>
		<Chain :trace="atk.trace" :kinds="kindsAtk" :hidden-blocks="0" reveal start-label="start = tag" />
		<p class="le-read">
			The chain for <span v-html="tex(`m'`)" /> uses the padding for length {{ X.length }} + {{ atk.pad.length }} + {{ e.length }} = {{ X.length + atk.pad.length + e.length }} bytes. Result: <code>{{ hex8(atk.tag) }}</code>.
		</p>

		<p class="le-sub">3. Server: really hash <span v-html="tex(step3)" /></p>
		<Chain :trace="real" :kinds="kindsReal" :hidden-blocks="head" :reveal="reveal" :tag-at="head" start-label="IV" />
		<p class="le-legend" aria-label="Legend">
			<span><span class="le-cell le-secret">••</span> secret</span>
			<span v-if="mode === 'mac'"><span class="le-cell le-pub">6d</span> public message</span>
			<span><span class="le-cell le-pad">80</span> padding</span>
			<span><span class="le-cell le-ext">21</span> appended m′</span>
		</p>

		<p :class="`le-verdict${ok ? ' is-yes' : ''}`" aria-live="polite">
			<b>{{ ok ? '≡ Match' : '≠ Mismatch' }}</b>: attacker <code>{{ hex8(atk.tag) }}</code> {{ ok ? '=' : '≠' }} server <code>{{ hex8(real.hash) }}</code>.
			<template v-if="ok">{{ mode === 'mac'
				? ' The server recomputes h(k ‖ m ‖ pad ‖ m′), gets exactly this tag and accepts the forged message m ‖ pad ‖ m′. The attacker never used k, so h(k ‖ m) is not a MAC.'
				: ' The attacker extended a hash of a string it never saw.' }}</template>
		</p>
		<p class="le-dim">HMAC and SHA-3 are not affected: HMAC hashes twice with the key mixed in at both ends, and a sponge never outputs its full internal state.</p>
	</div>
</template>
