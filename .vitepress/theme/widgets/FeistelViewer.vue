<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import katex from 'katex'
import './FeistelViewer.css'
import {
	F, MAX_ROUNDS, avalanche, encrypt, findCollision, flipBit, keyOrder, popcount, roundKeys, trace, type Mode,
} from '@core/feistel'

const tex = (t: string) => katex.renderToString(t, { throwOnError: false })
const h2 = (x: number) => x.toString(16).padStart(2, '0')
const h4 = (x: number) => x.toString(16).padStart(4, '0')
const sub = (i: number) => '₀₁₂₃₄₅₆₇₈'[i]
const bit = (x: number, j: number, width: number) => (x >> (width - 1 - j)) & 1

// Ladder geometry, in SVG units (the SVG scales to its column).
const W = 340, CW = 17, G = 1, HALF = 8 * CW + 7 * G, LX = 4, RX = W - 4 - HALF, LC = LX + HALF / 2, RC = RX + HALF / 2
const TOP = 18, BLOCK = 82
const Y = (i: number) => TOP + i * BLOCK
const BITS8 = Array.from({ length: 8 }, (_, j) => j)
const EQ = tex('L_i = R_{i-1}, \\qquad R_i = L_{i-1} \\oplus F(k_i, R_{i-1})')
const START_PT = 0xc0de

const uid = useId()
const key = ref('atlas')
const n = ref(4)
const mode = ref<Mode>('encrypt')
const ptText = ref(h4(START_PT))
const pt = ref(START_PT)
const flip = ref<number | null>(2)
const step = ref(4)

const keys = computed(() => roundKeys(key.value, n.value))
const used = computed(() => keyOrder(keys.value, mode.value))
const ct = computed(() => encrypt(pt.value, keys.value))
const input = computed(() => (mode.value === 'encrypt' ? pt.value : ct.value))
const shownInput = computed(() => (flip.value === null ? input.value : flipBit(input.value, flip.value)))
const base = computed(() => trace(mode.value, input.value, keys.value))
const run = computed(() => trace(mode.value, shownInput.value, keys.value))
const av = computed(() => (flip.value === null ? null : avalanche(mode.value, input.value, flip.value, keys.value)))
const kIdx = (i: number) => (mode.value === 'encrypt' ? i : n.value + 1 - i) // ladder round i uses key k_kIdx(i)

const active = computed(() => Math.min(step.value, n.value))
const sIdx = computed(() => Math.max(active.value - 1, 0))
const collRound = computed(() => Math.max(active.value, 1))
const coll = computed(() => findCollision(used.value[collRound.value - 1]))
const recovered = computed(() => mode.value === 'decrypt' && flip.value === null && run.value.output === pt.value)
const diffOut = computed(() => (av.value ? popcount(av.value.outputMask) : 0))
const hexOk = computed(() => /^[0-9a-fA-F]{4}$/.test(ptText.value))

const setBlock = (v: number) => { pt.value = v; ptText.value = h4(v) }
const onHex = (t: string) => { ptText.value = t; if (/^[0-9a-fA-F]{4}$/.test(t)) pt.value = parseInt(t, 16) }
const setRounds = (v: number) => { n.value = v; step.value = v }
const val = (e: Event) => (e.target as HTMLInputElement).value

const caption = computed(() => {
	const a = active.value, r = run.value
	let c: string
	if (a === 0) {
		const s = r.states[0]
		c = `${mode.value === 'encrypt' ? 'Plaintext' : 'Ciphertext with its halves swapped'}: L₀ = 0x${h2(s.L)}, R₀ = 0x${h2(s.R)}. Press Next round to run round 1.`
	} else {
		const i = sIdx.value, u = used.value
		const s = r.states[i], t = r.states[a]
		c = `Round ${a} uses k${sub(kIdx(a))} = 0x${h2(u[i])}. F(k${sub(kIdx(a))}, R${sub(i)}) = F(0x${h2(u[i])}, 0x${h2(s.R)}) = 0x${h2(F(u[i], s.R))}. So L${sub(a)} = R${sub(i)} = 0x${h2(t.L)} and R${sub(a)} = 0x${h2(s.L)} ⊕ 0x${h2(F(u[i], s.R))} = 0x${h2(t.R)}.`
		if (av.value) c += ` ${av.value.counts[a]} of 16 state bits differ from the unflipped run.`
	}
	return c
})

const outLabel = computed(() => {
	const nn = n.value, out = run.value.output
	if (active.value !== nn) return 'Output appears after the last round.'
	return mode.value === 'encrypt'
		? `Output: ciphertext = L${sub(nn)} ‖ R${sub(nn)} = 0x${h4(out)}`
		: `Swap halves: plaintext = R${sub(nn)} ‖ L${sub(nn)} = 0x${h4(out)}`
})

const result = computed(() => {
	const out = run.value.output, inp = shownInput.value
	if (mode.value === 'encrypt') return `E(0x${h4(inp)}) = 0x${h4(out)}${av.value ? `: ${diffOut.value} of 16 output bits differ from the unflipped run (0x${h4(base.value.output)}).` : '.'}`
	return `D(0x${h4(inp)}) = 0x${h4(out)}${recovered.value ? ': equal to the plaintext 0x' + h4(pt.value) + ', recovered with the same ladder and the keys in reverse order.' : av.value ? `: ${diffOut.value} of 16 output bits differ from the plaintext 0x${h4(pt.value)}.` : '.'}`
})

const tail = computed(() => {
	const nn = n.value
	if (nn === 1) return 'One round: L₁ = R₀, so the left output half is a copy of the right plaintext half. Half of the plaintext is visible in the ciphertext.'
	if (nn === 2) return 'Two rounds: L₀ ⊕ L₂ = F(k₁, R₀) depends on one 8-bit key only, so a single known plaintext and ciphertext pair leaves 256 candidates for k₁. Flip a left-half bit and watch how few output bits change.'
	return `${nn} rounds: a flipped bit has to pass through F, and every pass spreads it. Set the rounds to 1 or 2 to see what too few rounds leave behind.`
})

// both halves of ladder row i: x offset, value, and which bits differ from the unflipped run
const halves = (s: { L: number; R: number }, mask: number) => [
	{ x: LX, v: s.L, mask: mask >> 8 },
	{ x: RX, v: s.R, mask: mask & 0xff },
]
</script>

<template>
	<div class="fv not-content vp-raw">
		<p class="fv-title">Feistel ladder: 16-bit toy cipher</p>
		<div class="fv-controls">
			<label class="fv-field fv-grow">
				<span>Key (any text)</span>
				<input type="text" :value="key" maxlength="24" @input="key = val($event)" />
			</label>
			<label class="fv-field">
				<span>Plaintext, 4 hex digits</span>
				<input type="text" class="fv-hex" :value="ptText" maxlength="4" spellcheck="false" :aria-invalid="!hexOk" @input="onHex(val($event))" />
			</label>
			<label class="fv-field fv-range">
				<span>Rounds: {{ n }}</span>
				<input type="range" min="1" :max="MAX_ROUNDS" :value="n" @input="setRounds(+val($event))" />
			</label>
		</div>
		<div class="fv-controls">
			<div role="group" :aria-labelledby="`${uid}-mode`" class="fv-seg">
				<span :id="`${uid}-mode`" class="fv-sr">Direction</span>
				<button type="button" :aria-pressed="mode === 'encrypt'" @click="mode = 'encrypt'">Encrypt</button>
				<button type="button" :aria-pressed="mode === 'decrypt'" @click="mode = 'decrypt'">Decrypt</button>
			</div>
			<button type="button" @click="setBlock(Math.floor(Math.random() * 0x10000))">Random plaintext</button>
		</div>

		<p class="fv-sub" :id="`${uid}-in`">
			{{ mode === 'encrypt' ? 'Plaintext' : 'Ciphertext (the encryption of that plaintext)' }} entering the ladder: 0x{{ h4(shownInput) }}. Click a bit to flip it.
		</p>
		<div class="fv-in" role="group" :aria-labelledby="`${uid}-in`">
			<button
				v-for="i in 16" :key="i" type="button" :class="['fv-ibit', { 'is-diff': flip === i - 1, gap: i - 1 === 8 }]" :aria-pressed="flip === i - 1"
				:aria-label="`Bit ${i} of 16, value ${bit(shownInput, i - 1, 16)}${flip === i - 1 ? ', flipped' : ''}: ${flip === i - 1 ? 'undo flip' : 'flip'}`"
				@click="flip = flip === i - 1 ? null : i - 1"
			>{{ bit(shownInput, i - 1, 16) }}</button>
		</div>

		<div class="fv-main">
			<div class="fv-pic">
				<div class="fv-steps">
					<button type="button" :disabled="active === 0" @click="step = 0">Reset</button>
					<button type="button" :disabled="active === 0" @click="step = active - 1">Previous round</button>
					<button type="button" :disabled="active === n" @click="step = active + 1">Next round</button>
					<button type="button" :disabled="active === n" @click="step = n">Show all</button>
					<span class="fv-dim">Step {{ active }} of {{ n }}</span>
				</div>
				<svg class="fv-svg" :viewBox="`0 0 ${W} ${Y(n) + 52}`" role="img" :aria-label="`Feistel ladder with ${n} rounds, ${mode === 'encrypt' ? 'encrypting' : 'decrypting'}. Details are in the text below.`">
					<defs>
						<marker id="fv-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
							<path class="fv-head" d="M0 0L8 4L0 8z" />
						</marker>
					</defs>
					<text v-if="mode === 'decrypt'" class="fv-lab" :x="LX" :y="10">Input halves swapped on entry (c = L ‖ R enters as R ‖ L)</text>
					<!-- rounds -->
					<g v-for="j in n" :key="`r${j}`" :class="active >= j ? undefined : 'fv-pending'">
						<rect v-if="active === j" class="fv-active" :x="1" :y="Y(j - 1) + 31" :width="W - 2" :height="BLOCK - 36" rx="4" />
						<text :class="['fv-lab', { 'is-active': active === j }]" :x="7" :y="Y(j - 1) + 46">{{ `${active === j ? '▸ ' : ''}Round ${j}` }}</text>
						<path class="fv-wire" :d="`M${LC} ${Y(j - 1) + 28}V${Y(j - 1) + 41}`" marker-end="url(#fv-arrow)" />
						<circle class="fv-xor" :cx="LC" :cy="Y(j - 1) + 48" r="7" />
						<path class="fv-xor-plus" :d="`M${LC - 4.5} ${Y(j - 1) + 48}h9M${LC} ${Y(j - 1) + 43.5}v9`" />
						<path class="fv-wire" :d="`M${RC} ${Y(j - 1) + 28}V${Y(j - 1) + 62}`" />
						<circle class="fv-dot" :cx="RC" :cy="Y(j - 1) + 48" r="2.2" />
						<path class="fv-wire" :d="`M${RC} ${Y(j - 1) + 48}H237`" marker-end="url(#fv-arrow)" />
						<rect class="fv-f" x="105" :y="Y(j - 1) + 36" width="130" height="25" rx="3" />
						<text class="fv-ftxt" x="170" :y="Y(j - 1) + 46.5" text-anchor="middle">{{ `F(k${sub(kIdx(j))} = 0x${h2(used[j - 1])}, R${sub(j - 1)})` }}</text>
						<text class="fv-ftxt" x="170" :y="Y(j - 1) + 57" text-anchor="middle">{{ active >= j ? `= 0x${h2(F(used[j - 1], run.states[j - 1].R))}` : '= ?' }}</text>
						<path class="fv-wire" :d="`M103 ${Y(j - 1) + 48}H${LC + 8.5}`" marker-end="url(#fv-arrow)" />
						<path class="fv-wire" :d="`M${LC} ${Y(j - 1) + 55}V${Y(j - 1) + 62}L${RC} ${Y(j) + 11}`" marker-end="url(#fv-arrow)" />
						<path class="fv-wire" :d="`M${RC} ${Y(j - 1) + 62}L${LC} ${Y(j) + 11}`" marker-end="url(#fv-arrow)" />
					</g>
					<!-- state rows -->
					<g v-for="(s, i) in run.states" :key="`s${i}`">
						<text class="fv-lab" :x="LX" :y="Y(i) + 9">{{ `L${sub(i)} = ${i <= active ? '0x' + h2(s.L) : '·'}` }}</text>
						<text class="fv-lab" :x="RX" :y="Y(i) + 9">{{ `R${sub(i)} = ${i <= active ? '0x' + h2(s.R) : '·'}` }}</text>
						<g v-for="hf in halves(s, av ? av.masks[i] : 0)" :key="hf.x">
							<g v-for="j in BITS8" :key="j">
								<rect :class="['fv-cell', { 'is-diff': i <= active && bit(hf.mask, j, 8) === 1, 'is-hidden': i > active }]" :x="hf.x + j * (CW + G)" :y="Y(i) + 12" :width="CW" height="16" rx="2" />
								<text v-if="i <= active" :class="['fv-bit', { 'is-diff': bit(hf.mask, j, 8) === 1 }]" :x="hf.x + j * (CW + G) + CW / 2" :y="Y(i) + 24" text-anchor="middle">{{ bit(hf.v, j, 8) }}</text>
								<line v-if="i <= active && bit(hf.mask, j, 8) === 1" class="fv-under" :x1="hf.x + j * (CW + G) + 4" :x2="hf.x + j * (CW + G) + CW - 4" :y1="Y(i) + 26.5" :y2="Y(i) + 26.5" />
							</g>
						</g>
					</g>
					<text class="fv-lab" :x="LX" :y="Y(n) + 44">{{ outLabel }}</text>
				</svg>
				<p class="fv-note" aria-live="polite">{{ caption }}</p>
				<p class="fv-note" aria-live="polite">{{ result }}</p>
			</div>

			<div class="fv-side">
				<p class="fv-sub">Round keys, top of the ladder to bottom</p>
				<table class="fv-table">
					<thead>
						<tr><th scope="col">Round</th><th scope="col" :class="mode === 'encrypt' ? 'is-cur' : ''">{{ mode === 'encrypt' ? '▸ ' : '' }}Encrypt</th><th scope="col" :class="mode === 'decrypt' ? 'is-cur' : ''">{{ mode === 'decrypt' ? '▸ ' : '' }}Decrypt</th></tr>
					</thead>
					<tbody>
						<tr v-for="(_, j) in keys" :key="j" :class="active === j + 1 ? 'is-active' : ''">
							<th scope="row">{{ j + 1 }}</th>
							<td :class="mode === 'encrypt' ? 'is-cur' : ''">k{{ sub(j + 1) }} = 0x{{ h2(keys[j]) }}</td>
							<td :class="mode === 'decrypt' ? 'is-cur' : ''">k{{ sub(n - j) }} = 0x{{ h2(keys[n - 1 - j]) }}</td>
						</tr>
					</tbody>
				</table>

				<p class="fv-sub">Diffusion of the flipped bit</p>
				<table v-if="av" class="fv-table">
					<thead>
						<tr><th scope="col">State</th><th scope="col">Differing bits</th></tr>
					</thead>
					<tbody>
						<tr v-for="(c, i) in av.counts.slice(0, active + 1)" :key="i" :class="active === i ? 'is-active' : ''">
							<th scope="row">{{ i === 0 ? 'Input' : `After ${i}` }}</th>
							<td>
								<span class="fv-meter" aria-hidden="true"><i v-for="j in 16" :key="j" :class="j <= c ? 'on' : ''" /></span>
								<span class="fv-num">{{ c }} / 16</span>
							</td>
						</tr>
					</tbody>
				</table>
				<p v-else class="fv-dim">Flip a bit above to compare with the unflipped run.</p>

				<p class="fv-sub">F is not invertible</p>
				<p class="fv-text">
					For k{{ sub(kIdx(collRound)) }} = 0x{{ h2(used[collRound - 1]) }}, F takes only {{ coll.distinct }} different values on its 256 inputs. For example F(0x{{ h2(coll.r1) }}) = F(0x{{ h2(coll.r2) }}) = 0x{{ h2(coll.out) }}. The ladder is still a permutation: R is copied to the next left half, so decryption recomputes F forward and never inverts it.
				</p>
			</div>
		</div>

		<p class="fv-eq"><span v-html="EQ" /></p>
		<p class="fv-text">{{ tail }}</p>
	</div>
</template>
