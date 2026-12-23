---
title: Elliptic curves
description: Elliptic-curve groups, ECDH, attacks and curve choice.
---

# Elliptic curves

<ExamFilter />

**TL;DR**

- An **elliptic curve** over $\mathbb F_p$ is the set of solutions of $y^2 = x^3 + ax + b$ plus a point at infinity $\mathcal O$. With the right addition rule the points form a **finite abelian group** with neutral element $\mathcal O$.
- Cryptography uses this group like $\mathbb Z_p^*$: the discrete logarithm problem becomes "given $G$ and $P = k\cdot G$, find $k$", and Diffie–Hellman becomes ECDH with scalar multiplication instead of exponentiation.
- The group order $|E|$ lies within $2\sqrt p$ of $p+1$ (**Hasse–Weil**). A few hundred bits of $p$ are believed to be enough, where $\mathbb Z_p^*$ needs about 3000.
- A curve must be **non-singular**, have large order that is not smooth, and avoid anomalous and low-embedding-degree curves. Beyond that, no curve-specific attack is known.
- Implementations break on missing checks. **Small-subgroup attack** (homework 3): a composite group order leaks $k$ modulo each small factor, and the CRT glues the pieces. **Invalid-curve attack**: a point that is not on the curve gets multiplied anyway.

::: exam

- **Do not memorize the elliptic-curve formulae.** The only thing to remember from them is that the point at infinity is the neutral element. *(Lecture 10, 01:00:43)*
- **Homework 3** is an ECDH small-subgroup attack on a wrongly chosen curve, and "CRT is useful for it". One exam question replays the homeworks: how you would solve them and the key aspects of the solutions. So know the idea of the attack from this page. *(Lecture 10, 01:04:13; Lecture 4, 01:39:47)*
- The teacher called the argument for why the third intersection point is $-R$ "too technical" for the lecture, and the slide's reservoir remark "for illustration". Skip both. *(Lecture 10, 00:56:27 and 00:42:09)*
- The addition formulae: "don't bother". Schoof's algorithm: "just to remember it exists". The Smart and MOV attacks were explained only at the level of the idea. The teacher gave no further list of items to learn by heart for this topic.
- Practical rule from the teacher: do not design your own curve or generator, use standard libraries. *(Lecture 10, 01:27:45)*

:::

## Why elliptic curves
<span class="exam-tag idea">Know the idea</span>

A discrete-log based scheme works in any group where the discrete logarithm problem is hard (see [discrete log and Diffie–Hellman](/topics/10-discrete-log) and the [groups primer](/topics/08-groups)). In $\mathbb Z_p^*$ the best attacks are subexponential, so $p$ needs about 3000 bits. For well-chosen elliptic curves the only known attacks are generic ones, so a few hundred bits are enough: shorter keys and faster computations for the same security level, which suits small devices. Koblitz and Miller proposed this in 1985; the first practical use of curves, in 1984, was Lenstra's factoring method.

::: lecture Lecture 10, 01:13:23

The teacher's selling point: in $\mathbb Z_p^*$ one needs $p$ of about 3000 bits, for a well-selected elliptic curve one hopes a few hundred bits suffice. This is why a curve that secretly collapses to $\mathbb Z_p^*$ with a 256-bit $p$ is dangerous: baby-step giant-step then costs about $2^{128}$ (01:14:41).

:::

## Finite fields and the curve
<span class="exam-tag must">Must know</span>

A **field** $(F, +, \cdot)$ has $(F,+)$ as an abelian group with neutral element $0$, $(F\setminus\{0\},\cdot)$ as an abelian group with neutral element $1$, and multiplication distributes over addition. $\mathbb Q$, $\mathbb R$, $\mathbb C$ are infinite fields; $GF(2^8)$ from AES is a finite one. Finite fields exist exactly for prime powers $q = p^k$. Here only $GF(p) \cong \mathbb F_p = (\mathbb Z_p, +, \cdot)$ with $p$ prime matters.

**Definition (elliptic curve, basic version).** Let $F$ be a field and $a, b \in F$ with $4a^3 + 27b^2 \ne 0$. The elliptic curve over $F$ defined by $a, b$ is the set of points $(x, y) \in F^2$ with
$$
y^2 = x^3 + ax + b,
$$
together with a special **point at infinity** $\mathcal O$. In cryptography $F = \mathbb F_p$ with $p \ge 5$ prime. (The slides mark such statements "morally true": the general definition has corner cases, for example in characteristic 2 and 3.)

Over $\mathbb R$ the curve is a smooth curve, possibly in two pieces, and symmetric around the $x$-axis because only $y^2$ appears. Over $\mathbb F_p$ it is a scattered set of points in a $p\times p$ grid, still symmetric: if $(x,y)$ is a solution, so is $(x,-y)$, and $-y$ means $p - y$.

::: lecture Lecture 10, 00:39:33

The slide plots $y^2 = x^3 - x$ over $\mathbb F_{89}$. The symmetry survives, for example $y = 5$ and $y = 84 \equiv -5$ (00:41:02). This discretized picture is "the stuff that we work with in the crypto". The degenerate choice $a = b = 0$ violates $4a^3 + 27b^2 \ne 0$ (00:38:47). The point at infinity is "an abstract object, not a tuple", added to the set by force (00:36:10).

:::

## The group law
<span class="exam-tag idea">Know the idea</span>

Each curve $E$ gives a group $(E, +)$, written additively. **Remember**: $\mathcal O$ is the neutral element, $P + \mathcal O = P$, and the inverse of $(x, y)$ is $(x, -y)$. The geometric picture over $\mathbb R$:

- Every line meeting the curve in two points meets it in a third (counted with multiplicity).
- **$P + Q$**: draw the line (secant) through $P$ and $Q$, take the third intersection point, reflect it over the $x$-axis.
- **$P + P = 2P$**: the secant becomes the tangent at $P$.
- **Vertical line**: there is no third point, so the third intersection is $\mathcal O$, "the vertical direction". Hence $P + (-P) = \mathcal O$.

Over $\mathbb F_p$ there are no tangents, so the same rule is just followed as formulae. The group is always **cyclic or bicyclic** (a product of two cyclic groups), so "not that far from being cyclic". *(Slide 9; Lecture 10, 01:01:36)*

Drag the points in the first tab to watch the chord, tangent and vertical cases happen; the second tab shows the same curve as a scatter over $\mathbb F_p$ and walks through the multiples of a point.

<CurveExplorer />

::: lecture Lecture 10, 00:43:34

Two pieces of notation. First, curve groups are written additively in the literature, so $k\cdot P = P + \dots + P$ ($k$ times) is **scalar multiplication**, not modular multiplication (00:52:14). Second, the symbol $+$ is overloaded: between two curve points it is the group law, between field elements it is modular addition. The teacher's advice: always look at the arguments to see which one is meant (00:47:03). Of the pluses in the formulas, only three are the group operation (00:47:55).

:::

### The addition formulae
<span class="exam-tag skip">Don't memorize</span>

For $P = (x_1, y_1)$, $Q = (x_2, y_2)$, all arithmetic modulo $p$ (division means modular inverse):

- If $x_1 \ne x_2$: $m = \dfrac{y_2 - y_1}{x_2 - x_1}$, $\;x_3 = m^2 - x_1 - x_2$, $\;y_3 = -m(x_3 - x_1) - y_1$.
- If $P = Q$ and $y_1 \ne 0$: $m = \dfrac{3x_1^2 + a}{2y_1}$, $\;x_3 = m^2 - 2x_1$, $\;y_3 = -m(x_3 - x_1) - y_1$.
- If $x_1 = x_2$ and either $y_1 \ne y_2$ or $y_1 = y_2 = 0$: $P + Q = \mathcal O$.

The teacher said not to bother learning these. They are the secant and tangent construction in coordinates, and real implementations use other formulae without case distinctions. One observation matters later: **the coefficient $b$ does not occur in them**.

**Worked example (to see that it is mechanical).** Take $E: y^2 = x^3 + 2x + 2$ over $\mathbb F_{17}$ and $P = (5, 1)$. Check: $1 = 125 + 10 + 2 = 137 = 8\cdot 17 + 1$. Doubling: $m = \frac{3\cdot 25 + 2}{2} = 77 \cdot 2^{-1} \equiv 9 \cdot 9 = 81 \equiv 13$, so $x_3 = 169 - 10 \equiv 6$ and $y_3 = 13\cdot(5 - 6) - 1 = -14 \equiv 3$, i.e. $2P = (6, 3)$. Continuing, the multiples of $P$ are $3P = (10,6),\ 4P = (3,1),\ \dots,\ 18P = (5,16) = -P$, and $19P = \mathcal O$. So $P$ has order 19, and since $|E| = 19$ here, $P$ generates the whole group.
## The discrete logarithm on a curve
<span class="exam-tag must">Must know</span>

**Problem (ECDLP).** Given a curve group $(E, +)$, a point $G$ generating a cyclic subgroup $\langle G\rangle$, and $P = k\cdot G$, find $k$. Believed hard for a properly chosen curve. *(Slide 11; Lecture 10, 01:02:35)*

**ECDH.** Diffie–Hellman exactly as in $\mathbb Z_p^*$, with "raise to the power" replaced by "multiply the point by a scalar": public $E$ and $G$; Alice picks $\alpha$, sends $A = \alpha G$; Bob picks $\beta$, sends $B = \beta G$; both compute $\alpha\beta G = \alpha B = \beta A$. As before it is secure only against a passive adversary; a man in the middle needs [authentication](/topics/12-digital-signatures). For the curve, group order and generator are public parameters, and a party receiving a point $P$ computes $k\cdot P$ with its secret $k$. That last step is what the attacks below abuse.

## Choosing the curve
<span class="exam-tag idea">Know the idea</span>

*"All elliptic curves are not created equal"* (slide 12). The checklist from the slides and the lecture:

**1. Non-zero discriminant.** $\Delta(f) = -(4a^3 + 27b^2)$ is zero exactly when $f = x^3 + ax + b$ has a multiple root. Then the curve is **singular** (for example $y^2 = x^3$ or $y^2 = x^3 + x^2$), tangents are not well defined and the group law fails. Removing the bad point gives a group isomorphic to $(\mathbb F_p, +)$ or to $(\mathbb F_p^*, \cdot)$. In the first, the discrete log is easy: $P = k\cdot G$ is solved by dividing by $G$ in $\mathbb Z_p$. The second is classical $\mathbb Z_p^*$ crypto, with only a few hundred bits of modulus. Over $\mathbb R$ the sign of $\Delta$ tells how many pieces the curve has.

**2. Large, non-smooth order of $\langle G\rangle$.** Large, so that brute force and baby-step giant-step fail. Not smooth (all prime factors small), so that Pohlig–Hellman and Pollard's $\rho$ do not help; a smooth order lets the discrete log split into small pieces.

**3. Know $|E|$.** The **Hasse–Weil bound**:
$$
p + 1 - 2\sqrt p \;\le\; |E| \;\le\; p + 1 + 2\sqrt p .
$$
So a 256-bit $p$ gives a group of about 256 bits. The exact order is computed in polynomial time by **Schoof's algorithm**; the teacher gave no details, "just to remember it exists" (01:17:27). In the example above, $p = 17$ gives $9.75 \le |E| \le 26.25$, and $|E| = 19$.

**4. Avoid the two special classes.**

- **Anomalous curves**, $|E| = p$: **Smart's attack** moves the ECDLP into $(\mathbb Z_p, +)$, which is easy.
- **Supersingular curves**, $|E| = p+1$, and in general curves with a low **embedding degree** $r$ (the multiplicative order of $p$ modulo $|E|$, i.e. the smallest $r$ with $p^r \equiv 1 \pmod{|E|}$): the **MOV attack** moves the ECDLP into $\mathbb F_{p^r}^*$. With $r = 2$ and a 256-bit $p$ this is a field of about 512 bits, far below the 3000 bits that classical discrete log needs.

Nothing else is known: "no other known subexponential ECDLP-specific attacks". The generic requirements (size, smoothness) still apply.

::: lecture Lecture 10, 01:23:25

Why supersingular curves have $r = 2$: for $|E| = p + 1$ we have $p \equiv -1 \pmod{|E|}$, so $p^2 \equiv (-1)^2 = 1$. And $r = 1$ is impossible since $p < p + 1$ has not wrapped around the modulus. The teacher called this "the most interesting takeaway" of the item (01:22:51). The teacher was not sure how far the MOV argument extends to more general low-embedding-degree curves (01:19:36); the transcript is garbled there and no claim is built on it.

:::

## Small-subgroup attack
<span class="exam-tag must">Must know</span>

This is the idea behind **homework 3**; see [the homeworks page](/exam/homeworks). The attack is not specific to elliptic curves but to groups of a particular shape. The teacher explained it only at a high level, since the homework hands out a full description. *(Lecture 10, 01:28:15–01:28:49)*

**Setting.** The group has composite order $n_1 \cdot n_2$ (neither need be prime). The generator $G$ is chosen carelessly and generates only a subgroup of order $n_1$, with $n_1$ somewhat smaller than $n_2$. The other factor $n_2$ is the **cofactor**: $h = |E| / |\langle G\rangle|$. Even if $n_1$ is large, the key exchange is in danger when the cofactor has small prime factors. The attacker plays Alice against a victim (Bob) who has a fixed secret $k$ and answers every received point $P$ with the shared secret $k \cdot P$ (01:31:46).

**Attack, in the teacher's three steps (01:35:30):**

1. **Brute force $k$ modulo each small factor.** For a small prime factor $r$ of the cofactor, the attacker sends a point $T$ whose order is $r$. The lecture did not say how to get one ("written in the attack description", 01:32:06). A standard textbook way, not from the lecture: take a point $Q$ and set $T = \frac{|E|}{r}\cdot Q$, choosing $Q$ so that $T \ne \mathcal O$. Then $r\cdot T = |E|\cdot Q = \mathcal O$, so $T$ has order $r$. Since $r\cdot T = \mathcal O$, the answer $k\cdot T$ depends only on $k \bmod r$. Trying the $r$ candidates $j\cdot T$ reveals $k \bmod r$ after at most $r$ guesses. With cofactor 5 this gives $k \bmod 5$, so only one fifth of the candidates for $k$ remain (the teacher said "reduce the search space by 20%", 01:32:39, a loose figure; exactly, one fifth of the candidates remain).
2. **Repeat for every small prime factor** of the cofactor and collect congruences $k \equiv k_i \pmod{r_i}$, then apply the **Chinese remainder theorem**: moduli pairwise coprime give a unique $k$ modulo their product, which is $n_2$ once all its factors are covered. Example: $k \equiv 2 \pmod 3$, $k \equiv 3 \pmod 5$, $k \equiv 2 \pmod 7$ give $k \equiv 23 \pmod{105}$ (the CRT formula itself need not be memorized, *Lecture 9, 00:31:55*).
3. **Realize you learned more.** The secret is a scalar in the subgroup, so $k < n_1$. If $n_2 > n_1$, then knowing $k \bmod n_2$ means knowing $k$ itself (01:34:58–01:35:30). If the product of the recovered moduli is smaller than the range of $k$, the attacker still has only a reduced search.

**Defence** (01:36:02): do not allow such a setup. Compute the order of your subgroup and check the cofactor: either $G$ generates the whole group, or the cofactor is not easy to factor and has no small factors. Validate received points by their order. Best: use standard libraries and standard curves.

::: lecture Lecture 10, 01:30:44

The teacher's picture: Bob raises (here: multiplies) the incoming point by the secret $k$. "You might want to keep $k\cdot P$ secret, but this doesn't help": it is the shared secret, so Alice knows it too, and an attacker playing Alice sees it (01:31:46). The small-subgroup attack "applies when the curve has a composite order; mitigated by cofactor validation" (slide 18).

:::

The calculator below has this attack as a collapsible section (open "Small-subgroup attack"): choose a secret $d$, and it factors $|E|$, produces one small-order point per prime power, reads $d$ modulo each, and glues them with the CRT. Try a curve with a composite order and then one with prime order.

<PkCalculator mode="ec" />

## Invalid-curve attack
<span class="exam-tag idea">Know the idea</span>

In ECDH a malicious party can send any point and the victim returns $k$ times it. The victim may think this is harmless because it computes in a secure group. But the addition formulae never use $b$: the same operations are carried out for every curve $y^2 = x^3 + ax + b'$ with the same $a$. So the attacker sends a point on a **weak curve** that differs from the real one only in $b$ and has small order. The victim computes $k\cdot P$ there, and the attacker brute-forces $k$ on the weak curve, while the victim sees nothing wrong. **Defence: point validation**, i.e. check that every received point satisfies the curve equation of the chosen curve. *(Slide 18; Lecture 10, 01:37:02–01:39:45)*

The slides add a third attack, **Curveball** (also ChainOfFools), where the attacker can solve a self-generated ECDLP instance, mitigated by generator validation. The lecture did not cover it. They also list side-channel attacks (time, power, EM, caches), and the Sony PlayStation ECDSA incident as a random-number-generator failure (the teacher promised more on ECDSA next lecture; see [digital signatures](/topics/12-digital-signatures)).

## Standardized and modern curves
<span class="exam-tag idea">Know the idea</span>

You want a standardized curve, but who chose it, and is there a hidden weakness? The most widely used **P-256** was designed by the NSA and standardized by NIST (ANSI X9.62): a seed is hashed to give $a$ and $b$, and the curve is accepted if it passes the known checks, otherwise a new seed is tried. Hashing was meant to prevent picking a weak curve and finding a matching seed, but the seed was never explained, which causes trust issues. **Curve25519 and Ed25519**, designed by Bernstein, have a more transparent generation, are faster and more misuse-resistant. *(Slides 19–20; Lecture 10, 01:40:52–01:43:31)*

::: lecture Lecture 10, 01:42:10

The teacher's worry about the hash-a-seed method: if someone knows an undisclosed attack that works for a small but non-negligible fraction of curves, they could sample seeds until one lands in that class (01:42:24). The teacher's closing summary: elliptic-curve cryptography is the driving force of modern public-key crypto, and RSA still holds (01:43:31).

:::

## Pitfalls
<span class="exam-tag must">Must know</span>

- **Singular curve** ($4a^3 + 27b^2 = 0$): no group law, and the cleaned-up group is $(\mathbb Z_p, +)$ or $\mathbb Z_p^*$.
- **Order $|E| = p$** (anomalous) or **embedding degree small** (supersingular, $|E| = p+1$): the discrete log transfers to an easy group.
- **Composite order and careless $G$**: small-subgroup attack, recover $k$ modulo each small cofactor factor, finish with the CRT. Check the cofactor.
- **Unchecked received points**: invalid-curve attack. Check that the point is on the curve.
- **Own curves, own generators, own code**: the lecture's advice is not to. Many implementation choices (formulae, point representation, RNG, validations) each open attacks.
- **Confusing the two plus signs** and treating $k\cdot P$ as modular multiplication.

## Self-check

<RevealAll />

<details>
<summary>1. What is the neutral element of an elliptic-curve group, and what is $-P$ for $P = (x,y)$?</summary>

The point at infinity $\mathcal O$. $-P = (x, -y)$, the mirror image over the $x$-axis. A vertical line through $P$ and $-P$ has no third intersection, and the third intersection is defined to be $\mathcal O$, so $P + (-P) = \mathcal O$.

</details>

<details>
<summary>2. Why must $4a^3 + 27b^2 \ne 0$, and what goes wrong otherwise?</summary>

If it is zero, $x^3 + ax + b$ has a multiple root and the curve is singular: tangents are not well defined and the group law fails. Removing the singular point leaves a group isomorphic to $(\mathbb F_p, +)$ (discrete log is a division) or to $\mathbb F_p^*$ (classical discrete log with a short modulus).

</details>

<details>
<summary>3. A curve is defined over a 256-bit prime $p$. What does the Hasse–Weil bound say about $|E|$, and which special orders are dangerous?</summary>

$|E|$ lies within $2\sqrt p$ of $p + 1$, so it also has about 256 bits. $|E| = p$ (anomalous, Smart's attack) and $|E| = p+1$ (supersingular, embedding degree 2, MOV attack) are to be avoided; more generally a small embedding degree $r$, the order of $p$ modulo $|E|$.

</details>

<details>
<summary>4. Describe the small-subgroup attack on ECDH in three steps. What does the CRT contribute?</summary>

The group order is $n_1 n_2$ with a subgroup of order $n_1$ used, and a cofactor $n_2$ with small prime factors $r_i$. (1) For each $r_i$ send a point of order $r_i$; the answer $k\cdot T$ reveals $k \bmod r_i$ with at most $r_i$ guesses. (2) The CRT turns the congruences $k \equiv k_i \pmod{r_i}$ into $k \bmod n_2$. (3) Because $k < n_1 < n_2$, that residue is $k$. The CRT turns many cheap small searches into one big result. Link to the homework: [homeworks](/exam/homeworks).

</details>

<details>
<summary>5. The attacker learns $k$ modulo 3, 5 and 7 as 1, 2, 4. Which $k$ below 105 does that give?</summary>

Mod 5 gives $k \in \{2, 7, 12, \dots\}$, mod 3 narrows to $k \equiv 1$: $7 \equiv 1 \pmod 3$, so $k \equiv 7 \pmod{15}$. Then $k \equiv 4 \pmod 7$: try $7, 22, 37, 52, 67, 82, 97$; $67 = 63 + 4$ works. So $k = 67$.

</details>

<details>
<summary>6. (Think) Why is it harmless that the addition formulae do not contain $b$ for an honest user, and why does an attacker like it?</summary>

An honest user's points all lie on the right curve, so the missing $b$ changes nothing. An attacker can send a point of another curve with the same $a$ and a different $b$: the victim runs the same formulae without noticing. If that weak curve has small order, the attacker brute-forces $k$. The fix is to check the curve equation of each received point.

</details>

<details>
<summary>7. What is the difference between the two attacks on missing validation?</summary>

Small subgroup: the point is on the right curve but lies in a small subgroup, so the answer leaks $k$ modulo a small number. Invalid curve: the point is on another curve altogether. Defences: cofactor and order checks versus checking the curve equation.

</details>

<details>
<summary>8. Why does the teacher advise against choosing your own curve? Why is P-256 still debated?</summary>

Many things can silently go wrong (order, cofactor, special classes, implementation details), so use standard libraries and curves. P-256 came from a seed hashed into the coefficients that the NSA never explained, which raises trust questions. Curve25519/Ed25519 are more transparent and faster.

</details>

No worksheet covers this topic. Related reading: [discrete log and Diffie–Hellman](/topics/10-discrete-log), [groups primer](/topics/08-groups), the [homeworks page](/exam/homeworks) and the [exam guide](/exam-guide).

## Sources

- Slides: `10_ecc` (and `10_ecc_annotated`): slides 1–22. The first part of `09_dl` is the DH background.
- Lecture 10 (2026): 00:33:13–00:42:53 (definition, plots over $\mathbb R$ and $\mathbb F_{89}$), 00:42:53–00:56:40 (notation, geometric group law), 01:00:35–01:02:35 (formulae skip, cyclic or bicyclic), 01:02:35–01:04:26 (ECDLP, homework 3), 01:04:35–01:15:23 (discriminant, singular curves), 01:15:23–01:17:40 (group size, Hasse, Schoof), 01:17:56–01:26:02 (anomalous, supersingular, embedding degree), 01:27:02–01:36:32 (implementation advice, small-subgroup attack), 01:36:32–01:39:45 (invalid-curve attack), 01:40:27–01:43:49 (standard curves, summary). Passages the notes list as unclear (01:19:36, 01:36:30, 00:57:40 discussion) are not used. The transcript passage at 00:14:06 on subexponential algorithms in $\mathbb Z_p^*$ is not used either.
- Exam remarks: `transcripts/EXAM_NOTES.md`; Lecture 9, 00:31:55 (CRT formula not examined).
