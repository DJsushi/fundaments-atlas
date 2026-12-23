import { useMemo, useState } from 'preact/hooks';
import katex from 'katex';
import type { ComponentChildren } from 'preact';
import './PadLab.css';
import {
	bestGuess, bits, ctDistribution, cribFragment, isReadable, makeKey, padDistribution, posterior, sanitize, scanCrib, show, toBytes, toHex, xorBytes,
	type KeyKind,
} from '../../lib/padlab.ts';

const Tex = ({ tex }: { tex: string }) => <span dangerouslySetInnerHTML={{ __html: katex.renderToString(tex, { throwOnError: false }) }} />;
const pct = (p: number) => `${(p * 100).toFixed(1)}%`;
const mono = (s: string) => `\\mathtt{${s}}`;

// ───────── part 1: ciphertext distributions ─────────

const W = 320;
const L = 34;
const TOP = 16;
const BOT = 112;

type ChartProps = { p: number[]; ymax: number; n: number; fill: string; label: string; guess: string[]; who: string };

function Chart({ p, ymax, n, fill, label, guess, who }: ChartProps) {
	const size = 2 ** n;
	const bw = (W - L - 4) / size;
	const y = (v: number) => BOT - (v / ymax) * (BOT - TOP);
	const rot = n > 3;
	return (
		<svg class="pl-chart" viewBox={`0 0 ${W} ${rot ? 150 : 136}`} role="img" aria-label={label}>
			<line x1={L} x2={W - 4} y1={BOT} y2={BOT} class="pl-axis" />
			<line x1={L} x2={W - 4} y1={y(1 / size)} y2={y(1 / size)} class="pl-ref" />
			<text x={L - 4} y={BOT + 3} class="pl-tick" text-anchor="end">0</text>
			<text x={L - 4} y={TOP + 3} class="pl-tick" text-anchor="end">{pct(ymax)}</text>
			<text x={W - 4} y={y(1 / size) - 3} class="pl-tick" text-anchor="end">uniform level</text>
			{p.map((v, c) => {
				const x = L + c * bw;
				const mark = guess[c] === who;
				return (
					<g key={c}>
						<title>{`c = ${bits(c, n)}: ${pct(v)}${mark ? ', the best guesser says this message' : ''}`}</title>
						{v > 0 && <rect x={x + 1} width={bw - 2} y={y(v)} height={BOT - y(v)} class={`pl-bar${mark ? ' is-guess' : ''}`} style={{ fill }} />}
						{mark && <text x={x + bw / 2} y={y(v) - 3} class="pl-guess" text-anchor="middle">▲</text>}
						<text
							x={x + bw / 2} y={BOT + 10} class="pl-xlab" text-anchor={rot ? 'end' : 'middle'}
							transform={rot ? `rotate(-90 ${x + bw / 2} ${BOT + 10}) translate(-4 3)` : undefined}
						>
							{bits(c, n)}
						</text>
					</g>
				);
			})}
		</svg>
	);
}

function Secrecy() {
	const [n, setN] = useState(3);
	const [m0, setM0] = useState(0);
	const [m1, setM1] = useState(3);
	const [kind, setKind] = useState<KeyKind>('uniform');
	const [bias, setBias] = useState(40);
	const [keyBits, setKeyBits] = useState(2);
	const [cSel, setCSel] = useState(5);

	const j = Math.min(keyBits, n - 1);
	const pad = useMemo(() => padDistribution(n, kind, { bias: bias / 100, keyBits: j }), [n, kind, bias, j]);
	const p0 = useMemo(() => ctDistribution(pad, m0), [pad, m0]);
	const p1 = useMemo(() => ctDistribution(pad, m1), [pad, m1]);
	const g = useMemo(() => bestGuess(p0, p1), [p0, p1]);
	const ymax = Math.max(...p0, ...p1);
	const same = m0 === m1;
	const identical = p0.every((v, c) => Math.abs(v - p1[c]) < 1e-12);
	const post = posterior(p0, p1, cSel);
	const options = Array.from({ length: 2 ** n }, (_, i) => bits(i, n));
	const changeN = (v: number) => { setN(v); setM0((m) => m & (2 ** v - 1)); setM1((m) => (m & (2 ** v - 1)) || 1); setCSel((c) => c & (2 ** v - 1)); };

	let story: ComponentChildren;
	if (same) story = 'Both messages are the same string, so nothing can tell them apart. Pick two different messages.';
	else if (identical)
		story = <>The two bar charts are identical: every ciphertext is equally likely under both messages ({pct(p0[0])} each, <Tex tex={`2^{-${n}}`} />). The ciphertext carries no information about which message was sent, so the best guesser wins {pct(g.success)}, a coin flip.</>;
	else
		story = `The charts differ. Choosing the likelier message for each c (the ▲ bars) wins ${pct(g.success)} of the time instead of 50.0%, an advantage of ${(g.advantage * 100).toFixed(1)} points. Perfect secrecy is broken.`;

	return (
		<div class="pl not-content">
			<p class="pl-title">One-time pad: what the eavesdropper sees</p>
			<div class="pl-controls">
				<label class="pl-field"><span>Message length</span>
					<select value={n} onChange={(e) => changeN(+e.currentTarget.value)}><option value="3">3 bits</option><option value="4">4 bits</option></select>
				</label>
				<label class="pl-field"><span>Message m₀</span>
					<select value={m0} onChange={(e) => setM0(+e.currentTarget.value)}>{options.map((o, i) => <option value={i}>{o}</option>)}</select>
				</label>
				<label class="pl-field"><span>Message m₁</span>
					<select value={m1} onChange={(e) => setM1(+e.currentTarget.value)}>{options.map((o, i) => <option value={i}>{o}</option>)}</select>
				</label>
				<label class="pl-field"><span>Key distribution</span>
					<select value={kind} onChange={(e) => setKind(e.currentTarget.value as KeyKind)}>
						<option value="uniform">Uniform, as long as the message</option>
						<option value="biased">Biased: one key is too likely</option>
						<option value="short">Shorter key, bits reused</option>
					</select>
				</label>
				{kind === 'biased' && (
					<label class="pl-field pl-wide"><span>Probability of the key {bits(0, n)}: {bias}% (uniform would be {pct(1 / 2 ** n)})</span>
						<input type="range" min="0" max="100" step="1" value={bias} onInput={(e) => setBias(+e.currentTarget.value)} />
					</label>
				)}
				{kind === 'short' && (
					<label class="pl-field pl-wide"><span>Random key bits: {j} (repeated to fill {n} bits)</span>
						<input type="range" min="1" max={n - 1} step="1" value={j} onInput={(e) => setKeyBits(+e.currentTarget.value)} />
					</label>
				)}
			</div>

			<div class="pl-charts">
				<figure>
					<figcaption><Tex tex={`\\mathbb P(c \\mid m_0),\\ m_0 = ${mono(bits(m0, n))}`} /></figcaption>
					<Chart p={p0} ymax={ymax} n={n} fill="var(--box-blue)" who="m0" guess={g.guess}
						label={`Ciphertext distribution for m0 = ${bits(m0, n)}`} />
				</figure>
				<figure>
					<figcaption><Tex tex={`\\mathbb P(c \\mid m_1),\\ m_1 = ${mono(bits(m1, n))}`} /></figcaption>
					<Chart p={p1} ymax={ymax} n={n} fill="var(--box-amber)" who="m1" guess={g.guess}
						label={`Ciphertext distribution for m1 = ${bits(m1, n)}`} />
				</figure>
			</div>
			<p class="pl-note" aria-live="polite">{story}</p>

			<div class="pl-controls">
				<label class="pl-field"><span>Look at one ciphertext c</span>
					<select value={cSel} onChange={(e) => setCSel(+e.currentTarget.value)}>{options.map((o, i) => <option value={i}>{o}</option>)}</select>
				</label>
			</div>
			<p class="pl-note" aria-live="polite">
				{same ? null : post === null
					? `c = ${bits(cSel, n)} cannot occur under either message with this key distribution.`
					: <>With <code>c = {bits(cSel, n)}</code> and a 50/50 prior over the two messages: <Tex tex={`\\mathbb P(m_0 \\mid c) = ${pct(post).replace('%', '\\%')}`} />,{' '}
						<Tex tex={`\\mathbb P(m_1 \\mid c) = ${pct(1 - post).replace('%', '\\%')}`} />
						{Math.abs(post - 0.5) < 1e-9 ? ': the same as the prior, so c taught nothing.' : ': the ciphertext moved the odds.'}</>}
			</p>
			<details class="pl-details">
				<summary>Show the numbers</summary>
				<div class="pl-scroll">
					<table class="pl-table">
						<thead><tr><th>c</th><th>P(c | m₀)</th><th>P(c | m₁)</th><th>Guess</th></tr></thead>
						<tbody>{pad.map((_, c) => <tr key={c}><td>{bits(c, n)}</td><td>{pct(p0[c])}</td><td>{pct(p1[c])}</td><td>{g.guess[c] === 'tie' ? 'either' : g.guess[c] === 'm0' ? 'm₀' : 'm₁'}</td></tr>)}</tbody>
					</table>
				</div>
			</details>
		</div>
	);
}

// ───────── part 2: key reuse and crib dragging ─────────

const MAX = 32;
const START_M1 = 'MEET AT THE OLD BRIDGE AT DAWN';
const START_M2 = 'SEND ALL MONEY TO OUR COURIER';
const hex2 = (b: number) => b.toString(16).padStart(2, '0');

type RowProps = { title: string; cells: string[]; win?: [number, number]; dim?: boolean };
function Row({ title, cells, win, dim }: RowProps) {
	return (
		<div class="pl-row">
			<p class="pl-rowtitle"><Tex tex={title} /></p>
			<div class="pl-cells">
				{cells.map((t, i) => <span key={i} class={`pl-cell${win && i >= win[0] && i < win[1] ? ' is-win' : ''}${dim ? ' is-dim' : ''}`}>{t || ' '}</span>)}
			</div>
		</div>
	);
}

function Reuse() {
	const [t1, setT1] = useState(START_M1);
	const [t2, setT2] = useState(START_M2);
	const [seed, setSeed] = useState(2026);
	const [crib, setCrib] = useState(' THE ');
	const [inFirst, setInFirst] = useState(true);
	const [offset, setOffset] = useState(7);

	const len = Math.min(t1.length, t2.length);
	const b1 = useMemo(() => toBytes(t1).slice(0, len), [t1, len]);
	const b2 = useMemo(() => toBytes(t2).slice(0, len), [t2, len]);
	const key = useMemo(() => makeKey(MAX, seed).slice(0, len), [seed, len]);
	const c1 = useMemo(() => xorBytes(b1, key), [b1, key]);
	const c2 = useMemo(() => xorBytes(b2, key), [b2, key]);
	const cx = useMemo(() => xorBytes(c1, c2), [c1, c2]);
	const mx = useMemo(() => xorBytes(b1, b2), [b1, b2]);
	const equal = len > 0 && toHex(cx) === toHex(mx);

	const cr = crib.slice(0, len);
	const slots = Math.max(0, len - cr.length + 1);
	const off = Math.min(offset, Math.max(0, slots - 1));
	const frag = slots > 0 ? cribFragment(cx, cr, off) : new Uint8Array(0);
	const scores = useMemo(() => scanCrib(cx, cr), [cx, cr]);
	const best = scores.length ? scores.indexOf(Math.max(...scores)) : 0;
	const win: [number, number] = [off, off + cr.length];
	const lo = Math.min(0, ...scores);
	const hi = Math.max(0.5, ...scores);
	const other = inFirst ? 2 : 1;
	const truth = (inFirst ? t2 : t1).slice(off, off + cr.length);
	const fragText = Array.from(frag, show).join('');
	const unreadable = Array.from(frag).filter((v) => !isReadable(v)).length;

	const chars = (b: Uint8Array) => Array.from(b, (v) => (v === 32 ? '␣' : String.fromCharCode(v)));
	const blank = (n: number) => new Array<string>(n).fill('');
	const cribCells = [...blank(off), ...chars(toBytes(cr)), ...blank(Math.max(0, len - off - cr.length))];
	const fragCells = [...blank(off), ...fragText.split('').map((ch) => (ch === ' ' ? '␣' : ch)), ...blank(Math.max(0, len - off - cr.length))];

	return (
		<div class="pl not-content">
			<p class="pl-title">Two-time pad: one key, two messages</p>
			<div class="pl-controls">
				<label class="pl-field pl-wide"><span>Message 1 (A to Z and space)</span>
					<input type="text" value={t1} maxLength={MAX} spellcheck={false} autocomplete="off" onInput={(e) => setT1(sanitize(e.currentTarget.value, MAX))} />
				</label>
				<label class="pl-field pl-wide"><span>Message 2</span>
					<input type="text" value={t2} maxLength={MAX} spellcheck={false} autocomplete="off" onInput={(e) => setT2(sanitize(e.currentTarget.value, MAX))} />
				</label>
				<button type="button" onClick={() => setSeed(Math.floor(Math.random() * 2 ** 31))}>New random key</button>
			</div>
			{len === 0 ? (
				<p class="pl-note">Type something in both boxes.</p>
			) : (
				<>
					<p class="pl-help">One key <Tex tex="k" /> encrypts both messages as <Tex tex="E(k,m) = m \oplus k" />. Each box is one byte (ASCII), shown as hex. The attacker sees only the two ciphertexts.{t1.length !== t2.length && ` The longer message is cut to ${len} bytes here, where both exist.`}</p>
					<Row title="m_1" cells={chars(b1)} dim />
					<Row title="m_2" cells={chars(b2)} dim />
					<Row title="k \text{ (secret, random)}" cells={Array.from(key, hex2)} dim />
					<Row title="c_1 = m_1 \oplus k" cells={Array.from(c1, hex2)} />
					<Row title="c_2 = m_2 \oplus k" cells={Array.from(c2, hex2)} />
					<Row title="c_1 \oplus c_2" cells={Array.from(cx, hex2)} win={win} />
					<p class={`pl-eq${equal ? ' is-yes' : ''}`} aria-live="polite">
						{equal ? '≡ ' : '≠ '}<Tex tex="c_1 \oplus c_2 = m_1 \oplus m_2" />: {equal ? 'the key cancelled. What is left is two English texts xored together, with no secret in it.' : 'does not hold.'}
					</p>

					<p class="pl-subtitle">Crib dragging</p>
					<p class="pl-help">Guess a word that may occur in one message and slide it along <Tex tex="c_1 \oplus c_2" />. Xoring the guess in at the right spot leaves the other message there.</p>
					<div class="pl-controls">
						<label class="pl-field"><span>Guessed word</span>
							<input type="text" class="pl-short" value={crib} maxLength={12} spellcheck={false} autocomplete="off" onInput={(e) => setCrib(sanitize(e.currentTarget.value, 12))} />
						</label>
						<label class="pl-field"><span>The word is in</span>
							<select value={inFirst ? '1' : '2'} onChange={(e) => setInFirst(e.currentTarget.value === '1')}><option value="1">message 1</option><option value="2">message 2</option></select>
						</label>
						<button type="button" disabled={slots === 0} onClick={() => setOffset(best)}>Jump to most English-like</button>
					</div>
					{slots === 0 ? (
						<p class="pl-note">The word is longer than the messages. Shorten it.</p>
					) : (
						<>
							<label class="pl-field pl-wide pl-slide"><span>Position of the word: {off} of {slots - 1}</span>
								<input type="range" min="0" max={slots - 1} step="1" value={off} onInput={(e) => setOffset(+e.currentTarget.value)} />
							</label>
							<Row title="c_1 \oplus c_2" cells={Array.from(cx, hex2)} win={win} />
							<Row title={`\\text{guess, placed in message ${inFirst ? 1 : 2}}`} cells={cribCells} win={win} />
							<Row title={`\\text{message ${other}} = c_1 \\oplus c_2 \\oplus \\text{guess}`} cells={fragCells} win={win} />
							<div class="pl-row">
								<p class="pl-rowtitle">English-likeness at each position (click to move the word)</p>
								<div class="pl-cells">
									{scores.map((s, o) => (
										<button type="button" key={o} class={`pl-slot${o === off ? ' is-on' : ''}`} aria-pressed={o === off} aria-label={`Put the word at position ${o}, English-likeness ${s.toFixed(1)}${o === best ? ', the highest' : ''}`} title={`position ${o}: ${s.toFixed(1)}`} onClick={() => setOffset(o)}>
											<span class="pl-fill" style={{ height: `${Math.max(6, ((s - lo) / (hi - lo)) * 100)}%` }} />
											<span class="pl-best" aria-hidden="true">{o === best ? '▲' : ''}</span>
										</button>
									))}
								</div>
							</div>
							<p class="pl-note" aria-live="polite">
								{cr.length === 0 ? 'Type a word to guess.' : (
									<>
										Word <code>{`"${cr}"`}</code> at position {off} in message {inFirst ? 1 : 2} gives <code>{`"${fragText}"`}</code> for message {other}.{' '}
										{fragText === truth && unreadable === 0
											? 'That is real text, so the guess was right: this is what message ' + other + ' says there.'
											: unreadable > 0
												? `${unreadable} of ${cr.length} characters (shown ·) are not letters or spaces, so the word is not here.`
												: 'All letters, but it does not read as words, so this is probably not the right position.'}
										{' '}▲ marks the position whose result looks most like English. Such a ranking is a hint, so check by reading.
									</>
								)}
							</p>
						</>
					)}
				</>
			)}
		</div>
	);
}

export default function PadLab({ part }: { part: 'secrecy' | 'reuse' }) {
	return part === 'secrecy' ? <Secrecy /> : <Reuse />;
}
