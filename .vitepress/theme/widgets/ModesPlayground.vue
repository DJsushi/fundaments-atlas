<script setup lang="ts">
import { computed, defineComponent, h, onMounted, ref, shallowRef, useId, watch, type PropType } from 'vue';
import './ModesPlayground.css';
import {
	BLOCK, IMG_SIZE, concat, decrypt, diffBlocks, diffBytes, encrypt, encryptPixels, pad, firstEqualBlock, flipBit, hexToBytes, equalPrefixBlocks, recoverFromReuse, xorBytes,
	makePadlock, splitBlocks, toHex, type Mode,
} from '@core/modes';

// Fixed start values so server and browser render the same HTML; the buttons make random ones.
const START_KEY = hexToBytes('2b7e151628aed2a6abf7158809cf4f3c');
const START_IV = hexToBytes('000102030405060708090a0b0c0d0e0f');
const START_TEXT = 'YELLOW SUBMARINEYELLOW SUBMARINE!';
const MODE_NAME: Record<Mode, string> = { ecb: 'ECB', cbc: 'CBC', ctr: 'CTR' };

const randomBytes = (n: number) => crypto.getRandomValues(new Uint8Array(n));
const hex2 = (b: number) => b.toString(16).padStart(2, '0');
const bitCount = (x: number) => { let n = 0; for (; x; x &= x - 1) n++; return n; };
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
const list = (xs: number[], p: string) => xs.map((i) => `${p}${i + 1}`).join(', ');
const printable = (b: Uint8Array) => Array.from(b, (v) => (v >= 0x20 && v < 0x7f ? String.fromCharCode(v) : '·')).join('');

// One row of byte cells. With `interactive` the cells are buttons and emit `flip` with the index inside the row.
const MpRow = defineComponent({
	props: {
		label: { type: String, required: true },
		bytes: { type: Object as PropType<Uint8Array>, required: true },
		/** index of first padding byte inside this row (cells from there on are marked "pad") */
		padFrom: { type: Number, default: Infinity },
		changed: Object as PropType<Set<number>>,
		flipped: Object as PropType<Set<number>>,
		interactive: Boolean,
		tag: String,
	},
	emits: ['flip'],
	setup(props, { emit }) {
		return () =>
			h('div', { class: 'mp-row' }, [
				h('span', { class: 'mp-label' }, props.label),
				h('span', { class: 'mp-cells' }, Array.from(props.bytes, (v, i) => {
					const cls = `mp-cell${i >= props.padFrom ? ' is-pad' : ''}${props.changed?.has(i) ? ' is-changed' : ''}${props.flipped?.has(i) ? ' is-flipped' : ''}`;
					return props.interactive
						? h('button', {
							type: 'button',
							class: cls,
							'aria-pressed': props.flipped?.has(i) ?? false,
							'aria-label': `${props.label} byte ${i + 1}, value ${hex2(v)}: flip lowest bit`,
							onClick: () => emit('flip', i),
						}, hex2(v))
						: h('span', { class: cls }, hex2(v));
				})),
				props.tag ? h('span', { class: 'mp-tag' }, props.tag) : null,
			]);
	},
});

const MpPixels = defineComponent({
	props: { data: { type: Object as PropType<Uint8Array>, required: true }, label: { type: String, required: true } },
	setup(props) {
		const canvas = ref<HTMLCanvasElement>();
		const draw = () => {
			const ctx = canvas.value?.getContext('2d');
			if (ctx) ctx.putImageData(new ImageData(new Uint8ClampedArray(props.data), IMG_SIZE, IMG_SIZE), 0, 0);
		};
		onMounted(draw);
		watch(() => props.data, draw);
		return () => h('canvas', { ref: canvas, class: 'mp-canvas', width: IMG_SIZE, height: IMG_SIZE, role: 'img', 'aria-label': props.label });
	},
});

function explain(mode: Mode, ivFlipped: boolean): string {
	if (mode === 'ecb') return 'ECB: every block is decrypted alone, so only the block you changed is garbled.';
	if (mode === 'cbc')
		return ivFlipped
			? 'CBC: a flipped IV bit flips the same bit in block 1. Whoever controls the IV controls that block. A flipped bit in ciphertext block i garbles block i and flips the same bit in block i+1.'
			: 'CBC: block i is garbled, and the same bit flips in block i+1 (the attacker chooses which). The last block has no successor.';
	return ivFlipped
		? 'CTR: the nonce feeds every counter value, so the whole keystream changes and every block is garbled.'
		: 'CTR: the ciphertext is the plaintext xor a keystream, so exactly the bit you flipped flips in the plaintext. Nothing else changes.';
}

const FRESH_IV = hexToBytes('f0e1d2c3b4a5968778695a4b3c2d1e0f');
const enc = new TextEncoder();

const uid = useId();
const text = ref(START_TEXT);
const mode = ref<Mode>('ecb');
const key = shallowRef(START_KEY);
const iv = shallowRef(START_IV);
const flips = ref<number[]>([]); // indexes into the transmitted bytes (IV || ciphertext) whose lowest bit is flipped
const imgMode = ref<Mode>('cbc');

const usesIv = computed(() => mode.value !== 'ecb');
const pt = computed(() => enc.encode(text.value));
const ct = computed(() => encrypt(mode.value, key.value, iv.value, pt.value));
const ptBlocks = computed(() => splitBlocks(mode.value === 'ctr' ? pt.value : pad(pt.value)));
const ctBlocks = computed(() => splitBlocks(ct.value));
const ptDup = computed(() => firstEqualBlock(ptBlocks.value));
const ctDup = computed(() => firstEqualBlock(ctBlocks.value));
const padLen = computed(() => (mode.value === 'ctr' ? 0 : BLOCK - (pt.value.length % BLOCK)));
const padTag = (i: number) =>
	mode.value !== 'ctr' && i === ptBlocks.value.length - 1
		? padLen.value === BLOCK ? 'pad: a full block of 0x10' : `pad: ${plural(padLen.value, 'byte')} of 0x${hex2(padLen.value)}`
		: undefined;
const ctTag = (i: number) =>
	ctDup.value[i] !== i
		? `≡ same as C${ctDup.value[i] + 1}`
		: mode.value === 'ecb' && ctDup.value.some((d, j) => d === i && j !== i) ? '≡ repeated below' : undefined;

// Tamper: the bytes on the wire are IV || ciphertext (ECB has no IV).
const ivLen = computed(() => (usesIv.value ? BLOCK : 0));
const wire = computed(() => (usesIv.value ? concat(iv.value, ct.value) : ct.value));
const badWire = computed(() => flips.value.reduce((w, i) => (i < w.length ? flipBit(w, i) : w), wire.value));
const good = computed(() => decrypt(mode.value, key.value, iv.value, ct.value));
const bad = computed(() => decrypt(mode.value, key.value, badWire.value.slice(0, ivLen.value), badWire.value.slice(ivLen.value)));
const goodBlocks = computed(() => splitBlocks(good.value.raw));
const badBlocks = computed(() => splitBlocks(bad.value.raw));
const changedBlocks = computed(() => diffBlocks(goodBlocks.value, badBlocks.value));
const ivFlipped = computed(() => flips.value.some((i) => i < ivLen.value));
const wireBlocks = computed(() => splitBlocks(badWire.value.slice(ivLen.value)));
const decRows = computed(() =>
	badBlocks.value.map((b, i) => {
		const g = goodBlocks.value[i] ?? new Uint8Array(0);
		const d = new Set(diffBytes(g, b));
		const bits = Array.from(d).reduce((n, j) => n + bitCount((g[j] ?? 0) ^ b[j]), 0);
		return { b, d, tag: d.size ? `changed: ${plural(d.size, 'byte')}, ${plural(bits, 'bit')}` : undefined };
	}),
);

const reset = () => { flips.value = []; };
const toggle = (i: number) => { flips.value = flips.value.includes(i) ? flips.value.filter((x) => x !== i) : [...flips.value, i]; };
const flippedAt = (offset: number, len: number) => new Set(flips.value.filter((i) => i >= offset && i < offset + len).map((i) => i - offset));

// Image: same key for every mode.
const img = makePadlock();
const imgEcb = computed(() => encryptPixels('ecb', key.value, iv.value, img));
const imgOther = computed(() => encryptPixels(imgMode.value, key.value, iv.value, img));

const eqGroups = computed(() => ctBlocks.value.filter((_, i) => ctDup.value[i] !== i).length);
const ptHasDup = computed(() => ptBlocks.value.some((_, i) => ptDup.value[i] !== i));
const encNote = computed(() =>
	mode.value === 'ecb' && eqGroups.value > 0
		? `ECB leak: equal plaintext blocks give equal ciphertext blocks (${list(ctBlocks.value.map((_, i) => i).filter((i) => ctDup.value[i] !== i), 'C')} repeats an earlier block). An observer sees the repeat without the key.`
		: ptHasDup.value
			? `Plaintext blocks repeat, but no ciphertext blocks are equal in ${MODE_NAME[mode.value]}.`
			: 'No repeated plaintext blocks. Use a text with a repeat, such as the default, to see the ECB leak.',
);

// Part 4: reuse
const rmode = ref<'ctr' | 'cbc'>('ctr');
const m1 = ref('ATTACK AT DAWN!!');
const m2 = ref('RETREAT AT NOON!');
const same = ref(true);
const fresh = shallowRef(FRESH_IV);
const guess = ref('ATTACK AT DAWN!!');
const iv2 = computed(() => (same.value ? iv.value : fresh.value));
const setSame = (e: Event) => {
	const s = (e.target as HTMLSelectElement).value === 'same';
	same.value = s;
	if (!s) fresh.value = randomBytes(16);
};
const reuse = computed(() => {
	const b1 = enc.encode(m1.value);
	const b2 = enc.encode(m2.value);
	const c1 = encrypt(rmode.value, key.value, iv.value, b1);
	const c2 = encrypt(rmode.value, key.value, iv2.value, b2);
	if (rmode.value === 'ctr') {
		const cx = xorBytes(c1, c2);
		const mx = xorBytes(b1, b2);
		const eq = toHex(cx) === toHex(mx) && cx.length > 0;
		const rec = recoverFromReuse(c1, c2, enc.encode(guess.value));
		const ok = rec.length > 0 && toHex(rec) === toHex(b2.slice(0, rec.length));
		return { c1, c2, cx, mx, eq, rec, ok };
	}
	const p1 = splitBlocks(pad(b1));
	const p2 = splitBlocks(pad(b2));
	const k1 = splitBlocks(c1);
	const k2 = splitBlocks(c2);
	const n = Math.min(p1.length, p2.length);
	const pre = equalPrefixBlocks(k1, k2);
	const prePt = equalPrefixBlocks(p1, p2);
	const summary = Array.from({ length: n }, (_, i) => `Block ${i + 1}: plaintext ${i < prePt ? 'equal' : 'different'}, ciphertext ${i < pre ? 'equal' : 'different'}.`).join(' ');
	return { k1, k2, pre, summary };
});
</script>

<template>
	<div class="mp not-content vp-raw">
		<section :aria-labelledby="`${uid}-enc`">
			<p class="mp-title" :id="`${uid}-enc`">1. Encrypt</p>
			<div class="mp-controls">
				<label class="mp-field mp-wide">
					<span>Plaintext</span>
					<input v-model="text" type="text" maxlength="64" @input="reset" />
				</label>
				<label class="mp-field">
					<span>Mode</span>
					<select v-model="mode" @change="reset">
						<option value="ecb">ECB</option>
						<option value="cbc">CBC</option>
						<option value="ctr">CTR</option>
					</select>
				</label>
			</div>
			<div class="mp-kv">
				<span class="mp-k">Key (AES-128)</span>
				<code>{{ toHex(key) }}</code>
				<button type="button" @click="key = randomBytes(16); reset()">New random key</button>
			</div>
			<div class="mp-kv">
				<span class="mp-k">{{ mode === 'ctr' ? 'IV / nonce' : 'IV' }}</span>
				<code v-if="usesIv">{{ toHex(iv) }}</code>
				<span v-else class="mp-dim">not used in ECB</span>
				<button type="button" :disabled="!usesIv" @click="iv = randomBytes(16); reset()">New IV</button>
			</div>

			<p class="mp-sub">Plaintext blocks{{ mode === 'ctr' ? ', CTR needs no padding' : ', padded with PKCS#7' }}</p>
			<MpRow v-for="(b, i) in ptBlocks" :key="i" :label="`P${i + 1}`" :bytes="b" :pad-from="Math.max(0, pt.length - i * BLOCK)" :tag="padTag(i)" />
			<p class="mp-sub">Ciphertext blocks{{ usesIv ? ', IV sent in front' : '' }}</p>
			<MpRow v-if="usesIv" label="IV" :bytes="iv" />
			<MpRow v-for="(b, i) in ctBlocks" :key="i" :label="`C${i + 1}`" :bytes="b" :tag="ctTag(i)" />
			<p class="mp-note" aria-live="polite">{{ encNote }}</p>
		</section>

		<section :aria-labelledby="`${uid}-tam`">
			<p class="mp-title" :id="`${uid}-tam`">2. Tamper</p>
			<p class="mp-help">Click a byte of the {{ usesIv ? 'IV or ' : '' }}ciphertext to flip its lowest bit. Click again to undo.</p>
			<MpRow v-if="usesIv" label="IV" :bytes="badWire.slice(0, BLOCK)" :flipped="flippedAt(0, BLOCK)" interactive @flip="toggle" />
			<MpRow
				v-for="(b, i) in wireBlocks"
				:key="i"
				:label="`C${i + 1}`"
				:bytes="b"
				:flipped="flippedAt(ivLen + i * BLOCK, BLOCK)"
				interactive
				@flip="(j: number) => toggle(ivLen + i * BLOCK + j)"
			/>
			<div class="mp-actions">
				<button type="button" :disabled="flips.length === 0" @click="reset">Reset</button>
				<span class="mp-dim">{{ plural(flips.length, 'bit') }} flipped</span>
			</div>
			<p class="mp-sub">Decrypted</p>
			<MpRow v-for="(r, i) in decRows" :key="i" :label="`P${i + 1}`" :bytes="r.b" :changed="r.d" :pad-from="Math.max(0, pt.length - i * BLOCK)" :tag="r.tag" />
			<p class="mp-text">Text: <code>{{ printable(bad.raw) }}</code></p>
			<div class="mp-note" aria-live="polite">
				<p v-if="flips.length === 0">Nothing tampered yet: decryption gives back the plaintext.</p>
				<template v-else>
					<p>
						{{ changedBlocks.length ? `Changed plaintext blocks: ${list(changedBlocks, 'P')}.` : 'No plaintext block changed.' }} {{ explain(mode, ivFlipped) }}
					</p>
					<p v-if="bad.padding === 'invalid'" class="mp-warn">
						<strong>Padding is invalid</strong> ({{ bad.reason }}). A receiver would reject this message. If an attacker can learn whether padding was valid, that single bit leaks plaintext: the padding-oracle idea (homework 1).
					</p>
				</template>
			</div>
		</section>

		<section :aria-labelledby="`${uid}-img`">
			<p class="mp-title" :id="`${uid}-img`">3. Image</p>
			<p class="mp-help">Each pixel is 4 bytes, so one cipher block covers 4 pixels. Ciphertext bytes are shown as pixel colors, same key.</p>
			<div class="mp-figs">
				<figure>
					<MpPixels :data="img" label="Original image: a padlock" />
					<figcaption>Original</figcaption>
				</figure>
				<figure>
					<MpPixels :data="imgEcb" label="The padlock encrypted with ECB: the outline is still visible" />
					<figcaption>ECB: outline stays</figcaption>
				</figure>
				<figure>
					<MpPixels :data="imgOther" :label="`The padlock encrypted with ${MODE_NAME[imgMode]}: looks like noise`" />
					<figcaption>
						<label class="mp-inline">
							<span class="mp-sr">Second mode</span>
							<select v-model="imgMode">
								<option value="cbc">CBC</option>
								<option value="ctr">CTR</option>
							</select>
						</label>
						: noise
					</figcaption>
				</figure>
			</div>
			<p class="mp-note">Equal blocks (flat areas) give equal ECB ciphertext, so the shape survives. CBC and CTR hide it.</p>
		</section>

		<section :aria-labelledby="`${uid}-reuse`">
			<p class="mp-title" :id="`${uid}-reuse`">4. Reuse the IV or nonce</p>
			<p class="mp-help">Two messages under the same key. Uses the key and IV from part 1.</p>
			<div class="mp-reuse-controls">
				<label class="mp-field">
					<span>Mode</span>
					<select v-model="rmode">
						<option value="ctr">CTR (nonce)</option>
						<option value="cbc">CBC (IV)</option>
					</select>
				</label>
				<label class="mp-field">
					<span>IV for m′</span>
					<select :value="same ? 'same' : 'fresh'" @change="setSame">
						<option value="same">Same IV</option>
						<option value="fresh">Fresh IV</option>
					</select>
				</label>
				<label class="mp-field mp-wide">
					<span>m</span>
					<input v-model="m1" type="text" maxlength="32" />
				</label>
				<label class="mp-field mp-wide">
					<span>m′</span>
					<input v-model="m2" type="text" maxlength="32" />
				</label>
			</div>
			<p class="mp-text">IV for m: <code>{{ toHex(iv) }}</code> (from part 1)<br />IV for m′: <code>{{ toHex(iv2) }}</code> ({{ same ? 'same' : 'fresh' }})</p>
			<template v-if="'cx' in reuse">
				<p class="mp-sub">Ciphertext c of m</p>
				<MpRow v-for="(b, i) in splitBlocks(reuse.c1)" :key="`a${i}`" :label="`B${i + 1}`" :bytes="b" />
				<p class="mp-sub">Ciphertext c′ of m′</p>
				<MpRow v-for="(b, i) in splitBlocks(reuse.c2)" :key="`b${i}`" :label="`B${i + 1}`" :bytes="b" />
				<p class="mp-sub">c ⊕ c′</p>
				<MpRow v-for="(b, i) in splitBlocks(reuse.cx)" :key="`c${i}`" :label="`B${i + 1}`" :bytes="b" />
				<p class="mp-sub">m ⊕ m′</p>
				<MpRow v-for="(b, i) in splitBlocks(reuse.mx)" :key="`d${i}`" :label="`B${i + 1}`" :bytes="b" />
				<p :class="`mp-eq${reuse.eq ? ' is-yes' : ''}`" aria-live="polite">{{ reuse.eq ? '≡ c ⊕ c′ equals m ⊕ m′' : '≠ c ⊕ c′ differs from m ⊕ m′' }}</p>
				<p class="mp-help">{{ same ? 'Same key and nonce give the same keystream z, so c ⊕ c′ = m ⊕ m′ and the keystream cancels. Whoever knows m learns m′.' : 'A fresh nonce gives a different keystream, so c ⊕ c′ no longer equals m ⊕ m′.' }}</p>
				<label class="mp-field mp-wide">
					<span>Your guess for m (the attacker knows or guesses it)</span>
					<input v-model="guess" type="text" maxlength="32" />
				</label>
				<p class="mp-text" aria-live="polite">
					c ⊕ c′ ⊕ guess = <code>{{ printable(reuse.rec) }}</code> {{ reuse.ok ? '≡ equals m′, recovered without the key' : '≠ not m′' }}
				</p>
			</template>
			<template v-else>
				<p class="mp-sub">Ciphertext of m</p>
				<MpRow v-for="(b, i) in reuse.k1" :key="`e${i}`" :label="`C${i + 1}`" :bytes="b" />
				<p class="mp-sub">Ciphertext of m′</p>
				<MpRow v-for="(b, i) in reuse.k2" :key="`f${i}`" :label="`C${i + 1}`" :bytes="b" :tag="i < reuse.pre ? `≡ same as C${i + 1} of m` : undefined" />
				<p class="mp-text">{{ reuse.summary }}</p>
				<p class="mp-help">{{ same ? 'Same IV: equal leading plaintext blocks give equal leading ciphertext blocks, so reuse leaks the common prefix. Once the blocks differ, chaining makes the rest differ.' : 'A fresh IV changes every ciphertext block, so equal prefixes no longer show.' }}</p>
				<button type="button" @click="m2 = m1.slice(0, 16) + m2.slice(16)">Make first blocks equal</button>
			</template>
		</section>
	</div>
</template>
