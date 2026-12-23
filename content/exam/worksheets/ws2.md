---
title: "Worksheet 2: semantic security and PRGs"
description: Worksheet II problems with collapsible solutions.
---

# Worksheet 2: semantic security and PRGs

Topic: semantic security, pseudorandom generators and security reductions, see [Semantic security](/topics/02-semantic-security). Assignment 1 is a short return to [perfect secrecy](/topics/01-perfect-secrecy). Notation: $\mathcal K(m,c) = \{k \mid E(k,m) = c\}$ is the set of keys encrypting $m$ into $c$, and $\mathbb P(K(m,c))$ the probability that a uniformly random key lies in it. In the PRG attack game the challenger picks a secret bit $i \in \{\text{fake}, \text{rand}\}$, gives the adversary either $G(s)$ for a random seed $s$ (fake) or a uniformly random string (rand), and the adversary wins by guessing $i$. Its advantage is its winning probability minus $\tfrac12$.

## Assignment 1: perfect secrecy needs $|\mathcal K| \ge |\mathcal M|$

Prove that if a cipher $(E, D)$ over $(\mathcal K, \mathcal M, \mathcal C)$ is perfectly secure, then $|\mathcal K| \ge |\mathcal M|$.

<details>
<summary>Hint</summary>

Contraposition: assume $|\mathcal K| < |\mathcal M|$ and show the cipher is not perfectly secure. Fix any $m \in \mathcal M$ and $k \in \mathcal K$, let $c = E(k, m)$, and consider the set of all plaintexts that can encrypt into $c$ under some key. Compare its size with $|\mathcal M|$.

</details>

<details>
<summary>Solution</summary>

Assume $|\mathcal K| < |\mathcal M|$. Fix $m \in \mathcal M$, $k \in \mathcal K$ and let $c = E(k, m)$. Then $\mathbb P(K(m,c)) > 0$, since at least the key $k$ encrypts $m$ into $c$.

Consider the set of plaintexts that can possibly encrypt into $c$:
$$
\mathcal M_c^{-1} = \{m' \in \mathcal M \mid \exists k' \in \mathcal K:\ c = E(k', m')\}.
$$
Claim: $|\mathcal M_c^{-1}| \le |\mathcal K|$. The official argument is by pigeonhole: if there were more such plaintexts than keys, two different plaintexts would encrypt into $c$ under the same key, and then $c$ would have no unique decryption under that key, contradicting the requirement that $D(k', E(k', m')) = m'$. (Equivalent, and a little more explicit: every $m' \in \mathcal M_c^{-1}$ equals $D(k', c)$ for some key $k'$, so $k' \mapsto D(k', c)$ maps $\mathcal K$ onto $\mathcal M_c^{-1}$.)

Hence $|\mathcal M_c^{-1}| \le |\mathcal K| < |\mathcal M|$, so some plaintext $m^* \in \mathcal M \setminus \mathcal M_c^{-1}$ exists. No key encrypts $m^*$ into $c$, so $\mathbb P(K(m^*, c)) = 0 \ne \mathbb P(K(m,c))$. This violates Shannon's definition (equal probabilities for all plaintexts and a fixed $c$), so the cipher is not perfectly secure.

Consequence: a perfectly secure cipher needs a key at least as large as the message space, which is why the one-time pad key is as long as the message.

</details>

## Assignment 2: two PRGs with a one-bit extension

Decide, and prove, whether each PRG $G : \{0,1\}^{127} \to \{0,1\}^{128}$ is secure (use an intuitive notion of negligible advantage). Here $\|$ is concatenation. The seed is only one bit shorter than the output, which is not typical, but the point is how hard it is to stretch a seed by even one bit securely.

1. $G_1(s) = s \,\|\, 1$.
2. $G_2(s) = s \,\|\, \bigoplus_{i=1}^{127} s[i]$ (the seed extended by its checksum).

<details>
<summary>Hint</summary>

To show insecurity, find a property of every output of $G$ that a random 128-bit string has only with probability $\tfrac12$, and let the adversary test for it.

</details>

<details>
<summary>Solution</summary>

Both are **insecure**. In both cases the adversary $A$ gets $y \in \{0,1\}^{128}$, applies a test, and outputs "fake" if the test passes, "rand" otherwise.

**1. $G_1$.** Test: is the last bit $y[128] = 1$?

- If $y = G_1(s)$ (fake): the last bit is always $1$, so $\mathbb P(A \text{ wins} \mid i = \text{fake}) = 1$.
- If $y$ is truly random (rand): the last bit is $1$ with probability $\tfrac12$, so $A$ says "rand" with probability $\tfrac12$ and $\mathbb P(A \text{ wins} \mid i = \text{rand}) = \tfrac12$.

By the law of total probability, with $\mathbb P(i = \text{fake}) = \mathbb P(i = \text{rand}) = \tfrac12$:
$$
\mathbb P(A \text{ wins}) = 1 \cdot \tfrac12 + \tfrac12 \cdot \tfrac12 = \tfrac34 .
$$
The advantage is $\tfrac34 - \tfrac12 = \tfrac14$, which is not negligible. $A$ is also clearly efficient (it reads one bit).

**2. $G_2$.** Test: compute $c = \bigoplus_{i=1}^{127} y[i]$ and check whether $c = y[128]$.

- Fake: by construction the last bit is the checksum of the first $127$, so $\mathbb P(A \text{ wins} \mid i = \text{fake}) = 1$.
- Rand: the checksum $c$ of the first $127$ bits and the last bit $y[128]$ are independent uniformly random bits, so they are equal with probability $\tfrac12$. Thus $\mathbb P(A \text{ wins} \mid i = \text{rand}) = \tfrac12$.

The rest is identical: winning probability $\tfrac34$, advantage $\tfrac14$.

Why the checksum of a random vector is uniform (used above): among the bitvectors of a given length exactly half have an even number of ones, which follows by a straightforward induction on the length. (It also suffices that $y[128]$ is a uniform bit independent of the first $127$ bits, which is true for a random $y$.)

Lesson: a PRG output must not satisfy an easily checkable relation that random strings satisfy only with probability $\tfrac12$. Appending any fixed function of the seed that the adversary can recompute from the visible output breaks security.

</details>

## Assignment 3: random keystream XOR random string is uniform

Let $G : \mathcal S \to \mathcal R$ be a PRG with $\mathcal S = \{0,1\}^\ell$, $\mathcal R = \{0,1\}^L$. Sample a seed $s \in \mathcal S$ uniformly, compute $r = G(s)$, sample $x \in \{0,1\}^L$ uniformly (independent of $s$), and output $y = x \oplus r$. Show that $y$ is uniform: for every $\bar y \in \{0,1\}^L$, $\mathbb P(y = \bar y) = 2^{-L}$.

<details>
<summary>Hint</summary>

First suppose $r$ is a fixed string, not random. Then sum over all values of $r$.

</details>

<details>
<summary>Solution</summary>

**Fixed $r$.** If $r = \bar r$ is fixed, then for each $\bar y$ there is exactly one $\bar x$ with $\bar y = \bar x \oplus \bar r$, namely $\bar x = \bar y \oplus \bar r$. Since $x$ is uniform, $\mathbb P(x = \bar y \oplus \bar r) = 2^{-L}$. So $\mathbb P(y = \bar y \mid r = \bar r) = 2^{-L}$ for every $\bar r$ (here the independence of $x$ and $r$ is used).

**Random $r$.** Now sum over all values the keystream can take (law of total probability):
$$
\begin{aligned}
\mathbb P(y = \bar y) &= \sum_{\bar r \in \{0,1\}^L} \mathbb P(y = \bar y \mid r = \bar r)\,\mathbb P(r = \bar r) \\
&= \frac{1}{2^L} \sum_{\bar r \in \{0,1\}^L} \mathbb P(r = \bar r) \\
&= \frac{1}{2^L} \cdot 1 = \frac{1}{2^L}.
\end{aligned}
$$
The sum of the probabilities of all possible outcomes of $r$ is $1$, whatever the distribution of $r$. Note that this proves more than needed: $r$ may have any distribution, as long as $x$ is uniform and independent. Nothing about $G$ being a PRG is used.

</details>

## Assignment 4: a semantically secure stream cipher gives a secure PRG

In lecture 2 it was shown that a stream cipher built on a secure PRG is semantically secure. Prove the converse. Let $G$ be a PRG and $\mathcal E_G = (E_G, D_G)$ the stream cipher built on it, $E_G(k, m) = G(k) \oplus m$. For any $\varepsilon \in [0, \tfrac12]$: if $\mathcal E_G$ is $\varepsilon$-semantically secure, then $G$ is $\varepsilon$-secure. Messages and ciphertexts are in $\{0,1\}^L$.

<details>
<summary>Hint</summary>

Reduction. Given an efficient PRG adversary $B$ with advantage at least $\varepsilon$ against $G$, build an efficient adversary $A$ with advantage at least $\varepsilon$ against $\mathcal E_G$. $A$ must simulate the PRG attack game for $B$, the black box.

</details>

<details>
<summary>Solution</summary>

We prove the contrapositive. Suppose $G$ is not $\varepsilon$-secure: there is an efficient PRG adversary $B$ with advantage greater than $\varepsilon$ (it wins with probability above $\tfrac12 + \varepsilon$). We build an efficient $A$ against the semantic security of $\mathcal E_G$ that uses $B$ as a black box.

**The adversary $A$.**

1. *Message selection.* $A$ sets $m_0 = 0^L$ (all zeros) and picks $m_1$ uniformly at random from $\{0,1\}^L$. It sends $m_0, m_1$ to the challenger.
2. *Challenge.* The challenger picks a secret bit $b$ and a key $k$ (a seed of $G$) and returns $c = E_G(k, m_b) = G(k) \oplus m_b$.
3. *Guess.* $A$ feeds $c$ to $B$. If $B$ answers "fake", $A$ outputs $g = 0$. If $B$ answers "rand", $A$ outputs $g = 1$.

**Why this simulates the PRG game for $B$.** The bit $b$ plays the role of the PRG game's secret bit $i$: $b = 0$ is $i = \text{fake}$, $b = 1$ is $i = \text{rand}$.

- If $b = 0$: $c = G(k) \oplus 0^L = G(k)$, a keystream of $G$ from a uniformly random seed. This is exactly what $B$ sees in the fake case.
- If $b = 1$: $c = G(k) \oplus m_1$ with $m_1$ uniform and independent of $k$. By Assignment 3, $c$ is uniform over $\{0,1\}^L$, exactly what $B$ sees in the rand case.

**Probabilities.** $A$ guesses $b$ correctly exactly when $B$ guesses $i$ correctly, so
$$
\mathbb P(A \text{ wins against } \mathcal E_G) = \mathbb P(B \text{ wins against } G) > \tfrac12 + \varepsilon .
$$
$A$ is efficient: it runs $B$ once and samples one random string. Thus $\mathcal E_G$ is not $\varepsilon$-semantically secure. Contraposition: if $\mathcal E_G$ is $\varepsilon$-semantically secure, then $G$ is $\varepsilon$-secure.

Remarks on what the official solution glosses over:

- It calls $m_0, m_1$ "two distinct messages", but $m_1$ is random and equals $0^L$ with probability $2^{-L}$. That is harmless: the semantic security game only requires equal-length messages, and the case is covered by the analysis above since Assignment 3 holds regardless.
- The step "the probabilities are the same" is the heart of the reduction: $A$'s view of $B$ has exactly the distribution of the PRG game in both cases, so $B$'s advantage carries over unchanged, with no loss in $\varepsilon$.
- The official text says "advantage greater than $\varepsilon$" at first and "at least $\tfrac12 + \varepsilon$" at the end. The difference between $>$ and $\ge$ does not matter for the argument.

</details>
