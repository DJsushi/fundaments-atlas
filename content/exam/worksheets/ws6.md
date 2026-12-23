---
title: "Worksheet 6: MACs"
description: Worksheet VI problems with collapsible solutions.
---

# Worksheet 6: MACs

Worksheet VI covers MAC security reductions and the modular polynomial one-time MAC; theory on [MACs](/topics/06-macs). The reduction in Assignment 1 follows the method described on the [reductions cookbook](/exam/reductions) page.

Before the first assignment, recall the definition of a pseudorandom function (PRF) from the beginning of worksheet III: in the PRF attack game against $F$ the challenger flips a secret bit, answers the adversary's queries either with $F(k, \cdot)$ for a random key $k$ ("fake") or with a truly random function ("rand"), and the adversary must guess which. The PRF advantage is the winning probability minus $\tfrac12$.

## Assignment 1: a PRF is a secure MAC

Let $\mathcal K$ be a key space, $\mathcal M$ a message space, $\mathcal H$ a tag space and $F : \mathcal K \times \mathcal M \to \mathcal H$ a pseudorandom function. Define $\mathrm{MAC} = (S, V)$ by

- $S(k, m) = F(k, m)$,
- $V(k, m, t)$ returns true if $F(k, m) = t$ and false otherwise.

Prove: if $F$ is an $\varepsilon$-secure PRF, then $\mathrm{MAC}$ is $\delta$-secure for $\delta = 2\varepsilon + \frac{1}{|\mathcal H|}$. Use a security reduction.

<details>
<summary>Hint</summary>

Build a PRF adversary $\mathcal A$ from a forger $\mathcal B$. $\mathcal A$ answers the signing queries of $\mathcal B$ with its own challenger's answers, then asks its challenger for one more value, on the message $\mathcal B$ forges, and compares it with the forged tag.

</details>

<details>
<summary>Solution</summary>

**Reading the statement.** In the EF (existential forgery) game the adversary wins if it outputs a valid tag on a message it has not queried, and its advantage is its winning probability (there is no baseline of $\tfrac12$). The proof is by contradiction. Assume an efficient forger $\mathcal B$ wins the EF game against $\mathrm{MAC}$ with probability greater than $\delta$. Write $\delta'$ for its actual success probability, so $\delta' > \delta = 2\varepsilon + \frac{1}{|\mathcal H|}$. From $\mathcal B$ we construct an efficient PRF adversary $\mathcal A$ with advantage greater than $\varepsilon$, which contradicts the $\varepsilon$-security of $F$. (The official text says "advantage $\varepsilon = \dots$" and leaves the value blank; the value computed at the end is $\frac{\delta'}{2} - \frac{1}{2|\mathcal H|}$, and it exceeds $\varepsilon$.)

**The adversary $\mathcal A$.** $\mathcal A$ simulates the EF game for $\mathcal B$, using its own PRF challenger.

1. $\mathcal A$ asks $\mathcal B$ for the number of rounds $N$ and announces $N + 1$ rounds to its own challenger.
2. In each round $i \le N$, $\mathcal A$ gets a message $m_i$ from $\mathcal B$ and forwards it to its challenger. The answer $y_i \in \mathcal H$ is passed to $\mathcal B$ as the tag of $m_i$.
3. $\mathcal B$ outputs a forgery $(m, t)$ with $m \notin \{m_1, \dots, m_N\}$. $\mathcal A$ forwards $m$ as query number $N+1$ and receives $y$.
4. If $y = t$, $\mathcal A$ guesses "fake". Otherwise it guesses "rand".

**Case: the challenger's bit is "fake"** (probability $\tfrac12$). Then every answer is $y_i = F(k, m_i) = S(k, m_i)$ for the challenger's key $k$, so $\mathcal A$ simulates the EF game perfectly. With probability $\delta'$ the forgery $(m, t)$ is valid, meaning $t = F(k, m) = y$, and $\mathcal A$ correctly guesses "fake". Otherwise $\mathcal A$ loses. So

$$
\Pr[\mathcal A \text{ wins} \mid \text{fake}] = 1 \cdot \delta' + 0 \cdot (1 - \delta') = \delta'. \tag{1}
$$

(The official text writes $>\delta$ because it only assumes $\mathcal B$ wins with probability above $\delta$.)

**Case: the challenger's bit is "rand"** (probability $\tfrac12$). Then the answers come from a random function. If a message repeats, the answer repeats, but the forged pair is new. (Slide 06's EF game asks only for a new pair; this solution, like slide 11, assumes a new message.) If $m$ was queried before, $y$ is that earlier answer, which differs from $t$, so $\mathcal A$ is right. If $m$ is new, $y$ is a fresh uniform value in $\mathcal H$, independent of everything $\mathcal B$ has seen, including $t$. Hence $\Pr[y = t] = \frac{1}{|\mathcal H|}$. $\mathcal A$ loses exactly when $y = t$, so

$$
\Pr[\mathcal A \text{ wins} \mid \text{rand}] = \Pr[y \ne t] = 1 - \frac{1}{|\mathcal H|}. \tag{2}
$$

(Slip in the official text: this second case is also headed "if the challenger's secret bit is fake"; it is clearly the "rand" case. Its "otherwise" branch also says "if $y = t$" where it means $y \ne t$, and the formula (2) is written with the "fake" events instead of the "rand" ones. The intended content is as above.)

**Putting it together.**

$$
\Pr[\mathcal A \text{ wins}] = \tfrac12 \cdot (1) + \tfrac12 \cdot (2) = \frac{\delta'}{2} + \frac12 \Bigl(1 - \frac{1}{|\mathcal H|}\Bigr) = \frac12 + \frac{\delta'}{2} - \frac{1}{2|\mathcal H|}.
$$

So the PRF advantage of $\mathcal A$ is

$$
\frac{\delta'}{2} - \frac{1}{2|\mathcal H|} > \frac{\delta}{2} - \frac{1}{2|\mathcal H|} = \varepsilon .
$$

The last equality is $\delta = 2\varepsilon + \frac{1}{|\mathcal H|}$. This contradicts the assumption that $F$ is $\varepsilon$-secure, so every efficient forger has success probability at most $\delta$. The cost of $\mathcal A$ is one extra query plus the work of $\mathcal B$, so it is efficient.

</details>

## Assignment 2: counting modulo a prime is essential

Recall the **modular polynomial one-time MAC**: blocks are numbers in $\mathbb Z_p$ for a large prime $p$, a key is $(a, b) \in \mathbb Z_p \times \mathbb Z_p$, and for $m = m_1 \| \cdots \| m_k$ the tag is

$$
\begin{aligned}
S_{ot}\bigl((a,b), m\bigr) &= P(a) + b \pmod p, \\
P(y) &= y^{k+1} + m_k y^k + \cdots + m_2 y^2 + m_1 y .
\end{aligned}
$$

Now let blocks and key components be elements of $\mathbb Z_N$ with $N = 2^{128}$, and compute the tag as $P(a) + b \pmod{2^{128}}$. Show that this is not a secure one-time MAC: find an efficient adversary that wins the one-time EF game with probability at least $\tfrac12$.

<details>
<summary>Hint</summary>

Modulo $2^{128}$, multiplication by $2^{127}$ moves the lowest bit to the top and discards everything else. So $2^{127} \cdot x$ depends only on whether $x$ is odd.

</details>

<details>
<summary>Solution</summary>

**Key fact.** For $x \in \mathbb Z_{2^{128}}$,

$$
2^{127} \cdot x \pmod{2^{128}} =
\begin{cases}
2^{127} & x \text{ odd (lowest bit } 1),\\
0 & \text{otherwise.}
\end{cases}
$$

Multiplying by $2$ is a left shift by one bit, so multiplying by $2^{127}$ shifts by $127$ bits: only the lowest bit of $x$ survives, now in the top position.

**The adversary $\mathcal A$.**

1. Query the single-block message $m = 0$. The tag is $t = S_{ot}((a,b), 0) = a^2 + b \pmod{2^{128}}$. ($\mathcal A$ does not know $a$ or $b$, and does not need them.)
2. Output the forgery $(2^{127}, t)$: the single-block message $2^{127}$ (different from $0$, so a new message) with the same tag $t$.

**Why it works.** The correct tag of the message $2^{127}$ is

$$
S_{ot}\bigl((a,b), 2^{127}\bigr) = a^2 + 2^{127} \cdot a + b \pmod{2^{128}}.
$$

If $a$ is even, then $2^{127} \cdot a \equiv 0$ by the key fact, and this equals $a^2 + b = t$, so the forgery is accepted. The key component $a$ is uniform, so it is even with probability $\tfrac12$. The adversary therefore wins with probability at least $\tfrac12$, which is not negligible.

Over a prime field, such a collapse cannot happen: $2^{127} \cdot a = 0$ would force $a = 0$ (a field has no zero divisors), and the tags of two different messages would agree only for a negligible fraction of keys. With $p$ replaced by $2^{128}$ the ring has zero divisors (every even number is one), and the construction breaks. The official solution does not say this last point explicitly.

</details>

## Assignment 3: broken randomness in Carter-Wegman

Let $\mathrm{MAC} = (S, V)$ be a Carter-Wegman style MAC built from a secure block cipher $(E, D)$ and the modular polynomial one-time MAC $\mathrm{MAC}_{ot} = (S_{ot}, V_{ot})$ above, now with arithmetic modulo a large prime $p$. For simplicity keys and blocks are elements of $\mathbb Z_p$, and the block cipher has both key space and block space $\mathbb Z_p$.

To sign $m$ with key $(k_1, (a, b))$, $S$ samples a random $r \in \mathbb Z_p$ and outputs the tag

$$
\bigl(r,\; E(k_1, r) + S_{ot}((a,b), m) \bmod p\bigr).
$$

To verify a tag $(r, t)$ for $m$, $V$ returns $V_{ot}\bigl((a,b), m, (t - E(k_1, r) \bmod p)\bigr)$.

Suppose the randomness generator is broken and always returns the same number $r_0$. Give an efficient adversary with advantage $1$ in the EF attack game against this faulty MAC.

<details>
<summary>Hint</summary>

With $r$ fixed, $E(k_1, r_0)$ is the same constant in every tag. Query two single-block messages and subtract the tags.

</details>

<details>
<summary>Solution</summary>

Write $e = E(k_1, r_0)$, a constant unknown to the adversary. Every tag is $(r_0, e + P(a) + b)$, so the block cipher part is a fixed additive offset.

**The adversary $\mathcal A$.**

1. Round 1: submit the single block $0$. Then $P(y) = y^2$, and the tag is $(r_0, t_0)$ with
   $$
   t_0 = e + a^2 + b \pmod p.
   $$
2. Round 2: submit the single block $1$. Then $P(y) = y^2 + y$, and the tag is $(r_0, t_1)$ with
   $$
   t_1 = e + a^2 + a + b \pmod p.
   $$
   (The official text calls the first tag $t_1$ as well; the intended names are $t_0$ for round 1 and $t_1$ for round 2, as used here.)
3. Compute $t_1 - t_0 \pmod p = a$. The constant $e + a^2 + b$ cancels, so the adversary learns the key component $a$.
4. Forge on the new single-block message $m = 2$, for which $P(y) = y^2 + 2y$: output $(2, (r_0, t))$ with $t = t_1 + a$.

**Why the forgery is accepted with probability $1$.** The verifier computes

$$
t - E(k_1, r_0) = t_1 + a - e = a^2 + 2a + b \pmod p,
$$

which is exactly $S_{ot}((a,b), 2)$, the correct one-time tag of the message $2$ under $(a,b)$. By the correctness of the one-time MAC, $V_{ot}$ accepts it. Since $2$ was not queried, this is a valid existential forgery, and the success probability is $1$.

The lesson: the one-time MAC is secure only for one use of the key $(a, b)$. The random $r$ is what hides the one-time tag behind a fresh pseudorandom pad $E(k_1, r)$ each time. With a repeated $r$ the pad is the same, it cancels out in a difference of two tags, and the key component $a$ leaks.

</details>
