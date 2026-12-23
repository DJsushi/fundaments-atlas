import test from 'node:test';
import assert from 'node:assert/strict';
import {
  egcd, modinv, modpow, modpowSteps, gcd, isPrime, factorize, crt, isErr,
  rsaKeygen, rsaEncrypt, rsaDecrypt, rsaDecryptCrt,
  dhExchange, orderMod,
  curveError, curveInfo, onCurve, ecNeg, ecAdd, ecAddDetail, ecMul, ecOrder, ecPoints, hasse, ptEq, smallSubgroupAttack,
  type Curve, type Pt,
} from './pk.ts';

// Deterministic pseudo-random numbers.
let seed = 12345;
const rnd = (lo: number, hi: number) => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return BigInt(lo + (seed % (hi - lo + 1)));
};

test('egcd: Bezout identity, every row consistent, gcd matches', () => {
  for (let i = 0; i < 300; i++) {
    const a = rnd(0, 100000), b = rnd(0, 100000);
    const { g, x, y, rows } = egcd(a, b);
    assert.equal(x * a + y * b, g);
    assert.equal(g, gcd(a, b));
    for (const r of rows) assert.equal(r.s * a + r.t * b, r.r);
  }
});

test('modinv: a · a⁻¹ ≡ 1, null when not co-prime', () => {
  for (let i = 0; i < 300; i++) {
    const n = rnd(2, 5000), a = rnd(1, 10000);
    const inv = modinv(a, n);
    if (gcd(a, n) === 1n) assert.equal((a * inv!) % n, 1n);
    else assert.equal(inv, null);
  }
});

test('modpow equals naive multiplication; steps agree', () => {
  for (let i = 0; i < 300; i++) {
    const b = rnd(0, 500), e = rnd(0, 60), m = rnd(1, 1000);
    let naive = 1n % m;
    for (let k = 0n; k < e; k++) naive = (naive * b) % m;
    assert.equal(modpow(b, e, m), naive);
    assert.equal(modpowSteps(b, e, m).result, naive);
  }
});

test('primes, factorisation, CRT', () => {
  assert.deepEqual([2, 3, 4, 5, 97, 100].map((n) => isPrime(BigInt(n))), [true, true, false, true, true, false]);
  assert.deepEqual(factorize(360n), [[2n, 3], [3n, 2], [5n, 1]]);
  const r = crt([[2n, 3n], [3n, 5n], [2n, 7n]]);
  assert.ok(!isErr(r));
  assert.equal(r.x, 23n);
  assert.ok(isErr(crt([[1n, 4n], [1n, 6n]])));
});

const rsaCases: [bigint, bigint, bigint][] = [[11n, 13n, 7n], [17n, 19n, 5n], [61n, 53n, 17n], [101n, 103n, 7n], [3n, 5n, 3n], [1009n, 1013n, 65537n]];

test('RSA round trip and CRT decryption equal direct decryption', () => {
  for (const [p, q, e] of rsaCases) {
    const k = rsaKeygen(p, q, e);
    assert.ok(!isErr(k), JSON.stringify(k, (_, v) => (typeof v === 'bigint' ? String(v) : v)));
    assert.equal((k.e * k.d) % k.phi, 1n);
    for (let i = 0; i < 40; i++) {
      const m = rnd(0, Number(k.n) - 1);
      const c = rsaEncrypt(k, m);
      assert.equal(rsaDecrypt(k, c), m);
      const crtRes = rsaDecryptCrt(k, c);
      assert.equal(crtRes.m, rsaDecrypt(k, c));
      assert.equal(crtRes.m, m);
    }
  }
});

test('RSA keygen rejects bad input with clear errors', () => {
  const bad = [
    rsaKeygen(15n, 11n, 7n),
    rsaKeygen(11n, 11n, 7n),
    rsaKeygen(11n, 13n, 6n),   // gcd(6, 120) = 6
    rsaKeygen(11n, 13n, 1n),
    rsaKeygen(11n, 13n, 120n),
  ];
  for (const r of bad) assert.ok(isErr(r));
  assert.match((bad[2] as { error: string }).error, /shares a factor with φ\(N\) = 120/);
});

test('DH: both sides agree, order of b divides p − 1', () => {
  for (const p of [23n, 29n, 101n, 1009n]) {
    for (let i = 0; i < 20; i++) {
      const r = dhExchange(p, rnd(2, Number(p) - 1), rnd(1, Number(p) - 1), rnd(1, Number(p) - 1));
      assert.ok(!isErr(r));
      assert.equal(r.kAlice, r.kBob);
      assert.equal((p - 1n) % r.order, 0n);
      assert.equal(r.isGenerator, r.order === p - 1n);
    }
  }
  const g = dhExchange(23n, 5n, 6n, 15n);
  assert.ok(!isErr(g));
  assert.deepEqual([g.mAlice, g.mBob, g.kAlice, g.isGenerator], [8n, 19n, 2n, true]);
  assert.equal(orderMod(2n, 23n), 11n);
  assert.equal(g.dlog(g.mAlice), 6n);
  assert.ok(isErr(dhExchange(22n, 5n, 1n, 1n)));
});

const curves: Curve[] = [
  { a: 2n, b: 1n, p: 23n }, { a: 1n, b: 1n, p: 23n }, { a: 0n, b: 7n, p: 31n },
  { a: 3n, b: 5n, p: 37n }, { a: 7n, b: 11n, p: 53n }, { a: 1n, b: 6n, p: 97n }, { a: 5n, b: 3n, p: 7n },
];

const randomPt = (pts: Pt[]): Pt => (rnd(0, pts.length) === BigInt(pts.length) ? null : pts[Number(rnd(0, pts.length - 1))]);

test('EC: points lie on the curve, |E| = points + 1, Hasse bound', () => {
  for (const c of curves) {
    assert.equal(curveError(c.a, c.b, c.p), null);
    const info = curveInfo(c);
    assert.ok(info.points.every((P) => P !== null && onCurve(c, P)));
    assert.equal(info.points.length, ecPoints(c).length);
    assert.equal(info.order, BigInt(info.points.length + 1));
    assert.ok(hasse(c.p, info.order).ok);
  }
  assert.ok(curveError(0n, 0n, 23n) !== null);
  assert.ok(curveError(1n, 1n, 21n) !== null);
});

test('EC group laws: inverse, neutral, commutative, associative, closed', () => {
  for (const c of curves) {
    const pts = ecPoints(c);
    for (let i = 0; i < 60; i++) {
      const P = randomPt(pts), Q = randomPt(pts), R = randomPt(pts);
      assert.equal(ecAdd(c, P, ecNeg(c, P)), null);
      assert.ok(ptEq(ecAdd(c, P, null), P));
      assert.ok(ptEq(ecAdd(c, null, P), P));
      assert.ok(ptEq(ecAdd(c, P, Q), ecAdd(c, Q, P)));
      assert.ok(ptEq(ecAdd(c, ecAdd(c, P, Q), R), ecAdd(c, P, ecAdd(c, Q, R))));
      assert.ok(onCurve(c, ecAdd(c, P, Q)));
    }
    const P = pts[0];
    assert.equal(ecAddDetail(c, P, P).kind, P!.y === 0n ? 'inverse' : 'tangent');
  }
});

test('EC: order(P)·P = O and order(P) divides |E|; ecMul matches repeated addition', () => {
  for (const c of curves) {
    const info = curveInfo(c);
    info.points.forEach((P, i) => {
      const o = info.orders[i];
      assert.equal(ecMul(c, BigInt(o), P), null);
      assert.equal(info.order % BigInt(o), 0n);
      let R: Pt = null;
      for (let k = 0; k < 7; k++) { assert.ok(ptEq(ecMul(c, BigInt(k), P), R)); R = ecAdd(c, R, P); }
    });
    assert.equal(info.cyclic, info.orders.includes(Number(info.order)));
  }
});

test('small-subgroup attack recovers d on several curves', () => {
  const smooth: Curve[] = [{ a: 2n, b: 1n, p: 23n }, { a: 1n, b: 1n, p: 23n }, { a: 3n, b: 5n, p: 37n }, { a: 1n, b: 6n, p: 97n }];
  let exactRuns = 0;
  for (const c of smooth) {
    const info = curveInfo(c);
    for (const d of [1n, 7n, 17n, 29n, 100n]) {
      const r = smallSubgroupAttack(c, d, info);
      assert.ok(r.correct, `d mod M mismatch on p=${c.p}, d=${d}`);
      if (r.exact) { assert.equal(r.recovered, d); exactRuns++; }
      assert.ok(r.rounds.every((x) => ptEq(ecMul(c, BigInt(x.j), x.P), x.T)));
    }
  }
  assert.ok(exactRuns >= 6);
  // |E| = 30 = 2·3·5 on y² = x³ + 2x + 1 over F_23: d = 17 is recovered fully.
  const r = smallSubgroupAttack(smooth[0], 17n);
  assert.equal(curveInfo(smooth[0]).order, 30n);
  assert.deepEqual(r.rounds.map((x) => x.ord), [2, 3, 5]);
  assert.equal(r.recovered, 17n);
});
