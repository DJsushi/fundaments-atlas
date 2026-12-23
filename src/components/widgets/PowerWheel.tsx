import { useEffect, useId, useMemo, useState } from 'preact/hooks';
import katex from 'katex';
import type { ComponentChildren } from 'preact';
import './PowerWheel.css';
import { MODULI, bruteLog, generators, order, orders, phi, powMod, units, walk } from '../../lib/powerwheel.ts';

const Tex = ({ tex }: { tex: string }) => (
	<span class="pw-tex" dangerouslySetInnerHTML={{ __html: katex.renderToString(tex, { throwOnError: false }) }} />
);

const isPrime = (n: number) => units(n).length === n - 1;
const PRIMES = MODULI.filter(isPrime);
const COMPOSITES = MODULI.filter((n) => !isPrime(n)).sort((a, b) => a - b);

/** Smallest generator, or (if the group is not cyclic) the smallest element of maximal order. */
const defaultBase = (n: number) => {
	const o = orders(n);
	const top = Math.max(...o.values());
	return units(n).find((u) => o.get(u) === top)!;
};

const C = 180; // centre of the wheel (viewBox 0 0 360 360)
const R = 140;
const plural = (k: number, w: string) => `${k} ${k === 1 ? w : w === 'try' ? 'tries' : w + 's'}`;

function Wheel({ n, b, t, y, guess, onPick }: { n: number; b: number; t: number; y: number; guess: number | null; onPick: (u: number) => void }) {
	const markerId = 'pw' + useId().replace(/[^a-zA-Z0-9]/g, '');
	const us = units(n);
	const m = us.length;
	const w = walk(b, n);
	const o = w.length;
	const gens = new Set(generators(n));
	const nodeR = m <= 10 ? 17 : m <= 20 ? 14 : 12;
	const at = (v: number) => {
		const th = (2 * Math.PI * us.indexOf(v)) / m;
		return [C + R * Math.sin(th), C - R * Math.cos(th)] as const;
	};
	const visited = new Set(w.slice(0, Math.min(t, o - 1) + 1));
	const current = w[t % o];

	const hops = Array.from({ length: t }, (_, i) => {
		const [px, py] = at(w[i]);
		const [qx, qy] = at(w[(i + 1) % o]);
		const dx = qx - px, dy = qy - py;
		const d = Math.hypot(dx, dy);
		if (d < 1) {
			// b = 1: the walk stays at 1, drawn as a small loop outside the wheel
			const ux = (px - C) / R, uy = (py - C) / R;
			return <circle key={i} class="pw-arrow is-last" cx={px + ux * (nodeR + 7)} cy={py + uy * (nodeR + 7)} r={8} />;
		}
		const cx = (px + qx) / 2 - (dy / d) * 0.22 * d, cy = (py + qy) / 2 + (dx / d) * 0.22 * d;
		const unit = (ax: number, ay: number) => { const l = Math.hypot(ax, ay); return [ax / l, ay / l] as const; };
		const [sx, sy] = unit(cx - px, cy - py);
		const [ex, ey] = unit(cx - qx, cy - qy);
		return (
			<path key={i} class={`pw-arrow${i === t - 1 ? ' is-last' : ''}`} marker-end={`url(#${markerId})`}
				d={`M${px + sx * nodeR},${py + sy * nodeR} Q${cx},${cy} ${qx + ex * (nodeR + 1)},${qy + ey * (nodeR + 1)}`} />
		);
	});

	return (
		<svg class="pw-svg" viewBox="0 0 360 360" role="img"
			aria-label={`Wheel with the ${m} elements of the group; ${t} of ${o} hops of the powers of ${b} drawn`}>
			<defs>
				<marker id={markerId} viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto">
					<path d="M0,0.5 L8,4 L0,7.5 z" class="pw-head" />
				</marker>
			</defs>
			<circle cx={C} cy={C} r={R} class="pw-track" />
			{hops}
			{us.map((u) => {
				const [x, yy] = at(u);
				const tags = [u === b ? 'b' : '', u === y ? 'y' : ''].filter(Boolean).join(', ');
				const lx = C + (x - C) * ((R + nodeR + 10) / R), ly = C + (yy - C) * ((R + nodeR + 10) / R);
				const cls = `pw-node${visited.has(u) ? ' is-visited' : ''}${u === current ? ' is-current' : ''}${u === b ? ' is-base' : ''}`;
				return (
					<g key={u} class={cls} onClick={() => onPick(u)}>
						<title>{`${u}: order ${order(u, n)}${gens.has(u) ? ', generator' : ''}. Click to use as b.`}</title>
						{gens.has(u) && <circle class="pw-gen" cx={x} cy={yy} r={nodeR + 3.5} />}
						{u === guess && <circle class="pw-guess" cx={x} cy={yy} r={nodeR + 3.5} />}
						{u === y && <rect class="pw-target" x={x - nodeR - 2} y={yy - nodeR - 2} width={2 * nodeR + 4} height={2 * nodeR + 4} rx={4} />}
						<circle class="pw-dot" cx={x} cy={yy} r={nodeR} />
						<text class="pw-num" x={x} y={yy} font-size={nodeR > 13 ? 13 : 11.5}>{u}</text>
						{tags && <text class="pw-tag" x={lx} y={ly}>{tags}</text>}
					</g>
				);
			})}
			<text class="pw-centre" x={C} y={C - 4}>{`${o} of ${m}`}</text>
			<text class="pw-centre pw-centre-sub" x={C} y={C + 14}>elements in ⟨b⟩</text>
		</svg>
	);
}

export default function PowerWheel() {
	const id = useId();
	const [n, setN] = useState(7);
	const [b, setB] = useState(3);
	const [t, setT] = useState(order(3, 7)); // hops shown; starts complete so the static page shows the whole walk
	const [playing, setPlaying] = useState(false);
	const [secret, setSecret] = useState(4);
	const [tries, setTries] = useState<{ k: number; v: number }[]>([]);
	const [seq, setSeq] = useState(0);
	const [kText, setKText] = useState('');

	const us = useMemo(() => units(n), [n]);
	const m = us.length;
	const ords = useMemo(() => orders(n), [n]);
	const gens = useMemo(() => generators(n), [n]);
	const w = useMemo(() => walk(b, n), [b, n]);
	const o = w.length;
	const cyclic = gens.length > 0;
	const maxOrd = Math.max(...ords.values());
	const y = powMod(b, secret % o, n);
	const k0 = secret % o;
	const found = tries.some((x) => x.v === y);
	const byOrder = useMemo(() => {
		const c = new Map<number, number>();
		for (const v of ords.values()) c.set(v, (c.get(v) ?? 0) + 1);
		return [...c].sort((a, c2) => a[0] - c2[0]);
	}, [ords]);

	const resetDlog = () => { setTries([]); setSeq(0); setKText(''); };
	const choose = (nn: number, bb: number) => {
		setN(nn); setB(bb); setT(order(bb, nn)); setPlaying(false); resetDlog();
	};

	useEffect(() => {
		if (!playing) return;
		const h = setInterval(() => setT((x) => x + 1), 650);
		return () => clearInterval(h);
	}, [playing]);
	useEffect(() => { if (playing && t >= o) setPlaying(false); }, [playing, t, o]);

	const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	const play = () => {
		if (playing) return setPlaying(false);
		if (reduced()) return setT(o);
		setT(t >= o ? 0 : t);
		setPlaying(true);
	};
	const step = () => { setPlaying(false); setT(t >= o ? 0 : t + 1); };

	const tryK = (k: number) => setTries((ts) => (ts.length >= 200 ? ts : [...ts, { k, v: powMod(b, k % o, n) }]));
	const newTarget = () => { setSecret(o > 1 ? 1 + Math.floor(Math.random() * (o - 1)) : 0); resetDlog(); };
	const guessK = /^\d{1,6}$/.test(kText.trim()) ? Number(kText.trim()) : null;
	const last = tries[tries.length - 1];

	const modTex = `\\mathbb Z_{${n}}^\\times`;
	const shown = w.slice(0, Math.min(t, o - 1) + 1);
	const hopsDone = t >= o;
	const idx = (s: string) => `${id}-${s}`;

	return (
		<div class="pw not-content">
			<p class="pw-title">Powers on a wheel: orders, generators and <Tex tex="\langle b \rangle" /></p>

			<div class="pw-controls">
				<label class="pw-field" for={idx('n')}><span>Group</span>
					<select id={idx('n')} value={n} onChange={(e) => { const nn = Number(e.currentTarget.value); choose(nn, defaultBase(nn)); }}>
						<optgroup label="Prime p (always cyclic)">{PRIMES.map((p) => <option value={p}>{`p = ${p}`}</option>)}</optgroup>
						<optgroup label="Composite N">{COMPOSITES.map((c) => <option value={c}>{`N = ${c}`}</option>)}</optgroup>
					</select>
				</label>
				<label class="pw-field" for={idx('b')}><span>Base b</span>
					<select id={idx('b')} value={b} onChange={(e) => choose(n, Number(e.currentTarget.value))}>
						{us.map((u) => <option value={u}>{`${u}  (order ${ords.get(u)})`}</option>)}
					</select>
				</label>
				<div class="pw-btns">
					<button type="button" onClick={step}>{hopsDone ? 'Restart' : 'Step'}</button>
					<button type="button" onClick={play} aria-pressed={playing}>{playing ? 'Pause' : 'Play'}</button>
					<button type="button" onClick={() => { setPlaying(false); setT(o); }} disabled={hopsDone}>Show all</button>
				</div>
			</div>

			<div class="pw-body">
				<Wheel n={n} b={b} t={t} y={y} guess={last ? last.v : null} onPick={(u) => choose(n, u)} />

				<div class="pw-side">
					<div class="pw-read" aria-live="polite">
						<p>
							<Tex tex={`\\mathrm{ord}(${b}) = ${o}`} /> in <Tex tex={modTex} />
							, so <Tex tex={`${b}^{${o}} = 1`} /> and the walk <Tex tex={`1 \\to ${b} \\to \\dots`} /> closes after {plural(o, 'hop')}.
						</p>
						<p>
							Lagrange: <Tex tex={`${o} \\mid ${m}`} /> because <Tex tex={`${m} = ${m / o} \\cdot ${o}`} />.{' '}
							{o === m
								? <>The powers cover all of <Tex tex={`G`} />, so <Tex tex={`${b}`} /> <strong>is a generator</strong>.</>
								: <><Tex tex={`\\langle ${b} \\rangle`} /> holds {o} of the {m} elements, so <Tex tex={`${b}`} /> <strong>is not a generator</strong>.</>}
						</p>
						<p class="pw-now">
							{t === 0 ? <>Press Step or Play to follow the powers of <Tex tex={`${b}`} /> from <Tex tex="1" />.</>
								: !hopsDone ? <>Hop {t} of {o}: now at <Tex tex={`${b}^{${t}} = ${w[t]}`} />.</>
								: <>Back at <Tex tex="1" /> after {plural(o, 'hop')}: the visited set is <Tex tex={`\\langle ${b} \\rangle`} />.</>}
						</p>
					</div>

					<p class="pw-label"><Tex tex={`\\langle ${b} \\rangle`} /> so far, in walk order</p>
					<ol class="pw-walk" aria-label="Powers visited so far">
						{shown.map((v, i) => (
							<li key={i} class={i === shown.length - 1 && !hopsDone ? 'is-now' : ''}>
								<span class="pw-pow">{b}<sup>{i}</sup></span>
								<span class="pw-val">{v}</span>
							</li>
						))}
					</ol>
				</div>
			</div>

			<div class="pw-sec">
				<p class="pw-label">All elements of <Tex tex={modTex} />, shaded and numbered by order. Click one to make it the base.</p>
				<ul class="pw-grid">
					{us.map((u) => {
						const ou = ords.get(u)!;
						const g = ou === m;
						const inSub = w.includes(u);
						return (
							<li key={u}>
								<button type="button" aria-pressed={u === b}
									aria-label={`${u}, order ${ou}${g ? ', generator' : ''}${inSub ? ', in the subgroup of the base' : ''}${u === b ? ', current base' : ''}`}
									class={`pw-cell${inSub ? ' is-in' : ''}${u === b ? ' is-base' : ''}`}
									style={{ '--pw-lvl': 6 + 30 * (ou / maxOrd) }} onClick={() => choose(n, u)}>
									<span class="pw-cv">{u}{g && <span class="pw-star" aria-hidden="true"> ★</span>}</span>
									<span class="pw-co">ord {ou}</span>
								</button>
							</li>
						);
					})}
				</ul>
				<p class="pw-legend">
					Stronger shading means higher order. ★ marks a generator. A solid frame means the element lies in <Tex tex={`\\langle ${b} \\rangle`} />. The thick frame is <Tex tex="b" />.
				</p>
				<p class="pw-text">
					Elements by order: {byOrder.map(([d, c], i) => <span key={d}>{i > 0 && ', '}<span class="pw-nb">order {d}: {c}</span></span>)}.
				</p>
				<p class="pw-text">
					{cyclic
						? <><Tex tex={modTex} /> is cyclic: it has {plural(gens.length, 'generator')} ({gens.join(', ')}), and <Tex tex={`\\varphi(${m}) = ${phi(m)}`} />{gens.length === phi(m) ? ', the same number' : ''}.</>
						: <>No element has order <Tex tex={`|G| = ${m}`} />; the largest order is {maxOrd}. So <Tex tex={modTex} /> is <strong>not cyclic</strong> and has no generator.</>}
				</p>
			</div>

			<div class="pw-sec">
				<p class="pw-label">Discrete logarithm by brute force</p>
				<p class="pw-text">
					Hidden target: <Tex tex={`y = ${b}^k = ${y}`} />{found ? <>, with <Tex tex={`k = ${k0}`} /></> : <>, <Tex tex="k" /> not yet known</>}. Find <Tex tex="k" /> by trying exponents. The target is marked <strong>y</strong> on the wheel and your latest guess has a dashed ring.
				</p>
				<div class="pw-controls">
					<label class="pw-field" for={idx('k')}><span>Your guess for k</span>
						<input id={idx('k')} type="text" inputMode="numeric" autocomplete="off" spellcheck={false} value={kText}
							onInput={(e) => setKText(e.currentTarget.value)}
							onKeyDown={(e) => { if (e.key === 'Enter' && guessK !== null) { tryK(guessK); } }} />
					</label>
					<div class="pw-btns">
						<button type="button" disabled={guessK === null} onClick={() => guessK !== null && tryK(guessK)}>Try this k</button>
						<button type="button" disabled={found} onClick={() => { tryK(seq); setSeq(seq + 1); }}>Try next k ({seq})</button>
						<button type="button" onClick={newTarget}>New target</button>
					</div>
				</div>
				{tries.length > 0 && (
					<table class="pw-tries">
						<caption class="pw-sr">Exponents tried, last six</caption>
						<thead><tr><th scope="col">try</th><th scope="col">k</th><th scope="col">b<sup>k</sup></th><th scope="col">equals y?</th></tr></thead>
						<tbody>
							{tries.slice(-6).map((x, i, a) => (
								<tr key={tries.length - a.length + i} class={x.v === y ? 'is-hit' : ''}>
									<td>{tries.length - a.length + i + 1}</td><td>{x.k}</td><td>{x.v}</td><td>{x.v === y ? '✓ yes' : '✗ no'}</td>
								</tr>
							))}
						</tbody>
					</table>
				)}
				<p class="pw-text" aria-live="polite">
					{found
						? <>Found <Tex tex={`${b}^{${k0}} = ${y}`} /> after {plural(tries.length, 'try')}. Brute force needs up to {o} tries here (about {Math.ceil(o / 2)} on average). Reading the exponents in order, k = {k0} costs exactly {(bruteLog(b, y, n)?.steps ?? 0)} tries. In a group with 2<sup>256</sup> elements the same search never ends.</>
						: tries.length === 0 ? <>No tries yet. The exponent is somewhere in <Tex tex={`0, \\dots, ${o - 1}`} />, so at most {plural(o, 'try')} are needed here.</>
						: <>{plural(tries.length, 'try')} so far, none matches <Tex tex={`y = ${y}`} />.</>}
				</p>
			</div>
		</div>
	);
}
