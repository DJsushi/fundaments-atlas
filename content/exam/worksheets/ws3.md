---
title: "Worksheet 3: block ciphers"
description: Worksheet III problems with collapsible solutions.
---

# Worksheet 3: block ciphers

Topic: PRFs, PRPs and attacks on weak block ciphers. Background is on the [block ciphers](/topics/03-block-ciphers) page; reductions in general are on [reductions](/exam/reductions).

**PRF attack game.** A *pseudorandom function* (PRF) from $\mathcal X$ to $\mathcal Y$ is a function $E : \mathcal K \times \mathcal X \to \mathcal Y$. It generalizes a PRP: it need not be injective, and the target set is arbitrary. The challenger samples $i \in \{\mathsf{rand}, \mathsf{fake}\}$ with probability $\tfrac12$ each.

- If $i = \mathsf{rand}$, it samples $f$ uniformly from the set $\mathcal Y^{\mathcal X}$ of all functions $\mathcal X \to \mathcal Y$.
- If $i = \mathsf{fake}$, it samples $k \in \mathcal K$ uniformly and sets $f = E(k, \cdot)$.

The adversary picks the number of rounds $N$. In round $j \le N$ it sends $x_j \in \mathcal X$ (possibly depending on all earlier answers) and receives $y_j = f(x_j)$. Finally it outputs $g \in \{\mathsf{rand}, \mathsf{fake}\}$ and wins if $g = i$. Its PRF advantage is $\Pr[\text{wins}] - \tfrac12$, and $E$ is a secure PRF if every efficient adversary has negligible advantage. PRFs cannot be used for encryption directly (not invertible), but a secure PRP can be built from a secure PRF (Feistel network, Boneh and Shoup section 4.5).

## Assignment 1: from PRG to PRF

Let $S = \{0,1\}^{128}$, $R = \{0,1\}^{2^{128} \cdot 128}$ and $G : S \to R$ a PRG. A keystream of $G$ is a concatenation of $2^{128}$ blocks of 128 bits. Define a PRF $E$ with $\mathcal X = \mathcal K = \mathcal Y = \{0,1\}^{128}$: to compute $E(k, x)$, compute $r = G(k)$, let $n$ be the number whose binary representation is $x$, and output the $n$-th block of $r$ counted from the left, i.e. the substring $r[128n \,..\, 128(n+1)-1]$.

Prove that for any $\varepsilon \ge 0$: if $G$ is an $\varepsilon$-secure PRG, then $E$ is an $\varepsilon$-secure PRF. Use proof by contraposition, with the security reduction technique.

<details>
<summary>Hint</summary>

Contraposition: assume a PRF adversary $B$ with advantage above $\varepsilon$ and build a PRG adversary $A$ that uses $B$ as a black box. $A$ receives one long string $r$ and must answer $B$'s queries from it.

</details>

<details>
<summary>Solution</summary>

**Contraposition.** Suppose $E$ is not an $\varepsilon$-secure PRF. Then there is an efficient adversary $B$ with

$$
\Pr[B \text{ wins the PRF attack game against } E] - \tfrac12 > \varepsilon .
$$

(The official solution writes "$\ge \varepsilon$". Strictly, "not $\varepsilon$-secure" means advantage greater than $\varepsilon$, and the end of the official argument also says "more than $\varepsilon$".) The next step builds an efficient $A$ against the PRG $G$ with advantage greater than $\varepsilon$. Then $G$ is not $\varepsilon$-secure either, which is the contrapositive of the claim.

**The reduction.** In the PRG attack game the challenger gives $A$ a string $r$, either $r = G(k)$ for a uniform seed $k \in \{0,1\}^{128}$ or $r$ uniform in $\{0,1\}^{2^{128}\cdot 128}$. $A$ proceeds as follows.

1. $A$ receives $r$ and reads it as $2^{128}$ blocks of length 128.
2. $A$ simulates a PRF game for $B$. Whenever $B$ sends $x_j \in \{0,1\}^{128}$ in some round $j$, $A$ reads $x_j$ as the binary number $n$, takes the $n$-th block of $r$ as $y_j$, and sends $y_j$ to $B$.
3. When $B$ outputs its guess $g$, $A$ outputs the same $g$ ($\mathsf{fake}$ means "pseudorandom", $\mathsf{rand}$ means "random").

$A$ is just a lookup table on top of $B$, so it is efficient if $B$ is. (The worksheet's own note: $E$ itself is not efficient, because $r$ is astronomically long. The proof is about security, not efficiency, and the tree construction in Boneh and Shoup section 4.6 fixes the efficiency.)

**Analysis.** Compare the simulated game with the real PRF game in the two cases.

- *The PRG challenger gave a truly random $r$.* Every block of $r$ is made of independent uniform coin tosses, so the blocks are independent and uniform. Hence the answers $y_j$ have exactly the distribution of a PRF game with $i = \mathsf{rand}$, where $f$ is a uniformly random function. Two queries with the same $x$ get the same block, as a function must. Different $x$ give independent uniform blocks, because they are different blocks of $r$. (A random *function*, not a permutation, is what makes this work: nothing forces the blocks to be distinct.)
- *The challenger gave $r = G(k)$.* Then $y_j$ is the $n$-th block of $G(k)$, which is exactly $E(k, x_j)$. This is the PRF game with $i = \mathsf{fake}$.

So the challenger's secret bit of the PRG game plays the role of $i$, and $B$'s view is exactly a PRF game. $B$ guesses correctly with the same probability as in the real PRF game, and $A$ repeats $B$'s guess. Therefore

$$
\begin{aligned}
\Pr[A \text{ wins the PRG game against } G] \\
= \Pr[B \text{ wins the PRF game against } E],
\end{aligned}
$$

and $A$'s advantage is also greater than $\varepsilon$. This contradicts the $\varepsilon$-security of $G$. $\qquad\blacksquare$

The official solution skips the remark that the equal advantages hold *exactly* (no loss), which is why the PRF inherits the same $\varepsilon$ and not a multiple of it.

</details>

## Assignment 2: breaking PRPs

Show that the following are not secure PRPs by constructing efficient adversaries with non-negligible advantage. In both, $\mathcal K = \mathcal X = \{0,1\}^{128}$.

1. $E(k, x) = x \boxplus_{128} k$ (addition modulo $2^{128}$).
2. $E(k, x)$ is computed as follows: $y = x \oplus k$, then $y' = \mathrm{ROTR}(y, 1)$ (rotate right by one bit), then $y'' = y' \oplus k$, and $E(k,x) = y''$. Can you build an adversary that needs only a single query and still has non-negligible advantage? Can you build an adversary that, using a single query, recovers (when $i = \mathsf{fake}$) enough information to predict $E(k, x)$ for an arbitrary $x$, akin to key recovery? How would you use such an adversary to get non-negligible advantage (not necessarily with a single query)?

General recipe for the whole worksheet: the adversary is correct with probability about $1$ when $i = \mathsf{fake}$, and is wrong with small or constant probability when $i = \mathsf{rand}$. Then $\Pr[A \text{ wins}] = \tfrac12 \Pr[\text{wins} \mid \mathsf{fake}] + \tfrac12 \Pr[\text{wins} \mid \mathsf{rand}]$.

### 2.1 Modular addition

<details>
<summary>Hint</summary>

Addition is linear in a way a random permutation is not: querying $0$ and $1$ reveals $k$ and $k+1$, so the two answers always differ by exactly $1$.

</details>

<details>
<summary>Solution</summary>

**Adversary $A$ (two queries).**

1. Query $x_1 = 0^{128}$ and receive $y_1$.
2. Query $x_2 = 0^{127}1$ (the integer $1$) and receive $y_2$.
3. Read the bit strings as integers. If $y_2 = y_1 + 1 \pmod{2^{128}}$, output $\mathsf{fake}$, otherwise output $\mathsf{rand}$.

**Case $i = \mathsf{fake}$.** $y_1 = 0^{128} \boxplus k = k$ and $y_2 = 0^{127}1 \boxplus k = k + 1$. The test $y_2 = y_1 + 1$ becomes $k + 1 = k + 1 \pmod{2^{128}}$, always true. So $\Pr[A \text{ wins} \mid \mathsf{fake}] = 1$.

**Case $i = \mathsf{rand}$.** $f$ is a uniformly random permutation. Then $y_1$ is uniform on $\{0,1\}^{128}$ and, because $f$ is injective, $y_2$ is uniform on $\{0,1\}^{128} \setminus \{y_1\}$. The value $y_1 + 1$ is one of these $2^{128} - 1$ candidates, so $A$ errs with probability $\frac{1}{2^{128}-1}$. Hence $\Pr[A \text{ wins} \mid \mathsf{rand}] = 1 - \frac{1}{2^{128}-1}$.

**Total.**

$$
\Pr[A \text{ wins}] = \tfrac12 \cdot 1 + \tfrac12 \Bigl(1 - \tfrac{1}{2^{128}-1}\Bigr) = 1 - \frac{1}{2^{129} - 2} \approx 1 .
$$

The advantage is $\Pr[A \text{ wins}] - \tfrac12 \approx \tfrac12$, which is non-negligible. $\qquad\blacksquare$

</details>

### 2.2 XOR, rotate, XOR

<details>
<summary>Hint</summary>

Look for a quantity that every step of $E$ preserves, such as the number of ones modulo 2 (the checksum). XOR with the same $k$ twice cancels in the checksum, and a rotation only permutes the bits.

</details>

<details>
<summary>Solution</summary>

The official solution gives two approaches, a one-query adversary using an invariant and a two-query adversary that recovers the key.

**(a) Single query: the checksum invariant.** Let $C(x) = \bigoplus_{j=1}^{128} x[j]$ be the XOR of all bits of $x$ (the parity of the number of ones). It is additive: $C(x \oplus y) = C(x) \oplus C(y)$, because $\oplus$ is commutative and associative, so the bits can be regrouped (the worksheet leaves this as a "convince yourself" task). A rotation only permutes the bits, so $C(\mathrm{ROTR}(y, 1)) = C(y)$. Now compute the checksum of the output:

$$
\begin{aligned}
C(E(k,x)) &= C\bigl(\mathrm{ROTR}(x \oplus k, 1) \oplus k\bigr) \\
&= C\bigl(\mathrm{ROTR}(x \oplus k, 1)\bigr) \oplus C(k) \\
&= C(x \oplus k) \oplus C(k) \\
&= \bigl(C(x) \oplus C(k)\bigr) \oplus C(k) = C(x).
\end{aligned}
$$

So $E$ preserves the checksum of every input, for every key. A random permutation does so only by luck.

Adversary $A$ (one query):

1. Choose an input with known checksum, $x = 0^{128}$, so $C(x) = 0$.
2. Query $x$ and receive $y$.
3. If $C(y) = 0$ output $\mathsf{fake}$, otherwise $\mathsf{rand}$.

If $i = \mathsf{fake}$, then $C(y) = C(x) = 0$ and $A$ always wins: $\Pr[A \text{ wins} \mid \mathsf{fake}] = 1$. If $i = \mathsf{rand}$, then $y = f(0^{128})$ is uniform on $\{0,1\}^{128}$, and exactly half of all 128-bit strings have checksum $0$, so $C(y)$ is $0$ or $1$ with probability $\tfrac12$ each and $\Pr[A \text{ wins} \mid \mathsf{rand}] = \tfrac12$. (The official text says "$y$ is a uniformly random permutation of $x$", a slip: what matters is that the image of a fixed input under a random permutation is uniform.) Then

$$
\Pr[A \text{ wins}] = \tfrac12 \cdot 1 + \tfrac12 \cdot \tfrac12 = \tfrac34,
$$

an advantage of $\tfrac14$, non-negligible.

**(b) Key recovery.** Another way to predict $E(k,\cdot)$ everywhere is to learn $k$.

*Step 1: one query gives the key up to complement.* Query $x = 0^{128}$. If $i = \mathsf{fake}$ the answer is $y = \mathrm{ROTR}(0^{128} \oplus k, 1) \oplus k = \mathrm{ROTR}(k, 1) \oplus k$, with $y$ known and $k$ unknown. Index bits from $0$. Rotating right by one moves bit $j-1$ to position $j$, so bitwise (indices mod $128$)

$$
y[j] = k[j] \oplus k[j-1], \qquad\text{i.e.}\qquad k[j] = y[j] \oplus k[j-1].
$$

The equations telescope: $k[1] = y[1] \oplus k[0]$, $k[2] = y[2] \oplus y[1] \oplus k[0]$, and so on up to $k[127] = y[127] \oplus y[126] \oplus \cdots \oplus y[1] \oplus k[0]$. So every bit of $k$ is determined by $k[0]$ and the known $y$. Setting $k[0] = 0$ gives a key $k_0$ and setting $k[0] = 1$ gives a key $k_1$. One of them is the challenger's key. Flipping $k[0]$ flips every other bit as well, so $k_1 = \overline{k_0}$ (bitwise complement).

*Step 2: the complement does not matter.* Exact key recovery is impossible for this PRP, because $E$ is invariant under key complementation: $E(\bar k, x) = E(k, x)$ for all $k$ and $x$. Write $\mathbf 1 = 1^{128}$, so $\bar k = k \oplus \mathbf 1$. Then

$$
\begin{aligned}
E(\bar k, x) &= \mathrm{ROTR}(x \oplus k \oplus \mathbf 1, 1) \oplus k \oplus \mathbf 1 \\
&= \mathrm{ROTR}(x \oplus k, 1) \oplus \mathbf 1 \oplus k \oplus \mathbf 1 \\
&= \mathrm{ROTR}(x \oplus k, 1) \oplus k = E(k, x).
\end{aligned}
$$

The second line uses that rotating $z \oplus \mathbf 1$ gives the same as rotating $z$ and then XORing $\mathbf 1$, since $\mathrm{ROTR}(\mathbf 1, 1) = \mathbf 1$. The last line cancels the two $\mathbf 1$ (using commutativity of $\oplus$). So $k_0$ and $k_1$ define the *same* permutation, and the adversary can safely use $k_0$ as if it were the real key.

*Step 3: the distinguisher (two queries).* The adversary chooses any nonzero $x_2$ (say $0^{127}1$), computes the predicted answer $\hat y = E(k_0, x_2)$ itself (it knows the algorithm $E$, only the key is secret), queries $x_2$, receives $y_2$, and outputs $\mathsf{fake}$ if $y_2 = \hat y$, otherwise $\mathsf{rand}$.

If $i = \mathsf{fake}$, the prediction is always correct, so $A$ always wins. If $i = \mathsf{rand}$, then $y_2$ is uniform on $\{0,1\}^{128} \setminus \{f(0^{128})\}$, so it equals $\hat y$ with probability at most $\frac{1}{2^{128}-1}$ and $A$ errs at most that often. As in item 1, $\Pr[A \text{ wins}] \ge 1 - \frac{1}{2^{129}-2}$ and the advantage is almost $\tfrac12$.

The official solution does not spell out that the key recovery in step 1 can be done only when $i = \mathsf{fake}$. When $i = \mathsf{rand}$ the computed "key" is meaningless, which is harmless because the test in step 3 then fails with overwhelming probability.

</details>

## Assignment 3: properties that rule out a secure PRP

Let $E$ be a PRP with $\mathcal K = \mathcal X = \{0,1\}^{128}$. For each property below, show that if $E$ has it, $E$ cannot be a secure PRP.

1. For all $k \in \mathcal K$ and $x \in \mathcal X$, the first bit of $E(k, x)$ equals the first bit of $x$.
2. There is a known pair $x^*, y^* \in \mathcal X$ such that $E(k, x^*) = y^*$ for all $k \in \mathcal K$.
3. For all $k \in \mathcal K$ and all $x, y \in \mathcal X$, $E(k, x) \oplus E(k, y) = E(k, x \oplus y)$.

<details>
<summary>Hint</summary>

In each case the property is a fixed, checkable fact about the output (a bit, a value, a relation). A random permutation satisfies it only by chance. Query once and check it.

</details>

<details>
<summary>Solution</summary>

All three adversaries have the same shape: output $\mathsf{fake}$ when the property is observed, $\mathsf{rand}$ otherwise. If $i = \mathsf{fake}$ the property holds by assumption, so $A$ wins with probability $1$. The work is the case $i = \mathsf{rand}$. Throughout, if $f$ is a uniformly random permutation, then $f(x)$ is uniform on $\mathcal X$ for every fixed $x$.

**1. First bit preserved.** $A$ queries any input $x$ and compares the first bit of $y$ with the first bit of $x$. If equal, it outputs $\mathsf{fake}$, otherwise $\mathsf{rand}$.

- $i = \mathsf{fake}$: the first bits always agree, so $A$ always wins.
- $i = \mathsf{rand}$: the first bit of $y = f(x)$ is uniform on $\{0,1\}$, so it agrees with $x$'s first bit with probability $\tfrac12$ and $A$ wins with probability $\tfrac12$.

$$
\begin{aligned}
\Pr[A \text{ wins}] &= \Pr[A \text{ wins} \mid \mathsf{fake}]\Pr[\mathsf{fake}] \\
&\quad + \Pr[A \text{ wins} \mid \mathsf{rand}]\Pr[\mathsf{rand}] \\
&= 1\cdot\tfrac12 + \tfrac12\cdot\tfrac12 = \tfrac34 .
\end{aligned}
$$

The advantage is $\tfrac14$, non-negligible.

**2. A known pair $(x^*, y^*)$ for all keys.** $A$ queries $x^*$, receives $y$, and outputs $\mathsf{fake}$ if $y = y^*$, otherwise $\mathsf{rand}$.

- $i = \mathsf{fake}$: $y = E(k, x^*) = y^*$ whatever key was sampled, so $A$ wins with probability $1$.
- $i = \mathsf{rand}$: $A$ is wrong only if $y = y^*$, which has probability $2^{-128}$ because $y$ is uniform on $\mathcal X$. So $A$ wins with probability $1 - 2^{-128}$.

$$
\Pr[A \text{ wins}] = \tfrac12 \cdot 1 + \tfrac12\bigl(1 - 2^{-128}\bigr) = 1 - \frac{1}{2^{129}} .
$$

The advantage is almost $\tfrac12$.

**3. Linearity over $\oplus$.** First extract a fixed value. Take $y = x$ in the property:

$$
E(k, 0^{128}) = E(k, x \oplus x) = E(k, x) \oplus E(k, x) = 0^{128}
$$

for every key $k$. So $E$ maps $0^{128}$ to $0^{128}$ under every key, and this is property 2 with $x^* = y^* = 0^{128}$. $A$ queries $0^{128}$ and outputs $\mathsf{fake}$ if the answer is $0^{128}$, otherwise $\mathsf{rand}$. By the same computation as in item 2, it wins with probability $1$ when $i = \mathsf{fake}$ and $1 - 2^{-128}$ when $i = \mathsf{rand}$, so its advantage is almost $\tfrac12$. (The official solution only says "reasoning analogous to the previous item".)

</details>
