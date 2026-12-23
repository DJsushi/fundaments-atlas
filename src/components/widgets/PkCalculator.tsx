import { useId, useMemo, useState } from 'preact/hooks';
import katex from 'katex';
import type { ComponentChildren } from 'preact';
import './PkCalculator.css';
import {
  MAX_EC_P, crt, curveError, curveInfo, ecAddDetail, ecMul, ecNeg, ecAdd, factorize, hasse, isErr, isPrime,
  dhExchange, modpowSteps, ptEq, rsaDecryptCrt, rsaEncrypt, rsaKeygen, smallSubgroupAttack, mod,
  type Curve, type Pt, type RsaKey,
} from '../../lib/pk.ts';

type Mode = 'rsa' | 'dh' | 'ec';

// ───────── small helpers ─────────

const Tex = ({ tex, block }: { tex: string; block?: boolean }) => (
  <span class={block ? 'pk-tex-block' : undefined} dangerouslySetInnerHTML={{ __html: katex.renderToString(tex, { throwOnError: false, displayMode: !!block }) }} />
);

const int = (s: string): bigint | null => (/^-?\d{1,12}$/.test(s.trim()) ? BigInt(s.trim()) : null);
const fmtPt = (P: Pt) => (P === null ? 'O' : `(${P.x}, ${P.y})`);
const texPt = (P: Pt) => (P === null ? '\\mathcal{O}' : `(${P.x}, ${P.y})`);
const ptKey = (P: Pt) => (P === null ? 'O' : `${P.x},${P.y}`);

function Field({ label, value, onChange, hint }: { label: string; value: string; onChange: (v: string) => void; hint?: string }) {
  const id = useId();
  return (
    <div class="pk-field">
      <label for={id}>{label}</label>
      <input id={id} type="text" inputMode="numeric" autocomplete="off" spellcheck={false} value={value} onInput={(e) => onChange((e.target as HTMLInputElement).value)} />
      {hint && <small>{hint}</small>}
    </div>
  );
}

const Err = ({ children }: { children?: ComponentChildren }) => <p class="pk-error" role="alert"><strong>Problem:</strong> {children}</p>;

function Table({ head, rows, caption, mark }: { head: string[]; rows: (string | number | bigint)[][]; caption?: string; mark?: number }) {
  return (
    <div class="pk-scroll">
      <table class="pk-table">
        {caption && <caption>{caption}</caption>}
        <thead><tr>{head.map((h) => <th scope="col">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr class={i === mark ? 'pk-mark' : undefined}>{r.map((c) => <td>{String(c)}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

function PowTable({ base, exp, m }: { base: bigint; exp: bigint; m: bigint }) {
  const { bits, steps } = modpowSteps(base, exp, m);
  return (
    <details class="pk-details">
      <summary>Square-and-multiply for {String(base)}^{String(exp)} mod {String(m)}</summary>
      <p>Exponent {String(exp)} in binary is <code>{bits}</code>. Per bit: square the value, then multiply by the base if the bit is 1.</p>
      <Table
        head={['bit', 'square (mod ' + m + ')', 'value after bit']}
        rows={steps.map((s) => [s.bit, s.squared === null ? 'start' : s.squared, s.value])}
      />
    </details>
  );
}

function CrtTable({ res, labels }: { res: ReturnType<typeof crt>; labels?: string[] }) {
  if (isErr(res)) return <Err>{res.error}</Err>;
  return (
    <Table
      head={['', 'aᵢ', 'nᵢ', 'bᵢ = N/nᵢ', 'bᵢ⁻¹ mod nᵢ', 'aᵢ·bᵢ·bᵢ⁻¹']}
      rows={res.terms.map((t, i) => [labels?.[i] ?? String(i + 1), t.a, t.n, t.b, t.binv, t.term])}
      caption={`x = Σ aᵢ·bᵢ·(bᵢ⁻¹ mod nᵢ) mod N, N = ${res.N}`}
    />
  );
}

// ───────── RSA ─────────

const SMALL_PRIMES = [11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97];
const pickRandom = <T,>(xs: T[]): T => xs[Math.floor(Math.random() * xs.length)];

function Rsa() {
  const [f, setF] = useState({ p: '11', q: '13', e: '7', m: '42' });
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  const randomise = () => {
    const p = pickRandom(SMALL_PRIMES);
    const q = pickRandom(SMALL_PRIMES.filter((x) => x !== p));
    const phi = (p - 1) * (q - 1);
    const e = pickRandom([3, 5, 7, 11, 13, 17, 19, 23].filter((x) => phi % x !== 0));
    setF({ p: String(p), q: String(q), e: String(e), m: String(2 + Math.floor(Math.random() * (p * q - 3))) });
  };

  const out = useMemo(() => {
    const [p, q, e, m] = [int(f.p), int(f.q), int(f.e), int(f.m)];
    if (p === null || q === null || e === null || m === null) return { error: 'Enter whole numbers in all four boxes (at most 12 digits).' };
    const key = rsaKeygen(p, q, e);
    if (isErr(key)) return key;
    if (m < 0n || m >= key.n) return { error: `The message m must satisfy 0 ≤ m < N = ${key.n}.` };
    const c = rsaEncrypt(key, m);
    return { rk: key, m, c, direct: modpowSteps(c, key.d, key.n).result, viaCrt: rsaDecryptCrt(key, c) };
  }, [f]);

  return (
    <>
      <div class="pk-fields">
        <Field label="p" value={f.p} onChange={set('p')} hint="prime" />
        <Field label="q" value={f.q} onChange={set('q')} hint="prime, ≠ p" />
        <Field label="e" value={f.e} onChange={set('e')} hint="co-prime to φ(N)" />
        <Field label="m" value={f.m} onChange={set('m')} hint="message < N" />
        <button type="button" class="pk-btn" onClick={randomise}>Random small primes</button>
      </div>
      {'error' in out ? <Err>{out.error}</Err> : <RsaSteps {...out} />}
    </>
  );
}

function RsaSteps({ rk: k, m, c, direct, viaCrt }: { rk: RsaKey; m: bigint; c: bigint; direct: bigint; viaCrt: ReturnType<typeof rsaDecryptCrt> }) {
  const rows = k.rows.slice(0, -1);
  const last = rows[rows.length - 1];
  const small = k.e <= 64n && m ** k.e < k.n;
  return (
    <ol class="pk-steps">
      <li>
        <strong>Modulus.</strong> <Tex tex={`N = p\\cdot q = ${k.p}\\cdot ${k.q} = ${k.n}`} />
      </li>
      <li>
        <strong>Totient.</strong> <Tex tex={`\\varphi(N) = (p-1)(q-1) = ${k.p - 1n}\\cdot ${k.q - 1n} = ${k.phi}`} />
      </li>
      <li>
        <strong>Decryption exponent.</strong> We need <Tex tex="e\cdot d \equiv 1 \pmod{\varphi(N)}" />. Run extended Euclid on φ(N) and e. In every row r = s·φ(N) + t·e, so the row with r = 1 gives the inverse of e.
        <Table head={['i', 'qᵢ', 'rᵢ', 'sᵢ', 'tᵢ']} rows={rows.map((r) => [r.i, r.q ?? '', r.r, r.s, r.t])} mark={rows.length - 1} />
        <Tex tex={`d = t \\bmod \\varphi(N) = ${last.t} \\bmod ${k.phi} = ${k.d}`} />
        <p class="pk-check">Check: e·d = {String(k.e * k.d)} = {String((k.e * k.d) / k.phi)}·{String(k.phi)} + {String((k.e * k.d) % k.phi)}.</p>
      </li>
      <li>
        <strong>Keys.</strong> Public <Tex tex={`k_p = (N, e) = (${k.n}, ${k.e})`} />, secret <Tex tex={`k_s = d = ${k.d}`} />.
      </li>
      <li>
        <strong>Encrypt.</strong> <Tex tex={`c = m^e \\bmod N = ${m}^{${k.e}} \\bmod ${k.n} = ${c}`} />
        <PowTable base={m} exp={k.e} m={k.n} />
        {small && <p class="pk-note"><strong>Warning:</strong> m<sup>e</sup> = {String(m ** k.e)} is smaller than N, so no reduction happened. Anyone can take an ordinary e-th root and recover m (small message attack, slide 19).</p>}
      </li>
      <li>
        <strong>Decrypt.</strong> <Tex tex={`c^d \\bmod N = ${c}^{${k.d}} \\bmod ${k.n} = ${direct}`} />
        <span class="pk-ok">{direct === m ? ' = m, as it should be.' : ' ≠ m (this should not happen).'}</span>
        <PowTable base={c} exp={k.d} m={k.n} />
      </li>
      <li>
        <strong>Decrypt with the CRT</strong> (faster: two small exponentiations instead of one big one).
        <Tex block tex={`d_p = d \\bmod (p-1) = ${viaCrt.dp},\\quad d_q = d \\bmod (q-1) = ${viaCrt.dq}`} />
        <Tex block tex={`m_p = c^{d_p} \\bmod p = ${viaCrt.mp},\\quad m_q = c^{d_q} \\bmod q = ${viaCrt.mq}`} />
        Solve <Tex tex={`x \\equiv ${viaCrt.mp} \\pmod{${k.p}},\\ x \\equiv ${viaCrt.mq} \\pmod{${k.q}}`} />:
        <CrtTable res={viaCrt.crt} labels={['p', 'q']} />
        <Tex tex={`x = ${viaCrt.m}`} />
        <span class="pk-ok">{viaCrt.m === direct ? ' = the direct result.' : ' ≠ the direct result (this should not happen).'}</span>
      </li>
    </ol>
  );
}

// ───────── Diffie–Hellman ─────────

function Dh() {
  const [f, setF] = useState({ p: '23', b: '5', alpha: '6', beta: '15' });
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  const r = useMemo(() => {
    const [p, b, a, be] = [int(f.p), int(f.b), int(f.alpha), int(f.beta)];
    if (p === null || b === null || a === null || be === null) return { error: 'Enter whole numbers in all four boxes (at most 12 digits).' };
    return { p, b, alpha: a, beta: be, r: dhExchange(p, b, a, be) };
  }, [f]);

  return (
    <>
      <div class="pk-fields">
        <Field label="p" value={f.p} onChange={set('p')} hint="prime" />
        <Field label="b" value={f.b} onChange={set('b')} hint="base (generator?)" />
        <Field label="α" value={f.alpha} onChange={set('alpha')} hint="Alice's secret" />
        <Field label="β" value={f.beta} onChange={set('beta')} hint="Bob's secret" />
      </div>
      {'error' in r ? <Err>{r.error}</Err> : isErr(r.r) ? <Err>{r.r.error}</Err> : <DhSteps p={r.p} b={r.b} alpha={r.alpha} beta={r.beta} x={r.r} />}
    </>
  );
}

function DhSteps({ p, b, alpha, beta, x }: { p: bigint; b: bigint; alpha: bigint; beta: bigint; x: Exclude<ReturnType<typeof dhExchange>, { error: string }> }) {
  const eve = x.dlog(x.mAlice);
  return (
    <>
      <p>Setup (public): the group <Tex tex={`\\mathbb{Z}_{${p}}^{\\times}`} /> of order {String(x.groupOrder)} and base b = {String(b)}.</p>
      <div class="pk-cols">
        <section class="pk-panel" aria-label="Alice">
          <h4>Alice (secret α = {String(alpha)})</h4>
          <p>Sends <Tex tex={`m_{\\text{Alice}} = b^{\\alpha} = ${b}^{${alpha}} \\bmod ${p} = ${x.mAlice}`} /></p>
          <p>Computes <Tex tex={`k_{\\text{Alice}} = m_{\\text{Bob}}^{\\alpha} = ${x.mBob}^{${alpha}} \\bmod ${p} = ${x.kAlice}`} /></p>
          <PowTable base={x.mBob} exp={alpha} m={p} />
        </section>
        <section class="pk-panel" aria-label="Bob">
          <h4>Bob (secret β = {String(beta)})</h4>
          <p>Sends <Tex tex={`m_{\\text{Bob}} = b^{\\beta} = ${b}^{${beta}} \\bmod ${p} = ${x.mBob}`} /></p>
          <p>Computes <Tex tex={`k_{\\text{Bob}} = m_{\\text{Alice}}^{\\beta} = ${x.mAlice}^{${beta}} \\bmod ${p} = ${x.kBob}`} /></p>
          <PowTable base={x.mAlice} exp={beta} m={p} />
        </section>
      </div>
      <p class="pk-ok">{x.kAlice === x.kBob ? <>Both get the same key {String(x.kAlice)}, because (b<sup>α</sup>)<sup>β</sup> = (b<sup>β</sup>)<sup>α</sup>.</> : 'The keys differ (this should not happen).'}</p>
      <p><strong>Order of b.</strong> <Tex tex={`\\operatorname{ord}(${b}) = ${x.order}`} /> in a group of order {String(x.groupOrder)}.{' '}
        {x.isGenerator
          ? <>So b is a <strong>generator</strong>: its powers cover all of <Tex tex="\mathbb{Z}_p^{\times}" />. ({String(x.generators)} of the {String(x.groupOrder)} elements are generators.)</>
          : <>So b is <strong>not a generator</strong>: its powers only reach a subgroup of {String(x.order)} elements, so the keys can only take {String(x.order)} values. ({String(x.generators)} elements are generators.)</>}
      </p>
      <p class="pk-note">An eavesdropper sees only p, b, {String(x.mAlice)} and {String(x.mBob)}. She would have to find α with b<sup>α</sup> = {String(x.mAlice)} (the discrete logarithm).
        {eve !== null && <> With p this small, trying all exponents finds α = {String(eve)} at once. That is why real p has thousands of bits.</>}
      </p>
    </>
  );
}

// ───────── Elliptic curves ─────────

const FS = 0.9 / 26; // label size in rem per plot unit, scaled below by p

function Ec() {
  const [f, setF] = useState({ a: '2', b: '1', p: '23' });
  const [pk, setPk] = useState('');
  const [qk, setQk] = useState('');
  const [target, setTarget] = useState<'P' | 'Q'>('P');
  const [sub, setSub] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => { setF({ ...f, [k]: v }); setPk(''); setQk(''); };

  const cv = useMemo(() => {
    const [a, b, p] = [int(f.a), int(f.b), int(f.p)];
    if (a === null || b === null || p === null) return { error: 'Enter whole numbers for a, b and p.' };
    const err = curveError(a, b, p);
    if (err) return { error: err };
    const c: Curve = { a: mod(a, p), b: mod(b, p), p };
    return { c, info: curveInfo(c) };
  }, [f]);

  return (
    <>
      <div class="pk-fields">
        <Field label="a" value={f.a} onChange={set('a')} hint="y² = x³ + ax + b" />
        <Field label="b" value={f.b} onChange={set('b')} hint="curve coefficient" />
        <Field label="p" value={f.p} onChange={set('p')} hint={`prime, 5…${MAX_EC_P}`} />
      </div>
      {'error' in cv ? <Err>{cv.error}</Err> : <EcBody c={cv.c} info={cv.info} {...{ pk, qk, setPk, setQk, target, setTarget, sub, setSub }} />}
    </>
  );
}

function EcBody(props: {
  c: Curve; info: ReturnType<typeof curveInfo>; pk: string; qk: string; setPk: (k: string) => void; setQk: (k: string) => void;
  target: 'P' | 'Q'; setTarget: (t: 'P' | 'Q') => void; sub: boolean; setSub: (b: boolean) => void;
}) {
  const { c, info, pk, qk, target } = props;
  const p = Number(c.p);
  const find = (k: string, i: number): Pt => (k === '' ? info.points[i] ?? null : info.points.find((P) => ptKey(P) === k) ?? null);
  const P = find(pk, 2), Q = find(qk, 5);
  const idP = useId(), idQ = useId();

  const onPick = (pt: Pt) => {
    (target === 'P' ? props.setPk : props.setQk)(ptKey(pt));
    props.setTarget(target === 'P' ? 'Q' : 'P');
  };

  const sum = ecAddDetail(c, P, Q);
  const R = sum.result;
  const ordOf = (X: Pt) => (X === null ? 1 : info.orders[info.points.findIndex((Y) => ptEq(X, Y))]);
  const multiples = useMemo(() => {
    const out: Pt[] = [];
    if (!props.sub || P === null) return out;
    for (let X: Pt = P; X !== null; X = ecAdd(c, X, P)) out.push(X);
    return out;
  }, [props.sub, pk, c]);
  const inSub = new Set(multiples.map(ptKey));
  const h = hasse(c.p, info.order);
  const fac = factorize(info.order).map(([r, k]) => (k > 1 ? `${r}^${k}` : `${r}`)).join(' · ');
  const fs = FS * (p + 1);
  const label = (X: Pt, t: string, dx = 0.5) => X && <text class="pk-label" x={Number(X.x) + dx} y={p - 1 - Number(X.y) - 0.4} font-size={fs}>{t}</text>;
  const options = [null, ...info.points];

  return (
    <>
      <svg class="pk-plot" viewBox={`-1.6 -1 ${p + 1.6} ${p + 1.6}`} role="img"
        aria-label={`Plot of the ${info.points.length} finite points on the curve over F_${p}. The point at infinity is not drawn. Use the selects below to choose points with the keyboard.`}>
        <rect class="pk-frame" x={-0.5} y={-0.5} width={p} height={p} />
        <text class="pk-axis" x={-1.4} y={p - 0.8} font-size={fs}>0</text>
        <text class="pk-axis" x={p - 1.2} y={p - 0.4 + fs} font-size={fs}>x</text>
        <text class="pk-axis" x={-1.4} y={0.3} font-size={fs}>y</text>
        {info.points.map((X) => {
          const k = ptKey(X);
          return (
            <g class="pk-pt" onClick={() => onPick(X)}>
              <title>{`${fmtPt(X)}, order ${ordOf(X)}`}</title>
              <circle class="pk-hit" cx={Number(X!.x)} cy={p - 1 - Number(X!.y)} r={0.6} />
              <circle class={inSub.has(k) ? 'pk-dot pk-sub' : 'pk-dot'} cx={Number(X!.x)} cy={p - 1 - Number(X!.y)} r={inSub.has(k) ? 0.4 : 0.26} />
            </g>
          );
        })}
        {R && <circle class="pk-res" cx={Number(R.x)} cy={p - 1 - Number(R.y)} r={0.62} />}
        {P && <rect class="pk-selP" x={Number(P.x) - 0.35} y={p - 1 - Number(P.y) - 0.35} width={0.7} height={0.7} />}
        {Q && <rect class="pk-selQ" x={Number(Q.x) - 0.35} y={p - 1 - Number(Q.y) - 0.35} width={0.7} height={0.7} transform={`rotate(45 ${Q.x} ${p - 1 - Number(Q.y)})`} />}
        {label(P, 'P')}
        {label(Q, 'Q', -0.4 - fs)}
        {label(R, 'P+Q', 0.7)}
      </svg>
      <p class="pk-legend">
        Dot: point of the curve. Square: P. Diamond: Q. Ring: P + Q. {props.sub && 'Big filled dots: multiples of P. '}Click a dot to set <strong>{target}</strong> (clicks alternate between P and Q).
      </p>

      <div class="pk-fields">
        <div class="pk-field">
          <label for={idP}>P</label>
          <select id={idP} value={ptKey(P)} onChange={(e) => props.setPk((e.target as HTMLSelectElement).value)}>
            {options.map((X) => <option value={ptKey(X)}>{X === null ? 'O (point at infinity)' : fmtPt(X)}</option>)}
          </select>
        </div>
        <div class="pk-field">
          <label for={idQ}>Q</label>
          <select id={idQ} value={ptKey(Q)} onChange={(e) => props.setQk((e.target as HTMLSelectElement).value)}>
            {options.map((X) => <option value={ptKey(X)}>{X === null ? 'O (point at infinity)' : fmtPt(X)}</option>)}
          </select>
        </div>
        <div class="pk-toggle" role="group" aria-label="Which point a click on the plot sets">
          <button type="button" class="pk-btn" aria-pressed={target === 'P'} onClick={() => props.setTarget('P')}>Click sets P</button>
          <button type="button" class="pk-btn" aria-pressed={target === 'Q'} onClick={() => props.setTarget('Q')}>Click sets Q</button>
        </div>
      </div>

      <AddExplain c={c} P={P} Q={Q} d={sum} />

      <div class="pk-box">
        <p><strong>Group order.</strong> <Tex tex={`|E| = ${info.points.length} + 1 = ${info.order}`} /> ({String(info.points.length)} finite points plus O) = {fac}.
          Hasse–Weil: {h.lo.toFixed(1)} ≤ |E| ≤ {h.hi.toFixed(1)}{h.ok ? ', satisfied.' : ', violated (this should not happen).'}
          {' '}The group is {info.cyclic ? 'cyclic' : 'not cyclic (bicyclic)'}.</p>
        <p><strong>Order of P.</strong> {P === null ? 'ord(O) = 1.' : <>ord(P) = {ordOf(P)}, the smallest k &gt; 0 with kP = O. It divides |E| = {String(info.order)} (cofactor {String(info.order / BigInt(ordOf(P)))}).</>}
          {Q !== null && <> ord(Q) = {ordOf(Q)}.</>}</p>
        <label class="pk-check-label">
          <input type="checkbox" checked={props.sub} onChange={(e) => props.setSub((e.target as HTMLInputElement).checked)} /> Show subgroup ⟨P⟩
        </label>
        {props.sub && (P === null ? <p>⟨O⟩ = {'{O}'}.</p> : <p>⟨P⟩ = {'{O, '}{multiples.slice(0, 11).map(fmtPt).join(', ')}{multiples.length > 11 ? ', …' : ''}{'}'} has {multiples.length + 1} elements (ord(P) = {multiples.length + 1}), because {multiples.length + 1}·P = O.</p>)}
      </div>

      <Attack c={c} info={info} />
    </>
  );
}

function AddExplain({ c, P, Q, d }: { c: Curve; P: Pt; Q: Pt; d: ReturnType<typeof ecAddDetail> }) {
  const p = c.p;
  const R = d.result;
  let body;
  if (d.kind === 'P=O') body = <p>P = O is the neutral element, so O + Q = Q.</p>;
  else if (d.kind === 'Q=O') body = <p>Q = O is the neutral element, so P + O = P.</p>;
  else if (d.kind === 'inverse')
    body = <p>{P!.y === 0n && Q!.y === 0n ? 'x₁ = x₂ and y₁ = y₂ = 0 (a vertical tangent).' : 'x₁ = x₂ and y₁ ≠ y₂, so Q = −P (a vertical line).'} The result is the point at infinity O.</p>;
  else {
    const [x1, y1, x2] = [P!.x, P!.y, Q!.x];
    const x3 = mod(d.m! * d.m! - x1 - x2, p);
    body = (
      <>
        <p>{d.kind === 'secant' ? 'x₁ ≠ x₂: the line through P and Q (secant).' : 'P = Q and y₁ ≠ 0: the tangent at P (doubling).'}</p>
        <Tex block tex={d.kind === 'secant'
          ? `m = \\frac{y_2-y_1}{x_2-x_1} = \\frac{${Q!.y - y1}}{${x2 - x1}} \\equiv ${d.num}\\cdot ${d.den}^{-1} \\equiv ${d.num}\\cdot ${d.denInv} \\equiv ${d.m} \\pmod{${p}}`
          : `m = \\frac{3x_1^2+a}{2y_1} = \\frac{${3n * x1 * x1 + c.a}}{${2n * y1}} \\equiv ${d.num}\\cdot ${d.den}^{-1} \\equiv ${d.num}\\cdot ${d.denInv} \\equiv ${d.m} \\pmod{${p}}`} />
        <Tex block tex={`x_3 = m^2 - x_1 - x_2 = ${d.m! * d.m!} - ${x1} - ${x2} \\equiv ${x3}`} />
        <Tex block tex={`y_3 = -m(x_3-x_1) - y_1 = ${-d.m! * (x3 - x1) - y1} \\equiv ${R!.y}`} />
      </>
    );
  }
  return (
    <div class="pk-box">
      <p><strong>Addition.</strong> <Tex tex={`P + Q = ${texPt(P)} + ${texPt(Q)} = ${texPt(R)}`} />{R && ' (the ring)'}. Negation: <Tex tex={`-P = ${texPt(ecNeg(c, P))}`} />.</p>
      {body}
      <p>Scalar multiple: <Tex tex={`2P = ${texPt(ecMul(c, 2n, P))},\\ 3P = ${texPt(ecMul(c, 3n, P))}`} />.</p>
    </div>
  );
}

function Attack({ c, info }: { c: Curve; info: ReturnType<typeof curveInfo> }) {
  const [open, setOpen] = useState(false);
  const [ds, setDs] = useState('17');
  const d = int(ds);
  const res = useMemo(() => (open && d !== null && d >= 1n ? smallSubgroupAttack(c, d, info) : null), [open, d, c, info]);
  const prime = isPrime(info.order);
  return (
    <details class="pk-details pk-attack" onToggle={(e) => setOpen((e.target as HTMLDetailsElement).open)}>
      <summary>Small-subgroup attack (homework 3 idea)</summary>
      {open && (
        <>
          <p>Setting: a server holds a secret d and answers every ECDH request with d·P, without checking that P is a good point. If |E| has small factors, the attacker learns d modulo each factor, then glues the pieces with the CRT.</p>
          <div class="pk-fields">
            <Field label="Secret d" value={ds} onChange={setDs} hint="the attacker never sees it" />
          </div>
          {d === null || d < 1n ? <Err>Enter a positive whole number for d.</Err> : prime ? (
            <p class="pk-note">|E| = {String(info.order)} is prime, so there is no small subgroup to attack. This is what a well-chosen curve looks like.</p>
          ) : res && (
            <ol class="pk-steps">
              <li><strong>Factor the group order.</strong> <Tex tex={`|E| = ${info.order} = ${factorize(info.order).map(([r, k]) => (k > 1 ? `${r}^{${k}}` : `${r}`)).join('\\cdot ')}`} /></li>
              <li>
                <strong>One point per prime factor r.</strong> Take any point Q, set <Tex tex="P = h\cdot Q" /> with <Tex tex="h = |E|/r^k" />. Then P has order dividing r<sup>k</sup>. The victim answers <Tex tex="T = d\cdot P" />. The attacker tries j = 0, 1, 2, … until j·P = T, which gives d ≡ j (mod ord(P)).
                <Table
                  head={['r', 'h', 'P = h·Q', 'ord(P)', 'T = d·P', 'j with j·P = T', 'tries']}
                  rows={res.rounds.map((x) => [String(x.r), String(x.h), fmtPt(x.P), x.ord, fmtPt(x.T), x.j, x.tries])}
                />
                <Tex block tex={res.rounds.map((x) => `d \\equiv ${x.j} \\pmod{${x.ord}}`).join(',\\quad ')} />
              </li>
              <li>
                <strong>Glue with the CRT</strong> (the moduli are powers of different primes, so they are co-prime).
                <CrtTable res={res.crt} />
                <Tex tex={`d \\equiv ${res.recovered} \\pmod{${res.product}}`} />
              </li>
              <li>
                {res.exact
                  ? <><strong>Result.</strong> The product {String(res.product)} is larger than d, so d = {String(res.recovered)}. <span class="pk-ok">Recovered, with only {res.rounds.reduce((s, x) => s + x.tries, 0)} guesses in total instead of up to {String(info.order)}.</span></>
                  : <><strong>Result.</strong> The product {String(res.product)} is not larger than d, so only d mod {String(res.product)} = {String(res.recovered)} is known: d is one of {String(res.recovered)}, {String(res.recovered + res.product)}, {String(res.recovered + 2n * res.product)}, … The attacker would search these (or use other points).</>}
              </li>
            </ol>
          )}
          <p class="pk-note">Defence: check that a received point lies on the curve and has the expected order (cofactor check), and choose a curve whose order has no small factors.</p>
        </>
      )}
    </details>
  );
}

// ───────── root ─────────

const TITLES: Record<Mode, string> = {
  rsa: 'Toy RSA calculator',
  dh: 'Toy Diffie–Hellman calculator',
  ec: 'Toy elliptic-curve calculator',
};

export default function PkCalculator({ mode }: { mode: Mode }) {
  return (
    <div class="pk not-content" data-mode={mode}>
      <h3 class="pk-title">{TITLES[mode]}</h3>
      <p class="pk-lead">Small numbers only, so every step stays visible. Real keys are hundreds of digits long.</p>
      {mode === 'rsa' ? <Rsa /> : mode === 'dh' ? <Dh /> : <Ec />}
    </div>
  );
}
