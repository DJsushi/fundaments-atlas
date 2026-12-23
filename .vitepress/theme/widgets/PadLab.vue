<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import katex from 'katex'
import './PadLab.css'
import {
	bestGuess, bits, ctDistribution, cribFragment, isReadable, makeKey, padDistribution, posterior, sanitize, scanCrib, show, toBytes, toHex, xorBytes,
	type KeyKind,
} from '@core/padlab'

defineProps<{ part: 'secrecy' | 'reuse' }>()

const tex = (t: string) => katex.renderToString(t, { throwOnError: false })
const pct = (p: number) => `${(p * 100).toFixed(1)}%`
const mono = (s: string) => `\\mathtt{${s}}`
const val = (e: Event) => (e.target as HTMLInputElement).value

// ───────── part 1: ciphertext distributions ─────────

const W = 320
const L = 34
const TOP = 16
const BOT = 112

const n = ref(3)
const m0 = ref(0)
const m1 = ref(3)
const kind = ref<KeyKind>('uniform')
const bias = ref(40)
const keyBits = ref(2)
const cSel = ref(5)

const j = computed(() => Math.min(keyBits.value, n.value - 1))
const pad = computed(() => padDistribution(n.value, kind.value, { bias: bias.value / 100, keyBits: j.value }))
const p0 = computed(() => ctDistribution(pad.value, m0.value))
const p1 = computed(() => ctDistribution(pad.value, m1.value))
const g = computed(() => bestGuess(p0.value, p1.value))
const ymax = computed(() => Math.max(...p0.value, ...p1.value))
const same = computed(() => m0.value === m1.value)
const identical = computed(() => p0.value.every((v, c) => Math.abs(v - p1.value[c]) < 1e-12))
const post = computed(() => posterior(p0.value, p1.value, cSel.value))
const options = computed(() => Array.from({ length: 2 ** n.value }, (_, i) => bits(i, n.value)))
watch(n, (v) => {
	const mask = 2 ** v - 1
	m0.value &= mask
	m1.value = (m1.value & mask) || 1
	cSel.value &= mask
})

const size = computed(() => 2 ** n.value)
const bw = computed(() => (W - L - 4) / size.value)
const rot = computed(() => n.value > 3)
const yy = (v: number) => BOT - (v / ymax.value) * (BOT - TOP)

const charts = computed(() => [
	{ p: p0.value, fill: 'var(--box-blue)', who: 'm0', cap: tex(`\\mathbb P(c \\mid m_0),\\ m_0 = ${mono(bits(m0.value, n.value))}`), label: `Ciphertext distribution for m0 = ${bits(m0.value, n.value)}` },
	{ p: p1.value, fill: 'var(--box-amber)', who: 'm1', cap: tex(`\\mathbb P(c \\mid m_1),\\ m_1 = ${mono(bits(m1.value, n.value))}`), label: `Ciphertext distribution for m1 = ${bits(m1.value, n.value)}` },
])

const uniformTex = computed(() => tex(`2^{-${n.value}}`))
const diffStory = computed(() => `The charts differ. Choosing the likelier message for each c (the ▲ bars) wins ${pct(g.value.success)} of the time instead of 50.0%, an advantage of ${(g.value.advantage * 100).toFixed(1)} points. Perfect secrecy is broken.`)
const postTex = computed(() => post.value === null ? ['', ''] : [
	tex(`\\mathbb P(m_0 \\mid c) = ${pct(post.value).replace('%', '\\%')}`),
	tex(`\\mathbb P(m_1 \\mid c) = ${pct(1 - post.value).replace('%', '\\%')}`),
])
const guessLabel = (c: number) => (g.value.guess[c] === 'tie' ? 'either' : g.value.guess[c] === 'm0' ? 'm₀' : 'm₁')

// ───────── part 2: key reuse and crib dragging ─────────

const MAX = 32
const START_M1 = 'MEET AT THE OLD BRIDGE AT DAWN'
const START_M2 = 'SEND ALL MONEY TO OUR COURIER'
const hex2 = (b: number) => b.toString(16).padStart(2, '0')

const t1 = ref(START_M1)
const t2 = ref(START_M2)
const seed = ref(2026)
const crib = ref(' THE ')
const inFirst = ref(true)
const offset = ref(7)

const len = computed(() => Math.min(t1.value.length, t2.value.length))
const b1 = computed(() => toBytes(t1.value).slice(0, len.value))
const b2 = computed(() => toBytes(t2.value).slice(0, len.value))
const key = computed(() => makeKey(MAX, seed.value).slice(0, len.value))
const c1 = computed(() => xorBytes(b1.value, key.value))
const c2 = computed(() => xorBytes(b2.value, key.value))
const cx = computed(() => xorBytes(c1.value, c2.value))
const mx = computed(() => xorBytes(b1.value, b2.value))
const equal = computed(() => len.value > 0 && toHex(cx.value) === toHex(mx.value))

const cr = computed(() => crib.value.slice(0, len.value))
const slots = computed(() => Math.max(0, len.value - cr.value.length + 1))
const off = computed(() => Math.min(offset.value, Math.max(0, slots.value - 1)))
const frag = computed(() => (slots.value > 0 ? cribFragment(cx.value, cr.value, off.value) : new Uint8Array(0)))
const scores = computed(() => scanCrib(cx.value, cr.value))
const best = computed(() => (scores.value.length ? scores.value.indexOf(Math.max(...scores.value)) : 0))
const win = computed<[number, number]>(() => [off.value, off.value + cr.value.length])
const lo = computed(() => Math.min(0, ...scores.value))
const hi = computed(() => Math.max(0.5, ...scores.value))
const other = computed(() => (inFirst.value ? 2 : 1))
const truth = computed(() => (inFirst.value ? t2.value : t1.value).slice(off.value, off.value + cr.value.length))
const fragText = computed(() => Array.from(frag.value, show).join(''))
const unreadable = computed(() => Array.from(frag.value).filter((v) => !isReadable(v)).length)

const chars = (b: Uint8Array) => Array.from(b, (v) => (v === 32 ? '␣' : String.fromCharCode(v)))
const blank = (k: number) => new Array<string>(k).fill('')
const cribCells = computed(() => [...blank(off.value), ...chars(toBytes(cr.value)), ...blank(Math.max(0, len.value - off.value - cr.value.length))])
const fragCells = computed(() => [...blank(off.value), ...fragText.value.split('').map((ch) => (ch === ' ' ? '␣' : ch)), ...blank(Math.max(0, len.value - off.value - cr.value.length))])

type RowData = { title: string; cells: string[]; win?: [number, number]; dim?: boolean }
const rowsTop = computed<RowData[]>(() => [
	{ title: 'm_1', cells: chars(b1.value), dim: true },
	{ title: 'm_2', cells: chars(b2.value), dim: true },
	{ title: 'k \\text{ (secret, random)}', cells: Array.from(key.value, hex2), dim: true },
	{ title: 'c_1 = m_1 \\oplus k', cells: Array.from(c1.value, hex2) },
	{ title: 'c_2 = m_2 \\oplus k', cells: Array.from(c2.value, hex2) },
	{ title: 'c_1 \\oplus c_2', cells: Array.from(cx.value, hex2), win: win.value },
])
const rowsCrib = computed<RowData[]>(() => [
	{ title: 'c_1 \\oplus c_2', cells: Array.from(cx.value, hex2), win: win.value },
	{ title: `\\text{guess, placed in message ${inFirst.value ? 1 : 2}}`, cells: cribCells.value, win: win.value },
	{ title: `\\text{message ${other.value}} = c_1 \\oplus c_2 \\oplus \\text{guess}`, cells: fragCells.value, win: win.value },
])
const inWin = (r: RowData, i: number) => !!r.win && i >= r.win[0] && i < r.win[1]

const verdict = computed(() => fragText.value === truth.value && unreadable.value === 0
	? 'That is real text, so the guess was right: this is what message ' + other.value + ' says there.'
	: unreadable.value > 0
		? `${unreadable.value} of ${cr.value.length} characters (shown ·) are not letters or spaces, so the word is not here.`
		: 'All letters, but it does not read as words, so this is probably not the right position.')

const T_K = tex('k')
const T_ENC = tex('E(k,m) = m \\oplus k')
const T_EQ = tex('c_1 \\oplus c_2 = m_1 \\oplus m_2')
const T_X = tex('c_1 \\oplus c_2')

// a typed character that sanitize drops would otherwise stay in the DOM: write the clean text back
const clean = (e: Event, max: number) => { const t = sanitize(val(e), max); (e.target as HTMLInputElement).value = t; return t }
</script>

<template>
	<div v-if="part === 'secrecy'" class="pl not-content vp-raw">
		<p class="pl-title">One-time pad: what the eavesdropper sees</p>
		<div class="pl-controls">
			<label class="pl-field"><span>Message length</span>
				<select v-model.number="n"><option value="3">3 bits</option><option value="4">4 bits</option></select>
			</label>
			<label class="pl-field"><span>Message m₀</span>
				<select v-model.number="m0"><option v-for="(o, i) in options" :key="i" :value="i">{{ o }}</option></select>
			</label>
			<label class="pl-field"><span>Message m₁</span>
				<select v-model.number="m1"><option v-for="(o, i) in options" :key="i" :value="i">{{ o }}</option></select>
			</label>
			<label class="pl-field"><span>Key distribution</span>
				<select v-model="kind">
					<option value="uniform">Uniform, as long as the message</option>
					<option value="biased">Biased: one key is too likely</option>
					<option value="short">Shorter key, bits reused</option>
				</select>
			</label>
			<label v-if="kind === 'biased'" class="pl-field pl-wide"><span>Probability of the key {{ bits(0, n) }}: {{ bias }}% (uniform would be {{ pct(1 / 2 ** n) }})</span>
				<input v-model.number="bias" type="range" min="0" max="100" step="1" />
			</label>
			<label v-if="kind === 'short'" class="pl-field pl-wide"><span>Random key bits: {{ j }} (repeated to fill {{ n }} bits)</span>
				<input type="range" min="1" :max="n - 1" step="1" :value="j" @input="keyBits = +val($event)" />
			</label>
		</div>

		<div class="pl-charts">
			<figure v-for="ch in charts" :key="ch.who">
				<figcaption><span v-html="ch.cap" /></figcaption>
				<svg class="pl-chart" :viewBox="`0 0 ${W} ${rot ? 150 : 136}`" role="img" :aria-label="ch.label">
					<line :x1="L" :x2="W - 4" :y1="BOT" :y2="BOT" class="pl-axis" />
					<line :x1="L" :x2="W - 4" :y1="yy(1 / size)" :y2="yy(1 / size)" class="pl-ref" />
					<text :x="L - 4" :y="BOT + 3" class="pl-tick" text-anchor="end">0</text>
					<text :x="L - 4" :y="TOP + 3" class="pl-tick" text-anchor="end">{{ pct(ymax) }}</text>
					<text :x="W - 4" :y="yy(1 / size) - 3" class="pl-tick" text-anchor="end">uniform level</text>
					<g v-for="(v, c) in ch.p" :key="c">
						<title>{{ `c = ${bits(c, n)}: ${pct(v)}${g.guess[c] === ch.who ? ', the best guesser says this message' : ''}` }}</title>
						<rect v-if="v > 0" :x="L + c * bw + 1" :width="bw - 2" :y="yy(v)" :height="BOT - yy(v)" :class="['pl-bar', { 'is-guess': g.guess[c] === ch.who }]" :style="{ fill: ch.fill }" />
						<text v-if="g.guess[c] === ch.who" :x="L + c * bw + bw / 2" :y="yy(v) - 3" class="pl-guess" text-anchor="middle">▲</text>
						<text
							:x="L + c * bw + bw / 2" :y="BOT + 10" class="pl-xlab" :text-anchor="rot ? 'end' : 'middle'"
							:transform="rot ? `rotate(-90 ${L + c * bw + bw / 2} ${BOT + 10}) translate(-4 3)` : undefined"
						>{{ bits(c, n) }}</text>
					</g>
				</svg>
			</figure>
		</div>
		<p class="pl-note" aria-live="polite">
			<template v-if="same">Both messages are the same string, so nothing can tell them apart. Pick two different messages.</template>
			<template v-else-if="identical">The two bar charts are identical: every ciphertext is equally likely under both messages ({{ pct(p0[0]) }} each, <span v-html="uniformTex" />). The ciphertext carries no information about which message was sent, so the best guesser wins {{ pct(g.success) }}, a coin flip.</template>
			<template v-else>{{ diffStory }}</template>
		</p>

		<div class="pl-controls">
			<label class="pl-field"><span>Look at one ciphertext c</span>
				<select v-model.number="cSel"><option v-for="(o, i) in options" :key="i" :value="i">{{ o }}</option></select>
			</label>
		</div>
		<p class="pl-note" aria-live="polite">
			<template v-if="same" />
			<template v-else-if="post === null">{{ `c = ${bits(cSel, n)} cannot occur under either message with this key distribution.` }}</template>
			<template v-else>With <code>c = {{ bits(cSel, n) }}</code> and a 50/50 prior over the two messages: <span v-html="postTex[0]" />, <span v-html="postTex[1]" />{{ Math.abs(post - 0.5) < 1e-9 ? ': the same as the prior, so c taught nothing.' : ': the ciphertext moved the odds.' }}</template>
		</p>
		<details class="pl-details">
			<summary>Show the numbers</summary>
			<div class="pl-scroll">
				<table class="pl-table">
					<thead><tr><th>c</th><th>P(c | m₀)</th><th>P(c | m₁)</th><th>Guess</th></tr></thead>
					<tbody><tr v-for="(_, c) in pad" :key="c"><td>{{ bits(c, n) }}</td><td>{{ pct(p0[c]) }}</td><td>{{ pct(p1[c]) }}</td><td>{{ guessLabel(c) }}</td></tr></tbody>
				</table>
			</div>
		</details>
	</div>

	<div v-else class="pl not-content vp-raw">
		<p class="pl-title">Two-time pad: one key, two messages</p>
		<div class="pl-controls">
			<label class="pl-field pl-wide"><span>Message 1 (A to Z and space)</span>
				<input type="text" :value="t1" :maxlength="MAX" spellcheck="false" autocomplete="off" @input="t1 = clean($event, MAX)" />
			</label>
			<label class="pl-field pl-wide"><span>Message 2</span>
				<input type="text" :value="t2" :maxlength="MAX" spellcheck="false" autocomplete="off" @input="t2 = clean($event, MAX)" />
			</label>
			<button type="button" @click="seed = Math.floor(Math.random() * 2 ** 31)">New random key</button>
		</div>
		<p v-if="len === 0" class="pl-note">Type something in both boxes.</p>
		<template v-else>
			<p class="pl-help">One key <span v-html="T_K" /> encrypts both messages as <span v-html="T_ENC" />. Each box is one byte (ASCII), shown as hex. The attacker sees only the two ciphertexts.{{ t1.length !== t2.length ? ` The longer message is cut to ${len} bytes here, where both exist.` : '' }}</p>
			<div v-for="(r, ri) in rowsTop" :key="`t${ri}`" class="pl-row">
				<p class="pl-rowtitle"><span v-html="tex(r.title)" /></p>
				<div class="pl-cells">
					<span v-for="(t, i) in r.cells" :key="i" :class="['pl-cell', { 'is-win': inWin(r, i), 'is-dim': r.dim }]">{{ t || ' ' }}</span>
				</div>
			</div>
			<p :class="['pl-eq', { 'is-yes': equal }]" aria-live="polite">{{ equal ? '≡ ' : '≠ ' }}<span v-html="T_EQ" />: {{ equal ? 'the key cancelled. What is left is two English texts xored together, with no secret in it.' : 'does not hold.' }}</p>

			<p class="pl-subtitle">Crib dragging</p>
			<p class="pl-help">Guess a word that may occur in one message and slide it along <span v-html="T_X" />. Xoring the guess in at the right spot leaves the other message there.</p>
			<div class="pl-controls">
				<label class="pl-field"><span>Guessed word</span>
					<input type="text" class="pl-short" :value="crib" maxlength="12" spellcheck="false" autocomplete="off" @input="crib = clean($event, 12)" />
				</label>
				<label class="pl-field"><span>The word is in</span>
					<select :value="inFirst ? '1' : '2'" @change="inFirst = val($event) === '1'"><option value="1">message 1</option><option value="2">message 2</option></select>
				</label>
				<button type="button" :disabled="slots === 0" @click="offset = best">Jump to most English-like</button>
			</div>
			<p v-if="slots === 0" class="pl-note">The word is longer than the messages. Shorten it.</p>
			<template v-else>
				<label class="pl-field pl-wide pl-slide"><span>Position of the word: {{ off }} of {{ slots - 1 }}</span>
					<input type="range" min="0" :max="slots - 1" step="1" :value="off" @input="offset = +val($event)" />
				</label>
				<div v-for="(r, ri) in rowsCrib" :key="`c${ri}`" class="pl-row">
					<p class="pl-rowtitle"><span v-html="tex(r.title)" /></p>
					<div class="pl-cells">
						<span v-for="(t, i) in r.cells" :key="i" :class="['pl-cell', { 'is-win': inWin(r, i), 'is-dim': r.dim }]">{{ t || ' ' }}</span>
					</div>
				</div>
				<div class="pl-row">
					<p class="pl-rowtitle">English-likeness at each position (click to move the word)</p>
					<div class="pl-cells">
						<button
							v-for="(s, o) in scores" :key="o" type="button" :class="['pl-slot', { 'is-on': o === off }]" :aria-pressed="o === off"
							:aria-label="`Put the word at position ${o}, English-likeness ${s.toFixed(1)}${o === best ? ', the highest' : ''}`" :title="`position ${o}: ${s.toFixed(1)}`" @click="offset = o"
						>
							<span class="pl-fill" :style="{ height: `${Math.max(6, ((s - lo) / (hi - lo)) * 100)}%` }" />
							<span class="pl-best" aria-hidden="true">{{ o === best ? '▲' : '' }}</span>
						</button>
					</div>
				</div>
				<p class="pl-note" aria-live="polite">
					<template v-if="cr.length === 0">Type a word to guess.</template>
					<template v-else>Word <code>{{ `"${cr}"` }}</code> at position {{ off }} in message {{ inFirst ? 1 : 2 }} gives <code>{{ `"${fragText}"` }}</code> for message {{ other }}. {{ verdict }} ▲ marks the position whose result looks most like English. Such a ranking is a hint, so check by reading.</template>
				</p>
			</template>
		</template>
	</div>
</template>
