---
title: "Worksheet 5: hash functions"
description: Worksheet V problems with collapsible solutions.
---

# Worksheet 5: hash functions

Worksheet V covers compression functions built from block ciphers (Davies-Meyer style) and the sponge construction; theory on [hash functions](/topics/05-hash-functions).

## Assignment 1: collisions for $f_1$ and $f_2$

Let $\mathcal E = (E, D)$ be a block cipher over $(\mathcal K, \mathcal X)$ (the first argument of $E$ is the key, the second the plaintext block; similarly for $D$). Keys and blocks have the same length. Define compression functions

- $f_1(a, b) = E(b, a) \oplus b$,
- $f_2(a, b) = E(a, a \oplus b) \oplus a$.

Show how to find a collision for $f_1$ and for $f_2$ efficiently (in constant time). A collision is a pair of different input pairs $(a,b) \ne (a',b')$ with $f_i(a,b) = f_i(a',b')$.

<details>
<summary>Hint</summary>

You may choose most of the input freely. Fix one input $(a,b)$ and part of the second one, then use $D$ to compute the missing part so that the value inside $E$ comes out as you want. The identity to use: $E(k, D(k, y)) = y$.

</details>

<details>
<summary>Solution</summary>

The attacker knows the cipher, so it can compute both $E$ and $D$ for any key. The idea for both functions: pick the first input freely, compute its output $c$, then solve the equation $f_i(a', b') = c$ for the remaining unknown part of the second input by running $D$.

**$f_1$.** Pick arbitrary $a, b, b'$ with $b \ne b'$. Compute $c = f_1(a, b)$ and

$$
a' = D(b',\, c \oplus b').
$$

Then $E(b', a') = c \oplus b'$, because $E(b', D(b', y)) = y$. Therefore

$$
f_1(a', b') = E(b', a') \oplus b' = (c \oplus b') \oplus b' = c = f_1(a, b).
$$

The pairs differ because $b \ne b'$. Here $b'$ is used as the key of $E$, so $D$ can undo the encryption for that key.
**$f_2$.** Pick arbitrary $a, b$ and $a'$ with $a \ne a'$. (The official text writes "such that $a \ne a'$" while listing only $a, b, b'$; the intended choice is $a, b, a'$, since $b'$ is computed.) Compute $c = f_2(a, b)$ and

$$
b' = a' \oplus D(a',\, c \oplus a').
$$

Then $a' \oplus b' = D(a', c \oplus a')$, so

$$
\begin{aligned}
f_2(a', b') &= E\bigl(a',\, a' \oplus b'\bigr) \oplus a' = E\bigl(a',\, D(a', c \oplus a')\bigr) \oplus a' \\
&= (c \oplus a') \oplus a' = c = f_2(a, b).
\end{aligned}
$$

The pairs differ because $a \ne a'$. The official solution compresses this into one chain of equalities: the step $E(a', a' \oplus a' \oplus D(\dots)) = E(a', D(\dots))$ uses $a' \oplus a' = 0$ and is easy to miss.

Both attacks need a constant number of cipher calls and no search. The common reason: the XOR term in each function ($b$ resp. $a$) is known to the attacker, so the output of $E$ can be prescribed, and $D$ (known and efficient) then yields an input of $E$ that produces it.

</details>

## Assignment 2: Davies-Meyer and the complementation property

Security theorems of the form "a secure block cipher in the Davies-Meyer construction gives a collision-resistant compression function" exist only for block ciphers satisfying the strong "ideal cipher" assumption (Section 4.7 of Boneh and Shoup; not needed here). The point of this assignment is that Davies-Meyer can fail even for a block cipher that is secure in practice.

A block cipher $\mathcal E = (E, D)$ has the **complementation property** if for every key $k$ and block $x$

$$
E(\overline{k}, \overline{x}) = \overline{E(k, x)},
$$

where $\overline{a}$ is the bitwise complement of the bit vector $a$. DES and 3-DES have this property. DES is insecure mainly because of its short key. 3-DES with three independent keys is considered secure in practice, and complementation only halves the brute-force time (one bit of key length), which does not make the attack practical.

Show that for the Davies-Meyer function $f(a, b) = E(a, b) \oplus b$ with such a block cipher a collision can be found efficiently (in constant time).

<details>
<summary>Hint</summary>

Look for a collision of a fixed form: for every $(a, b)$ complement both inputs. Write $\overline{x} = x \oplus \vec 1$ with $\vec 1$ the all-ones vector.

</details>

<details>
<summary>Solution</summary>

The claim: for every $(a, b)$ it holds $f(\overline a, \overline b) = f(a, b)$. Since $\overline a \ne a$ always, the pairs $(a,b)$ and $(\overline a, \overline b)$ are different, so this is a collision for any starting pair. Finding it costs one complement operation.

Proof, using $\overline x = x \oplus \vec 1$ and $\vec 1 \oplus \vec 1 = \vec 0$:

$$
\begin{aligned}
f(\overline a, \overline b) &= E(\overline a, \overline b) \oplus \overline b && \text{definition of } f \\
&= \overline{E(a, b)} \oplus \overline b && \text{complementation property} \\
&= \bigl(E(a, b) \oplus \vec 1\bigr) \oplus \bigl(b \oplus \vec 1\bigr) && \overline x = x \oplus \vec 1 \\
&= E(a, b) \oplus b \oplus \vec 1 \oplus \vec 1 \\
&= E(a, b) \oplus b = f(a, b).
\end{aligned}
$$

In words: complementing the key and the block complements the output of $E$, and the final XOR with $b$ complements it back, so the two complements cancel. The official solution writes the same chain in one line and skips the regrouping of the XOR terms.

</details>

## Assignment 3: preimage and collision for a sponge hash

Let $h$ be a sponge hash function with rate $1584$ and capacity $16$ (so the state has $1600$ bits). The output length equals the rate. The initial state is all zeros and the round function is a publicly known permutation $\pi$ that can be inverted efficiently. The padding is $10^n1$, where $n$ is the smallest number of bits making the padded message length divisible by $1584$. Describe how to efficiently compute

- a preimage of a given hash value $y$ under $h$ (assume a preimage exists whose padded length is at most $1584$ bits, that is, one block);
- a collision for $h$.

<details>
<summary>Hint</summary>

Only $16$ bits of the state are hidden from the output. For the preimage, guess them and run $\pi$ backwards. For the collision, first collide on those $16$ hidden bits, then use one extra block to make the visible part equal as well.

</details>

<details>
<summary>Solution</summary>

**Setup.** For a message that fits into one block, the state after absorbing is $\pi(\mathrm{pad}(m) \,\|\, \vec 0)$, where $\mathrm{pad}(m)$ has $1584$ bits and $\vec 0$ is the $16$-bit capacity of the initial state (XORing a block into the zero state just copies it). The hash is the rate part of this state, so the state is $y \,\|\, c$ for the hash value $y$ and some unknown $16$-bit capacity part $c$.

**Preimage.**

1. Go through all $c \in \{0,1\}^{16}$. This is $2^{16}$ candidates, which is feasible.
2. For each $c$ compute $s = \pi^{-1}(y \,\|\, c)$. This is the state before the permutation, which for a one-block message must have the form $\mathrm{pad}(m) \,\|\, \vec 0$.
3. Check two things: the last $16$ bits of $s$ (its capacity part) are all zero, and the rate part of $s$ ends with a suffix $10^n1$ for some $n$.
4. If both checks pass, remove the suffix $10^n1$ from the rate part of $s$. What remains is a preimage $m$ of $y$.

Why this is correct: $s$ passing both checks is exactly the condition that $s = \mathrm{pad}(m) \,\|\, \vec 0$ for some $m$, and then $\pi(s) = y \,\|\, c$ means $h(m) = y$. The assumption that a one-block preimage exists guarantees that the right $c$ is among the candidates. The check on the capacity part is a $16$-bit condition, so on average about one wrong candidate passes it ($2^{16} \cdot 2^{-16}$), and then the padding check filters it further. The suffix is found from the end: the last bit is the closing $1$, and the zeros before it end at the opening $1$ of the padding, so the split is unique.

**Collision.** The attack has two phases.

*Phase 1: collide on the capacity.* Find different messages $m \ne m'$ (one block each) such that the capacity parts of $\pi(\mathrm{pad}(m) \,\|\, \vec 0)$ and $\pi(\mathrm{pad}(m') \,\|\, \vec 0)$ are equal. Only $16$ bits must collide, so a birthday attack needs about $2^8$ messages in expectation, and even the brute-force version, hashing $2^{16}+1$ messages and checking for two with the same capacity part (pigeonhole), is feasible. Now

$$
\pi(\mathrm{pad}(m) \,\|\, \vec 0) = r \,\|\, c, \qquad \pi(\mathrm{pad}(m') \,\|\, \vec 0) = r' \,\|\, c,
$$

with $r, r' \in \{0,1\}^{1584}$ and $c \in \{0,1\}^{16}$. Note $r = h(m)$ and $r' = h(m')$. If $r = r'$, then $m, m'$ already collide and the attack ends.

*Phase 2: equalize the rate part.* Otherwise append the visible output as a second block ("rate-equalizing block"):

$$
M = \mathrm{pad}(m) \,\|\, r, \qquad M' = \mathrm{pad}(m') \,\|\, r'.
$$

Both have length $3168 = 2 \cdot 1584$. This is already a multiple of the rate, but padding is always added, so a whole extra block appears (here $n = 1582$):

$$
\begin{aligned}
\mathrm{pad}(M) &= \mathrm{pad}(m) \,\|\, r \,\|\, 1\,0^{1582}\,1, \\
\mathrm{pad}(M') &= \mathrm{pad}(m') \,\|\, r' \,\|\, 1\,0^{1582}\,1.
\end{aligned}
$$

Let $S_i$, $S'_i$ be the states after absorbing block $i$ of $M$ and $M'$.

- After block 1: $S_1 = r \,\|\, c$ and $S'_1 = r' \,\|\, c$ (phase 1).
- Block 2 is $r$ for $M$ and $r'$ for $M'$, and XORing it into the rate part of the state cancels exactly that part:
  $$
  S_2 = \pi\bigl((r \oplus r) \,\|\, c\bigr) = \pi(\vec 0 \,\|\, c), \qquad S'_2 = \pi\bigl((r' \oplus r') \,\|\, c\bigr) = \pi(\vec 0 \,\|\, c).
  $$
  So after two blocks the states are identical; call the common value $S$.
- Block 3 is the same padding block for both messages and $S = S'$, so the state stays equal:
  $$
  S_3 = \pi\bigl(S[1..1584] \oplus 1\,0^{1582}\,1 \,\|\, S[1585..1600]\bigr) = S'_3.
  $$

Hence $h(M) = h(M')$. Finally $M \ne M'$, because their first blocks $\mathrm{pad}(m) \ne \mathrm{pad}(m')$ differ (padding is injective for equal lengths, and $m \ne m'$). So $(M, M')$ is a collision.

The takeaway: the security of a sponge against collisions is limited by the capacity, roughly $2^{c/2}$ work, and a capacity of $16$ bits is far too small. The rate part gives no protection, since a block that cancels it can always be absorbed.

</details>
