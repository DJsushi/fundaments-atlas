---
title: Groups primer
description: Groups, cyclic groups, element orders and Lagrange's theorem.
---

# Groups primer

<ExamFilter />

**TL;DR**

- A **group** $(M, \odot)$ is a set with an associative operation, a neutral element and inverses. Integers under $+$, nonzero rationals under $\cdot$, invertible matrices, permutations and $\mathbb Z_n^\times$ are all groups. Public-key crypto is written once for a generic group.
- $\mathbb Z_n^\times = \{ i \mid \gcd(i,n)=1 \}$ under multiplication mod $n$ is the group behind RSA and classic discrete-log crypto. Its size is $\varphi(n)$.
- The **order** $|G|$ is the number of elements; the **order of an element**, $\mathrm{ord}(x)$, is the smallest $n \ge 1$ with $x^n = 1$.
- **Lagrange (simplified):** $\mathrm{ord}(x)$ divides $|G|$. Hence $x^{|G|} = 1$ and **exponents can be reduced modulo $|G|$**. This is the one fact used again and again later.
- Inverses in $\mathbb Z_N^\times$ are computed with Bézout's identity and the extended Euclidean algorithm.

::: exam

- Group theory is **self-study and not examined as such**: "I'm not going to examine you from group theory but this will be required for you to understand what is going on next." *(Lecture 7, 01:27:22)* The page is tagged accordingly: nothing here is a "learn by heart" item, but the later [RSA](/topics/09-rsa), [discrete-log](/topics/10-discrete-log) and [elliptic-curve](/topics/11-elliptic-curves) pages use it all the time.
- Proofs are not required: "It's not that I really require them to produce some proofs, but in the middle it's a point of reasoning." *(Lecture 8, 00:05:06)* The teacher skipped even the proof of Lagrange's theorem (00:36:06).
- Suggested skills (this page's reading of worksheet 7, not a statement by the teacher): compute orders of elements in a small $\mathbb Z_n^\times$, reduce an exponent modulo the group order, compute an inverse mod $N$ with extended Euclid, and move between multiplicative and additive notation.
- The CRT formula is not to be memorized and homework 3 (an ECDH attack on a badly chosen curve) uses CRT and subgroups. Both belong to later pages. *(Lecture 9, 00:31:55; Lecture 10, 01:04:13)*

:::

## What a group is
<span class="exam-tag idea">Know the idea</span>

**Definition (group).** A group is a pair $(M, \odot)$ of a carrier set $M$ and a binary operation $\odot : M \times M \to M$ with three properties:

- **(ASOC)** $\forall x,y,z \in M:\ (x \odot y) \odot z = x \odot (y \odot z)$.
- **(NEU)** $\exists e \in M\ \forall x \in M:\ x \odot e = e \odot x = x$.
- **(INV)** $\forall x \in M\ \exists y \in M:\ x \odot y = y \odot x = e$. The element $y$ is the inverse of $x$.

The signature $M \times M \to M$ hides a fourth requirement: the result must lie in $M$ again (closure). So $(\mathbb N, -)$ is not even a candidate, since $2 - 5 \notin \mathbb N$. A group is **Abelian** (commutative) if also **(COM)** $x \odot y = y \odot x$ holds. In cryptography the groups are almost always Abelian.

::: lecture Groups video, 00:00:00

A group is like an abstract class in programming: one abstract structure that many concrete ones implement. The motivating pair is $(\mathbb Z, +)$ and $(\mathbb Q^+, \cdot)$: the same three properties, only the symbols change ($+ \to \cdot$, $0 \to 1$, $-a \to 1/a$). Something proved for abstract groups holds for all of them at once. Positive rationals need multiplication, since under addition there would be no neutral element (00:04:08).

:::

## Examples
<span class="exam-tag idea">Know the idea</span>

| Group | Operation | Neutral | Abelian? |
|---|---|---|---|
| $(\mathbb Z, +)$ | addition | $0$ | yes |
| $(\mathbb Q^+, \cdot)$, $(\mathbb Q\setminus\{0\}, \cdot)$ | multiplication | $1$ | yes. Zero has to be removed, it has no inverse. |
| $GL(n)$, invertible $n \times n$ matrices ($\det \ne 0$) | matrix product | identity matrix $I_n$ | no, for $n \ge 2$ |
| $\Pi(X)$, all bijections $X \to X$ | composition $\circ$ | identity function | no, for $\lvert X\rvert \ge 3$ |
| $(\mathbb Z_n, +)$, $\mathbb Z_n = \{0, \dots, n-1\}$ | addition mod $n$ | $0$ (inverse of $a \ne 0$ is $n - a$) | yes |
| $(\mathbb Z_n^\times, \cdot)$ | multiplication mod $n$ | $1$ | yes |
| points of an elliptic curve over a finite field | point addition | the neutral point | yes |

In $\Pi(\{1,2,3\})$ let $f$ swap $1,2$ and $g$ swap $2,3$. Then $(g \circ f)(3) = 2$ but $(f \circ g)(3) = 1$, so the group is not Abelian. "$g \circ f$" means: apply $f$ first.

The last two rows are the ones that matter for this course. **$\mathbb Z_n^\times$** is defined as

$$
\mathbb Z_n^\times = \{\, i \in \{0, 1, \dots, n-1\} \mid \gcd(i, n) = 1 \,\},
$$

the residues **co-prime** to $n$ (no common divisor except $1$; $0 \notin \mathbb Z_n^\times$ for $n \ge 2$ since $\gcd(0,n) = n$). The full $\mathbb Z_n$ is no group under multiplication: $0$ is never invertible. Example $n = 4$: the products $2 \cdot 0, 2 \cdot 1, 2\cdot 2, 2 \cdot 3$ are $0, 2, 0, 2$, never $1$, so $2$ has no inverse and $\mathbb Z_4^\times = \{1, 3\}$ with $3 \cdot 3 = 9 \equiv 1$. The slides postpone why every element of $\mathbb Z_n^\times$ has an inverse; the section on inverses below gives it.

::: lecture Groups video, 00:27:34

An $x \in \mathbb Z_n$ is invertible exactly if it is co-prime to $n$ (the teacher contrasts $2$ and $4$, which share the divisor $2$, with $3$ and $4$). Inverses in the video example were found by brute force; the efficient way comes below (00:29:23). Modular-arithmetic groups are the "bread and butter" of older crypto textbooks, while modern crypto increasingly uses elliptic-curve groups (00:30:03). RSA is the exception that is "pure modular arithmetic"; discrete-log schemes work in basically any suitable group (00:32:13).

:::

## Notation: multiplicative and additive
<span class="exam-tag idea">Know the idea</span>

The symbol $\odot$ is replaced by one of two conventions.

| Concept | Multiplicative (default) | Additive (elliptic curves) |
|---|---|---|
| group | $G = (M, \cdot)$ | $G = (M, +)$ |
| operation | $x \cdot y$ or $xy$ | $x + y$ |
| neutral element | $1$ | $0$ |
| inverse of $x$ | $x^{-1}$ | $-x$ |
| $n$-fold application | $x^n = x \cdots x$ ($n$ times) | $n \cdot x = x + \dots + x$ |
| zeroth power | $x^0 = 1$ | $0 \cdot x = 0$ |

The course uses multiplicative notation unless said otherwise. The symbols $1$, $\cdot$, $x^{-1}$ then mean the neutral element, operation and inverse of the group, which need not have anything to do with ordinary numbers. In the $n$-fold application $n$ is a **natural number, not a group element**; in additive notation "$n \cdot x$" is shorthand for $x + \dots + x$, not an operation between two group elements. It is common to write $x \in G$ for $x \in M$ and $|G|$ for $|M|$.

Worksheet 7, assignment 5 asks to rewrite $x^{m(i+j)} = y^{mi} \cdot z^{j-1}$ additively. The answer is

$$
(m\cdot(i+j)) \cdot x = (m \cdot i)\cdot y + (j-1) \cdot z ,
$$

where the dots between integers are integer multiplication, the dots between an integer and a group element are $n$-fold application, and the right-hand $+$ is the group operation.

::: lecture Groups video, 00:35:20

"We are not using fractions in a group notation. Please please don't do that. That can be very confusing." (Write $x^{-1}$, never $1/x$, for a generic group element.) The overloaded symbols are something "we have to get used to" (00:37:08). Elliptic-curve groups use additive notation by historical convention, with capital letters for the points (00:39:01).

:::

## Calculating with powers
<span class="exam-tag idea">Know the idea</span>

For natural numbers $m, n$ (including $0$) and any element $x$ of any group,

$$
x^m \cdot x^n = x^{m+n}, \qquad (x^m)^n = x^{mn}, \qquad (y^n)^{-1} = (y^{-1})^n .
$$

These follow from the definition by counting factors; the third one by cancelling $y^{-1} y$ pairs from the middle outwards. The rules extend to integer exponents. This is the same arithmetic as for numbers, because nothing in it is specific to numbers.

**Caution:** $(xy)^k = x^k y^k$ is **false in general**. For $k = 2$, $(xy)^2 = xyxy$ but $x^2y^2 = xxyy$, and the middle elements can only be swapped in an **Abelian** group. Inside this course the groups are Abelian, so the rule is safe there.

::: lecture Lecture 8, 00:09:28

The teacher stresses that these derivations are "purely symbolic operations": bring an element and its inverse next to each other, replace them by the neutral element, drop it (00:14:46). The warning about non-Abelian groups is at 00:17:25. The remark about numbers: not every equation about numbers transfers to a general group, each property has to be derived from the axioms (00:19:06).

:::

## Order of a group and of an element
<span class="exam-tag idea">Know the idea</span>

From now on groups are **finite**, because cryptography works with finite objects (Lecture 8, 00:20:28).

**Definition (order of a group).** For a finite group $G$, $|G|$, the number of its elements, is the **order** of $G$.

- $\mathbb Z_{13}^\times$ has order $12$: $13$ is prime, so only $0$ is removed.
- $\mathbb Z_{15}^\times = \{1,2,4,7,8,11,13,14\}$ has order $8$ (drop the multiples of $3$ and of $5$).

**Lemma.** In a finite group every $x$ has some $n \in \{1, \dots, |G|\}$ with $x^n = 1$.

*Proof idea.* Look at $x^1, x^2, \dots, x^{|G|+1}$. These are $|G|+1$ elements of a set with $|G|$ elements, so two are equal by the pigeonhole principle: $x^i = x^j$ with $1 \le i < j \le |G|+1$. Multiply by $x^{-i}$ to get $x^{j-i} = 1$, and $1 \le j - i \le |G|$.

**Definition (order of an element).** $\mathrm{ord}(x)$ is the **smallest** positive $n$ with $x^n = 1$. By the lemma it exists and satisfies $1 \le \mathrm{ord}(x) \le |G|$. It need not exist in an infinite group (powers of $2$ in $\mathbb Q^+$ never return to $1$; Lecture 8, 00:34:07).

Orders in $\mathbb Z_{15}^\times$ (computed by repeated multiplication mod $15$; the powers $2, 4, 8, 1$ and $7, 4, 13, 1$ were done in the lecture):

| $x$ | 1 | 2 | 4 | 7 | 8 | 11 | 13 | 14 |
|---|---|---|---|---|---|---|---|---|
| $\mathrm{ord}(x)$ | 1 | 4 | 2 | 4 | 4 | 2 | 4 | 2 |

and in $\mathbb Z_9^\times = \{1,2,4,5,7,8\}$ (worksheet 7, assignment 2): $\mathrm{ord}(1)=1$, $\mathrm{ord}(2)=\mathrm{ord}(5)=6$, $\mathrm{ord}(4)=\mathrm{ord}(7)=3$, $\mathrm{ord}(8)=2$. Every order divides the group order ($8$ and $6$ respectively). That is no coincidence.

::: lecture Lecture 8, 00:23:49

The teacher iterates $2$ in $\mathbb Z_{15}^\times$: $2, 4, 8, 16 \equiv 1$, then back to $2$. For $7$: $7, 49 \equiv 4, 28 \equiv 13, \dots$, back to $1$ after $4$ steps and to $7$ after $5$ (00:26:02). Both orders are $4$, but "this is not necessarily always the case": $14 \equiv -1$ already has $14^2 \equiv 1$ (00:26:26). The pattern is the next theorem.

:::

## Lagrange's theorem and exponent reduction
<span class="exam-tag idea">Know the idea</span>

**Theorem (Lagrange, simplified).** For a finite group $G$ and $x \in G$: $\mathrm{ord}(x) \mid |G|$.

The teacher gives no proof, only the remark that this is one reason why $|G|$ is called the "order" (Lecture 8, 00:35:50–00:36:17). The full theorem is about subgroups; only this consequence is needed.

**Corollary.** $x^{|G|} = 1$ for every $x \in G$.

*Proof.* By Lagrange, $|G| = k \cdot \mathrm{ord}(x)$ for some integer $k$. So $x^{|G|} = \bigl(x^{\mathrm{ord}(x)}\bigr)^k = 1^k = 1$.

**Exponent reduction (the main take-away).** Write $i = a\cdot|G| + b$, so $b = i \bmod |G|$. Then

$$
x^i = \bigl(x^{|G|}\bigr)^a \cdot x^b = x^b , \qquad\text{i.e.}\qquad x^i = x^{\,i \bmod |G|} .
$$

*In the exponents, we count modulo $|G|$.* One does not even need $\mathrm{ord}(x)$, only the size of the group. A first use: in $\mathbb Z_{15}^\times$, $7^{100} = 7^{100 \bmod 8} = 7^4 = 1$. In RSA the same step turns $m^{ed}$ into $m$ once $ed \equiv 1 \pmod{|G|}$; see [RSA](/topics/09-rsa).

::: lecture Lecture 8, 00:39:30

"Basically, the proof entails that ... in the exponents we can count modulo the order of [the group]." The teacher says this is the property used "when doing some of the group computations in the context of cryptography" (00:42:10). Another remark (00:38:56): even if the order of $x$ is unknown, knowing the size of the group already tells you that $|G|$ iterations bring you back to the neutral element.

:::

## Cyclic groups and generators
<span class="exam-tag idea">Know the idea</span>

The groups primer does not define this; the definition comes with the discrete-log slides (`09_dl`, "Cyclic groups") and Lecture 9, and is previewed here because it builds directly on element orders. A group $G$ is **cyclic** if some $b \in G$ has $G = \{ b^n \mid n \in \mathbb N \}$, and such a $b$ is a **generator**. For a finite $G$ this means $\mathrm{ord}(b) = |G|$: the powers $b^1, \dots, b^{|G|}$ are pairwise different and exhaust $G$.

- $\mathbb Z_9^\times$ is cyclic: $\mathrm{ord}(2) = 6 = |\mathbb Z_9^\times|$, and the powers of $2$ are $2, 4, 8, 7, 5, 1$.
- $\mathbb Z_{15}^\times$ is not cyclic: by the table above, no element has order $8$ (the maximum is $4$). This fits the `09_dl` remark that $\mathbb Z_N^\times$ is not cyclic for most non-prime $N$.
- **Fact 1 (`09_dl`):** for every prime $p$, $\mathbb Z_p^\times$ is cyclic. The teacher's example is $\mathbb Z_7^\times$: $3$ generates it ($3, 2, 6, 4, 5, 1$), while $2$ generates only a $3$-element subgroup (Lecture 9, 01:16:11 and 01:20:31). Not every element is a generator.
- **Fact 2 (`09_dl`):** a cyclic group of order $m$ has exactly $\varphi(m)$ generators, so a random element is a generator with probability $\varphi(m)/m$ (Lecture 9, 01:24:06). Worksheet 8, assignment 1 shows the generators are the powers $b^k$ with $\gcd(k, m) = 1$.
- **Fact 3 (`09_dl`):** given the prime factorization of $m$, a generator can be found efficiently. Worksheet 8, assignment 2 gives the test: $g$ is a generator iff $g^{m/p} \ne 1$ for every prime divisor $p$ of $m$.
- The powers of any single element $x$ form a set with $\mathrm{ord}(x)$ elements (the "cycle" the teacher iterates above), closed under the group operation: a **subgroup**. Lagrange says its size divides $|G|$. If $G$ is not cyclic (some elliptic-curve groups, most $\mathbb Z_N^\times$), cryptography uses the cyclic subgroup generated by a chosen base element (Lecture 9, 01:21:43). Homework 3 is a subgroup attack. These come back on the [discrete-log](/topics/10-discrete-log) and [elliptic-curve](/topics/11-elliptic-curves) pages.

Pick a group and a base below: the arrows follow the powers of $b$ around the wheel until they return to $1$, so you can read off $\mathrm{ord}(b)$, $\langle b\rangle$ and whether $b$ generates. Try $N = 15$ to see a group with no generator.

<PowerWheel />

## Inverses in $\mathbb Z_N^\times$
<span class="exam-tag idea">Know the idea</span>

**Bézout's identity.** For all integers $a, b$ there are integers $x, y$ with $a x + b y = \gcd(a, b)$. The coefficients can be computed in polynomial time by the **extended Euclidean algorithm**, the usual gcd algorithm run with extra bookkeeping. For our purposes it suffices to know that it exists and is built into every number-theory library; the algorithm itself need not be known (Lecture 8, 00:45:29).

**Application.** Let $a \in \mathbb Z_N^\times$, so $\gcd(a, N) = 1$. Bézout gives $x, y$ with
$$
a x + N y = 1 .
$$
Reduce mod $N$: the term $Ny$ vanishes, leaving $a x \equiv 1 \pmod N$. So $x \bmod N$ is $a^{-1}$. The same argument shows that **every** element of $\mathbb Z_N^\times$ has an inverse, which finishes the claim that $\mathbb Z_N^\times$ is a group. (The product of two co-prime residues is co-prime again, so closure holds too. The slides do not spell this out.)

*Worked example.* The inverse of $5$ in $\mathbb Z_{13}^\times$. Euclid: $13 = 2\cdot 5 + 3$, $5 = 1 \cdot 3 + 2$, $3 = 1 \cdot 2 + 1$. Back-substituting:
$$
1 = 3 - 2 = 3 - (5 - 3) = 2\cdot 3 - 5 = 2(13 - 2\cdot 5) - 5 = 2 \cdot 13 - 5 \cdot 5 .
$$
So $5 \cdot (-5) \equiv 1$ and $5^{-1} \equiv -5 \equiv 8 \pmod{13}$. Check: $5 \cdot 8 = 40 = 3 \cdot 13 + 1$. (Another route, using the previous section: $7^{-1} = 7^{3} = 13$ in $\mathbb Z_{15}^\times$, since $7^4 = 1$.)

**Euler's totient.** $\varphi(N) = |\mathbb Z_N^\times|$ is the number of integers in $\{1, \dots, N\}$ co-prime to $N$. For a prime $p$, $\varphi(p) = p - 1$ (as for $13$ above), and $\varphi(pq) = (p-1)(q-1)$ for distinct primes. By the corollary, $x^{\varphi(N)} = 1$ for $x \in \mathbb Z_N^\times$, so exponents are reduced mod $\varphi(N)$, and an RSA decryption exponent is $d = e^{-1} \bmod \varphi(N)$, which needs $\gcd(e, \varphi(N)) = 1$. These are the next page's job.

::: lecture Lecture 8, 00:42:33

The teacher promised this computation in the video, since the video only showed brute force. Bézout's identity is introduced as a number-theory fact, and the coefficients are even bounded by the size of the inputs (00:44:23). The invertibility argument is: $A$ is in $\mathbb Z_N^\times$, hence co-prime to $N$, so $\gcd = 1$, then reduce the Bézout equation mod $N$ (00:46:10).

:::

## Proofs as practice: unique neutral element, unique inverse
<span class="exam-tag skip">Don't memorize</span>

Two short examples of reasoning from the axioms alone, as done in the lecture and the worksheet.

- **The neutral element is unique** (Lecture 8, 00:04:34). Let $a, b$ both be neutral. Neutrality of $a$ applied to $x = b$ gives $a b = b$. Neutrality of $b$ applied to $x = a$ gives $ab = a$. So $a = b$. The teacher calls this "mostly just a substitution for universal quantifiers" (00:08:36).
- **Inverses are unique** (worksheet 7, assignment 1). If $y_1, y_2$ both invert $x$, then $y_1 = y_1(x y_2) = (y_1 x) y_2 = y_2$.

Not required for the exam as output, but the same skill (derive, do not guess) is what the worksheet tasks train.

## Self-check

<RevealAll />

<details>
<summary>1. List the three group axioms. What does "Abelian" add? Why is $(\mathbb N, -)$ not a group, and why is $\mathbb Z_6$ no group under multiplication?</summary>

Associativity, neutral element, inverses (plus closure, implied by $\odot : M\times M \to M$). Abelian adds commutativity. $2-5 \notin \mathbb N$, so $\mathbb N$ is not closed under $-$ (and $-$ is not associative). In $\mathbb Z_6$, $0$ (and also $2, 3, 4$) has no multiplicative inverse. Removing the non-co-prime elements gives $\mathbb Z_6^\times = \{1, 5\}$.

</details>

<details>
<summary>2. Compute $\mathbb Z_{15}^\times$, its order, and $\mathrm{ord}(11)$. (Worksheet 7, assignment 2 is the same exercise for $\mathbb Z_9^\times$.)</summary>

$\{1,2,4,7,8,11,13,14\}$, order $8$. $11^2 = 121 = 8\cdot 15 + 1$, so $\mathrm{ord}(11) = 2$, which divides $8$ as Lagrange says.

</details>

<details>
<summary>3. Reduce $3^{1000}$ in $\mathbb Z_{7}^\times$ without computing the power.</summary>

$|\mathbb Z_7^\times| = 6$ and $1000 = 166 \cdot 6 + 4$, so $3^{1000} = 3^4 = 81 = 11 \cdot 7 + 4$, i.e. $4$.

</details>

<details>
<summary>4. State Lagrange's theorem (simplified) and derive $x^{|G|} = 1$ and $x^i = x^{i \bmod |G|}$.</summary>

$\mathrm{ord}(x) \mid |G|$. Then $|G| = k\,\mathrm{ord}(x)$, so $x^{|G|} = (x^{\mathrm{ord}(x)})^k = 1$. For $i = a|G| + b$: $x^i = (x^{|G|})^a x^b = x^b$.

</details>

<details>
<summary>5. Compute $7^{-1}$ in $\mathbb Z_{15}^\times$ with the extended Euclidean algorithm. (Check against a power of $7$.)</summary>

$15 = 2\cdot 7 + 1$, so $1 = 15 - 2\cdot 7$ and $7^{-1} \equiv -2 \equiv 13$. Check: $7 \cdot 13 = 91 = 6\cdot 15 + 1$, and $7^3 = 13$ since $\mathrm{ord}(7) = 4$.

</details>

<details>
<summary>6. (Think) Why does $(xy)^2 = x^2y^2$ not follow from the axioms? Give a group where it fails.</summary>

$(xy)^2 = xyxy$ and $x^2y^2 = xxyy$ agree only if $yx = xy$. It fails exactly when $x$ and $y$ do not commute. In $\Pi(\{1,2,3\})$ the swaps $f$ ($1\leftrightarrow 2$) and $g$ ($2\leftrightarrow 3$) satisfy $g\circ f \ne f \circ g$, so it fails for $x = f$, $y = g$. Likewise in $GL(n)$ for $n \ge 2$.

</details>

<details>
<summary>7. (Think) Let $\mathrm{ord}(x) = k$ be even. Show $x^{k/2}$ has order $2$. And show that $\mathbb Z_N^\times$, $N \ge 3$, always has an element of order $2$.</summary>

$(x^{k/2})^2 = x^k = 1$, so the order is at most $2$. It is not $1$, since $x^{k/2} = 1$ would give $\mathrm{ord}(x) \le k/2 < k$. For the second claim take $N-1 \equiv -1$. It is co-prime to $N$ (a common divisor $d$ of $N$ and $N-1$ divides their difference $1$), and $(N-1)^2 = N^2 - 2N + 1 \equiv 1$. It is not $1$ since $N \ge 3$, so its order is $2$.

</details>

<details>
<summary>8. (Think) Rewrite $g^n \cdot y^j$ with $y = (g^{-1})^i$ and $n = ij + k$ as a single power of $g$.</summary>

$y = g^{-i}$, so $g^{ij + k} \cdot g^{-ij} = g^k$ (worksheet 7, assignment 4).

</details>

Related worksheet tasks: [worksheet 7](/exam/worksheets/ws7), all seven assignments. They cover unique inverses, orders in $\mathbb Z_9^\times$, the element $x^{k/2}$, power manipulation, additive rewriting, and an element of order $2$ in $\mathbb Z_N^\times$.

## Sources

- Slides: `09_dl` (Definition 1 and Facts 1-3, cyclic groups and generators), `groups_intro` (Basics of Groups, lecture notes; the sections on definition, examples and notation) and `groups_annotated` (the teacher's handwritten pages 4 and 5: order of a group, order of an element, Lagrange, corollary and exponent reduction, Bézout and inverses in $\mathbb Z_N^\times$, $\varphi(N)$). Worksheet: `ws7_groups` and its solution.
- Groups video: 00:00:00–00:04:08 (motivation), 00:25:09–00:30:03 (invertibility in $\mathbb Z_n$), 00:32:13–00:40:02 (generic groups, notation).
- Lecture 8: 00:04:34–00:09:28 (unique neutral element), 00:09:28–00:19:06 (powers), 00:20:28–00:27:16 (order, examples), 00:27:16–00:35:19 (lemma, order of an element), 00:35:19–00:42:10 (Lagrange, corollary, exponent reduction), 00:42:33–00:47:06 (inverses via Bézout).
- Cyclic groups: Lecture 9, 01:16:11–01:24:14; worksheet 8 (`ws8_pk`) assignments 1–2.
- Exam remarks: Lecture 7, 01:27:22; Lecture 8, 00:05:06; `transcripts/EXAM_NOTES.md`.
