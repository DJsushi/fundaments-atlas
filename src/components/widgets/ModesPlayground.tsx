import { useEffect, useId, useMemo, useRef, useState } from 'preact/hooks';
import './ModesPlayground.css';
import {
	BLOCK, IMG_SIZE, concat, decrypt, diffBlocks, diffBytes, encrypt, encryptPixels, pad, firstEqualBlock, flipBit, hexToBytes, equalPrefixBlocks, recoverFromReuse, xorBytes,
	makePadlock, splitBlocks, toHex, type Mode,
} from '../../lib/modes.ts';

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

type RowProps = {
	label: string;
	bytes: Uint8Array;
	/** index of first padding byte inside this row (cells from there on are marked "pad") */
	padFrom?: number;
	changed?: Set<number>;
	flipped?: Set<number>;
	/** makes the cells buttons; receives the index inside the row */
	onFlip?: (i: number) => void;
	tag?: string;
};

function Row({ label, bytes, padFrom = Infinity, changed, flipped, onFlip, tag }: RowProps) {
	return (
		<div class="mp-row">
			<span class="mp-label">{label}</span>
			<span class="mp-cells">
				{Array.from(bytes, (v, i) => {
					const cls = `mp-cell${i >= padFrom ? ' is-pad' : ''}${changed?.has(i) ? ' is-changed' : ''}${flipped?.has(i) ? ' is-flipped' : ''}`;
					return onFlip ? (
						<button type="button" class={cls} aria-pressed={flipped?.has(i) ?? false} aria-label={`${label} byte ${i + 1}, value ${hex2(v)}: flip lowest bit`} onClick={() => onFlip(i)}>
							{hex2(v)}
						</button>
					) : (
						<span class={cls}>{hex2(v)}</span>
					);
				})}
			</span>
			{tag && <span class="mp-tag">{tag}</span>}
		</div>
	);
}

function Pixels({ data, label }: { data: Uint8Array; label: string }) {
	const ref = useRef<HTMLCanvasElement>(null);
	useEffect(() => {
		const ctx = ref.current?.getContext('2d');
		if (ctx) ctx.putImageData(new ImageData(new Uint8ClampedArray(data), IMG_SIZE, IMG_SIZE), 0, 0);
	}, [data]);
	return <canvas ref={ref} class="mp-canvas" width={IMG_SIZE} height={IMG_SIZE} role="img" aria-label={label} />;
}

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

function Blocks({ title, bytes }: { title: string; bytes: Uint8Array }) {
	return (
		<>
			<p class="mp-sub">{title}</p>
			{splitBlocks(bytes).map((b, i) => <Row key={i} label={`B${i + 1}`} bytes={b} />)}
		</>
	);
}

function Reuse({ keyBytes, iv }: { keyBytes: Uint8Array; iv: Uint8Array }) {
	const [rmode, setRmode] = useState<'ctr' | 'cbc'>('ctr');
	const [m1, setM1] = useState('ATTACK AT DAWN!!');
	const [m2, setM2] = useState('RETREAT AT NOON!');
	const [same, setSame] = useState(true);
	const [fresh, setFresh] = useState(FRESH_IV);
	const [guess, setGuess] = useState('ATTACK AT DAWN!!');
	const iv2 = same ? iv : fresh;
	const b1 = enc.encode(m1);
	const b2 = enc.encode(m2);
	const c1 = encrypt(rmode, keyBytes, iv, b1);
	const c2 = encrypt(rmode, keyBytes, iv2, b2);

	let body;
	if (rmode === 'ctr') {
		const cx = xorBytes(c1, c2);
		const mx = xorBytes(b1, b2);
		const eq = toHex(cx) === toHex(mx) && cx.length > 0;
		const rec = recoverFromReuse(c1, c2, enc.encode(guess));
		const ok = rec.length > 0 && toHex(rec) === toHex(b2.slice(0, rec.length));
		body = (
			<>
				<Blocks title="Ciphertext c of m" bytes={c1} />
				<Blocks title="Ciphertext c′ of m′" bytes={c2} />
				<Blocks title="c ⊕ c′" bytes={cx} />
				<Blocks title="m ⊕ m′" bytes={mx} />
				<p class={`mp-eq${eq ? ' is-yes' : ''}`} aria-live="polite">{eq ? '≡ c ⊕ c′ equals m ⊕ m′' : '≠ c ⊕ c′ differs from m ⊕ m′'}</p>
				<p class="mp-help">{same ? 'Same key and nonce give the same keystream z, so c ⊕ c′ = m ⊕ m′ and the keystream cancels. Whoever knows m learns m′.' : 'A fresh nonce gives a different keystream, so c ⊕ c′ no longer equals m ⊕ m′.'}</p>
				<label class="mp-field mp-wide">
					<span>Your guess for m (the attacker knows or guesses it)</span>
					<input type="text" value={guess} maxLength={32} onInput={(e) => setGuess(e.currentTarget.value)} />
				</label>
				<p class="mp-text" aria-live="polite">
					c ⊕ c′ ⊕ guess = <code>{printable(rec)}</code> {ok ? '≡ equals m′, recovered without the key' : '≠ not m′'}
				</p>
			</>
		);
	} else {
		const p1 = splitBlocks(pad(b1));
		const p2 = splitBlocks(pad(b2));
		const k1 = splitBlocks(c1);
		const k2 = splitBlocks(c2);
		const n = Math.min(p1.length, p2.length);
		const pre = equalPrefixBlocks(k1, k2);
		const prePt = equalPrefixBlocks(p1, p2);
		body = (
			<>
				<p class="mp-sub">Ciphertext of m</p>
				{k1.map((b, i) => <Row key={i} label={`C${i + 1}`} bytes={b} />)}
				<p class="mp-sub">Ciphertext of m′</p>
				{k2.map((b, i) => <Row key={i} label={`C${i + 1}`} bytes={b} tag={i < pre ? `≡ same as C${i + 1} of m` : undefined} />)}
				<p class="mp-text">
					{Array.from({ length: n }, (_, i) => `Block ${i + 1}: plaintext ${i < prePt ? 'equal' : 'different'}, ciphertext ${i < pre ? 'equal' : 'different'}.`).join(' ')}
				</p>
				<p class="mp-help">{same ? 'Same IV: equal leading plaintext blocks give equal leading ciphertext blocks, so reuse leaks the common prefix. Once the blocks differ, chaining makes the rest differ.' : 'A fresh IV changes every ciphertext block, so equal prefixes no longer show.'}</p>
				<button type="button" onClick={() => setM2(m1.slice(0, 16) + m2.slice(16))}>Make first blocks equal</button>
			</>
		);
	}

	return (
		<>
			<div class="mp-reuse-controls">
				<label class="mp-field">
					<span>Mode</span>
					<select value={rmode} onChange={(e) => setRmode(e.currentTarget.value as 'ctr' | 'cbc')}>
						<option value="ctr">CTR (nonce)</option>
						<option value="cbc">CBC (IV)</option>
					</select>
				</label>
				<label class="mp-field">
					<span>IV for m′</span>
					<select value={same ? 'same' : 'fresh'} onChange={(e) => { const s = e.currentTarget.value === 'same'; setSame(s); if (!s) setFresh(randomBytes(16)); }}>
						<option value="same">Same IV</option>
						<option value="fresh">Fresh IV</option>
					</select>
				</label>
				<label class="mp-field mp-wide">
					<span>m</span>
					<input type="text" value={m1} maxLength={32} onInput={(e) => setM1(e.currentTarget.value)} />
				</label>
				<label class="mp-field mp-wide">
					<span>m′</span>
					<input type="text" value={m2} maxLength={32} onInput={(e) => setM2(e.currentTarget.value)} />
				</label>
			</div>
			<p class="mp-text">IV for m: <code>{toHex(iv)}</code> (from part 1)<br />IV for m′: <code>{toHex(iv2)}</code> ({same ? 'same' : 'fresh'})</p>
			{body}
		</>
	);
}

export default function ModesPlayground() {
	const uid = useId();
	const [text, setText] = useState(START_TEXT);
	const [mode, setMode] = useState<Mode>('ecb');
	const [key, setKey] = useState(START_KEY);
	const [iv, setIv] = useState(START_IV);
	const [flips, setFlips] = useState<number[]>([]); // indexes into the transmitted bytes (IV || ciphertext) whose lowest bit is flipped
	const [imgMode, setImgMode] = useState<Mode>('cbc');

	const usesIv = mode !== 'ecb';
	const pt = useMemo(() => new TextEncoder().encode(text), [text]);
	const ct = useMemo(() => encrypt(mode, key, iv, pt), [mode, key, iv, pt]);
	const ptBlocks = useMemo(() => splitBlocks(mode === 'ctr' ? pt : pad(pt)), [mode, pt]);
	const ctBlocks = useMemo(() => splitBlocks(ct), [ct]);
	const ptDup = firstEqualBlock(ptBlocks);
	const ctDup = firstEqualBlock(ctBlocks);
	const padLen = mode === 'ctr' ? 0 : BLOCK - (pt.length % BLOCK);

	// Tamper: the bytes on the wire are IV || ciphertext (ECB has no IV).
	const ivLen = usesIv ? BLOCK : 0;
	const wire = useMemo(() => (usesIv ? concat(iv, ct) : ct), [usesIv, iv, ct]);
	const badWire = useMemo(() => flips.reduce((w, i) => (i < w.length ? flipBit(w, i) : w), wire), [wire, flips]);
	const good = useMemo(() => decrypt(mode, key, iv, ct), [mode, key, iv, ct]);
	const bad = useMemo(() => decrypt(mode, key, badWire.slice(0, ivLen), badWire.slice(ivLen)), [mode, key, badWire, ivLen]);
	const goodBlocks = splitBlocks(good.raw);
	const badBlocks = splitBlocks(bad.raw);
	const changedBlocks = diffBlocks(goodBlocks, badBlocks);
	const ivFlipped = flips.some((i) => i < ivLen);

	const reset = () => setFlips([]);
	const toggle = (i: number) => setFlips((f) => (f.includes(i) ? f.filter((x) => x !== i) : [...f, i]));
	const flippedAt = (offset: number, len: number) => new Set(flips.filter((i) => i >= offset && i < offset + len).map((i) => i - offset));

	// Image: same key for every mode.
	const img = useMemo(() => makePadlock(), []);
	const imgEcb = useMemo(() => encryptPixels('ecb', key, iv, img), [key, iv, img]);
	const imgOther = useMemo(() => encryptPixels(imgMode, key, iv, img), [imgMode, key, iv, img]);

	const eqGroups = ctBlocks.filter((_, i) => ctDup[i] !== i).length;
	const ptHasDup = ptBlocks.some((_, i) => ptDup[i] !== i);

	return (
		<div class="mp not-content">
			<section aria-labelledby={`${uid}-enc`}>
				<p class="mp-title" id={`${uid}-enc`}>1. Encrypt</p>
				<div class="mp-controls">
					<label class="mp-field mp-wide">
						<span>Plaintext</span>
						<input type="text" value={text} maxLength={64} onInput={(e) => { setText(e.currentTarget.value); reset(); }} />
					</label>
					<label class="mp-field">
						<span>Mode</span>
						<select value={mode} onChange={(e) => { setMode(e.currentTarget.value as Mode); reset(); }}>
							<option value="ecb">ECB</option>
							<option value="cbc">CBC</option>
							<option value="ctr">CTR</option>
						</select>
					</label>
				</div>
				<div class="mp-kv">
					<span class="mp-k">Key (AES-128)</span>
					<code>{toHex(key)}</code>
					<button type="button" onClick={() => { setKey(randomBytes(16)); reset(); }}>New random key</button>
				</div>
				<div class="mp-kv">
					<span class="mp-k">{mode === 'ctr' ? 'IV / nonce' : 'IV'}</span>
					{usesIv ? <code>{toHex(iv)}</code> : <span class="mp-dim">not used in ECB</span>}
					<button type="button" disabled={!usesIv} onClick={() => { setIv(randomBytes(16)); reset(); }}>New IV</button>
				</div>

				<p class="mp-sub">Plaintext blocks{mode === 'ctr' ? ', CTR needs no padding' : ', padded with PKCS#7'}</p>
				{ptBlocks.map((b, i) => (
					<Row key={i} label={`P${i + 1}`} bytes={b} padFrom={Math.max(0, pt.length - i * BLOCK)} tag={mode !== 'ctr' && i === ptBlocks.length - 1 ? (padLen === BLOCK ? 'pad: a full block of 0x10' : `pad: ${plural(padLen, 'byte')} of 0x${hex2(padLen)}`) : undefined} />
				))}
				<p class="mp-sub">Ciphertext blocks{usesIv ? ', IV sent in front' : ''}</p>
				{usesIv && <Row label="IV" bytes={iv} />}
				{ctBlocks.map((b, i) => (
					<Row key={i} label={`C${i + 1}`} bytes={b} tag={ctDup[i] !== i ? `≡ same as C${ctDup[i] + 1}` : mode === 'ecb' && ctDup.some((d, j) => d === i && j !== i) ? '≡ repeated below' : undefined} />
				))}
				<p class="mp-note" aria-live="polite">
					{mode === 'ecb' && eqGroups > 0
						? `ECB leak: equal plaintext blocks give equal ciphertext blocks (${list(ctBlocks.map((_, i) => i).filter((i) => ctDup[i] !== i), 'C')} repeats an earlier block). An observer sees the repeat without the key.`
						: ptHasDup
							? `Plaintext blocks repeat, but no ciphertext blocks are equal in ${MODE_NAME[mode]}.`
							: 'No repeated plaintext blocks. Use a text with a repeat, such as the default, to see the ECB leak.'}
				</p>
			</section>

			<section aria-labelledby={`${uid}-tam`}>
				<p class="mp-title" id={`${uid}-tam`}>2. Tamper</p>
				<p class="mp-help">Click a byte of the {usesIv ? 'IV or ' : ''}ciphertext to flip its lowest bit. Click again to undo.</p>
				{usesIv && <Row label="IV" bytes={badWire.slice(0, BLOCK)} flipped={flippedAt(0, BLOCK)} onFlip={(i) => toggle(i)} />}
				{splitBlocks(badWire.slice(ivLen)).map((b, i) => (
					<Row key={i} label={`C${i + 1}`} bytes={b} flipped={flippedAt(ivLen + i * BLOCK, BLOCK)} onFlip={(j) => toggle(ivLen + i * BLOCK + j)} />
				))}
				<div class="mp-actions">
					<button type="button" onClick={reset} disabled={flips.length === 0}>Reset</button>
					<span class="mp-dim">{plural(flips.length, 'bit')} flipped</span>
				</div>
				<p class="mp-sub">Decrypted</p>
				{badBlocks.map((b, i) => {
					const g = goodBlocks[i] ?? new Uint8Array(0);
					const d = new Set(diffBytes(g, b));
					const bits = Array.from(d).reduce((n, j) => n + bitCount((g[j] ?? 0) ^ b[j]), 0);
					return <Row key={i} label={`P${i + 1}`} bytes={b} changed={d} padFrom={Math.max(0, pt.length - i * BLOCK)} tag={d.size ? `changed: ${plural(d.size, 'byte')}, ${plural(bits, 'bit')}` : undefined} />;
				})}
				<p class="mp-text">Text: <code>{printable(bad.raw)}</code></p>
				<div class="mp-note" aria-live="polite">
					{flips.length === 0 ? (
						<p>Nothing tampered yet: decryption gives back the plaintext.</p>
					) : (
						<>
							<p>
								{changedBlocks.length ? `Changed plaintext blocks: ${list(changedBlocks, 'P')}.` : 'No plaintext block changed.'} {explain(mode, ivFlipped)}
							</p>
							{bad.padding === 'invalid' && (
								<p class="mp-warn">
									<strong>Padding is invalid</strong> ({bad.reason}). A receiver would reject this message. If an attacker can learn whether padding was valid, that single bit leaks plaintext: the padding-oracle idea (homework 1).
								</p>
							)}
						</>
					)}
				</div>
			</section>

			<section aria-labelledby={`${uid}-img`}>
				<p class="mp-title" id={`${uid}-img`}>3. Image</p>
				<p class="mp-help">Each pixel is 4 bytes, so one cipher block covers 4 pixels. Ciphertext bytes are shown as pixel colors, same key.</p>
				<div class="mp-figs">
					<figure>
						<Pixels data={img} label="Original image: a padlock" />
						<figcaption>Original</figcaption>
					</figure>
					<figure>
						<Pixels data={imgEcb} label="The padlock encrypted with ECB: the outline is still visible" />
						<figcaption>ECB: outline stays</figcaption>
					</figure>
					<figure>
						<Pixels data={imgOther} label={`The padlock encrypted with ${MODE_NAME[imgMode]}: looks like noise`} />
						<figcaption>
							<label class="mp-inline">
								<span class="mp-sr">Second mode</span>
								<select value={imgMode} onChange={(e) => setImgMode(e.currentTarget.value as Mode)}>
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

			<section aria-labelledby={`${uid}-reuse`}>
				<p class="mp-title" id={`${uid}-reuse`}>4. Reuse the IV or nonce</p>
				<p class="mp-help">Two messages under the same key. Uses the key and IV from part 1.</p>
				<Reuse keyBytes={key} iv={iv} />
			</section>
		</div>
	);
}
