import { useId, useMemo, useState } from 'preact/hooks';
import katex from 'katex';
import './FeistelViewer.css';
import {
	F, MAX_ROUNDS, avalanche, encrypt, findCollision, flipBit, join, keyOrder, popcount, roundKeys, split, trace, type Mode, type State,
} from '../../lib/feistel.ts';

const tex = (t: string) => <span dangerouslySetInnerHTML={{ __html: katex.renderToString(t, { throwOnError: false }) }} />;
const h2 = (x: number) => x.toString(16).padStart(2, '0');
const h4 = (x: number) => x.toString(16).padStart(4, '0');
const sub = (i: number) => '₀₁₂₃₄₅₆₇₈'[i];
const bit = (x: number, j: number, width: number) => (x >> (width - 1 - j)) & 1;
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;

// Ladder geometry, in SVG units (the SVG scales to its column).
const W = 340, CW = 17, G = 1, HALF = 8 * CW + 7 * G, LX = 4, RX = W - 4 - HALF, LC = LX + HALF / 2, RC = RX + HALF / 2;
const TOP = 18, BLOCK = 82;
const Y = (i: number) => TOP + i * BLOCK;

function Half({ x, y, v, mask, shown }: { x: number; y: number; v: number; mask: number; shown: boolean }) {
	return (
		<g>
			{Array.from({ length: 8 }, (_, j) => {
				const diff = shown && bit(mask, j, 8) === 1;
				const cx = x + j * (CW + G);
				return (
					<g key={j}>
						<rect class={`fv-cell${diff ? ' is-diff' : ''}${shown ? '' : ' is-hidden'}`} x={cx} y={y + 12} width={CW} height={16} rx={2} />
						{shown && <text class={`fv-bit${diff ? ' is-diff' : ''}`} x={cx + CW / 2} y={y + 24} text-anchor="middle">{bit(v, j, 8)}</text>}
						{diff && <line class="fv-under" x1={cx + 4} x2={cx + CW - 4} y1={y + 26.5} y2={y + 26.5} />}
					</g>
				);
			})}
		</g>
	);
}

function Row({ i, s, mask, shown }: { i: number; s: State; mask: number; shown: boolean }) {
	const y = Y(i);
	return (
		<g>
			<text class="fv-lab" x={LX} y={y + 9}>{`L${sub(i)} = ${shown ? '0x' + h2(s.L) : '·'}`}</text>
			<text class="fv-lab" x={RX} y={y + 9}>{`R${sub(i)} = ${shown ? '0x' + h2(s.R) : '·'}`}</text>
			<Half x={LX} y={y} v={s.L} mask={mask >> 8} shown={shown} />
			<Half x={RX} y={y} v={s.R} mask={mask & 0xff} shown={shown} />
		</g>
	);
}

function Round({ i, s, k, kIdx, active, done }: { i: number; s: State; k: number; kIdx: number; active: boolean; done: boolean }) {
	const y = Y(i - 1);
	const next = Y(i) + 11;
	return (
		<g class={done ? undefined : 'fv-pending'}>
			{active && <rect class="fv-active" x={1} y={y + 31} width={W - 2} height={BLOCK - 36} rx={4} />}
			<text class={`fv-lab${active ? ' is-active' : ''}`} x={7} y={y + 46}>{`${active ? '▸ ' : ''}Round ${i}`}</text>
			<path class="fv-wire" d={`M${LC} ${y + 28}V${y + 41}`} marker-end="url(#fv-arrow)" />
			<circle class="fv-xor" cx={LC} cy={y + 48} r={7} />
			<path class="fv-xor-plus" d={`M${LC - 4.5} ${y + 48}h9M${LC} ${y + 43.5}v9`} />
			<path class="fv-wire" d={`M${RC} ${y + 28}V${y + 62}`} />
			<circle class="fv-dot" cx={RC} cy={y + 48} r={2.2} />
			<path class="fv-wire" d={`M${RC} ${y + 48}H237`} marker-end="url(#fv-arrow)" />
			<rect class="fv-f" x={105} y={y + 36} width={130} height={25} rx={3} />
			<text class="fv-ftxt" x={170} y={y + 46.5} text-anchor="middle">{`F(k${sub(kIdx)} = 0x${h2(k)}, R${sub(i - 1)})`}</text>
			<text class="fv-ftxt" x={170} y={y + 57} text-anchor="middle">{done ? `= 0x${h2(F(k, s.R))}` : '= ?'}</text>
			<path class="fv-wire" d={`M103 ${y + 48}H${LC + 8.5}`} marker-end="url(#fv-arrow)" />
			<path class="fv-wire" d={`M${LC} ${y + 55}V${y + 62}L${RC} ${next}`} marker-end="url(#fv-arrow)" />
			<path class="fv-wire" d={`M${RC} ${y + 62}L${LC} ${next}`} marker-end="url(#fv-arrow)" />
		</g>
	);
}

function Meter({ n }: { n: number }) {
	return (
		<span class="fv-meter" aria-hidden="true">
			{Array.from({ length: 16 }, (_, j) => <i key={j} class={j < n ? 'on' : ''} />)}
		</span>
	);
}

const START_PT = 0xc0de;

export default function FeistelViewer() {
	const uid = useId();
	const [key, setKey] = useState('atlas');
	const [n, setN] = useState(4);
	const [mode, setMode] = useState<Mode>('encrypt');
	const [ptText, setPtText] = useState(h4(START_PT));
	const [pt, setPt] = useState(START_PT);
	const [flip, setFlip] = useState<number | null>(2);
	const [step, setStep] = useState(4);

	const keys = useMemo(() => roundKeys(key, n), [key, n]);
	const used = keyOrder(keys, mode);
	const ct = useMemo(() => encrypt(pt, keys), [pt, keys]);
	const input = mode === 'encrypt' ? pt : ct;
	const shownInput = flip === null ? input : flipBit(input, flip);
	const base = useMemo(() => trace(mode, input, keys), [mode, input, keys]);
	const run = useMemo(() => trace(mode, shownInput, keys), [mode, shownInput, keys]);
	const av = useMemo(() => (flip === null ? null : avalanche(mode, input, flip, keys)), [mode, input, flip, keys]);
	const kIdx = (i: number) => (mode === 'encrypt' ? i : n + 1 - i); // ladder round i uses key k_kIdx(i)

	const active = Math.min(step, n);
	const sIdx = Math.max(active - 1, 0);
	const coll = findCollision(used[Math.max(active, 1) - 1]);
	const recovered = mode === 'decrypt' && flip === null && run.output === pt;
	const diffOut = av ? popcount(av.outputMask) : 0;

	const setBlock = (v: number) => { setPt(v); setPtText(h4(v)); };
	const onHex = (t: string) => { setPtText(t); if (/^[0-9a-fA-F]{4}$/.test(t)) setPt(parseInt(t, 16)); };
	const setRounds = (v: number) => { setN(v); setStep(v); };

	let caption: string;
	if (active === 0) {
		const s = run.states[0];
		caption = `${mode === 'encrypt' ? 'Plaintext' : 'Ciphertext with its halves swapped'}: L₀ = 0x${h2(s.L)}, R₀ = 0x${h2(s.R)}. Press Next round to run round 1.`;
	} else {
		const s = run.states[sIdx], t = run.states[active];
		caption = `Round ${active} uses k${sub(kIdx(active))} = 0x${h2(used[sIdx])}. F(k${sub(kIdx(active))}, R${sub(sIdx)}) = F(0x${h2(used[sIdx])}, 0x${h2(s.R)}) = 0x${h2(F(used[sIdx], s.R))}. So L${sub(active)} = R${sub(sIdx)} = 0x${h2(t.L)} and R${sub(active)} = 0x${h2(s.L)} ⊕ 0x${h2(F(used[sIdx], s.R))} = 0x${h2(t.R)}.`;
		if (av) caption += ` ${av.counts[active]} of 16 state bits differ from the unflipped run.`;
	}

	return (
		<div class="fv not-content">
			<p class="fv-title">Feistel ladder: 16-bit toy cipher</p>
			<div class="fv-controls">
				<label class="fv-field fv-grow">
					<span>Key (any text)</span>
					<input type="text" value={key} maxLength={24} onInput={(e) => setKey(e.currentTarget.value)} />
				</label>
				<label class="fv-field">
					<span>Plaintext, 4 hex digits</span>
					<input type="text" class="fv-hex" value={ptText} maxLength={4} spellcheck={false} aria-invalid={!/^[0-9a-fA-F]{4}$/.test(ptText)} onInput={(e) => onHex(e.currentTarget.value)} />
				</label>
				<label class="fv-field fv-range">
					<span>Rounds: {n}</span>
					<input type="range" min={1} max={MAX_ROUNDS} value={n} onInput={(e) => setRounds(+e.currentTarget.value)} />
				</label>
			</div>
			<div class="fv-controls">
				<div role="group" aria-labelledby={`${uid}-mode`} class="fv-seg">
					<span id={`${uid}-mode`} class="fv-sr">Direction</span>
					<button type="button" aria-pressed={mode === 'encrypt'} onClick={() => setMode('encrypt')}>Encrypt</button>
					<button type="button" aria-pressed={mode === 'decrypt'} onClick={() => setMode('decrypt')}>Decrypt</button>
				</div>
				<button type="button" onClick={() => setBlock(Math.floor(Math.random() * 0x10000))}>Random plaintext</button>
			</div>

			<p class="fv-sub" id={`${uid}-in`}>
				{mode === 'encrypt' ? 'Plaintext' : 'Ciphertext (the encryption of that plaintext)'} entering the ladder: 0x{h4(shownInput)}. Click a bit to flip it.
			</p>
			<div class="fv-in" role="group" aria-labelledby={`${uid}-in`}>
				{Array.from({ length: 16 }, (_, i) => (
					<button type="button" key={i} class={`fv-ibit${flip === i ? ' is-diff' : ''}${i === 8 ? ' gap' : ''}`} aria-pressed={flip === i}
						aria-label={`Bit ${i + 1} of 16, value ${bit(shownInput, i, 16)}${flip === i ? ', flipped' : ''}: ${flip === i ? 'undo flip' : 'flip'}`} onClick={() => setFlip(flip === i ? null : i)}>
						{bit(shownInput, i, 16)}
					</button>
				))}
			</div>

			<div class="fv-main">
				<div class="fv-pic">
					<div class="fv-steps">
						<button type="button" onClick={() => setStep(0)} disabled={active === 0}>Reset</button>
						<button type="button" onClick={() => setStep(active - 1)} disabled={active === 0}>Previous round</button>
						<button type="button" onClick={() => setStep(active + 1)} disabled={active === n}>Next round</button>
						<button type="button" onClick={() => setStep(n)} disabled={active === n}>Show all</button>
						<span class="fv-dim">Step {active} of {n}</span>
					</div>
					<svg class="fv-svg" viewBox={`0 0 ${W} ${Y(n) + 52}`} role="img" aria-label={`Feistel ladder with ${n} rounds, ${mode === 'encrypt' ? 'encrypting' : 'decrypting'}. Details are in the text below.`}>
						<defs>
							<marker id="fv-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
								<path class="fv-head" d="M0 0L8 4L0 8z" />
							</marker>
						</defs>
						{mode === 'decrypt' && <text class="fv-lab" x={LX} y={10}>Input halves swapped on entry (c = L ‖ R enters as R ‖ L)</text>}
						{Array.from({ length: n }, (_, j) => (
							<Round key={j} i={j + 1} s={run.states[j]} k={used[j]} kIdx={kIdx(j + 1)} active={active === j + 1} done={active >= j + 1} />
						))}
						{run.states.map((s, i) => <Row key={i} i={i} s={s} mask={av ? av.masks[i] : 0} shown={i <= active} />)}
						<text class="fv-lab" x={LX} y={Y(n) + 44}>
							{active === n
								? mode === 'encrypt' ? `Output: ciphertext = L${sub(n)} ‖ R${sub(n)} = 0x${h4(run.output)}` : `Swap halves: plaintext = R${sub(n)} ‖ L${sub(n)} = 0x${h4(run.output)}`
								: 'Output appears after the last round.'}
						</text>
					</svg>
					<p class="fv-note" aria-live="polite">{caption}</p>
					<p class="fv-note" aria-live="polite">
						{mode === 'encrypt'
							? `E(0x${h4(shownInput)}) = 0x${h4(run.output)}${av ? `: ${diffOut} of 16 output bits differ from the unflipped run (0x${h4(base.output)}).` : '.'}`
							: `D(0x${h4(shownInput)}) = 0x${h4(run.output)}${recovered ? ': equal to the plaintext 0x' + h4(pt) + ', recovered with the same ladder and the keys in reverse order.' : av ? `: ${diffOut} of 16 output bits differ from the plaintext 0x${h4(pt)}.` : '.'}`}
					</p>
				</div>

				<div class="fv-side">
					<p class="fv-sub">Round keys, top of the ladder to bottom</p>
					<table class="fv-table">
						<thead>
							<tr><th scope="col">Round</th><th scope="col" class={mode === 'encrypt' ? 'is-cur' : ''}>{mode === 'encrypt' ? '▸ ' : ''}Encrypt</th><th scope="col" class={mode === 'decrypt' ? 'is-cur' : ''}>{mode === 'decrypt' ? '▸ ' : ''}Decrypt</th></tr>
						</thead>
						<tbody>
							{keys.map((_, j) => (
								<tr key={j} class={active === j + 1 ? 'is-active' : ''}>
									<th scope="row">{j + 1}</th>
									<td class={mode === 'encrypt' ? 'is-cur' : ''}>k{sub(j + 1)} = 0x{h2(keys[j])}</td>
									<td class={mode === 'decrypt' ? 'is-cur' : ''}>k{sub(n - j)} = 0x{h2(keys[n - 1 - j])}</td>
								</tr>
							))}
						</tbody>
					</table>

					<p class="fv-sub">Diffusion of the flipped bit</p>
					{av ? (
						<table class="fv-table">
							<thead>
								<tr><th scope="col">State</th><th scope="col">Differing bits</th></tr>
							</thead>
							<tbody>
								{av.counts.slice(0, active + 1).map((c, i) => (
									<tr key={i} class={active === i ? 'is-active' : ''}>
										<th scope="row">{i === 0 ? 'Input' : `After ${i}`}</th>
										<td><Meter n={c} /> <span class="fv-num">{c} / 16</span></td>
									</tr>
								))}
							</tbody>
						</table>
					) : (
						<p class="fv-dim">Flip a bit above to compare with the unflipped run.</p>
					)}

					<p class="fv-sub">F is not invertible</p>
					<p class="fv-text">
						For k{sub(kIdx(Math.max(active, 1)))} = 0x{h2(used[Math.max(active, 1) - 1])}, F takes only {coll.distinct} different values on its 256 inputs. For example F(0x{h2(coll.r1)}) = F(0x{h2(coll.r2)}) = 0x{h2(coll.out)}. The ladder is still a permutation: R is copied to the next left half, so decryption recomputes F forward and never inverts it.
					</p>
				</div>
			</div>

			<p class="fv-eq">{tex('L_i = R_{i-1}, \\qquad R_i = L_{i-1} \\oplus F(k_i, R_{i-1})')}</p>
			<p class="fv-text">
				{n === 1
					? 'One round: L₁ = R₀, so the left output half is a copy of the right plaintext half. Half of the plaintext is visible in the ciphertext.'
					: n === 2
						? 'Two rounds: L₀ ⊕ L₂ = F(k₁, R₀) depends on one 8-bit key only, so a single known plaintext and ciphertext pair leaves 256 candidates for k₁. Flip a left-half bit and watch how few output bits change.'
						: `${n} rounds: a flipped bit has to pass through F, and every pass spreads it. Set the rounds to 1 or 2 to see what too few rounds leave behind.`}
			</p>
		</div>
	);
}
