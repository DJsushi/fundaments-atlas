---
title: Elliptic curves
description: Elliptic-curve groups, ECDH, attacks and curve choice.
---

# Elliptic curves

<ExamFilter />

**TL;DR**

- An **elliptic curve** is a set of points $(x, y)$ whose coordinates satisfy $y^2 = x^3 + ax + b$ (with numbers taken modulo a prime $p$), plus one extra point $\mathcal O$ called the **point at infinity**. Points can be added, and the points together with this addition form a **finite abelian group**. Its neutral element is $\mathcal O$.
- Cryptography uses this group the way it uses $\mathbb Z_p^*$. The discrete logarithm problem becomes: given $G$ and $P = k\cdot G$, find $k$. Diffie–Hellman becomes **ECDH**, with "multiply a point by a number" in place of "raise to a power".
- The number of points $|E|$ is close to $p$: it is within $2\sqrt p$ of $p+1$ (**Hasse–Weil**). A few hundred bits of $p$ are believed to be enough, where $\mathbb Z_p^*$ needs about 3000.
- Not every curve is safe. A curve must be **non-singular**, have a large order that is not smooth, and avoid two special classes (anomalous and low-embedding-degree curves). Beyond that, no curve-specific attack is known.
- Implementations break when they skip checks. In a **small-subgroup attack** (homework 3) a composite group order leaks the secret $k$ one small remainder at a time, and the Chinese remainder theorem (CRT) glues the pieces together. In an **invalid-curve attack** the victim multiplies a point that is not even on its curve.

::: exam

- **Do not memorize the elliptic-curve formulae.** <span class="lec" tabindex="0" data-t="Lecture 10, 01:00:43">The only thing to remember from them is that the point at infinity is the neutral element.</span>
- **Homework 3** is <span class="lec" tabindex="0" data-t="Lecture 10, 01:04:13">an ECDH small-subgroup attack on a wrongly chosen curve</span>, and "CRT is useful for it". <span class="lec" tabindex="0" data-t="Lecture 4, 01:39:47">One exam question replays the homeworks</span>: how you would solve them and the key aspects of the solutions. So know the idea of the attack from this page.
- The teacher called the argument for why the third intersection point is $-R$ <span class="lec" tabindex="0" data-t="Lecture 10, 00:56:27">"too technical" for the lecture</span>, and the slide's reservoir remark <span class="lec" tabindex="0" data-t="Lecture 10, 00:42:09">"for illustration"</span>. Skip both.
- The addition formulae: "don't bother". Schoof's algorithm: "just to remember it exists". The Smart and MOV attacks were explained only at the level of the idea. The teacher gave no further list of items to learn by heart for this topic.
- Practical rule from the teacher: <span class="lec" tabindex="0" data-t="Lecture 10, 01:27:45">do not design your own curve or generator, use standard libraries.</span>

:::

## Why elliptic curves
<span class="exam-tag idea">Know the idea</span>

**The problem.** Discrete-log schemes such as Diffie–Hellman work in any group where the discrete logarithm problem is hard (see [discrete log and Diffie–Hellman](/topics/10-discrete-log) and the [groups primer](/topics/08-groups)). The usual choice, $\mathbb Z_p^*$, has a weakness: the best attacks on it are subexponential, which means much faster than brute force. To stay safe, $p$ must have about 3000 bits.

**The idea.** Use a different group. For well-chosen elliptic curves the only known attacks are **generic** ones, which work in every group and cannot be avoided. A few hundred bits are then enough. That means shorter keys and faster computations for the same security level, which suits small devices.

Koblitz and Miller proposed elliptic-curve cryptography in 1985. Curves were used for the first time in 1984, in Lenstra's factoring method.

::: lecture Lecture 10, 01:13:23

The teacher's selling point: in $\mathbb Z_p^*$ one needs $p$ of about 3000 bits, while for a well-selected elliptic curve one hopes a few hundred bits suffice.

This is why a curve that secretly collapses to $\mathbb Z_p^*$ with a 256-bit $p$ is dangerous. Then the square-root attack baby-step giant-step costs <span class="lec" tabindex="0" data-t="Lecture 10, 01:14:41">about $2^{128}$</span>, far less than the hoped-for security.

:::

## Finite fields and the curve
<span class="exam-tag must">Must know</span>

**The problem.** An elliptic curve is drawn with coordinates $x$ and $y$, so we need numbers that can be added, subtracted, multiplied and divided. A computer needs the set to be finite. Ordinary integers cannot be divided, and real numbers are infinite.

**The idea.** Do arithmetic modulo a prime $p$. Everything wraps around at $p$, and every non-zero number has an inverse, so division works. For example modulo $17$ we have $2 \cdot 9 = 18 \equiv 1$, so $2^{-1} = 9$ and "divide by 2" means "multiply by 9".

::: definition Field

A **field** $(F, +, \cdot)$ is a set with two operations such that

- $(F, +)$ is an abelian group with neutral element $0$,
- $(F \setminus \{0\}, \cdot)$ is an abelian group with neutral element $1$,
- multiplication distributes over addition.

$\mathbb Q$, $\mathbb R$ and $\mathbb C$ are infinite fields. $GF(2^8)$, the field of bytes used in AES, is a finite one. Finite fields exist exactly for sizes $q = p^k$ with $p$ prime. Here only $GF(p) \cong \mathbb F_p = (\mathbb Z_p, +, \cdot)$ with $p$ prime matters.

:::

Now the curve itself. Its definition has one condition on $a$ and $b$ that looks arbitrary. It will be explained in [Choosing the curve](#choosing-the-curve): it rules out curves with a sharp corner or a self-crossing.

::: definition Elliptic curve (basic version)

Let $F$ be a field and $a, b \in F$ with $4a^3 + 27b^2 \ne 0$. The **elliptic curve over $F$** defined by $a, b$ is the set of all points $(x, y) \in F^2$ with
$$
y^2 = x^3 + ax + b,
$$
together with one special **point at infinity** $\mathcal O$. In cryptography $F = \mathbb F_p$ with $p \ge 5$ prime.

:::

The slides mark such statements "morally true": the fully general definition has corner cases, for example in characteristic 2 and 3.

**A small example.** Take $p = 17$, $a = 2$, $b = 2$. The condition holds: $4 \cdot 2^3 + 27 \cdot 2^2 = 140 \equiv 4 \not\equiv 0 \pmod{17}$. The point $(5, 1)$ is on the curve, because $1^2 = 1$ and $5^3 + 2 \cdot 5 + 2 = 137 = 8 \cdot 17 + 1 \equiv 1$. The point $(5, 2)$ is not: $4 \ne 1$.

Over $\mathbb R$ the curve is a smooth line, possibly in two pieces, and it is mirror-symmetric around the $x$-axis because only $y^2$ appears. Over $\mathbb F_p$ it is a scattered set of dots in a $p \times p$ grid, still symmetric. If $(x, y)$ is a solution, so is $(x, -y)$, and $-y$ means $p - y$. In the example, $(5, 1)$ and $(5, 16)$ are both on the curve.

::: lecture Lecture 10, 00:39:33

The slide plots $y^2 = x^3 - x$ over $\mathbb F_{89}$. The symmetry survives, for example <span class="lec" tabindex="0" data-t="Lecture 10, 00:41:02">$y = 5$ and $y = 84 \equiv -5$</span>. This discretized picture is "the stuff that we work with in the crypto".

The degenerate choice $a = b = 0$ <span class="lec" tabindex="0" data-t="Lecture 10, 00:38:47">violates $4a^3 + 27b^2 \ne 0$</span>. The point at infinity is <span class="lec" tabindex="0" data-t="Lecture 10, 00:36:10">"an abstract object, not a tuple"</span>, added to the set by force.

:::

## The group law
<span class="exam-tag idea">Know the idea</span>

**The problem.** A group needs an operation. We want to add two curve points and get a third curve point, so that all the group rules hold.

**The idea.** Use a line. Draw a line through two points of the curve: it meets the curve in a third point (counted with multiplicity). Reflect that third point over the $x$-axis and call the result the sum. This is the picture over $\mathbb R$.

::: definition Group law on a curve $E$ (geometric description)

Each curve $E$ gives a group $(E, +)$, written additively.

- **$P + Q$** (secant): draw the line through $P$ and $Q$, take the third intersection point, reflect it over the $x$-axis.
- **$P + P = 2P$** (tangent): the secant becomes the tangent line at $P$.
- **Vertical line:** a vertical line has no third intersection point. The third point is defined to be $\mathcal O$, "the vertical direction". So $P + (-P) = \mathcal O$.
- **Neutral element and inverse:** $P + \mathcal O = P$, and the inverse of $(x, y)$ is $(x, -y)$.

:::

**Remember:** $\mathcal O$ is the neutral element. That is the one fact from this construction the teacher asked for.

Over $\mathbb F_p$ there are no real lines or tangents, so the same rule is simply followed as formulae. The group is always **cyclic or bicyclic**. Cyclic means every element is a multiple of a single $G$. Bicyclic means a product of two cyclic groups, with operations done component-wise. So the curve group is <span class="lec" tabindex="0" data-t="Lecture 10, 01:02:24">"not that far from being cyclic"</span>. *(Slide 9)*

Drag the points in the first tab to watch the chord, tangent and vertical cases happen. The second tab shows the same curve as a scatter over $\mathbb F_p$ and walks through the multiples of a point.

<CurveExplorer />

::: lecture Lecture 10, 00:43:34

Two pieces of notation. First, curve groups are written additively in the literature. So $k\cdot P = P + \dots + P$ ($k$ times) is **scalar multiplication**, <span class="lec" tabindex="0" data-t="Lecture 10, 00:52:14">not modular multiplication</span>.

Second, the symbol $+$ is overloaded. Between two curve points it is the group law, between field elements it is modular addition. The teacher's advice: <span class="lec" tabindex="0" data-t="Lecture 10, 00:47:03">always look at the arguments to see which one is meant</span>. In the formulas on the slide, <span class="lec" tabindex="0" data-t="Lecture 10, 00:47:47">only three of the pluses are the group operation</span>.

:::

::: pitfall

Do not read $k \cdot P$ as "$k$ times $P$ modulo something". It means $P$ added to itself $k$ times with the group law. Do not read the $+$ in the formulas below as the group law either: those are ordinary additions of numbers modulo $p$.

:::

### The addition formulae
<span class="exam-tag skip">Don't memorize</span>

**The problem.** A computer cannot draw lines, so the geometry must become arithmetic.

For $P = (x_1, y_1)$, $Q = (x_2, y_2)$, all arithmetic is modulo $p$ (division means multiplying by the modular inverse):

::: definition Addition formulae (not examined)

- If $x_1 \ne x_2$: $m = \dfrac{y_2 - y_1}{x_2 - x_1}$, $\;x_3 = m^2 - x_1 - x_2$, $\;y_3 = -m(x_3 - x_1) - y_1$.
- If $P = Q$ and $y_1 \ne 0$: $m = \dfrac{3x_1^2 + a}{2y_1}$, $\;x_3 = m^2 - 2x_1$, $\;y_3 = -m(x_3 - x_1) - y_1$.
- If $x_1 = x_2$ and either $y_1 \ne y_2$ or $y_1 = y_2 = 0$: $P + Q = \mathcal O$.

In the first two cases $P + Q = (x_3, y_3)$. The number $m$ is the slope of the secant or tangent.

:::

The teacher said not to bother learning these. They are the secant and tangent construction in coordinates, and real implementations use other formulae without case distinctions. One observation matters later: **the coefficient $b$ does not occur in them**.

**Worked example (to see that it is mechanical).** Use $E: y^2 = x^3 + 2x + 2$ over $\mathbb F_{17}$ and $P = (5, 1)$ from above.

*Doubling.* The slope is $m = \frac{3 \cdot 25 + 2}{2 \cdot 1} = 77 \cdot 2^{-1} \equiv 9 \cdot 9 = 81 \equiv 13$. Then $x_3 = 13^2 - 2 \cdot 5 = 159 \equiv 6$ and $y_3 = 13 \cdot (5 - 6) - 1 = -14 \equiv 3$. So $2P = (6, 3)$. Check: $3^2 = 9$ and $6^3 + 2 \cdot 6 + 2 = 230 \equiv 9$.

*Adding two different points.* For $P + 2P = (5,1) + (6,3)$ the slope is $m = \frac{3 - 1}{6 - 5} = 2$. Then $x_3 = 4 - 5 - 6 = -7 \equiv 10$ and $y_3 = 2 \cdot (5 - 10) - 1 = -11 \equiv 6$. So $3P = (10, 6)$.

*All multiples.* Continuing the same way gives
$$
\begin{aligned}
&P=(5,1),\ 2P=(6,3),\ 3P=(10,6),\ 4P=(3,1),\ 5P=(9,16),\ 6P=(16,13),\\
&7P=(0,6),\ 8P=(13,7),\ 9P=(7,6),\ 10P=(7,11),\ 11P=(13,10),\ 12P=(0,11),\\
&13P=(16,4),\ 14P=(9,1),\ 15P=(3,16),\ 16P=(10,11),\ 17P=(6,14),\ 18P=(5,16)=-P,
\end{aligned}
$$
and $19P = \mathcal O$. So $P$ has order 19. These are all 18 points of the curve plus $\mathcal O$, so $|E| = 19$. Because 19 is prime, every point other than $\mathcal O$ generates the whole group.

## The discrete logarithm on a curve
<span class="exam-tag must">Must know</span>

**The problem.** Public-key cryptography needs an operation that is easy to do and hard to undo. In $\mathbb Z_p^*$ this is "raise to a power". On a curve it is "multiply a point by a number".

**The idea.** Take a point $G$ and a secret number $k$. Computing $P = k \cdot G$ is easy. Finding $k$ from $G$ and $P$ is believed to be hard on a properly chosen curve.

**A small example.** In the example curve, $G = (5, 1)$ and $7G = (0,6)$ (see the table above). Someone who sees only $G$ and $(0,6)$ finds $k = 7$ by listing multiples of $G$. With 19 points that is instant. With a 256-bit group it is hopeless.

::: definition Elliptic-curve discrete logarithm problem (ECDLP)

Given a curve group $(E, +)$, a point $G$ generating a cyclic subgroup $\langle G \rangle$, and $P = k \cdot G$, find $k$.

:::

*(Slide 11; the teacher restates it at Lecture 10, 01:02:35.)*

### ECDH

Diffie–Hellman works exactly as in $\mathbb Z_p^*$, with "raise to the power" replaced by "multiply the point by a scalar". The curve, its order and the generator are public parameters.

::: definition ECDH key exchange

1. Alice picks a secret $\alpha$ and sends $A = \alpha G$.
2. Bob picks a secret $\beta$ and sends $B = \beta G$.
3. Alice computes $\alpha B$ and Bob computes $\beta A$. Both equal $\alpha\beta G$, the shared secret.

:::

Toy run on the example curve with $G = (5,1)$. Alice picks $\alpha = 3$ and sends $A = 3G = (10, 6)$. Bob picks $\beta = 4$ and sends $B = 4G = (3, 1)$. Alice computes $3 \cdot B = 3 \cdot 4G = 12G = (0, 11)$. Bob computes $4 \cdot A = 4 \cdot 3G = 12G = (0, 11)$. The two results agree.

::: pitfall

As in $\mathbb Z_p^*$, ECDH is secure only against a passive adversary who just listens. A man in the middle needs [authentication](/topics/12-digital-signatures) to be stopped.

Also note the last step: a party that receives a point $P$ computes $k \cdot P$ with its own secret $k$. The attacks below abuse exactly this step.

:::

## Choosing the curve
<span class="exam-tag idea">Know the idea</span>

*"All elliptic curves are not created equal"* (slide 12). A curve can look fine and still have a hidden flaw. The slides and the lecture give a checklist of four items.

### 1. Non-zero discriminant

**The problem.** The condition $4a^3 + 27b^2 \ne 0$ from the definition must hold, otherwise the group law breaks.

The quantity $\Delta(f) = -(4a^3 + 27b^2)$ is zero exactly when $f = x^3 + ax + b$ has a multiple root. Then the curve is **singular**, for example $y^2 = x^3$ or $y^2 = x^3 + x^2$. Tangents are not well defined there, and the group law fails. Over $\mathbb R$ the sign of $\Delta$ tells how many pieces the curve has.

If the single bad point is removed, the rest of a singular curve is still a group, but a bad one. It is isomorphic to $(\mathbb F_p, +)$ or to $(\mathbb F_p^*, \cdot)$.

- In $(\mathbb F_p, +)$ the discrete log is easy: $P = k \cdot G$ is solved by dividing by $G$ in $\mathbb Z_p$.
- $(\mathbb F_p^*, \cdot)$ is classical $\mathbb Z_p^*$ crypto, with only a few hundred bits of modulus.

### 2. Large, non-smooth order of the generator's subgroup

**The problem.** The group may be easy to attack because of its size or its factorization.

The order of $\langle G \rangle$ must be **large**, so that brute force and baby-step giant-step fail. It must also be **non-smooth**. A number is smooth if all its prime factors are small. Then Pohlig–Hellman and Pollard's $\rho$ do not help, because a smooth order lets the discrete log split into small pieces. For example, a group of order $15 = 3 \cdot 5$ splits into a piece of size 3 and a piece of size 5. The small-subgroup attack below uses the same effect.

### 3. Know the group size

**The problem.** To check the points above, you need $|E|$. Counting all points of a 256-bit curve is impossible by hand.

::: definition Hasse–Weil bound

$$
p + 1 - 2\sqrt p \;\le\; |E| \;\le\; p + 1 + 2\sqrt p .
$$

:::

So a 256-bit $p$ gives a group of about 256 bits. For the example curve, $p = 17$ gives $9.75 \le |E| \le 26.25$, and indeed $|E| = 19$.

The exact order is computed in polynomial time by **Schoof's algorithm**. The teacher gave no details, <span class="lec" tabindex="0" data-t="Lecture 10, 01:17:27">"just to remember it exists"</span>.

### 4. Avoid the two special classes

**The problem.** Some curves have the right size and are still easy, because the discrete log can be moved into an easier group.

- **Anomalous curves**, $|E| = p$: **Smart's attack** moves the ECDLP into $(\mathbb Z_p, +)$, which is easy.
- **Supersingular curves**, $|E| = p+1$, and in general curves with a low **embedding degree**: the **MOV attack** moves the ECDLP into $\mathbb F_{p^r}^*$.

::: definition Embedding degree

The embedding degree $r$ is the multiplicative order of $p$ modulo $|E|$. That is the smallest $r \ge 1$ with $p^r \equiv 1 \pmod{|E|}$.

:::

With $r = 2$ and a 256-bit $p$ the MOV attack lands in a field of about 512 bits. That is far below the 3000 bits that classical discrete log needs, so the curve is much weaker than it looks.

Nothing else is known: "no other known subexponential ECDLP-specific attacks". The generic requirements (size, smoothness) still apply.

::: lecture Lecture 10, 01:23:25

Why supersingular curves have $r = 2$: for $|E| = p + 1$ we have $p \equiv -1 \pmod{|E|}$, so $p^2 \equiv (-1)^2 = 1$. And $r = 1$ is impossible since $p < p + 1$ has not wrapped around the modulus. For instance with $p = 17$ and $|E| = 18$: $17^2 = 289 = 16 \cdot 18 + 1$.

The teacher called this <span class="lec" tabindex="0" data-t="Lecture 10, 01:22:51">"the most interesting takeaway"</span> of the item. The teacher was not sure how far the MOV argument extends to more general low-embedding-degree curves; the transcript is garbled there and no claim is built on it.

:::

## Small-subgroup attack
<span class="exam-tag must">Must know</span>

**The problem it exploits.** In ECDH the victim multiplies whatever point it receives by its secret $k$. If the group order is composite and the generator was chosen carelessly, this can leak $k$ in small pieces. This is the idea behind **homework 3**; see [the homeworks page](/exam/homeworks).

The attack is not specific to elliptic curves but to groups of a particular shape. The teacher explained it only at a high level, since <span class="lec" tabindex="0" data-t="Lecture 10, 01:28:26">the homework hands out a full description</span>.

::: definition Setting of the attack

The group has composite order $n_1 \cdot n_2$ (neither need be prime). The generator $G$ is chosen carelessly and generates only a subgroup of order $n_1$, with $n_1$ somewhat smaller than $n_2$. The other factor $n_2$ is the **cofactor**: $h = |E| / |\langle G\rangle|$.

The attacker plays Alice against a victim (Bob) who has a fixed secret $k$ and answers every received point $P$ with the shared secret $k \cdot P$. Even if $n_1$ is large, the key exchange is in danger when the cofactor has small prime factors.

:::

::: lecture Lecture 10, 01:30:44

The teacher's picture: Bob raises (here: multiplies) the incoming point by the secret $k$. "You might want to keep $k\cdot P$ secret, but this doesn't help": <span class="lec" tabindex="0" data-t="Lecture 10, 01:31:46">it is the shared secret, so Alice knows it too</span>, and an attacker playing Alice sees it.

The small-subgroup attack "applies when the curve has a composite order; mitigated by cofactor validation" (slide 18).

:::

### The attack in three steps

The teacher decomposed it <span class="lec" tabindex="0" data-t="Lecture 10, 01:35:30">into three fundamental steps</span>.

**Step 1: brute force $k$ modulo each small factor.** For a small prime factor $r$ of the cofactor, the attacker sends a point $T$ whose order is $r$. Since $r \cdot T = \mathcal O$, the answer $k \cdot T$ depends only on $k \bmod r$. The attacker tries the $r$ candidates $j \cdot T$ and sees which one Bob returned. So $k \bmod r$ costs at most $r$ guesses.

The lecture did not say how to get a point of order $r$ (<span class="lec" tabindex="0" data-t="Lecture 10, 01:32:06">"written in the attack description"</span>). A standard textbook way, not from the lecture: take a point $Q$ and set $T = \frac{|E|}{r}\cdot Q$, choosing $Q$ so that $T \ne \mathcal O$. Then $r\cdot T = |E|\cdot Q = \mathcal O$, so $T$ has order $r$.

With cofactor 5 this gives $k \bmod 5$, so only one fifth of the candidates for $k$ remain. The teacher said <span class="lec" tabindex="0" data-t="Lecture 10, 01:32:39">"reduce the search space by 20%"</span>, a loose figure. Exactly, one fifth of the candidates remain.

**Step 2: repeat for every small prime factor** of the cofactor. This collects congruences $k \equiv k_i \pmod{r_i}$. Then apply the **Chinese remainder theorem** (CRT): congruences with pairwise coprime moduli have a unique common solution modulo the product. Once all factors of $n_2$ are covered, that product is $n_2$.

Example: $k \equiv 2 \pmod 3$, $k \equiv 3 \pmod 5$, $k \equiv 2 \pmod 7$ give $k \equiv 23 \pmod{105}$. The CRT formula itself need not be memorized (<span class="lec" tabindex="0" data-t="Lecture 9, 00:31:55">Lecture 9</span>).

**Step 3: realize you learned more.** The secret is a scalar in the subgroup, so $k < n_1$. If $n_2 > n_1$, then knowing $k \bmod n_2$ means <span class="lec" tabindex="0" data-t="Lecture 10, 01:34:58">knowing $k$ itself</span>. If the product of the recovered moduli is smaller than the range of $k$, the attacker still has only a reduced search.

### A toy run

Take the curve $y^2 = x^3 + x + 7$ over $\mathbb F_{11}$. It has $|E| = 15 = 3 \cdot 5$ points, a number that is smooth. Bob's secret is $k = 7$, unknown to the attacker.

The attacker needs a point of order 5 and one of order 3. Start with $Q = (3, 2)$, which is on the curve ($4 = 27 + 3 + 7 = 37 \equiv 4$) and has order 15. Then $T_5 = 3Q = (1, 8)$ has order 5 and $T_3 = 5Q = (4, 8)$ has order 3.

- Multiples of $T_5$: $(1,8),\ (7,7),\ (7,4),\ (1,3),\ \mathcal O$. The attacker sends $T_5$ and Bob returns $7 \cdot T_5 = (7,7)$. That is the second entry, so $k \equiv 2 \pmod 5$.
- Multiples of $T_3$: $(4,8),\ (4,3),\ \mathcal O$. The attacker sends $T_3$ and Bob returns $7 \cdot T_3 = (4,8)$, the first entry. So $k \equiv 1 \pmod 3$.
- CRT: the numbers $\equiv 2 \pmod 5$ are $2, 7, 12$, and only $7 \equiv 1 \pmod 3$. So $k \equiv 7 \pmod{15}$.

The toy group is so small that this only shows steps 1 and 2. In the real attack $G$ generates a smaller subgroup of order $n_1$, and the points $T$ come from the cofactor part outside it. Step 3 then turns $k \bmod n_2$ into the whole $k$.

### Defence

<span class="lec" tabindex="0" data-t="Lecture 10, 01:36:02">Do not allow such a setup in the first place.</span> Compute the order of your subgroup and check the cofactor. Either $G$ generates the whole group, or the cofactor is not easy to factor and has no small factors. Validate received points by their order. Best of all: use standard libraries and standard curves.

The calculator below has this attack as a collapsible section (open "Small-subgroup attack"). Choose a secret $d$, and it factors $|E|$, produces one small-order point per prime power, reads $d$ modulo each, and glues them with the CRT. Try a curve with a composite order and then one with prime order.

<PkCalculator mode="ec" />

## Invalid-curve attack
<span class="exam-tag idea">Know the idea</span>

**The problem it exploits.** In ECDH a malicious party can send any point, and the victim returns $k$ times it. The victim may think this is harmless because it computes in a secure group. <span class="lec" tabindex="0" data-t="Lecture 10, 01:37:02">The server gives you $k$ times your point "for free"</span>.

**The idea.** The addition formulae never use $b$, so the victim runs the same operations on every curve $y^2 = x^3 + ax + b'$ with the same $a$. The attacker sends a point of a **weak curve** that differs from the real one only in $b$ and has small order. The victim computes $k \cdot P$ there without noticing anything wrong. The attacker then brute-forces $k$ on the weak curve.

::: definition Invalid-curve attack

Attacker: send a point $P$ that lies on a weak curve with the victim's $a$ but another $b'$, where the weak curve has small order. Victim: returns $k\cdot P$, computed with the usual formulae. Attacker: brute-force $k$ modulo the small order of $P$.

**Defence: point validation.** Check that every received point satisfies the equation of the chosen curve.

:::

*(Slide 18; Lecture 10, 01:37:02–01:39:45)*

**Toy run.** The victim's curve is $y^2 = x^3 + x + 7$ over $\mathbb F_{11}$ and its secret is $k = 7$. The attacker uses the curve $y^2 = x^3 + x + 8$, which has 6 points and differs only in $b$. The point $P = (3, 4)$ is on the weak curve ($4^2 = 16 \equiv 5$ and $27 + 3 + 8 = 38 \equiv 5$), and not on the real one (that side gives $27 + 3 + 7 = 37 \equiv 4 \ne 5$). It has order 6. The victim computes $7 \cdot P = (3, 4) = 1 \cdot P$, so the attacker learns $k \equiv 1 \pmod 6$. Repeating this with points of other small orders collects more congruences, and the CRT glues them as before.

The slides add a third attack, **Curveball** (also ChainOfFools), where the attacker can solve a self-generated ECDLP instance. It is mitigated by generator validation. The lecture did not cover it. The slides also list side-channel attacks (time, power, EM, caches), and the Sony PlayStation ECDSA incident as a random-number-generator failure. The teacher promised more on ECDSA next lecture; see [digital signatures](/topics/12-digital-signatures).

## Standardized and modern curves
<span class="exam-tag idea">Know the idea</span>

**The problem.** You want a standardized curve, so that nobody has to design one. But who chose it, and is there a hidden weakness?

**The standard choice.** The most widely used curve **P-256** was designed by the NSA and standardized by NIST (ANSI X9.62). A seed is hashed to give $a$ and $b$, and the curve is accepted if it passes the known checks, otherwise a new seed is tried. Hashing was meant to prevent picking a weak curve and then finding a matching seed. But the seed was never explained, which causes trust issues.

**The modern choice.** **Curve25519 and Ed25519**, designed by Bernstein, have a more transparent generation. They are also faster and more resistant to misuse. *(Slides 19–20; Lecture 10, 01:40:52–01:43:31)*

::: lecture Lecture 10, 01:42:10

The teacher's worry about the hash-a-seed method: if someone knows an undisclosed attack that works for a small but non-negligible fraction of curves, <span class="lec" tabindex="0" data-t="Lecture 10, 01:42:24">they could sample seeds until one lands in that class</span>.

The teacher's closing summary: <span class="lec" tabindex="0" data-t="Lecture 10, 01:43:31">elliptic-curve cryptography is the driving force of modern public-key crypto</span>, and RSA still holds.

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
