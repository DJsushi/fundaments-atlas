---
title: "Worksheet 1: perfect secrecy"
description: Worksheet I problems with collapsible solutions.
---

# Worksheet 1: perfect secrecy

Topic: perfect secrecy and the one-time pad, see [Perfect secrecy](/topics/01-perfect-secrecy). Notation used below: for a cipher $(E, D)$ over $(\mathcal K, \mathcal M, \mathcal C)$ and $m \in \mathcal M$, $c \in \mathcal C$, let $\mathcal K(m, c) = \{k \in \mathcal K \mid E(k, m) = c\}$ be the set of keys that encrypt $m$ into $c$, and $\mathbb P(K(m,c))$ the probability that a uniformly random key lies in it. By Shannon's definition the cipher is **perfectly secure** if $\mathbb P(K(m,c)) = \mathbb P(K(m',c))$ for all $m, m', c$. With a uniform key this is the same as $|\mathcal K(m,c)| = |\mathcal K(m',c)|$. For a bitvector $x$, $x[i]$ is its $i$-th bit from the left, $x[..i]$ its prefix of length $i$, and $\Pi(X)$ the set of all permutations (bijections $X \to X$) of $X$.

## Assignment 1: which ciphers are perfectly secure?

In every item let $N > 1$. For each cipher $(E, D)$ below, think about what $D$ looks like, decide whether it is perfectly secure, first intuitively, then with a proof.

**a)** $\mathcal K = \{0,1\}^N \times \{0,1\}^N$, $\mathcal M = \mathcal C = \{0,1\}^N$, $E((k_1, k_2), m) = m \oplus (k_1 \oplus k_2)$.

<details>
<summary>Hint</summary>

Count, for fixed $(m, c)$, how many keys give $c$. Compare with the one-time pad, where exactly one key does.

</details>

<details>
<summary>Solution</summary>

Decryption is $D((k_1,k_2), c) = c \oplus k_1 \oplus k_2$. **Perfectly secure.**

Fix any $m$ and $c$. As in the one-time pad there is exactly one bitvector $X = m \oplus c$ with $m \oplus X = c$. So $\mathcal K(m,c)$ is the set of pairs $(k_1, k_2)$ with $k_1 \oplus k_2 = X$.

Count them bit by bit, since $\oplus$ works componentwise. To get $X[j]$ as $k_1[j] \oplus k_2[j]$ there are two choices: $k_1[j] = 0$ and $k_2[j] = X[j]$, or $k_1[j] = 1$ and $k_2[j] = \overline{X[j]}$. (Equivalently: pick $k_1[j]$ freely, then $k_2[j]$ is forced. The official text words this as "$k_1[j] = X[j]$ and $k_2[j]$ its negation, or vice versa", which would XOR to $1$ for every $X[j]$; the count of $2$ is right anyway.) The choices for different $j$ are independent, so
$$
|\mathcal K(m,c)| = 2 \cdot 2 \cdots 2 = 2^N, \qquad |\mathcal K| = 2^N \cdot 2^N = 2^{2N},
$$
$$
\mathbb P(K(m,c)) = \frac{2^N}{2^{2N}} = \frac{1}{2^N}.
$$
This value does not depend on $m$ or $c$, so it is constant over all pairs $(m, c)$: the cipher is perfectly secure.

The idea: $k_1 \oplus k_2$ is itself a uniformly random $N$-bit string, so this is the one-time pad with a longer, redundant key.

</details>

**b)** $\mathcal K = \mathcal M = \mathcal C = \{0,1\}^N$, $E(k, m) = m \oplus (k \oplus k)$.

<details>
<summary>Solution</summary>

$k \oplus k = \vec 0$ (the all-zero vector) for every $k$, so $E(k, m) = m$ and $D(k, c) = c$. There is no encryption at all. **Not perfectly secure.**

To refute Shannon's definition, take $m = c = \vec 0$ and $m' = \vec 1$ (all ones). Every key maps $\vec 0$ to $\vec 0$, so $\mathbb P(K(m,c)) = 1$. No key maps $\vec 1$ to $\vec 0$, so $\mathbb P(K(m',c)) = 0$.

</details>

**c)** $\mathcal K = \mathcal M = \mathcal C = \{0,1\}^N$, $E(k, m) = m \oplus x$, where every bit of $x$ equals the checksum of $k$, that is $x[j] = \bigoplus_{i=1}^N k[i]$ for all $j$.

<details>
<summary>Solution</summary>

Decryption is $D(k, c) = c \oplus x$ with the same $x$ computed from $k$. **Not perfectly secure.**

The mask $x$ is $\vec 0$ or $\vec 1$, depending on the parity of $k$. So $E$ either leaves the message unchanged or flips all its bits: there are only two possible ciphertexts for each message, however long $N$ is.

Formally, take $m = c = \vec 0$ and $m' = 100\ldots0$ (needs $N > 1$, so that $m'$ is neither $\vec 0$ nor $\vec 1$). Then $\mathbb P(K(m,c)) > 0$, for example $k = \vec 0$ has checksum $0$ and encrypts $\vec 0$ into $\vec 0$. But $\mathbb P(K(m',c)) = 0$, because $m' \oplus x = \vec 0$ would force $m' = x \in \{\vec 0, \vec 1\}$.

The official solution adds an exercise: prove $\mathbb P(K(\vec 0, \vec 0)) = \tfrac12$. Proof: $\vec 0$ is encrypted into $\vec 0$ exactly when the mask is $\vec 0$, i.e. when $k$ has an even number of ones, and exactly half of all bitvectors of a given length have even weight (induction on the length).

</details>

**d)** $\mathcal K = \mathcal M = \mathcal C = \{0,1\}^N$, $E(k, m) = m \oplus x$, where $x[j] = \bigoplus_{i=1}^j k[i]$ is the checksum of the first $j$ bits of $k$.

<details>
<summary>Hint</summary>

As in a), the cipher is a XOR with a mask. Count how many keys produce a given mask $X$.

</details>

<details>
<summary>Solution</summary>

Decryption is $D(k, c) = c \oplus x(k)$. **Perfectly secure.**

For fixed $(m, c)$ the cipher gives $c$ exactly when the mask is $X = m \oplus c$, so it suffices to show that each mask $X$ is produced by exactly one key. Then $|\mathcal K(m,c)| = 1$ for all pairs, and $\mathbb P(K(m,c)) = 1/2^N$ since $|\mathcal K| = 2^N$.

Let $k$ be a key with $X[j] = \bigoplus_{i=1}^j k[i]$ for all $j$. Then:

- $j = 1$: $X[1] = k[1]$, so the first bit of $k$ is determined by $X$.
- $j = 2$: $X[2] = k[1] \oplus k[2]$. XOR $k[1]$ to both sides: $k[2] = k[1] \oplus X[2] = X[1] \oplus X[2]$.
- In general $X[j] = X[j-1] \oplus k[j]$, so $k[j] = X[j-1] \oplus X[j]$.

By induction on $j$ the bits $k[1], \dots, k[j]$ are determined by $X[..j]$. Hence **at most one** key produces each $X$.

The official solution stops here and says "exactly one". The missing step is a counting argument: the map $k \mapsto x(k)$ from $2^N$ keys to $2^N$ masks has at most one preimage per mask, so it is injective, and an injective map between finite sets of equal size is a bijection. (Or directly: for any $X$, the formulas above define a key that produces it.)

The official solution also asks, as an exercise, for a formal induction. The statement to prove by induction on $j$: for any two keys $k, k'$ with $x(k)[..j] = x(k')[..j]$ we have $k[..j] = k'[..j]$. The step uses $k[j] = x(k)[j-1] \oplus x(k)[j]$.

Note the contrast with c): there every bit of the mask depends on the whole key and only two masks occur, here the masks are all of $\{0,1\}^N$ and used uniformly.

</details>

**e)** $\mathcal M = \mathcal C = \{0,1\}^N$, $\mathcal K = \Pi(\{1,\dots,N\})$, and $E(k, m) = c$ with $c[j] = m[k(j)]$: the key permutes the positions of the bits.

<details>
<summary>Solution</summary>

Decryption inverts the permutation: $m[i] = c[k^{-1}(i)]$. **Not perfectly secure.**

Permuting bits does not hide how many zeros and ones the message has. Take $\vec 0$ and $\vec 1$: every key sends $\vec 0$ to $\vec 0$, so $\mathbb P(K(\vec 0, \vec 0)) = 1$, but no key sends $\vec 1$ to $\vec 0$, so $\mathbb P(K(\vec 1, \vec 0)) = 0$.

(Also visible by counting: there are only $N!$ keys, but messages with a given number of ones form many different classes that can never be mapped to each other.)

</details>

**f)** $\mathcal M = \mathcal C = \{0,1\}^N$, $\mathcal K = \Pi(\{0,1\}^N)$, $E(k, m) = k(m)$.

<details>
<summary>Solution</summary>

Decryption is $D(k, c) = k^{-1}(c)$. **Perfectly secure.**

Difference from e): there the key permutes the $N$ bit positions, here it permutes the set of all $2^N$ bitvectors. A key is an arbitrary lookup table that is a bijection.

Fix $m$ and $c$. The keys in $\mathcal K(m,c)$ are the permutations of $\{0,1\}^N$ that map $m$ to $c$. Such a permutation can send each of the remaining $2^N - 1$ plaintexts (everything except $m$) to any of the remaining $2^N - 1$ ciphertexts (everything except $c$), as a bijection. There are $(2^N - 1)!$ ways to do that. The whole keyspace has $(2^N)!$ permutations, so
$$
\mathbb P(K(m,c)) = \frac{(2^N-1)!}{(2^N)!} = \frac{1}{2^N}
$$
for all pairs $(m,c)$. The cipher is perfectly secure.

The price is the key size: a key is a table with $2^N$ entries of $N$ bits, far longer than the message.

</details>

## Assignment 2: the attack game implies Shannon's definition

The **perfect security attack game** for a cipher $\mathcal E = (E, D)$ over $(\mathcal K, \mathcal M, \mathcal C)$:

1. The challenger samples a secret bit $b \in \{0,1\}$ and a key $k \in \mathcal K$, both uniformly at random.
2. The adversary sends two messages $m_0, m_1$ of the same length.
3. The challenger computes $c = E(k, m_b)$ and sends $c$ to the adversary.
4. The adversary outputs a guess $g$. It wins if $g = b$.

The lecture shows: if $\mathcal E$ is perfectly secure, no adversary wins with probability larger than $\tfrac12$. **Prove the reverse:** if no adversary wins with probability larger than $\tfrac12$, then $\mathcal E$ is perfectly secure in Shannon's sense.

Formally, an adversary is a pair $(A_\text{init}, A_\text{analyze})$: a probability distribution over message pairs of equal length, and a function that maps each ciphertext to a distribution over $\{0,1\}$. The worksheet says this formalism is not needed for the solution.

<details>
<summary>Hint</summary>

Prove the contrapositive: if $\mathcal E$ is not perfectly secure, build an adversary that wins with probability above $\tfrac12$. "Not perfectly secure" gives you the two messages and the ciphertext to use.

</details>

<details>
<summary>Solution</summary>

**Setup.** Assume $\mathcal E$ is not perfectly secure. Then there are messages $M, M'$ and a ciphertext $C$ with
$$
\mathbb P_{k \leftarrow \mathcal K}(K(M, C)) \ne \mathbb P_{k \leftarrow \mathcal K}(K(M', C)).
$$
The subscript marks the small experiment "sample one key uniformly", to be kept apart from the probability $\mathbb P$ of the whole attack game below (two different experiments, so two different measures). W.l.o.g. (swap the names of $M$ and $M'$) the left side is larger. Since the key is uniform, this means $|\mathcal K(M,C)| > |\mathcal K(M',C)|$. In particular $\mathcal K(M,C)$ is not empty. The game needs $|M| = |M'|$, and the official solution does not mention this. The slides' Shannon definition has no length condition, so the proof holds as written when all messages in $\mathcal M$ have the same length (true for every cipher in Assignment 1). If $\mathcal M$ mixes lengths, the game is weaker than Shannon's definition.

**The adversary $A$.** In phase 2 send $m_0 = M$, $m_1 = M'$. In phase 4, on receiving $c$:

- if $c \ne C$, guess $0$ or $1$ with probability $\tfrac12$ each;
- if $c = C$, guess $0$. Reason: $C$ is more likely to come from $M$ than from $M'$, since more keys encrypt $M$ into $C$.

**Analysis.** By the law of total probability,
$$
\begin{aligned}
\mathbb P(A \text{ wins}) &= \mathbb P(A \text{ wins} \mid c = C)\,\mathbb P(c = C) \\
&\quad + \mathbb P(A \text{ wins} \mid c \ne C)\,\mathbb P(c \ne C).
\end{aligned} \tag{1}
$$

*Case $c \ne C$.* The guess is a fair coin flip, independent of $b$, so
$$
\mathbb P(A \text{ wins} \mid c \neq C) = \tfrac12. \tag{2}
$$

*Case $c = C$.* $A$ always says $0$, so it wins exactly when $b = 0$. Hence $\mathbb P(A \text{ wins} \mid c = C) = \mathbb P(b = 0 \mid c = C)$. This is not simply $\mathbb P_{k\leftarrow\mathcal K}(K(M,C))$: conditioning on the ciphertext changes the probability. Instead, argue: given $c = C$, the key lies in $\mathcal K(M,C) \cup \mathcal K(M',C)$ (a disjoint union, since $D(k,C)$ is one message), and the key is uniform, so each key of this union is equally likely. If it lies in $\mathcal K(M,C)$, then $b = 0$, else $b = 1$. Therefore
$$
\mathbb P(A \text{ wins} \mid c = C) = \frac{|\mathcal K(M,C)|}{|\mathcal K(M,C)| + |\mathcal K(M',C)|} > \frac12, \tag{3}
$$
because $|\mathcal K(M,C)| > |\mathcal K(M',C)|$. (The official solution states the inequality directly, without writing this fraction.)

*Putting it together.* Insert (2) and (3) in (1). Note $\mathbb P(c = C) > 0$ because $\mathcal K(M,C) \neq \emptyset$, so the strict inequality survives:
$$
\begin{aligned}
\mathbb P(A \text{ wins}) &> \tfrac12\,\mathbb P(c = C) + \tfrac12\,\mathbb P(c \ne C) \\
&= \tfrac12 \bigl(\mathbb P(c = C) + \mathbb P(c \neq C)\bigr) = \tfrac12 .
\end{aligned}
$$

So an adversary with winning probability above $\tfrac12$ exists whenever $\mathcal E$ is not perfectly secure. By contraposition, no such adversary implies Shannon's perfect security.

**Exact value (not in the official solution).** With $a = |\mathcal K(M,C)|$ and $a' = |\mathcal K(M',C)|$, the same computation gives $\mathbb P(c = C) = \frac{a + a'}{2|\mathcal K|}$ and $\mathbb P(A \text{ wins}) = \tfrac12 + \frac{a - a'}{4|\mathcal K|}$.

</details>
