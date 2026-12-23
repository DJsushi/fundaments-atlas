// Toy public-key maths for the PkCalculator widget. Pure, BigInt throughout, small numbers only.
// Notation follows the slides: RSA uses N, e, d, φ(N); DH uses base b and exponents α, β;
// elliptic curves use y² = x³ + a·x + b over F_p with the point at infinity O (null here).

export interface PkError { error: string }
export const isErr = (x: unknown): x is PkError => typeof x === 'object' && x !== null && 'error' in x;

/** Largest number the trial-division helpers accept (keeps the UI responsive). */
export const MAX_TOY = 1_000_000_000n;

export const mod = (a: bigint, n: bigint): bigint => ((a % n) + n) % n;

export function gcd(a: bigint, b: bigint): bigint {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b) [a, b] = [b, a % b];
  return a;
}

/** One row of the extended-Euclid table: r = s·a + t·b, and q is the quotient that produced the row. */
export interface EgcdRow { i: number; q: bigint | null; r: bigint; s: bigint; t: bigint }

/** Extended Euclid for a, b ≥ 0. `rows` ends with the row where r = 0; the row before it holds gcd = x·a + y·b. */
export function egcd(a: bigint, b: bigint): { g: bigint; x: bigint; y: bigint; rows: EgcdRow[] } {
  const rows: EgcdRow[] = [
    { i: 0, q: null, r: a, s: 1n, t: 0n },
    { i: 1, q: null, r: b, s: 0n, t: 1n },
  ];
  while (rows[rows.length - 1].r !== 0n) {
    const x = rows[rows.length - 2];
    const y = rows[rows.length - 1];
    const q = x.r / y.r;
    rows.push({ i: rows.length, q, r: x.r - q * y.r, s: x.s - q * y.s, t: x.t - q * y.t });
  }
  const last = rows[rows.length - 2];
  return { g: last.r, x: last.s, y: last.t, rows };
}

/** Inverse of a modulo n, or null if gcd(a, n) ≠ 1. */
export function modinv(a: bigint, n: bigint): bigint | null {
  const { g, x } = egcd(mod(a, n), n);
  return g === 1n ? mod(x, n) : null;
}

export function modpow(base: bigint, exp: bigint, m: bigint): bigint {
  let r = 1n % m;
  let b = mod(base, m);
  for (; exp > 0n; exp >>= 1n) {
    if (exp & 1n) r = (r * b) % m;
    b = (b * b) % m;
  }
  return r;
}

/** Square-and-multiply, left to right. `squared` is null on the first bit (the value just starts as the base). */
export interface PowStep { bit: number; squared: bigint | null; value: bigint }
export function modpowSteps(base: bigint, exp: bigint, m: bigint): { result: bigint; bits: string; steps: PowStep[] } {
  const bits = exp.toString(2);
  if (exp === 0n) return { result: 1n % m, bits: '0', steps: [] };
  const b = mod(base, m);
  let r = b;
  const steps: PowStep[] = [{ bit: 1, squared: null, value: r }];
  for (const ch of bits.slice(1)) {
    const squared = (r * r) % m;
    r = ch === '1' ? (squared * b) % m : squared;
    steps.push({ bit: Number(ch), squared, value: r });
  }
  return { result: r, bits, steps };
}

export function isPrime(n: bigint): boolean {
  if (n < 2n) return false;
  for (let i = 2n; i * i <= n; i += i === 2n ? 1n : 2n) if (n % i === 0n) return false;
  return true;
}

/** Prime factorisation by trial division: [[prime, exponent], …]. */
export function factorize(n: bigint): [bigint, number][] {
  const out: [bigint, number][] = [];
  for (let p = 2n; p * p <= n; p += p === 2n ? 1n : 2n) {
    let k = 0;
    while (n % p === 0n) { n /= p; k++; }
    if (k) out.push([p, k]);
  }
  if (n > 1n) out.push([n, 1]);
  return out;
}

export function totient(n: bigint): bigint {
  return factorize(n).reduce((acc, [p, k]) => acc * p ** BigInt(k - 1) * (p - 1n), 1n);
}

/** Chinese remainder theorem, slide formula: x = Σ aᵢ · bᵢ · (bᵢ⁻¹ mod nᵢ) mod N with bᵢ = N / nᵢ. */
export interface CrtTerm { a: bigint; n: bigint; b: bigint; binv: bigint; term: bigint }
export interface CrtResult { x: bigint; N: bigint; terms: CrtTerm[] }
export function crt(pairs: [bigint, bigint][]): CrtResult | PkError {
  for (let i = 0; i < pairs.length; i++)
    for (let j = i + 1; j < pairs.length; j++)
      if (gcd(pairs[i][1], pairs[j][1]) !== 1n) return { error: `The moduli ${pairs[i][1]} and ${pairs[j][1]} are not co-prime, so the CRT does not apply.` };
  const N = pairs.reduce((acc, [, n]) => acc * n, 1n);
  const terms = pairs.map(([a, n]) => {
    const b = N / n;
    const binv = modinv(b, n) ?? 0n;
    return { a: mod(a, n), n, b, binv, term: mod(a, n) * b * binv };
  });
  return { x: mod(terms.reduce((s, t) => s + t.term, 0n), N), N, terms };
}

// ───────────────────────────── RSA ─────────────────────────────

export interface RsaKey { p: bigint; q: bigint; n: bigint; phi: bigint; e: bigint; d: bigint; rows: EgcdRow[] }

/** Vanilla RSA keygen as on the slides: N = p·q, φ(N) = (p−1)(q−1), e co-prime to φ(N), d = e⁻¹ mod φ(N). */
export function rsaKeygen(p: bigint, q: bigint, e: bigint): RsaKey | PkError {
  for (const [name, v] of [['p', p], ['q', q]] as const) {
    if (v > MAX_TOY) return { error: `${name} is too large for this toy (limit 10^9).` };
    if (!isPrime(v)) return { error: `${name} = ${v} is not prime${v > 3n ? ` (it is divisible by ${factorize(v)[0][0]})` : ''}.` };
  }
  if (p === q) return { error: 'p and q must be different primes.' };
  const phi = (p - 1n) * (q - 1n);
  if (e <= 1n || e >= phi) return { error: `e must satisfy 1 < e < φ(N) = ${phi}.` };
  const g = gcd(e, phi);
  if (g !== 1n) return { error: `e shares a factor with φ(N) = ${phi} (gcd = ${g}), pick another e.` };
  const { rows, y } = egcd(phi, e);
  return { p, q, n: p * q, phi, e, d: mod(y, phi), rows };
}

export const rsaEncrypt = (k: RsaKey, m: bigint): bigint => modpow(m, k.e, k.n);
export const rsaDecrypt = (k: RsaKey, c: bigint): bigint => modpow(c, k.d, k.n);

/** Decrypt modulo p and modulo q separately, then glue with the CRT. */
export function rsaDecryptCrt(k: RsaKey, c: bigint) {
  const dp = mod(k.d, k.p - 1n);
  const dq = mod(k.d, k.q - 1n);
  const mp = modpow(c, dp, k.p);
  const mq = modpow(c, dq, k.q);
  const combined = crt([[mp, k.p], [mq, k.q]]) as CrtResult; // p ≠ q primes, so always co-prime
  return { dp, dq, mp, mq, crt: combined, m: combined.x };
}

// ───────────────────── Diffie–Hellman in Z_p^× ─────────────────────

export function orderMod(g: bigint, p: bigint): bigint {
  let ord = p - 1n;
  for (const [r] of factorize(p - 1n)) while (ord % r === 0n && modpow(g, ord / r, p) === 1n) ord /= r;
  return ord;
}

export function dhExchange(p: bigint, b: bigint, alpha: bigint, beta: bigint) {
  if (p > MAX_TOY) return { error: 'p is too large for this toy (limit 10^9).' };
  if (p < 3n || !isPrime(p)) return { error: `p = ${p} must be a prime (3 or more).` };
  if (b < 2n || b >= p) return { error: `The base b must be between 2 and p − 1 = ${p - 1n}.` };
  for (const [name, v] of [['α', alpha], ['β', beta]] as const)
    if (v < 1n || v >= p) return { error: `${name} must be between 1 and p − 1 = ${p - 1n}.` };
  const mAlice = modpow(b, alpha, p);
  const mBob = modpow(b, beta, p);
  const order = orderMod(b, p);
  return {
    mAlice, mBob,
    kAlice: modpow(mBob, alpha, p), kBob: modpow(mAlice, beta, p),
    order, groupOrder: p - 1n, isGenerator: order === p - 1n, generators: totient(p - 1n),
    // Brute-force DL, only offered for small p: smallest k with b^k = y.
    dlog: (y: bigint): bigint | null => {
      if (p > 1_000_000n) return null;
      for (let k = 0n, v = 1n; k < order; k++, v = (v * b) % p) if (v === y) return k;
      return null;
    },
  };
}

// ───────────────────────── Elliptic curves over F_p ─────────────────────────

export interface Curve { a: bigint; b: bigint; p: bigint }
export type Pt = { x: bigint; y: bigint } | null; // null = point at infinity O
export const MAX_EC_P = 211n;

export function curveError(a: bigint, b: bigint, p: bigint): string | null {
  if (p < 5n || p > MAX_EC_P || !isPrime(p)) return `p must be a prime between 5 and ${MAX_EC_P}.`;
  if (mod(4n * a ** 3n + 27n * b * b, p) === 0n) return 'Singular curve: 4a³ + 27b² ≡ 0 (mod p), so there is no group law. Change a or b.';
  return null;
}

export const onCurve = (c: Curve, P: Pt): boolean =>
  P === null || mod(P.y * P.y - P.x ** 3n - c.a * P.x - c.b, c.p) === 0n;

export function ecPoints(c: Curve): Pt[] {
  const out: Pt[] = [];
  for (let x = 0n; x < c.p; x++) {
    const rhs = mod(x ** 3n + c.a * x + c.b, c.p);
    for (let y = 0n; y < c.p; y++) if ((y * y) % c.p === rhs) out.push({ x, y });
  }
  return out;
}

export const ptEq = (P: Pt, Q: Pt): boolean => (P === null || Q === null ? P === Q : P.x === Q.x && P.y === Q.y);
export const ecNeg = (c: Curve, P: Pt): Pt => (P === null ? null : { x: P.x, y: mod(-P.y, c.p) });

export type AddKind = 'P=O' | 'Q=O' | 'inverse' | 'secant' | 'tangent';
export interface AddDetail { kind: AddKind; result: Pt; num?: bigint; den?: bigint; denInv?: bigint; m?: bigint }

/** P + Q with the case that applied and, for the secant and tangent cases, the slope pieces. */
export function ecAddDetail(c: Curve, P: Pt, Q: Pt): AddDetail {
  if (P === null) return { kind: 'P=O', result: Q };
  if (Q === null) return { kind: 'Q=O', result: P };
  if (P.x === Q.x && (P.y !== Q.y || P.y === 0n)) return { kind: 'inverse', result: null };
  const tangent = P.x === Q.x;
  const num = mod(tangent ? 3n * P.x * P.x + c.a : Q.y - P.y, c.p);
  const den = mod(tangent ? 2n * P.y : Q.x - P.x, c.p);
  const denInv = modinv(den, c.p) as bigint; // den ≠ 0 in both cases, p prime
  const m = mod(num * denInv, c.p);
  const x3 = mod(m * m - P.x - Q.x, c.p);
  const y3 = mod(m * (P.x - x3) - P.y, c.p);
  return { kind: tangent ? 'tangent' : 'secant', result: { x: x3, y: y3 }, num, den, denInv, m };
}

export const ecAdd = (c: Curve, P: Pt, Q: Pt): Pt => ecAddDetail(c, P, Q).result;

/** k·P by double-and-add. */
export function ecMul(c: Curve, k: bigint, P: Pt): Pt {
  let R: Pt = null;
  for (const bit of k.toString(2)) {
    R = ecAdd(c, R, R);
    if (bit === '1') R = ecAdd(c, R, P);
  }
  return R;
}

export function ecOrder(c: Curve, P: Pt): number {
  if (P === null) return 1;
  let n = 1;
  for (let R: Pt = P; R !== null; R = ecAdd(c, R, P)) n++;
  return n;
}

/** Hasse–Weil: |E| within 2√p of p + 1 (checked exactly: (|E| − p − 1)² ≤ 4p). */
export function hasse(p: bigint, n: bigint) {
  const w = 2 * Math.sqrt(Number(p));
  return { lo: Number(p) + 1 - w, hi: Number(p) + 1 + w, ok: (n - p - 1n) ** 2n <= 4n * p };
}

export interface CurveInfo { points: Pt[]; order: bigint; orders: number[]; cyclic: boolean }
/** All finite points, |E| = #points + 1, the order of every finite point, and whether E is cyclic. */
export function curveInfo(c: Curve): CurveInfo {
  const points = ecPoints(c);
  const orders = points.map((P) => ecOrder(c, P));
  const order = BigInt(points.length + 1);
  return { points, order, orders, cyclic: orders.some((o) => BigInt(o) === order) };
}

// ───────────────────── Small-subgroup attack (homework 3 idea) ─────────────────────

export interface SsaRound {
  r: bigint;          // prime dividing |E|
  h: bigint;          // cofactor |E| / r^k used to push Q into the r-part
  Q: Pt;              // random point that was pushed
  P: Pt;              // h·Q, a point of small order
  ord: number;        // its order (a power of r)
  T: Pt;              // d·P: what the victim's ECDH reply leaks
  j: number;          // brute-force result: j·P = T
  tries: number;      // number of candidates compared
}

/**
 * Victim holds secret d and returns d·P for any point P it is given (no point validation).
 * For every prime r | |E| the attacker feeds a point P of the largest r-power order, brute-forces
 * j with j·P = d·P (so d ≡ j mod ord(P)), then glues the residues with the CRT.
 */
export function smallSubgroupAttack(c: Curve, d: bigint, info: CurveInfo = curveInfo(c)) {
  const rounds: SsaRound[] = [];
  for (const [r, k] of factorize(info.order)) {
    const h = info.order / r ** BigInt(k);
    let best: { Q: Pt; P: Pt; ord: number } | null = null;
    info.points.forEach((Q) => {
      const P = ecMul(c, h, Q);
      const ord = ecOrder(c, P);
      if (ord > 1 && (!best || ord > best.ord)) best = { Q, P, ord };
    });
    if (!best) continue;
    const { Q, P, ord } = best as { Q: Pt; P: Pt; ord: number };
    const T = ecMul(c, d, P);
    let j = 0;
    let R: Pt = null;
    while (!ptEq(R, T)) { R = ecAdd(c, R, P); j++; }
    j = j % ord; // j = ord would mean R = O again, i.e. residue 0
    rounds.push({ r, h, Q, P, ord, T, j, tries: j + 1 });
  }
  const residues: [bigint, bigint][] = rounds.map((x) => [BigInt(x.j), BigInt(x.ord)]);
  const combined = crt(residues) as CrtResult;
  return {
    rounds,
    crt: combined,
    product: combined.N,
    recovered: combined.x,
    exact: d < combined.N,           // product of the small orders exceeds d, so x = d
    correct: combined.x === d % combined.N,
  };
}
