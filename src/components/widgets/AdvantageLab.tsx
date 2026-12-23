import { useId, useMemo, useRef, useState } from 'preact/hooks';
import katex from 'katex';
import './AdvantageLab.css';
import {
	ADVS_FOR, ADV_LABEL, CAP, ELLS, GEN_IDS, GEN_LABEL, GEN_TEX, WON, WORLD_FAKE,
	advantageTex, makeGame, newStore, play, samplePoints, type AdvId, type GenId, type Store,
} from '../../lib/prg-game.ts';

const Tex = ({ tex }: { tex: string }) => <span class="al-tex" dangerouslySetInnerHTML={{ __html: katex.renderToString(tex, { throwOnError: false }) }} />;

const f4 = (x: number) => (x >= 0 ? '+' : '−') + Math.abs(x).toFixed(4);
const pct = (a: number, b: number) => (b ? ((100 * a) / b).toFixed(1) + '%' : '–');
const bin = (r: number, len: number) => r.toString(2).padStart(len, '0').replace(/(.{4})(?=.)/g, '$1 ');
const STRIP = 48;

function Dot({ cx, cy, fake, won }: { cx: number; cy: number; fake: boolean; won: boolean }) {
	const cls = won ? 'al-won' : 'al-lost';
	return (
		<g class={cls} transform={`translate(${cx} ${cy})`}>
			{fake ? <circle r="3.6" /> : <rect x="-3.4" y="-3.4" width="6.8" height="6.8" transform="rotate(45)" />}
			{!won && <path d="M-1.8 -1.8L1.8 1.8M1.8 -1.8L-1.8 1.8" class="al-x" />}
		</g>
	);
}

function Strip({ st }: { st: Store | null }) {
	const n = st?.n ?? 0;
	const from = Math.max(0, n - STRIP);
	const dots = [];
	for (let i = from; i < n; i++) {
		if (!st) break;
		const o = st.out[i];
		dots.push(<Dot key={i} cx={8 + (i - from) * 9.4} cy={o & WORLD_FAKE ? 12 : 34} fake={!!(o & WORLD_FAKE)} won={!!(o & WON)} />);
	}
	return (
		<svg class="al-strip" viewBox="0 0 460 46" role="img" aria-label={`The last ${Math.min(n, STRIP)} runs. Top lane: fake world. Bottom lane: random world. Filled marks are correct answers, crossed marks are wrong ones.`}>
			<line x1="0" x2="460" y1="23" y2="23" class="al-lane" />
			{dots}
		</svg>
	);
}

const W = 560, H = 210, ML = 30, MR = 8, MT = 10, MB = 26;

function Chart({ st, exactWin }: { st: Store | null; exactWin: number }) {
	const n = st?.n ?? 0;
	const xmax = Math.max(10, 10 ** Math.ceil(Math.log10(Math.max(n, 1))));
	const X = (i: number) => ML + (Math.log10(i) / Math.log10(xmax)) * (W - ML - MR);
	const Y = (p: number) => MT + (1 - p) * (H - MT - MB);
	const band = Array.from({ length: 60 }, (_, k) => 10 ** ((k / 59) * Math.log10(xmax)));
	const hw = (i: number) => Math.min(0.5, 0.98 / Math.sqrt(i)); // 1.96 * 0.5 / sqrt(i)
	const bandPath =
		'M' + band.map((i) => `${X(i).toFixed(1)} ${Y(0.5 + hw(i)).toFixed(1)}`).join('L') +
		'L' + [...band].reverse().map((i) => `${X(i).toFixed(1)} ${Y(0.5 - hw(i)).toFixed(1)}`).join('L') + 'Z';
	const pts = samplePoints(n);
	const line = pts.map((i) => `${X(i).toFixed(1)} ${Y(st!.cum[i - 1] / i).toFixed(1)}`).join('L');
	const ticks: number[] = [];
	for (let t = 1; t <= xmax; t *= 10) ticks.push(t);
	return (
		<svg class="al-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Running win rate against the number of runs, on a log axis, with the 95% noise band around 1/2 and the exact win probability.">
			<path d={bandPath} class="al-band" />
			{[0, 0.5, 1].map((p) => (
				<g key={p}>
					<line x1={ML} x2={W - MR} y1={Y(p)} y2={Y(p)} class={p === 0.5 ? 'al-half' : 'al-grid'} />
					<text x={ML - 4} y={Y(p) + 3.5} class="al-tick" text-anchor="end">{p === 0.5 ? '½' : p}</text>
				</g>
			))}
			{ticks.map((t) => (
				<g key={t}>
					<line x1={X(t)} x2={X(t)} y1={H - MB} y2={H - MB + 3} class="al-grid" />
					<text x={X(t)} y={H - MB + 14} class="al-tick" text-anchor="middle">{t >= 1000 ? t / 1000 + 'k' : t}</text>
				</g>
			))}
			<text x={W - MR} y={H - 2} class="al-tick" text-anchor="end">number of runs (log scale)</text>
			<line x1={ML} x2={W - MR} y1={Y(exactWin)} y2={Y(exactWin)} class="al-exact" />
			<text x={W - MR} y={Y(exactWin) + (exactWin > 0.75 ? 12 : -4)} class="al-tick al-exact-label" text-anchor="end">exact {exactWin.toFixed(3)}</text>
			{n > 0 && <path d={'M' + line} class="al-line" />}
			{n > 0 && <circle cx={X(n)} cy={Y(st!.cum[n - 1] / n)} r="3.2" class="al-end" />}
		</svg>
	);
}

export default function AdvantageLab() {
	const [gen, setGen] = useState<GenId>('copy');
	const [adv, setAdv] = useState<AdvId>('halves');
	const [ell, setEll] = useState<number>(8);
	const [, setTick] = useState(0);
	const store = useRef<Store | null>(null);
	const id = useId();

	const advOk = ADVS_FOR[gen].includes(adv) ? adv : ADVS_FOR[gen][0];
	const game = useMemo(() => makeGame(gen, advOk, ell), [gen, advOk, ell]);
	const st = store.current;
	const n = st?.n ?? 0;

	const reset = () => { store.current = null; setTick((t) => t + 1); };
	const run = (k: number) => {
		if (!store.current) store.current = newStore((Math.random() * 2 ** 32) >>> 0);
		play(game, store.current, k);
		setTick((t) => t + 1);
	};
	const pickGen = (g: GenId) => { setGen(g); setAdv(ADVS_FOR[g][0]); reset(); };

	// per-world tallies
	let fakeN = 0, fakeW = 0, randN = 0, randW = 0;
	if (st) for (let i = 0; i < st.n; i++) {
		const o = st.out[i];
		if (o & WORLD_FAKE) { fakeN++; if (o & WON) fakeW++; } else { randN++; if (o & WON) randW++; }
	}
	const wins = st && n ? st.cum[n - 1] : 0;
	const rate = n ? wins / n : 0.5;
	const empAdv = rate - 0.5;
	const exactTex = advantageTex(game);
	const full = n >= CAP;
	const lastO = st && n ? st.out[n - 1] : 0;

	return (
		<div class="al not-content">
			<p class="al-title">Advantage lab: play the PRG game many times</p>

			<div class="al-controls">
				<div class="al-field">
					<label for={`${id}-g`}>Generator G</label>
					<select id={`${id}-g`} value={gen} onChange={(e) => pickGen(e.currentTarget.value as GenId)}>
						{GEN_IDS.map((g) => <option value={g}>{GEN_LABEL[g]}</option>)}
					</select>
				</div>
				<div class="al-field">
					<label for={`${id}-a`}>Adversary A</label>
					<select id={`${id}-a`} value={adv} onChange={(e) => { setAdv(e.currentTarget.value as AdvId); reset(); }}>
						{ADVS_FOR[gen].map((a) => <option value={a}>{ADV_LABEL[a]}</option>)}
					</select>
				</div>
				<fieldset class="al-field al-ell">
					<legend>Seed length ℓ</legend>
					<span class="al-seg">
						{ELLS.map((l) => (
							<button type="button" class="al-btn" aria-pressed={l === ell} onClick={() => { setEll(l); reset(); }}>{l} bits</button>
						))}
					</span>
				</fieldset>
			</div>

			<p class="al-def"><Tex tex={GEN_TEX[gen]} /> <span class="al-dim">with ℓ = {ell}, so r has L = {game.L} bits.</span></p>

			<div class="al-run">
				{[1, 100, 10000].map((k) => (
					<button type="button" class="al-btn al-go" disabled={full} onClick={() => run(k)}>Run {k === 10000 ? '10 000' : k}</button>
				))}
				<button type="button" class="al-btn" onClick={reset} disabled={!n}>Reset</button>
			</div>

			<Strip st={st} />
			<p class="al-legend" aria-hidden="true">
				<span><svg viewBox="-5 -5 10 10" class="al-ic al-won"><circle r="3.6" /></svg> fake world (top lane)</span>
				<span><svg viewBox="-5 -5 10 10" class="al-ic al-won"><rect x="-3.4" y="-3.4" width="6.8" height="6.8" transform="rotate(45)" /></svg> random world (bottom lane)</span>
				<span><svg viewBox="-5 -5 10 10" class="al-ic al-won"><circle r="3.6" /></svg> filled: A was right</span>
				<span><svg viewBox="-5 -5 10 10" class="al-ic al-lost"><circle r="3.6" /><path d="M-1.8 -1.8L1.8 1.8M1.8 -1.8L-1.8 1.8" class="al-x" /></svg> crossed: A was wrong</span>
			</p>

			<Chart st={st} exactWin={game.win} />
			<p class="al-legend" aria-hidden="true">
				<span><i class="al-key al-key-line" /> running win rate</span>
				<span><i class="al-key al-key-exact" /> exact Pr[win]</span>
				<span><i class="al-key al-key-band" /> where a pure guesser lands 95% of the time</span>
			</p>

			<p class="al-say" aria-live="polite">
				{n === 0 ? (
					<>Nothing played yet. The exact answer is already known: this adversary wins with probability {game.win.toFixed(4)}, advantage {f4(game.advantage)}.</>
				) : (
					<>After {n.toLocaleString('en')} run{n === 1 ? '' : 's'} A won {wins.toLocaleString('en')} ({pct(wins, n)}), an empirical advantage of {f4(empAdv)} against the exact {f4(game.advantage)}. Noise at this many runs is about ±{(0.5 / Math.sqrt(n)).toFixed(4)}.{' '}
						{Math.abs(empAdv) < 1.96 * 0.5 / Math.sqrt(n) && Math.abs(game.advantage) > 0.02 ? 'Too few runs to tell it from guessing.' : ''}</>
				)}
			</p>

			<table class="al-table">
				<caption class="al-sr">Results by world</caption>
				<thead><tr><th scope="col">world</th><th scope="col">A right</th><th scope="col">rate</th><th scope="col">exact</th></tr></thead>
				<tbody>
					<tr><th scope="row">fake (r = G(s))</th><td>{fakeW} / {fakeN}</td><td>{pct(fakeW, fakeN)}</td><td>{(100 * game.pFake).toFixed(1)}%</td></tr>
					<tr><th scope="row">random (r uniform)</th><td>{randW} / {randN}</td><td>{pct(randW, randN)}</td><td>{(100 * (1 - game.pRand)).toFixed(game.pRand < 0.001 || 1 - game.pRand > 0.999 ? 3 : 1)}%</td></tr>
				</tbody>
			</table>

			<p class="al-adv">
				<span>Definition used on the page: Adv<sub>PRG</sub> = Pr[A wins] − ½.</span>{' '}
				<span>Exact for this pair: {exactTex && <><Tex tex={`\\mathrm{Adv} = ${exactTex}`} /> = </>}{f4(game.advantage)}.</span>
			</p>
			{n > 0 && (
				<p class="al-dim">
					Last run: <strong>{lastO & WORLD_FAKE ? 'fake' : 'random'} world</strong>, A saw <code>{bin(st!.lastR, game.L)}</code> and was <strong>{lastO & WON ? 'right' : 'wrong'}</strong>.
					{game.adv === 'brute' && ` (This adversary tried all ${(2 ** ell).toLocaleString('en')} seeds: fine for ℓ = ${ell}, hopeless for ℓ = 128.)`}
				</p>
			)}
			{full && <p class="al-dim">Run limit of {CAP.toLocaleString('en')} reached. Reset to start again.</p>}
		</div>
	);
}
