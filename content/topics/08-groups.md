---
title: Groups primer
description: Groups, cyclic groups, element orders and Lagrange's theorem.
---

# Groups primer

<ExamFilter />

**TL;DR**

- A **group** is a set of things with one way to combine two of them. The combining must follow three simple rules, the same rules that adding integers follows. Public-key cryptography is written once for any such group.
- The group behind RSA is $\mathbb Z_n^\times$: the numbers below $n$ that share no divisor with $n$, multiplied modulo $n$. Its size is written $\varphi(n)$.
- The **order of a group**, $|G|$, is the number of elements. The **order of an element** $x$, $\mathrm{ord}(x)$, is how many times you multiply $x$ by itself to get back to $1$.
- **Lagrange (simplified):** $\mathrm{ord}(x)$ divides $|G|$. So $x^{|G|} = 1$, and in exponents you may **count modulo $|G|$**. This one fact is used again and again later.
- Inverses in $\mathbb Z_N^\times$ are computed with the extended Euclidean algorithm, a standard tool that every number-theory library has.

::: exam

- Group theory is **self-study and not examined as such**: <span class="lec" tabindex="0" data-t="Lecture 7, 01:27:22">"I'm not going to examine you from group theory but this will be required for you to understand what is going on next."</span> Nothing here is a "learn by heart" item. The later [RSA](/topics/09-rsa), [discrete-log](/topics/10-discrete-log) and [elliptic-curve](/topics/11-elliptic-curves) pages use it all the time.
- Proofs are not required: <span class="lec" tabindex="0" data-t="Lecture 8, 00:05:06">"It's not that I really require them to produce some proofs, but in the middle it's a point of reasoning."</span> The teacher even <span class="lec" tabindex="0" data-t="Lecture 8, 00:36:06">skipped the proof of Lagrange's theorem</span>.
- Suggested skills (this page's reading of worksheet 7, not a statement by the teacher):
  - compute orders of elements in a small $\mathbb Z_n^\times$;
  - reduce an exponent modulo the group order;
  - compute an inverse mod $N$ with extended Euclid;
  - move between multiplicative and additive notation.
- The CRT formula is not to be memorized (<span class="lec" tabindex="0" data-t="Lecture 9, 00:31:55">Lecture 9</span>). Homework 3, an ECDH attack on a badly chosen curve, uses CRT and subgroups (<span class="lec" tabindex="0" data-t="Lecture 10, 01:04:13">Lecture 10</span>). Both belong to later pages.

:::

## What a group is
<span class="exam-tag idea">Know the idea</span>

**The problem.** Cryptography computes with many kinds of objects: numbers modulo $n$, points on a curve, and more. Proving the same facts again for each kind would be wasteful. A group is the shared pattern, so a fact proved for "a group" holds for all of them at once.

**The idea.** Look at two familiar number systems.

- Integers with addition. Grouping does not matter: $(2+3)+4 = 2+(3+4)$. Adding $0$ changes nothing. For every $a$ there is a partner $-a$ with $a + (-a) = 0$.
- Positive fractions with multiplication. Grouping does not matter either. Multiplying by $1$ changes nothing. For every $x$ there is a partner $1/x$ with $x \cdot \tfrac1x = 1$.

The symbols differ ($+ \to \cdot$, $0 \to 1$, $-a \to 1/a$), but the three properties are the same. A **group** is anything that has them.

::: definition Group

A group is a pair $(M, \odot)$ of a **carrier set** $M$ and a binary operation $\odot : M \times M \to M$ with three properties:

- **(ASOC)** $\forall x,y,z \in M:\ (x \odot y) \odot z = x \odot (y \odot z)$.
- **(NEU)** $\exists e \in M\ \forall x \in M:\ x \odot e = e \odot x = x$. The element $e$ is the **neutral element**.
- **(INV)** $\forall x \in M\ \exists y \in M:\ x \odot y = y \odot x = e$. The element $y$ is the **inverse** of $x$.

A group is **Abelian** (commutative) if also **(COM)** $x \odot y = y \odot x$ holds.

:::

In words: you may regroup freely, there is a "do nothing" element, and every step can be undone. In cryptography the groups are almost always Abelian.

The signature $M \times M \to M$ hides a fourth requirement. The result of combining two elements must lie in $M$ again. This is called **closure**.

::: pitfall

Subtraction on the natural numbers is not a group operation, for two reasons. It is not closed: $2 - 5 \notin \mathbb N$. It is not associative either: $(7-3)-2 = 2$ but $7-(3-2) = 6$.

:::

::: lecture Groups video, 00:00:00

A group is like an abstract class in programming: one abstract structure that many concrete ones implement. The motivating pair is $(\mathbb Z, +)$ and $(\mathbb Q^+, \cdot)$: the same three properties, only the symbols change ($+ \to \cdot$, $0 \to 1$, $-a \to 1/a$). Something proved for abstract groups holds for all of them at once. Positive rationals need multiplication, since <span class="lec" tabindex="0" data-t="Groups video, 00:04:08">under addition there would be no neutral element</span>.

:::

## Examples
<span class="exam-tag idea">Know the idea</span>

Here is a list of groups. Only the last two rows matter for this course, the others show how general the idea is.

| Group | Operation | Neutral | Abelian? |
|---|---|---|---|
| $(\mathbb Z, +)$ | addition | $0$ | yes |
| $(\mathbb Q^+, \cdot)$, $(\mathbb Q\setminus\{0\}, \cdot)$ | multiplication | $1$ | yes. Zero has to be removed, it has no inverse. |
| $GL(n)$, invertible $n \times n$ matrices ($\det \ne 0$) | matrix product | identity matrix $I_n$ | no, for $n \ge 2$ |
| $\Pi(X)$, all bijections $X \to X$ | composition $\circ$ | identity function | no, for $\lvert X\rvert \ge 3$ |
| $(\mathbb Z_n, +)$, $\mathbb Z_n = \{0, \dots, n-1\}$ | addition mod $n$ | $0$ (inverse of $a \ne 0$ is $n - a$) | yes |
| $(\mathbb Z_n^\times, \cdot)$ | multiplication mod $n$ | $1$ | yes |
| points of an elliptic curve over a finite field | point addition | the neutral point | yes |

### A group that is not Abelian

A bijection is a rearrangement of $X$: every element goes somewhere, and no two go to the same place. Take $X = \{1,2,3\}$. Let $f$ swap $1$ and $2$, and let $g$ swap $2$ and $3$. Here "$g \circ f$" means "apply $f$ first, then $g$".

- $(g \circ f)(3)$: $f$ leaves $3$ alone, then $g$ sends $3$ to $2$. The result is $2$.
- $(f \circ g)(3)$: $g$ sends $3$ to $2$, then $f$ sends $2$ to $1$. The result is $1$.

The two orders give different results, so the group is not Abelian.

### Clock arithmetic: $\mathbb Z_n$ with addition

$\mathbb Z_n$ is the set $\{0, 1, \dots, n-1\}$, and addition **wraps around** like an overflow. In $\mathbb Z_6$ we get $3 + 5 = 8 = 2$ (<span class="lec" tabindex="0" data-t="Groups video, 00:23:50">the teacher's example</span>). The inverse of $a \ne 0$ is $n - a$: in $\mathbb Z_6$, $2 + 4 = 0$.

### Multiplication mod $n$: $\mathbb Z_n^\times$

With multiplication, the full set $\mathbb Z_n$ is **not** a group, because $0$ is never invertible. Other elements can fail too. Look at $n = 4$ and multiply $2$ by every element:

$$
2 \cdot 0 = 0, \quad 2 \cdot 1 = 2, \quad 2 \cdot 2 = 0, \quad 2 \cdot 3 = 2 .
$$

The result is never $1$, so $2$ has no inverse. The element $3$ does: $3 \cdot 3 = 9 \equiv 1 \pmod 4$, so $3$ is its own inverse. Keeping only the invertible elements leaves $\{1, 3\}$.

There is a simple rule for which elements survive. The **greatest common divisor** $\gcd(i, n)$ is the largest number that divides both. Two numbers are **co-prime** if their gcd is $1$. In the example, $2$ and $4$ share the divisor $2$, while $3$ and $4$ share nothing.

::: definition The group $\mathbb Z_n^\times$

$$
\mathbb Z_n^\times = \{\, i \in \{0, 1, \dots, n-1\} \mid \gcd(i, n) = 1 \,\},
$$

the residues co-prime to $n$, under multiplication mod $n$. The neutral element is $1$. Also $0 \notin \mathbb Z_n^\times$ for $n \ge 2$, since $\gcd(0,n) = n$.

:::

Example: $\mathbb Z_4^\times = \{1, 3\}$. A second one: in $\mathbb Z_7^\times = \{1,\dots,6\}$ the inverse of $3$ is $5$, because $3 \cdot 5 = 15 = 2 \cdot 7 + 1$. The slides postpone why every element of $\mathbb Z_n^\times$ has an inverse; the section on inverses below gives the reason.

::: lecture Groups video, 00:27:34

An $x \in \mathbb Z_n$ is invertible exactly if it is co-prime to $n$ (the teacher contrasts $2$ and $4$, which share the divisor $2$, with $3$ and $4$). Inverses in the video example were found by brute force; <span class="lec" tabindex="0" data-t="Groups video, 00:29:23">the efficient way comes below</span>. Modular-arithmetic groups are <span class="lec" tabindex="0" data-t="Groups video, 00:30:03">the "bread and butter" of older crypto textbooks</span>, while modern crypto increasingly uses elliptic-curve groups. RSA is the exception that is <span class="lec" tabindex="0" data-t="Groups video, 00:32:13">"pure modular arithmetic"</span>; discrete-log schemes work in basically any suitable group.

:::

## Notation: multiplicative and additive
<span class="exam-tag idea">Know the idea</span>

**The problem.** The definition used the neutral symbol $\odot$ on purpose, so that it could stand for any operation. Writing proofs with it gets clumsy. The fix is to borrow the notation of ordinary arithmetic, in one of two flavors.

| Concept | Multiplicative (default) | Additive (elliptic curves) |
|---|---|---|
| group | $G = (M, \cdot)$ | $G = (M, +)$ |
| operation | $x \cdot y$ or $xy$ | $x + y$ |
| neutral element | $1$ | $0$ |
| inverse of $x$ | $x^{-1}$ | $-x$ |
| $n$-fold application | $x^n = x \cdots x$ ($n$ times) | $n \cdot x = x + \dots + x$ |
| zeroth power | $x^0 = 1$ | $0 \cdot x = 0$ |

The course uses multiplicative notation unless said otherwise. The symbols $1$, $\cdot$ and $x^{-1}$ then mean the neutral element, operation and inverse of the group. These need not have anything to do with ordinary numbers.

It is common to write $x \in G$ for $x \in M$ and $|G|$ for $|M|$.

::: pitfall

In the $n$-fold application, $n$ is a **natural number, not a group element**. In additive notation "$n \cdot x$" is shorthand for $x + \dots + x$. It is not an operation between two group elements, even though the dot looks like one.

:::

**Example of translating.** Worksheet 7, assignment 5 asks to rewrite $x^{m(i+j)} = y^{mi} \cdot z^{j-1}$ additively. The answer is

$$
(m\cdot(i+j)) \cdot x = (m \cdot i)\cdot y + (j-1) \cdot z .
$$

Read the dots one at a time. The dots between integers are ordinary multiplication. The dots between an integer and a group element are $n$-fold application. The right-hand $+$ is the group operation.

::: lecture Groups video, 00:35:20

<span class="lec" tabindex="0" data-t="Groups video, 00:35:20">"We are not using fractions in a group notation. Please please don't do that. That can be very confusing."</span> (Write $x^{-1}$, never $1/x$, for a generic group element.) The overloaded symbols are something <span class="lec" tabindex="0" data-t="Groups video, 00:37:08">"we have to get used to"</span>. Elliptic-curve groups use additive notation by <span class="lec" tabindex="0" data-t="Groups video, 00:39:01">historical convention, with capital letters for the points</span>.

:::

## Calculating with powers
<span class="exam-tag idea">Know the idea</span>

Powers in a group behave like powers of numbers. For natural numbers $m, n$ (including $0$) and any element $x$ of any group,

$$
x^m \cdot x^n = x^{m+n}, \qquad (x^m)^n = x^{mn}, \qquad (y^n)^{-1} = (y^{-1})^n .
$$

The first two follow by counting factors. For the third, write out $y^n$ and $(y^{-1})^n$ next to each other, then cancel the $y^{-1} y$ pairs from the middle outwards. The rules extend to integer exponents. Nothing in them is specific to numbers, which is why they hold in every group.

::: pitfall

$(xy)^k = x^k y^k$ is **false in general**. For $k = 2$, $(xy)^2 = xyxy$ but $x^2y^2 = xxyy$. The middle elements $yx$ and $xy$ can be swapped only in an **Abelian** group. Inside this course the groups are Abelian, so the rule is safe there.

:::

::: lecture Lecture 8, 00:09:28

The teacher stresses that these derivations are <span class="lec" tabindex="0" data-t="Lecture 8, 00:14:46">"purely symbolic operations"</span>: bring an element and its inverse next to each other, replace them by the neutral element, drop it. The warning about non-Abelian groups is <span class="lec" tabindex="0" data-t="Lecture 8, 00:17:25">where the rule can break</span>. Not every equation about numbers transfers to a general group: <span class="lec" tabindex="0" data-t="Lecture 8, 00:19:06">each property has to be derived from the axioms</span>.

:::

## Order of a group and of an element
<span class="exam-tag idea">Know the idea</span>

From now on groups are **finite**, because cryptography works with finite objects (<span class="lec" tabindex="0" data-t="Lecture 8, 00:20:28">the teacher restricts to finite groups here</span>).

### Order of a group

::: definition Order of a group

For a finite group $G$, $|G|$, the number of its elements, is the **order** of $G$.

:::

- $\mathbb Z_{13}^\times$ has order $12$: $13$ is prime, so only $0$ is removed.
- $\mathbb Z_{15}^\times = \{1,2,4,7,8,11,13,14\}$ has order $8$. Drop the multiples of $3$ ($3,6,9,12$) and of $5$ ($5,10$), and $0$.

### Order of an element

**The idea.** Take an element $x$ and keep multiplying: $x, x^2, x^3, \dots$ In a finite group this cannot go on with new values forever. Sooner or later you land on $1$, and from there the sequence repeats. The number of steps to reach $1$ is the order of $x$.

**Example.** In $\mathbb Z_{15}^\times$ take $x = 2$: $2^1 = 2$, $2^2 = 4$, $2^3 = 8$, $2^4 = 16 \equiv 1$. So the order of $2$ is $4$. Take $x = 7$: $7, 49 \equiv 4, 28 \equiv 13, 91 \equiv 1$. The order of $7$ is also $4$. But not all orders agree: $14 \equiv -1$, so $14^2 \equiv 1$ and the order of $14$ is $2$.

Before defining the order, we must be sure that $1$ is ever reached.

::: definition Lemma

In a finite group every $x$ has some $n \in \{1, \dots, |G|\}$ with $x^n = 1$.

:::

*Proof idea.* Look at $x^1, x^2, \dots, x^{|G|+1}$. These are $|G|+1$ elements of a set with only $|G|$ elements, so two of them are equal (pigeonhole principle): $x^i = x^j$ with $1 \le i < j \le |G|+1$. Multiply by $x^{-i}$ to get $x^{j-i} = 1$, and $1 \le j - i \le |G|$.

::: definition Order of an element

$\mathrm{ord}(x)$ is the **smallest** positive $n$ with $x^n = 1$. By the lemma it exists and satisfies $1 \le \mathrm{ord}(x) \le |G|$.

:::

::: pitfall

In an infinite group the order may not exist. The powers of $2$ in $\mathbb Q^+$ ($2, 4, 8, \dots$) never return to $1$ (<span class="lec" tabindex="0" data-t="Lecture 8, 00:34:07">the teacher's hint</span>). This is one more reason to stay with finite groups.

:::

All orders in $\mathbb Z_{15}^\times$ (computed by repeated multiplication mod $15$):

| $x$ | 1 | 2 | 4 | 7 | 8 | 11 | 13 | 14 |
|---|---|---|---|---|---|---|---|---|
| $\mathrm{ord}(x)$ | 1 | 4 | 2 | 4 | 4 | 2 | 4 | 2 |

In $\mathbb Z_9^\times = \{1,2,4,5,7,8\}$ (worksheet 7, assignment 2): $\mathrm{ord}(1)=1$, $\mathrm{ord}(2)=\mathrm{ord}(5)=6$, $\mathrm{ord}(4)=\mathrm{ord}(7)=3$, $\mathrm{ord}(8)=2$.

Look at the numbers: every order divides the group order ($4, 2, 1$ divide $8$; $6, 3, 2, 1$ divide $6$). That is no coincidence.

::: lecture Lecture 8, 00:23:49

The teacher iterates $2$ in $\mathbb Z_{15}^\times$: $2, 4, 8, 16 \equiv 1$, then back to $2$. For $7$: $7, 49 \equiv 4, 28 \equiv 13, \dots$, <span class="lec" tabindex="0" data-t="Lecture 8, 00:26:02">back to $1$ after $4$ steps and to $7$ after $5$</span>. Both orders are $4$, but <span class="lec" tabindex="0" data-t="Lecture 8, 00:26:26">"this is not necessarily always the case"</span>: $14 \equiv -1$ already has $14^2 \equiv 1$. The pattern is the next theorem.

:::

## Lagrange's theorem and exponent reduction
<span class="exam-tag idea">Know the idea</span>

**The problem.** Later pages need to compute things like $x^{1000}$ in a group, or to know what $x^{ed}$ equals in RSA. Computing huge powers directly is out of the question. We need a shortcut.

**The idea.** The sequence of powers of $x$ is a loop of length $\mathrm{ord}(x)$. Going once around the loop brings you back to $1$. The theorem says that the loop length always fits a whole number of times into the group size.

**Example.** Take $G = \mathbb Z_7^\times$, of order $6$. The orders of all its elements are:

| $x$ | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|
| $\mathrm{ord}(x)$ | 1 | 3 | 6 | 3 | 6 | 2 |

For instance, the powers of $2$ are $2, 4, 1$, and the powers of $6$ are $6, 1$. All orders divide $6$.

::: definition Theorem (Lagrange, simplified)

For a finite group $G$ and $x \in G$: $\mathrm{ord}(x) \mid |G|$. Here $a \mid b$ means "$a$ divides $b$".

:::

The teacher gives no proof, only the remark that <span class="lec" tabindex="0" data-t="Lecture 8, 00:35:50">this is one reason why $|G|$ is called the "order"</span>. The full theorem is about subgroups; only this consequence is needed.

::: definition Corollary

$x^{|G|} = 1$ for every $x \in G$.

:::

*Proof.* By Lagrange, $|G| = k \cdot \mathrm{ord}(x)$ for some integer $k$. So $x^{|G|} = \bigl(x^{\mathrm{ord}(x)}\bigr)^k = 1^k = 1$.

### Exponent reduction

This is the main take-away. Divide the exponent $i$ by the group order: $i = a\cdot|G| + b$, so $b = i \bmod |G|$. Then

$$
x^i = \bigl(x^{|G|}\bigr)^a \cdot x^b = x^b , \qquad\text{i.e.}\qquad x^i = x^{\,i \bmod |G|} .
$$

*In the exponents, we count modulo $|G|$.* One does not even need $\mathrm{ord}(x)$, only the size of the group.

**Examples.**

- In $\mathbb Z_{15}^\times$: $7^{100} = 7^{100 \bmod 8} = 7^4 = 1$.
- In $\mathbb Z_7^\times$: $2^{100} = 2^{100 \bmod 6} = 2^4 = 16 = 2$. A check with the order of $2$, which is $3$: $100 \bmod 3 = 1$, so $2^{100} = 2^1 = 2$. Same answer.

In RSA the same step turns $m^{ed}$ into $m$ once $ed \equiv 1 \pmod{|G|}$; see [RSA](/topics/09-rsa).

::: pitfall

Only the **exponent** is reduced modulo $|G|$. The base $x$ lives in the group and is reduced modulo $n$, not modulo $|G|$. Mixing up the two moduli is a classic mistake.

:::

::: lecture Lecture 8, 00:39:30

<span class="lec" tabindex="0" data-t="Lecture 8, 00:39:30">"Basically, the proof entails that ... in the exponents we can count modulo the order of [the group]."</span> The teacher says this is the property used <span class="lec" tabindex="0" data-t="Lecture 8, 00:42:10">"when doing some of the group computations in the context of cryptography"</span>. Another remark: <span class="lec" tabindex="0" data-t="Lecture 8, 00:38:56">even if the order of $x$ is unknown, knowing the size of the group already tells you that $|G|$ iterations bring you back to the neutral element.</span>

:::

## Cyclic groups and generators
<span class="exam-tag idea">Know the idea</span>

The groups primer does not define this. The definition comes with the discrete-log slides (`09_dl`, "Cyclic groups") and Lecture 9, and is previewed here because it builds directly on element orders.

**The idea.** Sometimes one element $b$ is so "long" that its powers visit every element of the group. Then $b$ alone generates the whole group, like a single step size that walks around a whole circular track.

::: definition Cyclic group, generator

A group $G$ is **cyclic** if some $b \in G$ has $G = \{ b^n \mid n \in \mathbb N \}$. Such a $b$ is a **generator**.

For a finite $G$ this means $\mathrm{ord}(b) = |G|$: the powers $b^1, \dots, b^{|G|}$ are pairwise different and exhaust $G$.

:::

**Examples.**

- $\mathbb Z_9^\times$ is cyclic: $\mathrm{ord}(2) = 6 = |\mathbb Z_9^\times|$, and the powers of $2$ are $2, 4, 8, 7, 5, 1$.
- $\mathbb Z_{15}^\times$ is not cyclic: by the table above, no element has order $8$ (the maximum is $4$). This fits the `09_dl` remark that $\mathbb Z_N^\times$ is not cyclic for most non-prime $N$.

### Facts about generators

- **Fact 1 (`09_dl`):** for every prime $p$, $\mathbb Z_p^\times$ is cyclic. The teacher's example is $\mathbb Z_7^\times$: $3$ generates it ($3, 2, 6, 4, 5, 1$), while $2$ generates only a $3$-element subgroup (<span class="lec" tabindex="0" data-t="Lecture 9, 01:16:11">the example</span>, <span class="lec" tabindex="0" data-t="Lecture 9, 01:20:31">the subgroup</span>). Not every element is a generator.
- **Fact 2 (`09_dl`):** a cyclic group of order $m$ has exactly $\varphi(m)$ generators, so <span class="lec" tabindex="0" data-t="Lecture 9, 01:24:06">a random element is a generator with probability $\varphi(m)/m$</span>. Worksheet 8, assignment 1 shows the generators are the powers $b^k$ with $\gcd(k, m) = 1$.
- **Fact 3 (`09_dl`):** given the prime factorization of $m$, a generator can be found efficiently. Worksheet 8, assignment 2 gives the test: $g$ is a generator iff $g^{m/p} \ne 1$ for every prime divisor $p$ of $m$.

Check Fact 2 on $\mathbb Z_7^\times$: $m = 6$ and $\varphi(6) = 2$, so there are exactly two generators. From the order table above these are $3$ and $5$.

### Subgroups

The powers of any single element $x$ form a set with $\mathrm{ord}(x)$ elements: the loop the teacher iterates above. It is closed under the group operation, so it is a group inside $G$, a **subgroup**. Lagrange says its size divides $|G|$.

If $G$ is not cyclic (some elliptic-curve groups, most $\mathbb Z_N^\times$), cryptography uses the cyclic subgroup generated by a chosen base element (<span class="lec" tabindex="0" data-t="Lecture 9, 01:21:43">Lecture 9</span>). Homework 3 is a subgroup attack. These come back on the [discrete-log](/topics/10-discrete-log) and [elliptic-curve](/topics/11-elliptic-curves) pages.

Pick a group and a base below: the arrows follow the powers of $b$ around the wheel until they return to $1$, so you can read off $\mathrm{ord}(b)$, $\langle b\rangle$ and whether $b$ generates. Try $N = 15$ to see a group with no generator.

<PowerWheel />

## Inverses in ℤ<sub>N</sub><sup>×</sup>
<span class="exam-tag idea">Know the idea</span>

**The problem.** Brute force (try every product) finds an inverse for tiny numbers, but RSA works with numbers hundreds of digits long. We need an efficient method.

**The idea.** If $a$ is co-prime to $N$, then $1$ can be written as a combination of $a$ and $N$. Reducing that combination modulo $N$ leaves $a$ times something equal to $1$, and that something is the inverse.

::: definition Bézout's identity

For all integers $a, b$ there are integers $x, y$ with $a x + b y = \gcd(a, b)$.

The coefficients can be computed in polynomial time by the **extended Euclidean algorithm**, the usual gcd algorithm run with extra bookkeeping.

:::

For our purposes it suffices to know that the algorithm exists and is built into every number-theory library. <span class="lec" tabindex="0" data-t="Lecture 8, 00:45:29">The algorithm itself need not be known.</span>

**Application.** Let $a \in \mathbb Z_N^\times$, so $\gcd(a, N) = 1$. Bézout gives $x, y$ with
$$
a x + N y = 1 .
$$
Reduce mod $N$: the term $Ny$ vanishes, leaving $a x \equiv 1 \pmod N$. So $x \bmod N$ is $a^{-1}$.

The same argument shows that **every** element of $\mathbb Z_N^\times$ has an inverse, which finishes the claim that $\mathbb Z_N^\times$ is a group. (The product of two co-prime residues is co-prime again, so closure holds too. The slides do not spell this out.)

**Small example.** The inverse of $3$ in $\mathbb Z_7^\times$. Here $7 = 2 \cdot 3 + 1$, so $1 = 7 - 2 \cdot 3$. Reduce mod $7$: $3 \cdot (-2) \equiv 1$, so $3^{-1} \equiv -2 \equiv 5$. Check: $3 \cdot 5 = 15 = 2 \cdot 7 + 1$.

**Worked example.** The inverse of $5$ in $\mathbb Z_{13}^\times$. Euclid: $13 = 2\cdot 5 + 3$, $5 = 1 \cdot 3 + 2$, $3 = 1 \cdot 2 + 1$. Back-substituting:
$$
1 = 3 - 2 = 3 - (5 - 3) = 2\cdot 3 - 5 = 2(13 - 2\cdot 5) - 5 = 2 \cdot 13 - 5 \cdot 5 .
$$
So $5 \cdot (-5) \equiv 1$ and $5^{-1} \equiv -5 \equiv 8 \pmod{13}$. Check: $5 \cdot 8 = 40 = 3 \cdot 13 + 1$.

Another route, using the previous section: $7^{-1} = 7^{3} = 13$ in $\mathbb Z_{15}^\times$, since $7^4 = 1$.

### Euler's totient

::: definition Euler's totient

$\varphi(N) = |\mathbb Z_N^\times|$ is the number of integers in $\{1, \dots, N\}$ co-prime to $N$.

- For a prime $p$: $\varphi(p) = p - 1$ (as for $13$ above).
- For distinct primes $p, q$: $\varphi(pq) = (p-1)(q-1)$.

:::

By the corollary, $x^{\varphi(N)} = 1$ for $x \in \mathbb Z_N^\times$, so exponents are reduced mod $\varphi(N)$. An RSA decryption exponent is $d = e^{-1} \bmod \varphi(N)$, which needs $\gcd(e, \varphi(N)) = 1$. These are the next page's job.

::: lecture Lecture 8, 00:42:33

The teacher promised this computation in the video, since the video only showed brute force. Bézout's identity is introduced as a number-theory fact, and <span class="lec" tabindex="0" data-t="Lecture 8, 00:44:23">the coefficients are even bounded by the size of the inputs</span>. The invertibility argument is: $a$ is in $\mathbb Z_N^\times$, hence co-prime to $N$, so $\gcd = 1$, then <span class="lec" tabindex="0" data-t="Lecture 8, 00:46:10">reduce the Bézout equation mod $N$</span>.

:::

## Proofs as practice: unique neutral element, unique inverse
<span class="exam-tag skip">Don't memorize</span>

**The problem.** The definition says "there exists a neutral element". Could a group have two? Arguments like this show how to reason from the axioms alone. They are examples of method, not facts to learn.

- **The neutral element is unique** (<span class="lec" tabindex="0" data-t="Lecture 8, 00:04:34">Lecture 8</span>). Let $a, b$ both be neutral. Neutrality of $a$ applied to $x = b$ gives $a b = b$. Neutrality of $b$ applied to $x = a$ gives $ab = a$. So $a = b$. The teacher calls this <span class="lec" tabindex="0" data-t="Lecture 8, 00:08:36">"mostly just a substitution for universal quantifiers"</span>.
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
