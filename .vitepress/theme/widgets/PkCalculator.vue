<script setup lang="ts">
import { computed, defineComponent, h, reactive, ref, useId, watch, type PropType } from 'vue';
import katex from 'katex';
import './PkCalculator.css';
import {
  MAX_EC_P, crt, curveError, curveInfo, ecAddDetail, ecMul, ecNeg, ecAdd, factorize, hasse, isErr, isPrime,
  dhExchange, modpowSteps, ptEq, rsaDecryptCrt, rsaEncrypt, rsaKeygen, smallSubgroupAttack, mod,
  type Curve, type Pt,
} from '@core/pk';

type Mode = 'rsa' | 'dh' | 'ec';
const props = defineProps<{ mode: Mode }>();

// ───────── small helpers ─────────

const Tex = defineComponent({
  props: { tex: { type: String, required: true }, block: Boolean },
  setup: (p) => () => h('span', {
    class: p.block ? 'pk-tex-block' : undefined,
    innerHTML: katex.renderToString(p.tex, { throwOnError: false, displayMode: p.block }),
  }),
});

const int = (s: string): bigint | null => (/^-?\d{1,12}$/.test(s.trim()) ? BigInt(s.trim()) : null);
const fmtPt = (P: Pt) => (P === null ? 'O' : `(${P.x}, ${P.y})`);
const texPt = (P: Pt) => (P === null ? '\\mathcal{O}' : `(${P.x}, ${P.y})`);
const ptKey = (P: Pt) => (P === null ? 'O' : `${P.x},${P.y}`);

const Field = defineComponent({
  props: { label: { type: String, required: true }, modelValue: { type: String, required: true }, hint: String },
  emits: ['update:modelValue'],
  setup(p, { emit }) {
    const id = useId();
    return () => h('div', { class: 'pk-field' }, [
      h('label', { for: id }, p.label),
      h('input', {
        id, type: 'text', inputmode: 'numeric', autocomplete: 'off', spellcheck: 'false', value: p.modelValue,
        onInput: (e: Event) => emit('update:modelValue', (e.target as HTMLInputElement).value),
      }),
      p.hint ? h('small', p.hint) : null,
    ]);
  },
});

const Err = (_: object, { slots }: { slots: { default?: () => any } }) =>
  h('p', { class: 'pk-error', role: 'alert' }, [h('strong', 'Problem:'), ' ', slots.default?.()]);

const Table = defineComponent({
  props: {
    head: { type: Array as PropType<string[]>, required: true },
    rows: { type: Array as PropType<(string | number | bigint)[][]>, required: true },
    caption: String,
    mark: Number,
  },
  setup: (p) => () => h('div', { class: 'pk-scroll' }, h('table', { class: 'pk-table' }, [
    p.caption ? h('caption', p.caption) : null,
    h('thead', h('tr', p.head.map((x) => h('th', { scope: 'col' }, x)))),
    h('tbody', p.rows.map((r, i) => h('tr', { class: i === p.mark ? 'pk-mark' : undefined }, r.map((c) => h('td', String(c)))))),
  ])),
});

const PowTable = defineComponent({
  props: { base: { type: BigInt as unknown as PropType<bigint>, required: true }, exp: { type: BigInt as unknown as PropType<bigint>, required: true }, m: { type: BigInt as unknown as PropType<bigint>, required: true } },
  setup: (p) => () => {
    const { bits, steps } = modpowSteps(p.base, p.exp, p.m);
    return h('details', { class: 'pk-details' }, [
      h('summary', `Square-and-multiply for ${p.base}^${p.exp} mod ${p.m}`),
      h('p', ['Exponent ', String(p.exp), ' in binary is ', h('code', bits), '. Per bit: square the value, then multiply by the base if the bit is 1.']),
      h(Table, {
        head: ['bit', 'square (mod ' + p.m + ')', 'value after bit'],
        rows: steps.map((s) => [s.bit, s.squared === null ? 'start' : s.squared, s.value]),
      }),
    ]);
  },
});

const CrtTable = defineComponent({
  props: { res: { type: Object as PropType<ReturnType<typeof crt>>, required: true }, labels: Array as PropType<string[]> },
  setup: (p) => () => {
    const res = p.res;
    if (isErr(res)) return h(Err, null, () => res.error);
    return h(Table, {
      head: ['', 'aᵢ', 'nᵢ', 'bᵢ = N/nᵢ', 'bᵢ⁻¹ mod nᵢ', 'aᵢ·bᵢ·bᵢ⁻¹'],
      rows: res.terms.map((t, i) => [p.labels?.[i] ?? String(i + 1), t.a, t.n, t.b, t.binv, t.term]),
      caption: `x = Σ aᵢ·bᵢ·(bᵢ⁻¹ mod nᵢ) mod N, N = ${res.N}`,
    });
  },
});

// ───────── RSA ─────────

const SMALL_PRIMES = [11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97];
const pickRandom = <T,>(xs: T[]): T => xs[Math.floor(Math.random() * xs.length)];

const rsaF = reactive({ p: '11', q: '13', e: '7', m: '42' });
const randomise = () => {
  const p = pickRandom(SMALL_PRIMES);
  const q = pickRandom(SMALL_PRIMES.filter((x) => x !== p));
  const phi = (p - 1) * (q - 1);
  const e = pickRandom([3, 5, 7, 11, 13, 17, 19, 23].filter((x) => phi % x !== 0));
  Object.assign(rsaF, { p: String(p), q: String(q), e: String(e), m: String(2 + Math.floor(Math.random() * (p * q - 3))) });
};

const rsa = computed(() => {
  const [p, q, e, m] = [int(rsaF.p), int(rsaF.q), int(rsaF.e), int(rsaF.m)];
  if (p === null || q === null || e === null || m === null) return { error: 'Enter whole numbers in all four boxes (at most 12 digits).' };
  const key = rsaKeygen(p, q, e);
  if (isErr(key)) return key;
  if (m < 0n || m >= key.n) return { error: `The message m must satisfy 0 ≤ m < N = ${key.n}.` };
  const c = rsaEncrypt(key, m);
  return { error: null, rk: key, m, c, direct: modpowSteps(c, key.d, key.n).result, viaCrt: rsaDecryptCrt(key, c) };
});
// only read under v-else, where rsa has no error
const ok = computed(() => rsa.value as Exclude<typeof rsa.value, { error: string }>);
const rsaRows = computed(() => ok.value.rk.rows.slice(0, -1));
const rsaSmall = computed(() => ok.value.rk.e <= 64n && ok.value.m ** ok.value.rk.e < ok.value.rk.n);

// ───────── Diffie–Hellman ─────────

const dhF = reactive({ p: '23', b: '5', alpha: '6', beta: '15' });
const dh = computed(() => {
  const [p, b, a, be] = [int(dhF.p), int(dhF.b), int(dhF.alpha), int(dhF.beta)];
  if (p === null || b === null || a === null || be === null) return { error: 'Enter whole numbers in all four boxes (at most 12 digits).' };
  return { error: null, p, b, alpha: a, beta: be, r: dhExchange(p, b, a, be) };
});
const dhOk = computed(() => dh.value as Extract<typeof dh.value, { p: bigint }>);
const dhX = computed(() => dhOk.value.r as Exclude<ReturnType<typeof dhExchange>, { error: string }>);
const dhEve = computed(() => dhX.value.dlog(dhX.value.mAlice));

// ───────── Elliptic curves ─────────

const FS = 0.9 / 26; // label size in rem per plot unit, scaled below by p

const ecF = reactive({ a: '2', b: '1', p: '23' });
const ecPk = ref('');
const ecQk = ref('');
const ecTarget = ref<'P' | 'Q'>('P');
const ecSub = ref(false);
watch(ecF, () => { ecPk.value = ''; ecQk.value = ''; });

const cv = computed(() => {
  const [a, b, p] = [int(ecF.a), int(ecF.b), int(ecF.p)];
  if (a === null || b === null || p === null) return { error: 'Enter whole numbers for a, b and p.' };
  const err = curveError(a, b, p);
  if (err) return { error: err };
  const c: Curve = { a: mod(a, p), b: mod(b, p), p };
  return { error: null, c, info: curveInfo(c) };
});
const ecOk = computed(() => cv.value as Extract<typeof cv.value, { c: Curve }>);
const ecC = computed(() => ecOk.value.c);
const ecInfo = computed(() => ecOk.value.info);
const ecPn = computed(() => Number(ecC.value.p));

const find = (k: string, i: number): Pt => (k === '' ? ecInfo.value.points[i] ?? null : ecInfo.value.points.find((P) => ptKey(P) === k) ?? null);
const ecP = computed(() => find(ecPk.value, 2));
const ecQ = computed(() => find(ecQk.value, 5));
const idP = useId(), idQ = useId();

const onPick = (pt: Pt) => {
  (ecTarget.value === 'P' ? ecPk : ecQk).value = ptKey(pt);
  ecTarget.value = ecTarget.value === 'P' ? 'Q' : 'P';
};

const sum = computed(() => ecAddDetail(ecC.value, ecP.value, ecQ.value));
const R = computed(() => sum.value.result);
const ordOf = (X: Pt) => (X === null ? 1 : ecInfo.value.orders[ecInfo.value.points.findIndex((Y) => ptEq(X, Y))]);
const multiples = computed(() => {
  const out: Pt[] = [];
  const P = ecP.value;
  if (!ecSub.value || P === null) return out;
  for (let X: Pt = P; X !== null; X = ecAdd(ecC.value, X, P)) out.push(X);
  return out;
});
const inSub = computed(() => new Set(multiples.value.map(ptKey)));
const hs = computed(() => hasse(ecC.value.p, ecInfo.value.order));
const fac = computed(() => factorize(ecInfo.value.order).map(([r, k]) => (k > 1 ? `${r}^${k}` : `${r}`)).join(' · '));
const fs = computed(() => FS * (ecPn.value + 1));
const ecOptions = computed(() => [null, ...ecInfo.value.points] as Pt[]);
const cy = (X: NonNullable<Pt>) => ecPn.value - 1 - Number(X.y);

const addSimple = computed(() => {
  const d = sum.value;
  const P = ecP.value, Q = ecQ.value, c = ecC.value, p = c.p;
  if (d.kind !== 'secant' && d.kind !== 'tangent') return null;
  const [x1, y1, x2] = [P!.x, P!.y, Q!.x];
  const x3 = mod(d.m! * d.m! - x1 - x2, p);
  const mTex = d.kind === 'secant'
    ? `m = \\frac{y_2-y_1}{x_2-x_1} = \\frac{${Q!.y - y1}}{${x2 - x1}} \\equiv ${d.num}\\cdot ${d.den}^{-1} \\equiv ${d.num}\\cdot ${d.denInv} \\equiv ${d.m} \\pmod{${p}}`
    : `m = \\frac{3x_1^2+a}{2y_1} = \\frac{${3n * x1 * x1 + c.a}}{${2n * y1}} \\equiv ${d.num}\\cdot ${d.den}^{-1} \\equiv ${d.num}\\cdot ${d.denInv} \\equiv ${d.m} \\pmod{${p}}`;
  return {
    mTex,
    x3Tex: `x_3 = m^2 - x_1 - x_2 = ${d.m! * d.m!} - ${x1} - ${x2} \\equiv ${x3}`,
    y3Tex: `y_3 = -m(x_3-x_1) - y_1 = ${-d.m! * (x3 - x1) - y1} \\equiv ${d.result!.y}`,
  };
});

// small-subgroup attack
const atkOpen = ref(false);
const atkDs = ref('17');
const atkD = computed(() => int(atkDs.value));
const atkRes = computed(() => (atkOpen.value && atkD.value !== null && atkD.value >= 1n ? smallSubgroupAttack(ecC.value, atkD.value, ecInfo.value) : null));
const atkPrime = computed(() => isPrime(ecInfo.value.order));
const atkFactorTex = computed(() => factorize(ecInfo.value.order).map(([r, k]) => (k > 1 ? `${r}^{${k}}` : `${r}`)).join('\\cdot '));
const atkTries = computed(() => atkRes.value?.rounds.reduce((s, x) => s + x.tries, 0));

// ───────── root ─────────

const TITLES: Record<Mode, string> = {
  rsa: 'Toy RSA calculator',
  dh: 'Toy Diffie–Hellman calculator',
  ec: 'Toy elliptic-curve calculator',
};
</script>

<template>
  <div class="pk not-content vp-raw" :data-mode="props.mode">
    <h3 class="pk-title">{{ TITLES[props.mode] }}</h3>
    <p class="pk-lead">Small numbers only, so every step stays visible. Real keys are hundreds of digits long.</p>

    <!-- RSA -->
    <template v-if="props.mode === 'rsa'">
      <div class="pk-fields">
        <Field label="p" v-model="rsaF.p" hint="prime" />
        <Field label="q" v-model="rsaF.q" hint="prime, ≠ p" />
        <Field label="e" v-model="rsaF.e" hint="co-prime to φ(N)" />
        <Field label="m" v-model="rsaF.m" hint="message < N" />
        <button type="button" class="pk-btn" @click="randomise">Random small primes</button>
      </div>
      <Err v-if="rsa.error">{{ rsa.error }}</Err>
      <ol v-else class="pk-steps">
        <li>
          <strong>Modulus.</strong> <Tex :tex="`N = p\\cdot q = ${ok.rk.p}\\cdot ${ok.rk.q} = ${ok.rk.n}`" />
        </li>
        <li>
          <strong>Totient.</strong> <Tex :tex="`\\varphi(N) = (p-1)(q-1) = ${ok.rk.p - 1n}\\cdot ${ok.rk.q - 1n} = ${ok.rk.phi}`" />
        </li>
        <li>
          <strong>Decryption exponent.</strong> We need <Tex tex="e\cdot d \equiv 1 \pmod{\varphi(N)}" />. Run extended Euclid on φ(N) and e. In every row r = s·φ(N) + t·e, so the row with r = 1 gives the inverse of e.
          <Table :head="['i', 'qᵢ', 'rᵢ', 'sᵢ', 'tᵢ']" :rows="rsaRows.map((r) => [r.i, r.q ?? '', r.r, r.s, r.t])" :mark="rsaRows.length - 1" />
          <Tex :tex="`d = t \\bmod \\varphi(N) = ${rsaRows[rsaRows.length - 1].t} \\bmod ${ok.rk.phi} = ${ok.rk.d}`" />
          <p class="pk-check">Check: e·d = {{ ok.rk.e * ok.rk.d }} = {{ (ok.rk.e * ok.rk.d) / ok.rk.phi }}·{{ ok.rk.phi }} + {{ (ok.rk.e * ok.rk.d) % ok.rk.phi }}.</p>
        </li>
        <li>
          <strong>Keys.</strong> Public <Tex :tex="`k_p = (N, e) = (${ok.rk.n}, ${ok.rk.e})`" />, secret <Tex :tex="`k_s = d = ${ok.rk.d}`" />.
        </li>
        <li>
          <strong>Encrypt.</strong> <Tex :tex="`c = m^e \\bmod N = ${ok.m}^{${ok.rk.e}} \\bmod ${ok.rk.n} = ${ok.c}`" />
          <PowTable :base="ok.m" :exp="ok.rk.e" :m="ok.rk.n" />
          <p v-if="rsaSmall" class="pk-note"><strong>Warning:</strong> m<sup>e</sup> = {{ ok.m ** ok.rk.e }} is smaller than N, so no reduction happened. Anyone can take an ordinary e-th root and recover m (small message attack, slide 19).</p>
        </li>
        <li>
          <strong>Decrypt.</strong> <Tex :tex="`c^d \\bmod N = ${ok.c}^{${ok.rk.d}} \\bmod ${ok.rk.n} = ${ok.direct}`" />
          <span class="pk-ok">{{ ok.direct === ok.m ? ' = m, as it should be.' : ' ≠ m (this should not happen).' }}</span>
          <PowTable :base="ok.c" :exp="ok.rk.d" :m="ok.rk.n" />
        </li>
        <li>
          <strong>Decrypt with the CRT</strong> (faster: two small exponentiations instead of one big one).
          <Tex block :tex="`d_p = d \\bmod (p-1) = ${ok.viaCrt.dp},\\quad d_q = d \\bmod (q-1) = ${ok.viaCrt.dq}`" />
          <Tex block :tex="`m_p = c^{d_p} \\bmod p = ${ok.viaCrt.mp},\\quad m_q = c^{d_q} \\bmod q = ${ok.viaCrt.mq}`" />
          Solve <Tex :tex="`x \\equiv ${ok.viaCrt.mp} \\pmod{${ok.rk.p}},\\ x \\equiv ${ok.viaCrt.mq} \\pmod{${ok.rk.q}}`" />:
          <CrtTable :res="ok.viaCrt.crt" :labels="['p', 'q']" />
          <Tex :tex="`x = ${ok.viaCrt.m}`" />
          <span class="pk-ok">{{ ok.viaCrt.m === ok.direct ? ' = the direct result.' : ' ≠ the direct result (this should not happen).' }}</span>
        </li>
      </ol>
    </template>

    <!-- Diffie–Hellman -->
    <template v-else-if="props.mode === 'dh'">
      <div class="pk-fields">
        <Field label="p" v-model="dhF.p" hint="prime" />
        <Field label="b" v-model="dhF.b" hint="base (generator?)" />
        <Field label="α" v-model="dhF.alpha" hint="Alice's secret" />
        <Field label="β" v-model="dhF.beta" hint="Bob's secret" />
      </div>
      <Err v-if="dh.error">{{ dh.error }}</Err>
      <Err v-else-if="isErr(dhOk.r)">{{ (dhOk.r as { error: string }).error }}</Err>
      <template v-else>
        <p>Setup (public): the group <Tex :tex="`\\mathbb{Z}_{${dhOk.p}}^{\\times}`" /> of order {{ dhX.groupOrder }} and base b = {{ dhOk.b }}.</p>
        <div class="pk-cols">
          <section class="pk-panel" aria-label="Alice">
            <h4>Alice (secret α = {{ dhOk.alpha }})</h4>
            <p>Sends <Tex :tex="`m_{\\text{Alice}} = b^{\\alpha} = ${dhOk.b}^{${dhOk.alpha}} \\bmod ${dhOk.p} = ${dhX.mAlice}`" /></p>
            <p>Computes <Tex :tex="`k_{\\text{Alice}} = m_{\\text{Bob}}^{\\alpha} = ${dhX.mBob}^{${dhOk.alpha}} \\bmod ${dhOk.p} = ${dhX.kAlice}`" /></p>
            <PowTable :base="dhX.mBob" :exp="dhOk.alpha" :m="dhOk.p" />
          </section>
          <section class="pk-panel" aria-label="Bob">
            <h4>Bob (secret β = {{ dhOk.beta }})</h4>
            <p>Sends <Tex :tex="`m_{\\text{Bob}} = b^{\\beta} = ${dhOk.b}^{${dhOk.beta}} \\bmod ${dhOk.p} = ${dhX.mBob}`" /></p>
            <p>Computes <Tex :tex="`k_{\\text{Bob}} = m_{\\text{Alice}}^{\\beta} = ${dhX.mAlice}^{${dhOk.beta}} \\bmod ${dhOk.p} = ${dhX.kBob}`" /></p>
            <PowTable :base="dhX.mAlice" :exp="dhOk.beta" :m="dhOk.p" />
          </section>
        </div>
        <p class="pk-ok"><template v-if="dhX.kAlice === dhX.kBob">Both get the same key {{ dhX.kAlice }}, because (b<sup>α</sup>)<sup>β</sup> = (b<sup>β</sup>)<sup>α</sup>.</template><template v-else>The keys differ (this should not happen).</template></p>
        <p><strong>Order of b.</strong> <Tex :tex="`\\operatorname{ord}(${dhOk.b}) = ${dhX.order}`" /> in a group of order {{ dhX.groupOrder }}. <template v-if="dhX.isGenerator">So b is a <strong>generator</strong>: its powers cover all of <Tex tex="\mathbb{Z}_p^{\times}" />. ({{ dhX.generators }} of the {{ dhX.groupOrder }} elements are generators.)</template><template v-else>So b is <strong>not a generator</strong>: its powers only reach a subgroup of {{ dhX.order }} elements, so the keys can only take {{ dhX.order }} values. ({{ dhX.generators }} elements are generators.)</template></p>
        <p class="pk-note">An eavesdropper sees only p, b, {{ dhX.mAlice }} and {{ dhX.mBob }}. She would have to find α with b<sup>α</sup> = {{ dhX.mAlice }} (the discrete logarithm). <template v-if="dhEve !== null">With p this small, trying all exponents finds α = {{ dhEve }} at once. That is why real p has thousands of bits.</template></p>
      </template>
    </template>

    <!-- Elliptic curves -->
    <template v-else>
      <div class="pk-fields">
        <Field label="a" v-model="ecF.a" hint="y² = x³ + ax + b" />
        <Field label="b" v-model="ecF.b" hint="curve coefficient" />
        <Field label="p" v-model="ecF.p" :hint="`prime, 5…${MAX_EC_P}`" />
      </div>
      <Err v-if="cv.error">{{ cv.error }}</Err>
      <template v-else>
        <svg class="pk-plot" :viewBox="`-1.6 -1 ${ecPn + 1.6} ${ecPn + 1.6}`" role="img"
          :aria-label="`Plot of the ${ecInfo.points.length} finite points on the curve over F_${ecPn}. The point at infinity is not drawn. Use the selects below to choose points with the keyboard.`">
          <rect class="pk-frame" :x="-0.5" :y="-0.5" :width="ecPn" :height="ecPn" />
          <text class="pk-axis" :x="-1.4" :y="ecPn - 0.8" :font-size="fs">0</text>
          <text class="pk-axis" :x="ecPn - 1.2" :y="ecPn - 0.4 + fs" :font-size="fs">x</text>
          <text class="pk-axis" :x="-1.4" :y="0.3" :font-size="fs">y</text>
          <g v-for="X in ecInfo.points" :key="ptKey(X)" class="pk-pt" @click="onPick(X)">
            <title>{{ `${fmtPt(X)}, order ${ordOf(X)}` }}</title>
            <circle class="pk-hit" :cx="Number(X!.x)" :cy="cy(X!)" :r="0.6" />
            <circle :class="inSub.has(ptKey(X)) ? 'pk-dot pk-sub' : 'pk-dot'" :cx="Number(X!.x)" :cy="cy(X!)" :r="inSub.has(ptKey(X)) ? 0.4 : 0.26" />
          </g>
          <circle v-if="R" class="pk-res" :cx="Number(R.x)" :cy="cy(R)" :r="0.62" />
          <rect v-if="ecP" class="pk-selP" :x="Number(ecP.x) - 0.35" :y="cy(ecP) - 0.35" :width="0.7" :height="0.7" />
          <rect v-if="ecQ" class="pk-selQ" :x="Number(ecQ.x) - 0.35" :y="cy(ecQ) - 0.35" :width="0.7" :height="0.7" :transform="`rotate(45 ${ecQ.x} ${cy(ecQ)})`" />
          <text v-if="ecP" class="pk-label" :x="Number(ecP.x) + 0.5" :y="cy(ecP) - 0.4" :font-size="fs">P</text>
          <text v-if="ecQ" class="pk-label" :x="Number(ecQ.x) - 0.4 - fs" :y="cy(ecQ) - 0.4" :font-size="fs">Q</text>
          <text v-if="R" class="pk-label" :x="Number(R.x) + 0.7" :y="cy(R) - 0.4" :font-size="fs">P+Q</text>
        </svg>
        <p class="pk-legend">
          Dot: point of the curve. Square: P. Diamond: Q. Ring: P + Q. {{ ecSub ? 'Big filled dots: multiples of P. ' : '' }}Click a dot to set <strong>{{ ecTarget }}</strong> (clicks alternate between P and Q).
        </p>

        <div class="pk-fields">
          <div class="pk-field">
            <label :for="idP">P</label>
            <select :id="idP" :value="ptKey(ecP)" @change="ecPk = ($event.target as HTMLSelectElement).value">
              <option v-for="X in ecOptions" :key="ptKey(X)" :value="ptKey(X)">{{ X === null ? 'O (point at infinity)' : fmtPt(X) }}</option>
            </select>
          </div>
          <div class="pk-field">
            <label :for="idQ">Q</label>
            <select :id="idQ" :value="ptKey(ecQ)" @change="ecQk = ($event.target as HTMLSelectElement).value">
              <option v-for="X in ecOptions" :key="ptKey(X)" :value="ptKey(X)">{{ X === null ? 'O (point at infinity)' : fmtPt(X) }}</option>
            </select>
          </div>
          <div class="pk-toggle" role="group" aria-label="Which point a click on the plot sets">
            <button type="button" class="pk-btn" :aria-pressed="ecTarget === 'P'" @click="ecTarget = 'P'">Click sets P</button>
            <button type="button" class="pk-btn" :aria-pressed="ecTarget === 'Q'" @click="ecTarget = 'Q'">Click sets Q</button>
          </div>
        </div>

        <div class="pk-box">
          <p><strong>Addition.</strong> <Tex :tex="`P + Q = ${texPt(ecP)} + ${texPt(ecQ)} = ${texPt(R)}`" />{{ R ? ' (the ring)' : '' }}. Negation: <Tex :tex="`-P = ${texPt(ecNeg(ecC, ecP))}`" />.</p>
          <p v-if="sum.kind === 'P=O'">P = O is the neutral element, so O + Q = Q.</p>
          <p v-else-if="sum.kind === 'Q=O'">Q = O is the neutral element, so P + O = P.</p>
          <p v-else-if="sum.kind === 'inverse'">{{ ecP!.y === 0n && ecQ!.y === 0n ? 'x₁ = x₂ and y₁ = y₂ = 0 (a vertical tangent).' : 'x₁ = x₂ and y₁ ≠ y₂, so Q = −P (a vertical line).' }} The result is the point at infinity O.</p>
          <template v-else-if="addSimple">
            <p>{{ sum.kind === 'secant' ? 'x₁ ≠ x₂: the line through P and Q (secant).' : 'P = Q and y₁ ≠ 0: the tangent at P (doubling).' }}</p>
            <Tex block :tex="addSimple.mTex" />
            <Tex block :tex="addSimple.x3Tex" />
            <Tex block :tex="addSimple.y3Tex" />
          </template>
          <p>Scalar multiple: <Tex :tex="`2P = ${texPt(ecMul(ecC, 2n, ecP))},\\ 3P = ${texPt(ecMul(ecC, 3n, ecP))}`" />.</p>
        </div>

        <div class="pk-box">
          <p><strong>Group order.</strong> <Tex :tex="`|E| = ${ecInfo.points.length} + 1 = ${ecInfo.order}`" /> ({{ ecInfo.points.length }} finite points plus O) = {{ fac }}. Hasse–Weil: {{ hs.lo.toFixed(1) }} ≤ |E| ≤ {{ hs.hi.toFixed(1) }}{{ hs.ok ? ', satisfied.' : ', violated (this should not happen).' }} The group is {{ ecInfo.cyclic ? 'cyclic' : 'not cyclic (bicyclic)' }}.</p>
          <p><strong>Order of P.</strong> <template v-if="ecP === null">ord(O) = 1.</template><template v-else>ord(P) = {{ ordOf(ecP) }}, the smallest k &gt; 0 with kP = O. It divides |E| = {{ ecInfo.order }} (cofactor {{ ecInfo.order / BigInt(ordOf(ecP)) }}).</template><template v-if="ecQ !== null"> ord(Q) = {{ ordOf(ecQ) }}.</template></p>
          <label class="pk-check-label">
            <input type="checkbox" :checked="ecSub" @change="ecSub = ($event.target as HTMLInputElement).checked" /> Show subgroup ⟨P⟩
          </label>
          <template v-if="ecSub">
            <p v-if="ecP === null">⟨O⟩ = {{ '{O}' }}.</p>
            <p v-else>⟨P⟩ = {{ '{O, ' + multiples.slice(0, 11).map(fmtPt).join(', ') + (multiples.length > 11 ? ', …' : '') + '}' }} has {{ multiples.length + 1 }} elements (ord(P) = {{ multiples.length + 1 }}), because {{ multiples.length + 1 }}·P = O.</p>
          </template>
        </div>

        <details class="pk-details pk-attack" @toggle="atkOpen = ($event.target as HTMLDetailsElement).open">
          <summary>Small-subgroup attack (homework 3 idea)</summary>
          <template v-if="atkOpen">
            <p>Setting: a server holds a secret d and answers every ECDH request with d·P, without checking that P is a good point. If |E| has small factors, the attacker learns d modulo each factor, then glues the pieces with the CRT.</p>
            <div class="pk-fields">
              <Field label="Secret d" v-model="atkDs" hint="the attacker never sees it" />
            </div>
            <Err v-if="atkD === null || atkD < 1n">Enter a positive whole number for d.</Err>
            <p v-else-if="atkPrime" class="pk-note">|E| = {{ ecInfo.order }} is prime, so there is no small subgroup to attack. This is what a well-chosen curve looks like.</p>
            <ol v-else-if="atkRes" class="pk-steps">
              <li><strong>Factor the group order.</strong> <Tex :tex="`|E| = ${ecInfo.order} = ${atkFactorTex}`" /></li>
              <li>
                <strong>One point per prime factor r.</strong> Take any point Q, set <Tex tex="P = h\cdot Q" /> with <Tex tex="h = |E|/r^k" />. Then P has order dividing r<sup>k</sup>. The victim answers <Tex tex="T = d\cdot P" />. The attacker tries j = 0, 1, 2, … until j·P = T, which gives d ≡ j (mod ord(P)).
                <Table
                  :head="['r', 'h', 'P = h·Q', 'ord(P)', 'T = d·P', 'j with j·P = T', 'tries']"
                  :rows="atkRes.rounds.map((x) => [String(x.r), String(x.h), fmtPt(x.P), x.ord, fmtPt(x.T), x.j, x.tries])"
                />
                <Tex block :tex="atkRes.rounds.map((x) => `d \\equiv ${x.j} \\pmod{${x.ord}}`).join(',\\quad ')" />
              </li>
              <li>
                <strong>Glue with the CRT</strong> (the moduli are powers of different primes, so they are co-prime).
                <CrtTable :res="atkRes.crt" />
                <Tex :tex="`d \\equiv ${atkRes.recovered} \\pmod{${atkRes.product}}`" />
              </li>
              <li>
                <template v-if="atkRes.exact"><strong>Result.</strong> The product {{ atkRes.product }} is larger than d, so d = {{ atkRes.recovered }}. <span class="pk-ok">Recovered, with only {{ atkTries }} guesses in total instead of up to {{ ecInfo.order }}.</span></template>
                <template v-else><strong>Result.</strong> The product {{ atkRes.product }} is not larger than d, so only d mod {{ atkRes.product }} = {{ atkRes.recovered }} is known: d is one of {{ atkRes.recovered }}, {{ atkRes.recovered + atkRes.product }}, {{ atkRes.recovered + 2n * atkRes.product }}, … The attacker would search these (or use other points).</template>
              </li>
            </ol>
            <p class="pk-note">Defence: check that a received point lies on the curve and has the expected order (cofactor check), and choose a curve whose order has no small factors.</p>
          </template>
        </details>
      </template>
    </template>
  </div>
</template>
