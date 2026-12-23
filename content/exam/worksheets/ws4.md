---
title: "Worksheet 4: counter mode"
description: Worksheet IV problems with collapsible solutions, including the CTR security proof.
---

# Worksheet 4: counter mode

Assignment 1 computes in $GF(2^8)$, the field behind AES MixColumns (topic: [block ciphers](/topics/03-block-ciphers)). Assignment 2 is the security proof of randomized counter mode (topics: [modes of operation](/topics/04-modes-of-operation) and [reductions](/exam/reductions)). The teacher recommended reading this proof (nonce video, 00:17:22).

## Assignment 1: multiplication in $GF(2^8)$

The AES field $GF(2^8)$ uses the irreducible polynomial $m(x) = x^8 + x^4 + x^3 + x + 1$ (hex value `0x11B`) for byte-level multiplication. Compute the product of the bytes `0x57` and `0x13`. Give the answer as a byte in hexadecimal.

<details>
<summary>Hint</summary>

Treat each byte as a polynomial over $\mathbb Z_2$ (bit $i$ is the coefficient of $x^i$), multiply the polynomials with coefficients added mod 2, then take the remainder modulo $m(x)$.

</details>

<details>
<summary>Solution</summary>

**Bytes as polynomials.** The coefficient of $x^i$ is the $i$-th bit (counted from the right):

$$
\begin{aligned}
\texttt{0x57} &= 0101\,0111_2 = x^6 + x^4 + x^2 + x + 1 = a(x), \\
\texttt{0x13} &= 0001\,0011_2 = x^4 + x + 1 = b(x).
\end{aligned}
$$

**Step 1: multiply as polynomials over $\mathbb Z_2$.** Since $b(x) = x^4 + x + 1$, the product is $a(x)x^4 + a(x)x + a(x)$:

$$
\begin{aligned}
a(x)x^4 &= x^{10} + x^8 + x^6 + x^5 + x^4,\\
a(x)x &= x^7 + x^5 + x^3 + x^2 + x,\\
a(x) &= x^6 + x^4 + x^2 + x + 1.
\end{aligned}
$$

Add them with $1 + 1 = 0$. The terms $x^6$, $x^5$, $x^4$, $x^2$ and $x$ each appear twice and cancel, leaving

$$
P(x) = a(x)\,b(x) = x^{10} + x^8 + x^7 + x^3 + 1 .
$$

**Step 2: reduce modulo $m(x)$.** $P$ has degree 10, so it is too long for a byte. Long division by $m(x) = x^8 + x^4 + x^3 + x + 1$ (subtracting is XOR):

1. The leading term $x^{10}$ is $x^2 \cdot x^8$. Subtract $x^2 m(x) = x^{10} + x^6 + x^5 + x^3 + x^2$:
   $$
   P - x^2 m = x^8 + x^7 + x^6 + x^5 + x^2 + 1 ,
   $$
   because $x^{10}$ and $x^3$ cancel and the other three terms of $x^2m$ ($x^6$, $x^5$, $x^2$) are new.
2. The leading term is now $x^8 = 1 \cdot x^8$. Subtract $m(x) = x^8 + x^4 + x^3 + x + 1$:
   $$
   \begin{aligned}
   x^8 + x^7 + x^6 + x^5 + x^2 + 1 - m \\
   = x^7 + x^6 + x^5 + x^4 + x^3 + x^2 + x ,
   \end{aligned}
   $$
   because $x^8$ and $1$ cancel.

The quotient is $x^2 + 1$ and the remainder, of degree $7 < 8$, is $r(x) = x^7 + x^6 + x^5 + x^4 + x^3 + x^2 + x$.

**Result.** The coefficients of $x^7, \dots, x^0$ are $1111\,1110_2$, so

$$
\texttt{0x57} \cdot \texttt{0x13} = \texttt{0xFE}.
$$

The official solution shows the long division only as a handwritten picture; the two subtraction steps above are the content of that picture.

</details>

## Assignment 2: security of counter mode

Read and try to understand the proofs of semantic security and of CPA security of randomized counter mode. This section follows the official text. A *block cipher* $\mathcal E = (E, D)$ is over $(\mathcal K, \mathcal X)$ and $\mathcal E_{\mathrm{CTR}}$ is counter mode built on it. A message has at most $n$ blocks, $\mathcal M = \mathcal X^{\le n}$.

<details>
<summary>Solution</summary>

This is a proof to read, not a problem with an answer. The page below gives it in full, with every probability step written out.

### Outline of the reduction

*Goal.* Show that if $\mathcal E$ is a secure block cipher (no efficient PRP adversary has advantage above $\varepsilon$), then counter mode is secure. The proof is by reduction, in contrapositive form.

1. **Assume** an adversary $B$ that breaks counter mode with advantage $\delta$ (semantic security first, then CPA).
2. **Build** a PRP adversary $A$ that uses $B$ as a black box. $A$ asks its challenger for $E(k, \cdot)$ at the counter values, uses the answers as a keystream, encrypts $B$'s message $m_b$ with it, and returns the ciphertext to $B$. If $B$ guesses $b$ correctly, $A$ says $\mathsf{fake}$, otherwise $\mathsf{rand}$.
3. **Case $\mathsf{fake}$:** $B$ plays the real counter-mode game, so it wins with probability $\tfrac12 + \delta$.
4. **Case $\mathsf{rand}$:** the keystream comes from a random permutation. Compare with a *cheating game* where the keystream blocks are independent uniform. That is the one-time pad, where $B$ wins with probability exactly $\tfrac12$.
5. **The two games differ only on collisions** (a repeated keystream block in the cheating game, which a permutation cannot produce). Bound the collision probability with a union bound, and convert it into a bound on $B$'s success in the real $\mathsf{rand}$ game.
6. **Combine:** $A$'s PRP advantage is at least $\tfrac\delta2 - (\text{collision terms})$. It is at most $\varepsilon$, so $\delta \le 2\varepsilon + (\text{collision terms})$.

### Theorem 1: semantic security of deterministic CTR

**Theorem 1.** Let $\mathcal E$ be an $\varepsilon$-secure block cipher over $(\mathcal K, \mathcal X)$ for some negligible $\varepsilon$. Then for any fixed $IV$, $\mathcal E_{\mathrm{CTR}}$ is $\delta$-semantically secure for

$$
\delta = 2\varepsilon + \frac{n^2}{2|\mathcal X|},
$$

where $n$ is the maximal number of blocks per message ($\mathcal M = \mathcal X^{\le n}$).

For brevity the proof takes $IV = 0$ (the all-zero vector). It adapts to any fixed $IV$.

**Setup.** Let $B$ be any semantic security adversary with advantage $\delta$ against $\mathcal E_{\mathrm{CTR}}$. The construction below gives a PRP adversary $A$ with advantage at least $\frac\delta2 - \frac{n^2}{4|\mathcal X|}$ against $\mathcal E$. If every PRP adversary has advantage at most $\varepsilon$, then $\frac\delta2 - \frac{n^2}{4|\mathcal X|} \le \varepsilon$, i.e. $\delta \le 2\varepsilon + \frac{n^2}{2|\mathcal X|}$, which is the theorem.

#### Constructing $A$ from $B$

1. $A$ samples a bit $b \in \{0,1\}$ uniformly. This is the secret bit of the semantic security game that $A$ simulates for $B$. (The official text also lets $A$ sample a key $k \in \mathcal K$ at this point. The key is never used afterwards: the real key belongs to $A$'s own PRP challenger.)
2. $A$ asks $B$ for its two equal-length messages
   $$
   m_0 = z_{0,1} \,\|\, z_{0,2} \,\|\, \cdots \,\|\, z_{0,n}, \qquad m_1 = z_{1,1} \,\|\, z_{1,2} \,\|\, \cdots \,\|\, z_{1,n},
   $$
   where the $z_{i,j}$ are message blocks.
3. $A$ announces $n$ rounds for its PRP game and sets $x_i = [i-1]_{\mathcal X}$, the block holding the binary representation of $i - 1$. These are exactly the counter values of CTR with $IV = [0]_{\mathcal X}$.
4. In round $i \in \{1, \dots, n\}$, $A$ sends $x_i$ to its challenger and receives $y_i$.
5. $A$ computes the ciphertext $c = (z_{b,1} \oplus y_1) \,\|\, (z_{b,2} \oplus y_2) \,\|\, \cdots \,\|\, (z_{b,n} \oplus y_n)$ and gives it to $B$.
6. $A$ observes $B$'s output. If it equals $b$ (so $B$ wins the simulated game), $A$ outputs $\mathsf{fake}$, otherwise $\mathsf{rand}$.


#### A's advantage

Recall the PRP game: the challenger samples $m \in \{\mathsf{rand}, \mathsf{fake}\}$. If $m = \mathsf{rand}$ it picks a permutation $f \in \Pi(\mathcal X)$ uniformly. If $m = \mathsf{fake}$ it picks $k \in \mathcal K$ uniformly and sets $f = E(k, \cdot)$. In round $i$ it answers $y_i = f(x_i)$.

Notation: $B_w$ is the event that $B$ wins the simulated game (guesses $b$), $B_l$ that it loses. $M_f$ is the event $m = \mathsf{fake}$, $M_r$ the event $m = \mathsf{rand}$. $A$ outputs $\mathsf{fake}$ exactly when $B_w$ occurs. So $A$ wins when ($M_f$ and $B_w$) or ($M_r$ and $B_l$). By the law of total probability, with $\Pr[M_f] = \Pr[M_r] = \tfrac12$:

$$
\begin{aligned}
\Pr[A \text{ wins}] &= \Pr[M_f]\Pr[B_w \mid M_f] + \Pr[M_r]\Pr[B_l \mid M_r] \\
&= \tfrac12 \Pr[B_w \mid M_f] + \tfrac12 \Pr[B_l \mid M_r].
\end{aligned} \tag{1}
$$

Each term is evaluated in turn.

#### Evaluating $\Pr[B_w \mid M_f]$

If $m = \mathsf{fake}$, then $y_1 \| \cdots \| y_n$ equals $E(k, [0]_{\mathcal X}) \| \cdots \| E(k, [n-1]_{\mathcal X})$, which is exactly the counter-mode keystream for key $k$ and $IV = [0]_{\mathcal X}$. So $c$ is a genuine $\mathcal E_{\mathrm{CTR}}$ encryption of $m_b$, with a uniform key and a uniform secret bit. From $B$'s point of view this is the real semantic security game against $\mathcal E_{\mathrm{CTR}}$, where its advantage is $\delta$ by assumption:

$$
\Pr[B_w \mid M_f] = \tfrac12 + \delta. \tag{2}
$$

#### Bounding $\Pr[B_l \mid M_r]$: the cheating game

This part is harder. Imagine that the PRP challenger *cheats*: if $m = \mathsf{rand}$ it does not sample a permutation. When it receives a block $x_i$ it simply samples $y_i$ uniformly from $\mathcal X$ and returns it. Call this the *cheating game* and write $\Pr_{\mathrm{ch}}$ for its probability measure. (Only the $\mathsf{rand}$ branch changes. The $\mathsf{fake}$ branch is untouched.)

In the cheating game with $m = \mathsf{rand}$, the keystream $y_1 \| \cdots \| y_n$ is uniform on $\mathcal X^n$ and independent of everything $B$ chose, so from $B$'s view this is the semantic security game against the one-time pad (OTP). OTP is perfectly secure, so any adversary, including $B$, has zero advantage:

$$
\Pr_{\mathrm{ch}}(B_w \mid M_r) = \tfrac12, \tag{3}
$$

$$
\Pr_{\mathrm{ch}}(B_l \mid M_r) = 1 - \Pr_{\mathrm{ch}}(B_w \mid M_r) = \tfrac12. \tag{4}
$$

**Cheating game versus real game.** The two measures differ: $\Pr_{\mathrm{ch}}(B_l \mid M_r) \ne \Pr(B_l \mid M_r)$. In the cheating game with $m = \mathsf{rand}$, the keystream can contain the same block twice ($y_i = y_j$ for some $i \ne j$ with positive probability). In the real game this cannot happen: $f$ is a permutation (injective) and the queries $x_i$ are pairwise distinct, being the increasing sequence $[0], [1], \dots, [n-1]$. Put differently, the cheating game replaces the random *permutation* by a random *function* $\mathcal X \to \mathcal X$, whose outputs are free to repeat. How much this changes the winning probabilities is the next step.

#### Bounding $\Pr[B_l \mid M_r]$ via collisions

Let $\mathrm{col}$ be the event that there are $1 \le i < j \le n$ with $y_i = y_j$, and $\overline{\mathrm{col}}$ the event that no such pair exists. (In the official PDF the overline on $\overline{\mathrm{col}}$ is the only difference between the two terms in (5) and (6), and the text extraction drops it. The formulas here are restored from the PDF.) By the law of total probability in the cheating game:

$$
\begin{aligned}
\Pr_{\mathrm{ch}}(B_w \mid M_r) &= \Pr_{\mathrm{ch}}(\mathrm{col} \mid M_r)\Pr_{\mathrm{ch}}(B_w \mid M_r \wedge \mathrm{col}) \\
&\quad + \Pr_{\mathrm{ch}}(\overline{\mathrm{col}} \mid M_r)\Pr_{\mathrm{ch}}(B_w \mid M_r \wedge \overline{\mathrm{col}}).
\end{aligned} \tag{5}
$$

All probabilities are non-negative, so dropping the first term gives a lower bound:

$$
\Pr_{\mathrm{ch}}(B_w \mid M_r) \ge \Pr_{\mathrm{ch}}(\overline{\mathrm{col}} \mid M_r)\Pr_{\mathrm{ch}}(B_w \mid M_r \wedge \overline{\mathrm{col}}). \tag{6}
$$

**The key observation.** If no collision occurs, the cheating game evolves exactly like the real game. The real game is the cheating game conditioned on "no collision when $m = \mathsf{rand}$". So $\Pr_{\mathrm{ch}}(\,\cdot \mid M_r \wedge \overline{\mathrm{col}}) = \Pr(\,\cdot \mid M_r)$ for every event. The official solution only sketches why (its footnote 2): a given keystream $y_1 \| \cdots \| y_n$ of pairwise distinct blocks has the same probability under both measures. In the real game it is $\frac{1}{|\mathcal X|(|\mathcal X|-1)\cdots(|\mathcal X|-n+1)}$, the probability that a random permutation takes $n$ given distinct values at $n$ distinct points. In the cheating game conditioned on "all distinct", the keystream is uniform on the tuples of distinct blocks, which gives the same value. $B$ sees only the ciphertext, and a difference between the games could only enter through the keystream. Plugging into (6):

$$
\Pr_{\mathrm{ch}}(B_w \mid M_r) \ge \Pr_{\mathrm{ch}}(\overline{\mathrm{col}} \mid M_r)\Pr(B_w \mid M_r).
$$

Divide by $\Pr_{\mathrm{ch}}(\overline{\mathrm{col}} \mid M_r)$ and use (3):

$$
\Pr(B_w \mid M_r) \le \frac{\Pr_{\mathrm{ch}}(B_w \mid M_r)}{\Pr_{\mathrm{ch}}(\overline{\mathrm{col}} \mid M_r)} = \frac{1}{2\Pr_{\mathrm{ch}}(\overline{\mathrm{col}} \mid M_r)}. \tag{7}
$$

Write $p = \Pr_{\mathrm{ch}}(\overline{\mathrm{col}} \mid M_r)$. Then

$$
\begin{aligned}
\Pr(B_l \mid M_r) &= 1 - \Pr(B_w \mid M_r) \ge 1 - \frac{1}{2p} = \frac{2p - 1}{2p} \\
&\ge \frac{2p - 1}{2} = p - \tfrac12 = \tfrac12 - \Pr_{\mathrm{ch}}(\mathrm{col} \mid M_r).
\end{aligned}
$$

The second inequality uses $p \le 1$, i.e. $2p \le 2$, and needs $2p - 1 \ge 0$ (dividing a non-negative number by something at most $2$ makes it no smaller). The last equality uses $p = 1 - \Pr_{\mathrm{ch}}(\mathrm{col} \mid M_r)$. The official solution notes this assumption on $p \ge \tfrac12$ and says it holds when $n \le \sqrt{|\mathcal X|}$, shown below. The conclusion also holds without it: if $p < \tfrac12$, the right-hand side $p - \tfrac12$ is negative and $\Pr(B_l \mid M_r) \ge 0$ is trivially larger. Either way

$$
\Pr(B_l \mid M_r) \ge \tfrac12 - \Pr_{\mathrm{ch}}(\mathrm{col} \mid M_r). \tag{8}
$$

It remains to bound the collision probability in the cheating game.

#### Probability of a collision

In the cheating game with $m = \mathsf{rand}$, the $y_i$ are independent and uniform on $\mathcal X$. For a fixed pair $i \ne j$, $y_i$ can be anything, and then $y_j$ must hit exactly that value:

$$
\Pr_{\mathrm{ch}}(y_i = y_j \mid M_r) = \frac{1}{|\mathcal X|}.
$$

The union bound (the probability of a union is at most the sum of the probabilities) over all $\binom n2$ pairs $i < j$ gives

$$
\Pr_{\mathrm{ch}}(\mathrm{col} \mid M_r) \le \sum_{1 \le i < j \le n} \frac{1}{|\mathcal X|} = \frac{1}{|\mathcal X|} \sum_{i=1}^{n-1} i = \frac{(n-1)n}{2|\mathcal X|} \le \frac{n^2}{2|\mathcal X|}. \tag{9}
$$

Now $p \ge \tfrac12$ holds as soon as $\frac{n^2}{2|\mathcal X|} \le \tfrac12$, i.e. $n \le \sqrt{|\mathcal X|}$. Beyond that the bound of the theorem is trivial anyway.

#### Completing the proof

Plug (9) into (8):

$$
\Pr(B_l \mid M_r) \ge \tfrac12 - \frac{n^2}{2|\mathcal X|}. \tag{10}
$$

Plug (10) and (2) into (1):

$$
\begin{aligned}
\Pr[A \text{ wins}] &\ge \tfrac12\Bigl(\tfrac12 + \delta\Bigr) + \tfrac12\Bigl(\tfrac12 - \frac{n^2}{2|\mathcal X|}\Bigr) \\
&= \tfrac12 + \frac\delta2 - \frac{n^2}{4|\mathcal X|}.
\end{aligned}
$$

(The official text writes the same sum as $\frac14 + \frac\delta2 + \frac14 - \frac{n^2}{4|\mathcal X|}$.) So $A$'s advantage is at least $\frac\delta2 - \frac{n^2}{4|\mathcal X|}$ as claimed. $A$ is efficient if $B$ is, so this is at most $\varepsilon$, and rearranging gives $\delta \le 2\varepsilon + \frac{n^2}{2|\mathcal X|}$. $\qquad\blacksquare$

### Theorem 2: CPA security of randomized CTR

**Theorem 2.** Let $\mathcal E$ be an $\varepsilon$-secure block cipher over $(\mathcal K, \mathcal X)$, with $n$ the maximal number of blocks per message. Then $\mathcal E^{P}_{\mathrm{CTR}}$ (randomized counter mode) is $\delta$-secure against all $q$-bounded adversaries (adversaries that play the CPA game for at most $q$ rounds), where

$$
\delta = 2\varepsilon + \frac{q^2 n}{|\mathcal X|} + \frac{q n^2}{|\mathcal X|}.
$$

The official text gives only a sketch focused on the differences from Theorem 1, and the page follows the same split. The steps that are the same as in Theorem 1 are cross-referenced and the new ones are written out.

**Setup.** For every CPA adversary $B$ with advantage $\delta$ there is a PRP adversary $A$ with advantage at least $\frac\delta2 - \frac{qn^2}{2|\mathcal X|} - \frac{nq^2}{2|\mathcal X|}$.

#### Constructing $A$ from $B$

$A$ plays the PRP game and simulates the CPA game internally for $B$. Index the CPA rounds by $r$ here, to avoid a clash with the key $k$ and the block length $\ell$. (The official text uses $k$ for the round index and $\ell$ for a second round index in the collision definition, clashing with the key and the block length. The notation below is renamed.)

1. $A$ samples $b \in \{0,1\}$ uniformly (and a key that, as before, is never used).
2. $A$ asks $B$ for the number of rounds $q$. In each round $1 \le r \le q$:
    1. $A$ asks $B$ for two messages $m_0^r = z_{0,1}^r \| \cdots \| z_{0,n}^r$ and $m_1^r = z_{1,1}^r \| \cdots \| z_{1,n}^r$.
    2. $A$ samples a fresh uniform $IV_r$. For $1 \le i \le n$ it sets $x_i^r = [IV_r \boxplus (i-1)]_{\mathcal X}$, the block holding $IV_r + i - 1 \bmod 2^{\ell}$, where $\ell$ is the block length.
    3. $A$ sends each $x_i^r$ to its own challenger and receives $y_i^r$.
    4. $A$ computes $c^r = (z_{b,1}^r \oplus y_1^r) \| \cdots \| (z_{b,n}^r \oplus y_n^r)$ and gives it to $B$. (The official text omits that in randomized CTR the ciphertext is $IV_r \| c^r$, so $B$ must also see $IV_r$. That is harmless for the proof: $IV_r$ is independent of $b$.)
3. At the end, $A$ outputs $\mathsf{fake}$ if $B$'s output equals $b$, otherwise $\mathsf{rand}$.

#### A's advantage

Equation (1) comes out exactly as before, with the same events $B_w$, $B_l$, $M_f$, $M_r$:

$$
\Pr[A \text{ wins}] = \tfrac12 \Pr[B_w \mid M_f] + \tfrac12 \Pr[B_l \mid M_r]. \tag{1}
$$

**Case $M_f$.** The challenger uses $E(k, \cdot)$ for one uniform key in all rounds. Then $A$ simulates the real CPA game against randomized CTR for $B$ (fresh uniform $IV_r$ in each round, same key and bit throughout), so

$$
\Pr[B_w \mid M_f] = \tfrac12 + \delta. \tag{2}
$$

**Case $M_r$: the cheating game again.** The cheating challenger answers every query with a fresh uniform block, ignoring earlier queries. For $B$ to have zero advantage it suffices that the ciphertexts $c^r$ be statistically independent of the messages $m_0^r, m_1^r$. If every masking block $y_i^r$ is uniform and independent, then each $c^r$ is uniform and independent of the messages, so $B$ wins with probability exactly $\tfrac12$:

$$
\Pr_{\mathrm{ch}}(B_w \mid M_r) = \tfrac12 .
$$

The official text points out that this is *not* the CPA game against OTP: the $IV$ values, and hence the keystreams, are fresh in every round.

**Two kinds of collisions.** In the real game the $y_i^r$ come from one random permutation $f$. The two games differ only if $A$ sends the *same block* to its challenger twice. The real challenger must then answer with the same value (a function), and the cheating one answers with independent values. Also, in the real game different inputs give different outputs, while in the cheating game outputs may coincide. Two types are distinguished:

- **Type 1** ($\mathrm{col}_1$): there are a round $r$ and indices $i \ne j$ in $1..n$ with $x_i^r \ne x_j^r$ but $y_i^r = y_j^r$. Two identical *outputs* inside one round. This is possible only in the cheating game, since $f$ is injective.
- **Type 2** ($\mathrm{col}_2$): there are two different rounds $r < s$ and indices $i, j \in 1..n$ with $x_i^r = x_j^s$. Two identical *inputs* in two rounds. In the real game this forces $y_i^r = y_j^s$ ($f$ is a function), but not in the cheating game.

(The official text writes the index ranges as $i \le j$. For a pair of different rounds every pair $(i, j)$ counts.) $\mathrm{col} = \mathrm{col}_1 \vee \mathrm{col}_2$. As in Theorem 1, once both kinds are excluded the two games are statistically indistinguishable, so $\Pr(\,\cdot \mid M_r \wedge \overline{\mathrm{col}}) = \Pr_{\mathrm{ch}}(\,\cdot \mid M_r \wedge \overline{\mathrm{col}})$ for every event. The same computation as in (5)–(8) gives

$$
\Pr(B_l \mid M_r) \ge \tfrac12 - \Pr_{\mathrm{ch}}(\mathrm{col} \mid M_r). \tag{11}
$$

By the union bound, $\Pr_{\mathrm{ch}}(\mathrm{col} \mid M_r) \le \Pr_{\mathrm{ch}}(\mathrm{col}_1 \mid M_r) + \Pr_{\mathrm{ch}}(\mathrm{col}_2 \mid M_r)$.

**Bounding $\mathrm{col}_1$.** For one round the argument of (9) applies unchanged to the $n$ outputs of that round: probability at most $\frac{n^2}{2|\mathcal X|}$. (Type 1 requires $x_i^r \ne x_j^r$, which holds for all $i \ne j$ as long as $n \le |\mathcal X|$, since the counters of one round are consecutive.) Over $q$ rounds, the union bound gives

$$
\Pr_{\mathrm{ch}}(\mathrm{col}_1 \mid M_r) \le \frac{q n^2}{2|\mathcal X|}. \tag{12}
$$

**Bounding $\mathrm{col}_2$.** Fix two rounds $r < s$. Some $x_i^r$ equals some $x_j^s$ exactly when the counter ranges $[IV_r, IV_r + n - 1]$ and $[IV_s, IV_s + n - 1]$ overlap (indices taken modulo $2^\ell$, so the ranges wrap around). They overlap if and only if

$$
IV_r - n + 1 \le IV_s \le IV_r + n - 1 .
$$

That is a window of $2n - 1$ values. Since $IV_s$ is uniform on $\{0, 1, \dots, |\mathcal X| - 1\}$ and independent of $IV_r$, the probability that it lands in the window is $\frac{2n-1}{|\mathcal X|} \le \frac{2n}{|\mathcal X|}$. There are $\binom q2 \le \frac{q^2}{2}$ pairs of rounds, so

$$
\Pr_{\mathrm{ch}}(\mathrm{col}_2 \mid M_r) \le \frac{q^2}{2} \cdot \frac{2n}{|\mathcal X|} = \frac{n q^2}{|\mathcal X|}. \tag{13}
$$

#### Finishing the proof

From (11), (12) and (13):

$$
\Pr(B_l \mid M_r) \ge \tfrac12 - \frac{qn^2}{2|\mathcal X|} - \frac{nq^2}{|\mathcal X|}.
$$

With (2) in (1):

$$
\begin{aligned}
\Pr[A \text{ wins}] &\ge \tfrac12\Bigl(\tfrac12 + \delta\Bigr) + \tfrac12\Bigl(\tfrac12 - \frac{qn^2}{2|\mathcal X|} - \frac{nq^2}{|\mathcal X|}\Bigr) \\
&= \tfrac12 + \frac\delta2 - \frac{qn^2}{4|\mathcal X|} - \frac{nq^2}{2|\mathcal X|}.
\end{aligned}
$$

So $A$'s advantage is at least $\frac\delta2 - \frac{qn^2}{4|\mathcal X|} - \frac{nq^2}{2|\mathcal X|}$, which is at least $\frac\delta2 - \frac{qn^2}{2|\mathcal X|} - \frac{nq^2}{2|\mathcal X|}$, the bound stated in the setup (the official text takes this last, slightly weaker, step). $A$'s advantage is at most $\varepsilon$, so

$$
\delta \le 2\varepsilon + \frac{qn^2}{|\mathcal X|} + \frac{nq^2}{|\mathcal X|} = 2\varepsilon + \frac{q^2 n}{|\mathcal X|} + \frac{q n^2}{|\mathcal X|}. \qquad\blacksquare
$$

**What to take away.** The reduction has the same shape in both theorems: $B$ is used as a black box inside $A$, the $\mathsf{fake}$ case is exact, and the $\mathsf{rand}$ case is bounded through a cheating game with a clean ideal behaviour. The loss is the collision probability of the idealized game, and the factor $2$ in front of $\varepsilon$ appears because $A$'s advantage is only $\delta/2$.

</details>
