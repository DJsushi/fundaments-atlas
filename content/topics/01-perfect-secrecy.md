---
title: Perfect secrecy and stream ciphers
description: Shannon's perfect secrecy, the one-time pad, Shannon's key-length theorem, the attack-game definition, and the road to stream ciphers.
---

# Perfect secrecy and stream ciphers

**TL;DR**

- A **cipher** is a pair $(E, D)$ over finite sets $(\mathcal K, \mathcal M, \mathcal C)$ with $D(k, E(k,m)) = m$. Correctness is all the definition asks; it says nothing about security.
- **Perfect security (Shannon)**: for a uniformly random key, the probability that $m$ encrypts to $c$ is the same for every $m$. Seeing $c$ tells the adversary nothing new about $m$ (except its length).
- The **one-time pad** $E(k,m) = m \oplus k$ is perfectly secure, because exactly one key maps any $m$ to any $c$. It is malleable, and reusing a key is fatal ("two-time pad").
- **Shannon's theorem**: a perfectly secure cipher needs $|\mathcal K| \ge |\mathcal M|$. Keys must be as long as messages, so practice uses weaker, computational notions.
- The **attack game** (guess which of two messages was encrypted, win probability at most $\tfrac12$) is an equivalent definition. Stream ciphers replace the pad with a generated one (next page).

::: exam

- The teacher said **nothing about what is examined** in lecture 1. No "learn this", no "skip this". The exam remarks that apply to the whole course are in the [exam guide](/exam-guide).
- The teacher stressed these ideas, which are safe to know cold: never design or implement your own cryptography *(Lecture 1, 00:07:58)*; ciphers do not give integrity *(01:16:15)*; never reuse an OTP key *(01:17:23)*; the key must be at least as large as the message space *(01:23:49)*.
- On proofs: "we don't really care about proving the stuff", a proof is "a vehicle for understanding" the objects *(01:09:16)*. Know why each statement is true, not the exact wording of the proof. (The explicit "do not memorize proofs" remark is about the group theory and RSA part, lecture 8 at 00:05:06.)
- The hardest exam task is a security reduction *(Lecture 2, 01:25:41)*. Worksheet 1 assignment 2 is the first small example of reasoning about an adversary against a definition.
- Exam problems will be simpler than the worksheets, but some ask you to think *(Lecture 12, 01:42:13)*. For this page, the worksheet 1 style "is this cipher perfectly secure? count keys" is the natural exercise.

:::

## Ciphers and the setting
<span class="exam-tag must">Must know</span>

Alice sends Bob a message over a channel an eavesdropper can read. "Sending" may be an abstraction for storage. They share secret knowledge, a **key** (symmetric setting, the first half of the course; asymmetric comes later).

**Definition (cipher).** Let $\mathcal K$ be the finite keyspace, $\mathcal M$ the finite message space and $\mathcal C$ the finite ciphertext space. A (symmetric) cipher over $(\mathcal K, \mathcal M, \mathcal C)$ is a pair of computable functions $E : \mathcal K \times \mathcal M \to \mathcal C$ and $D : \mathcal K \times \mathcal C \to \mathcal M$ such that

$$
\forall m \in \mathcal M\ \forall k \in \mathcal K : \quad D(k, E(k,m)) = m .
$$

Equivalently, $D(k,\cdot)$ is the inverse of $E(k,\cdot)$ for every $k$. The functions are normally required to be efficient, and the definition asks for no security at all: a function that returns $m$ unchanged is a cipher.

Finiteness is a formality. Messages have some bounded maximal length, possibly astronomically large. The slides use bit-vectors: $\{0,1\}^\ell$ is the set of strings of length $\ell$, and $\{0,1\}^{\le \ell}$ the strings of length at most $\ell$. Typically $\mathcal M = \{0,1\}^{\le \ell}$ for a huge $\ell$ and $\mathcal K = \{0,1\}^j$ with $j$ much smaller.

Bit-vector operations used throughout the course: bitwise XOR $\oplus$; addition modulo $2^\ell$, written $\boxplus_\ell$, the same as unsigned C addition; and rotations $\mathrm{ROTL}(x,n)$, $\mathrm{ROTR}(x,n)$ (also $x \lll n$, $x \ggg n$). Rotations are not shifts: a rotation wraps the dropped bits around, a shift fills with zeros and loses information.

::: lecture Lecture 1, 00:44:14

Rotating `1001` left by one gives `0011`: the first bit re-enters on the right. Primitives mostly use rotations because they are reversible and lose nothing. For addition mod $2^\ell$: `1110` (14) plus `0101` (5) is 19, which is 3 modulo 16 (00:40:18 to 00:41:00 shows the XOR and addition examples being worked).

:::

The slides' historical example is **Caesar's cipher**: $\mathcal M = \mathcal C = \{a,\dots,z\}^\ell$, $\mathcal K = \{0,\dots,25\}$, shift every letter by $k$.

::: lecture Lecture 1, 00:24:49

With key 4, E becomes I, A becomes E, L becomes P. It is only a toy to map the symbols of the definition onto something concrete. On why finite spaces are fine: no message will be longer than the number of atoms in the universe (00:22:29).

:::

## What "secure" should mean
<span class="exam-tag idea">Know the idea</span>

The informal slide says: given $E(k,m)$, the adversary cannot extract any *statistical* information about $m$ without $k$. The teacher's handwriting next to this slide points at the same exception, the length of $m$ (see below). The lecture walks through why weaker readings fail.

::: lecture Lecture 1, 00:28:15

"Recover only 90% of the message" is bad (00:28:15), and so is "recover one bit": the answer to a military message "attack tomorrow, yes or no" is one bit (00:30:15). An attack that recovers the message for only 5% of ciphertexts is still bad, since that 5% may carry the crucial information (00:32:16). A success rate of $2^{-100}$ is different: the adversary would need about $2^{100}$ intercepted messages for one success, so the teacher calls it practically secure (00:34:11) and would be happy with exponent 200 (00:34:49). Such statements are fuzzy, which is the reason to state requirements mathematically and prove them (00:35:31).

Message **length** leaks, e.g. a yes/no answer has a known length. This is accepted: the usual fix is padding to fixed sizes, and length-based leaks are side-channel attacks, which the course does not cover (00:37:58).

:::

## Probability toolkit
<span class="exam-tag idea">Know the idea</span>

The definitions need discrete probability only. A **probability space** is a finite sample space $\Omega$ with a distribution $d : \Omega \to [0,1]$, $\sum_{\omega} d(\omega) = 1$. An **event** is $E \subseteq \Omega$ with $\mathbb P(E) = \sum_{\omega \in E} d(\omega)$. Events $E_1, E_2$ are **independent** if $\mathbb P(E_1 \cap E_2) = \mathbb P(E_1)\,\mathbb P(E_2)$.

**Conditional probability.** For $\mathbb P(F) > 0$:
$$
\mathbb P(E \mid F) = \frac{\mathbb P(E \cap F)}{\mathbb P(F)} .
$$

**Law of total probability.** If $B, C$ partition $\Omega$ with positive probabilities, then $\mathbb P(A) = \mathbb P(B)\,\mathbb P(A \mid B) + \mathbb P(C)\,\mathbb P(A \mid C)$. More generally $\mathbb P(E \mid F) = \sum_i \mathbb P(F_i \mid F)\,\mathbb P(E \mid F_i)$ for a partition $F_1,\dots,F_k$ of $F$. The law is the main tool in later reductions: split by "what happened in this branch" and bound each branch.

::: lecture Lecture 1, 00:50:42

On a fair die, $\mathbb P(\text{six} \mid \text{even}) = \frac{1/6}{1/2} = \frac13$. The teacher expects the law of total probability to appear constantly in the worksheet solutions, as in "decompose by the if-branch and the else-branch", provided the events form a partition.

:::

## Shannon's perfect secrecy
<span class="exam-tag must">Must know</span>

Sample a key $k$ uniformly from $\mathcal K$ (each key has probability $1/|\mathcal K|$), and let $\mathbb P$ be the matching probability measure. For $m \in \mathcal M$ and $c \in \mathcal C$ write

$$
K(m,c) = \{\, k \in \mathcal K \mid E(k,m) = c \,\}
$$

for the set of keys that encrypt $m$ to $c$.

**Definition (perfect security, Shannon).** A cipher $(E,D)$ over $(\mathcal K, \mathcal M, \mathcal C)$ is **perfectly secure** if for every $m, m' \in \mathcal M$ and every $c \in \mathcal C$

$$
\mathbb P\bigl(K(m,c)\bigr) = \mathbb P\bigl(K(m',c)\bigr).
$$

Since the key is uniform, $\mathbb P(K(m,c)) = |K(m,c)|/|\mathcal K|$, so the test is **counting keys**: $|K(m,c)|$ must not depend on $m$. In words: given $c$, all plaintexts are equally likely to have produced it when $k$ is random.

::: lecture Lecture 1, 01:03:33

The die analogy for why this is the right requirement. You expect a fair die. If ten rolls in a row show six, you update your belief and suspect a loaded die. Before seeing the ciphertext, the adversary considers all (well-formed) messages equally likely. Perfect secrecy says that after seeing $c$ the adversary has nothing to update: every message is still equally likely (01:05:28 to 01:05:49). Real English messages are not equally likely, but the requirement is about the adversary's belief not changing (01:05:14). The teacher calls this "the best explanation I can give" and promises the attack-game definition as a second view (01:05:59).

:::

Caesar's cipher is not perfectly secure. Fix a ciphertext $c$: only plaintexts that are a shift of $c$ can produce it, so $K(m,c) = \emptyset$ for all other $m$, while for a shift of $c$ it has one element. The slides leave the "Illustration on Caesar's cipher" slide as a picture, and the lecture skips it (01:06:13). (The counting argument here follows directly from the definition, not from the lecture.)

## The one-time pad
<span class="exam-tag must">Must know</span>

**Definition (OTP).** $\mathcal M = \mathcal C = \mathcal K = \{0,1\}^\ell$, $E_{\mathrm{OTP}}(k,m) = m \oplus k$, $D_{\mathrm{OTP}}(k,c) = c \oplus k$.

**Correctness.** $D(k, E(k,m)) = (m \oplus k) \oplus k = m \oplus (k \oplus k) = m$, since $x \oplus x = \vec 0$ and $\oplus$ is associative. The teacher's handwriting on the slide shows exactly this.

**Theorem 2.** The OTP is perfectly secure.

*Proof.* Fix $m$ and $c$. The equation $m \oplus k = c$ determines each bit of $k$: bit $j$ of $k$ must equal $m[j] \oplus c[j]$. So exactly one key, $k = m \oplus c$, lies in $K(m,c)$, and

$$
\mathbb P\bigl(K(m,c)\bigr) = \frac{1}{|\mathcal K|} \quad \text{for all } m, c .
$$

This does not depend on $m$. $\square$

::: lecture Lecture 1, 01:09:16

The proof is one line, and the teacher says proofs are there for understanding. Intuition: every key bit is a fresh coin that masks a message bit. Unless the adversary knows the coin, it cannot tell the original bit (01:11:43 to 01:11:59). With a one-bit message, the best guess succeeds with probability $\tfrac12$, which is the baseline everybody gets from random guessing (01:12:37).

:::

Choose two messages and a key distribution to compare what an eavesdropper sees for each one.

<PadLab part="secrecy" />

### Malleability
<span class="exam-tag must">Must know</span>

The OTP gives secrecy and nothing else. Flipping bit $j$ of $c$ flips bit $j$ of $m$ after decryption, so an attacker can make targeted changes to the plaintext without decrypting.

::: lecture Lecture 1, 01:14:25

Boneh's textbook example, told by the teacher. Employee payrolls are stored OTP-encrypted on a server you can access. Somewhere is a 16-bit field with your bonus. You do not know its value, but flipping a chosen bit of that range in the ciphertext flips the same bit after decryption. The teacher says this raises the bonus by $2^{16}$ (strictly, flipping the bit of weight $2^j$ changes the value by $\pm 2^j$, and raises it if that bit was 0). The lesson: each primitive has its own objective, and you must not rely on a primitive for an objective it was not designed for. Ciphers do not provide integrity (01:16:15). The repair is the subject of the [MACs](/topics/06-macs) and [authenticated encryption](/topics/07-authenticated-encryption) pages.

:::

### Key reuse: the two-time pad
<span class="exam-tag must">Must know</span>

If the same key encrypts two messages, $c_1 = m_1 \oplus k$ and $c_2 = m_2 \oplus k$, then

$$
c_1 \oplus c_2 = (m_1 \oplus k) \oplus (m_2 \oplus k) = m_1 \oplus m_2 .
$$

The key cancels and the randomness of the key is gone. What remains is the XOR of two natural-language texts, which keeps their statistical structure.

::: lecture Lecture 1, 01:18:38

If $m_1, m_2$ are encoded English, frequent trigrams such as "THE" will sometimes align in $m_1 \oplus m_2$ and show a detectable pattern. That reveals part of the key and, with guessing, the rest (01:19:41 to 01:20:22). The historical case is the Venona project: US agencies broke Soviet traffic because the Soviets reused pads in a cyclic scheme (01:17:43 to 01:18:02). Used once, the OTP is perfectly secure; used twice, it is not a perfect cipher any more (01:20:30). Recovering a message bit from an OTP ciphertext means recovering the corresponding key bit, which is itself random, so nothing is learned from one ciphertext alone (01:21:43).

:::

Try the reuse yourself: encrypt two messages under one key, then slide a guessed word along the xor of the ciphertexts.

<PadLab part="reuse" />

Modern modes that reuse a keystream fail in the same way: see the pitfalls on the [modes of operation](/topics/04-modes-of-operation) page.

## Shannon's theorem: keys must be long
<span class="exam-tag must">Must know</span>

**Theorem 3 (Shannon).** If $(E,D)$ is perfectly secure over $(\mathcal K, \mathcal M, \mathcal C)$, then $|\mathcal K| \ge |\mathcal M|$.

*Proof (by contradiction).* Suppose $|\mathcal K| < |\mathcal M|$.

1. Pick any $m$ and $k$, and let $c = E(k,m)$. Then $k \in K(m,c)$, so $\mathbb P(K(m,c)) > 0$.
2. Let $\mathcal M^{-1}(c) = \{m' \mid \exists k : E(k,m') = c\}$, the messages that can produce $c$. Each such $m'$ uses some key $k$ with $E(k,m') = c$. Two different messages cannot use the same key for the same $c$, otherwise $D(k,c)$ would be ambiguous. So $|\mathcal M^{-1}(c)| \le |\mathcal K|$.
3. Because $|\mathcal K| < |\mathcal M|$, some message $m_{\mathrm{out}} \in \mathcal M \setminus \mathcal M^{-1}(c)$ exists. It cannot be encrypted to $c$ by any key, so $\mathbb P(K(m_{\mathrm{out}}, c)) = 0 \ne \mathbb P(K(m,c))$.

This violates the definition. $\square$

The teacher's handwritten version on the slide has the same three steps (the set $\mathcal M^{-1}$, its size at most $|\mathcal K|$, a message outside it). 

::: lecture Lecture 1, 01:22:24

Practical consequence: in the OTP the key has the length of the message, and in symmetric cryptography it must be exchanged beforehand. Terabytes of daily Internet traffic cannot be secured by pre-arranging terabytes of key. It is acceptable for high-stakes uses. The example is the Washington to Moscow "red line", a teletype link that used a one-time pad, where diplomats carried tapes of key in suitcases between the cities (01:22:56 to 01:23:35). Shannon's theorem is an impossibility result: secure ciphers exist, but their keys must be long. So the course moves to **less restrictive notions of security**, covered from the next lecture on (01:30:19 to 01:30:30).

:::

## Stream ciphers: the bridge
<span class="exam-tag idea">Know the idea</span>

The slides of this lecture do not define stream ciphers. The lecture only announces them, saying that a whole class of practical ciphers is based on the OTP idea, called stream ciphers, covered in the next lecture.

::: lecture Lecture 1, 01:13:43

Stream ciphers are not perfectly secure, unlike the OTP, but most observations about the OTP carry over to them: malleability, and never reusing the key stream (01:13:43 to 01:13:56).

:::

The idea, as standard textbook material, follows from Shannon's theorem. Since a short key cannot give perfect secrecy, replace the truly random pad by a **pseudorandom** one: a generator $G$ expands a short key $k$ into a long stream $G(k)$ and the cipher is $E_G(k,m) = m \oplus G(k)[..\mathrm{len}(m)]$, with $D_G(k,c) = c \oplus G(k)[..\mathrm{len}(c)]$ (only as many keystream bits as the message has; this is Definition 5 on the `02_security_theory` slides). Security is then only computational: it holds if nobody efficient can tell $G(k)$ from a random pad. Making this precise (pseudorandom generators, negligible functions, semantic security) is the work of the [semantic security and PRGs](/topics/02-semantic-security) page. <!-- Checked against slides/02_security_theory.txt (Definition 5) and page 2: formula matches. It is not on deck 01. -->

## The attack-game definition
<span class="exam-tag must">Must know</span>

Shannon's definition is analytic and easy to compute with. The attack game defines the same notion by describing what an adversary can do. It is also the template for almost every later security definition in the course.

**Perfect security attack game** against a cipher $(E,D)$ over $(\mathcal K, \mathcal M, \mathcal C)$:

1. The challenger samples $k \xleftarrow{R} \mathcal K$ and $b \xleftarrow{R} \{0,1\}$ uniformly. Both stay secret.
2. The adversary crafts two messages $m_0, m_1 \in \mathcal M$ with $|m_0| = |m_1|$ and sends them.
3. The challenger computes $c \leftarrow E(k, m_b)$ and sends $c$ back.
4. The adversary analyses $c$ and outputs a guess $g \in \{0,1\}$. It **wins** if $g = b$.

**Definition (perfect security, attack game).** $(E,D)$ is perfectly secure if every adversary wins with probability at most $\tfrac12$.

Guessing at random gives exactly $\tfrac12$, so $\tfrac12$ is the baseline.

::: lecture Lecture 1, 01:35:27

A student asked why "exactly $\tfrac12$": an adversary that is good at the cipher but deliberately flips its answer would win with less than $\tfrac12$. Flipping the guess again turns that into an adversary that wins with more. So what matters is the distance from $\tfrac12$ (the student's point, which the teacher confirms), and for a perfectly secure cipher the win probability is exactly $\tfrac12$ (01:35:47). The teacher notes that the adversary has full control of the messages, can embed any statistical or algebraic structure, and only has to learn enough to tell the two apart (01:33:45 to 01:34:26). The definition is easier to feel as a model of an adversary, while Shannon's is easier to work with (01:36:05).

:::

**Theorem 4.** A cipher is perfectly secure in Shannon's sense if and only if it is perfectly secure in the attack-game sense.

The two directions, in outline:

- **Shannon $\Rightarrow$ attack game** (shown "next time" in the lecture). For a fixed $m_{\mathrm{fixed}}$, the map $\delta(c) = \mathbb P(K(m_{\mathrm{fixed}}, c))$ is a probability distribution over $\mathcal C$ (the slides' Lemma). It sums to $1$ because every key sends $m_{\mathrm{fixed}}$ to exactly one ciphertext, so the sets $K(m_{\mathrm{fixed}},c)$ partition $\mathcal K$. By perfect security, $E(k, m)$ has the same distribution $\delta$ for every $m$. So in the real game the ciphertext has distribution $\delta$ whether $b = 0$ or $b = 1$: this is the slides' **cheating game**, where the challenger just sends $c \sim \delta$. In it, $c$ carries no information about $b$, so every adversary wins with probability exactly $\tfrac12$.
- **Attack game $\Rightarrow$ Shannon.** Contraposition, worksheet 1 assignment 2, below.

### Worksheet 1: the adversary from a bad cipher
<span class="exam-tag must">Must know</span>

Assume $E$ is not perfectly secure. Then some $M, M'$ and $C$ have $\mathbb P(K(M,C)) > \mathbb P(K(M',C))$, i.e. more keys map $M$ to $C$ than $M'$. Adversary $A$:

- Phase 2: $m_0 = M$, $m_1 = M'$.
- Phase 4: if $c \ne C$, guess uniformly at random. If $c = C$, output $0$.

By the law of total probability,
$$
\begin{aligned}
\mathbb P(A \text{ wins}) &= \mathbb P(A \text{ wins} \mid c = C)\,\mathbb P(c = C) \\
&\quad + \mathbb P(A \text{ wins} \mid c \ne C)\,\mathbb P(c \ne C).
\end{aligned}
$$
The second conditional probability is $\tfrac12$. Given $c = C$, the used key lies in $K(M,C) \cup K(M',C)$ and is uniform there, and $K(M,C)$ is the larger part, so $A$ wins with probability $> \tfrac12$. The sum is therefore $> \tfrac12\bigl(\mathbb P(c=C) + \mathbb P(c \ne C)\bigr) = \tfrac12$.

Note the trap the solution points out: $\mathbb P(K(M,C) \mid c = C)$ in the attack game is a different measure than the plain key-sampling measure $\mathbb P_{k \leftarrow \mathcal K}$ used in Shannon's definition. The argument works because only keys in $K(M,C) \cup K(M',C)$ are possible given $c = C$.

::: lecture Lecture 1, 01:37:02

The teacher gives one direction of the equivalence as a first-worksheet task, and warns it may be hard for the first week: do the first half of the worksheet now and leave this for later. The teacher planned to start the next lecture with the other direction.

:::

## Worksheet 1, assignment 1: which ciphers are perfectly secure?
<span class="exam-tag must">Must know</span>

Full task and solutions: [worksheet 1](/exam/worksheets/ws1). The technique is always the same: **count $|K(m,c)|$** and check that it does not depend on $m$, or exhibit $m, m', c$ with $|K(m,c)| \ne |K(m',c)|$. Here $N > 1$.

| | Cipher | Secure? | Reason |
|---|---|---|---|
| a | $\mathcal K = \{0,1\}^N \times \{0,1\}^N$, $E((k_1,k_2),m) = m \oplus (k_1 \oplus k_2)$ | yes | One mask $X = m \oplus c$ works. For each bit of $X$ there are two pairs $(k_1[j],k_2[j])$, so $2^N$ pairs out of $2^{2N}$: $\mathbb P = 2^{-N}$ for all $m,c$. |
| b | $E(k,m) = m \oplus (k \oplus k)$ | no | $k \oplus k = \vec 0$, so $E(k,m) = m$. For $m = c = \vec 0$ the probability is $1$; for $m' = \vec 1$ it is $0$. |
| c | $E(k,m) = m \oplus x$, every bit of $x$ is the checksum $\bigoplus_i k[i]$ | no | The mask is $\vec 0$ or $\vec 1$, so $E$ either keeps or flips all bits. With $m = c = \vec 0$ and $m' = 10\cdots0$: $K(m',c) = \emptyset$. |
| d | $E(k,m) = m \oplus x$, $x[j] = \bigoplus_{i \le j} k[i]$ | yes | Each mask $x$ comes from exactly one key: $k[1] = x[1]$, $k[2] = x[1] \oplus x[2]$, and so on. So $\lvert K(m,c)\rvert = 1$ and $\mathbb P = 2^{-N}$. |
| e | $\mathcal K$ = permutations of the $N$ bit positions, $c[j] = m[k(j)]$ | no | Permuting positions keeps the number of ones. With $m = c = \vec 0$ the probability is $1$; for $m' = \vec 1$ it is $0$. |
| f | $\mathcal K = \Pi(\{0,1\}^N)$, $E(k,m) = k(m)$ | yes | Permutations of the *set of $2^N$ whole strings* that send $m$ to $c$: $(2^N - 1)!$ of $(2^N)!$, so $\mathbb P = 2^{-N}$ for all $m,c$. |

Items e and f differ in what is permuted: $N$ bit positions (the number of ones survives) against all $2^N$ strings (any $m$ can go to any $c$). Items a and d follow the OTP counting pattern: every mask is produced by the same number of keys. Item c fails because only two masks exist, despite $2^N$ keys.

## Pitfalls
<span class="exam-tag must">Must know</span>

- **A cipher is not automatically secure.** The definition only needs $D(k,E(k,m)) = m$. Worksheet items b, c and e are legal ciphers that are insecure.
- **OTP key reuse** gives $c_1 \oplus c_2 = m_1 \oplus m_2$. Never use a pad twice.
- **OTP is malleable.** Perfect secrecy is not integrity.
- **Perfect secrecy needs $|\mathcal K| \ge |\mathcal M|$.** "Almost OTP with a short key" is not perfectly secure, however random the key looks.
- **Length leaks.** Perfect security hides content, not length. The game demands $|m_0| = |m_1|$ for that reason.
- **Wrong measure.** In the equivalence proof, keep the key-sampling measure of Shannon's definition apart from the measure of the whole attack game.
- **Do not roll your own crypto.** Use standardized libraries, which are "probably the best thing we can get" *(Lecture 1, 00:08:50)*.

## Self-check

<RevealAll />

<details>
<summary>1. State Shannon's definition of perfect security. What is $K(m,c)$?</summary>

$K(m,c) = \{k \mid E(k,m) = c\}$. A cipher is perfectly secure if $\mathbb P(K(m,c)) = \mathbb P(K(m',c))$ for all $m, m', c$, with the key uniform. Equivalently $|K(m,c)|$ is independent of $m$.

</details>

<details>
<summary>2. Prove that the one-time pad is perfectly secure.</summary>

For fixed $m, c$ the equation $m \oplus k = c$ has exactly one solution $k = m \oplus c$. So $\mathbb P(K(m,c)) = 1/|\mathcal K|$ for all $m, c$, independent of $m$.

</details>

<details>
<summary>3. An adversary sees $c_1 = m_1 \oplus k$ and $c_2 = m_2 \oplus k$. What can it compute, and why is it dangerous?</summary>

$c_1 \oplus c_2 = m_1 \oplus m_2$. The key cancels, so the randomness of the pad no longer protects the messages. The XOR of two natural-language texts keeps statistical structure (aligning frequent trigrams), which allows recovery of parts of the messages and the key. This was the Venona failure.

</details>

<details>
<summary>4. Why does a perfectly secure cipher need $|\mathcal K| \ge |\mathcal M|$? Give the proof.</summary>

Assume $|\mathcal K| < |\mathcal M|$. Fix $m, k$, $c = E(k,m)$, so $\mathbb P(K(m,c)) > 0$. The set of messages that some key can encrypt to $c$ has size at most $|\mathcal K|$, since distinct messages need distinct keys for the same $c$ (otherwise decryption is ambiguous). Some $m_{\mathrm{out}}$ is outside this set, so $\mathbb P(K(m_{\mathrm{out}}, c)) = 0$. The two probabilities differ, so the cipher is not perfectly secure.

</details>

<details>
<summary>5. (Think) The OTP hides the message perfectly. Why is it still dangerous to store a payroll with it?</summary>

It is malleable: flipping a ciphertext bit flips exactly that plaintext bit. An attacker can raise a number without decrypting. Perfect secrecy is only about confidentiality, not integrity.

</details>

<details>
<summary>6. Describe the perfect-security attack game and what "wins" means. What is the baseline?</summary>

Challenger samples $k$ and $b$. The adversary sends equal-length $m_0, m_1$, gets $c = E(k, m_b)$, outputs $g$. It wins if $g = b$. Perfect security: win probability $\le \tfrac12$ for every adversary. Random guessing gives $\tfrac12$.

</details>

<details>
<summary>7. (Think) Cipher $E(k,m) = m \oplus x$ where $x$ repeats the parity of $k$ in every bit. Is it perfectly secure? What adversary breaks it?</summary>

No (worksheet 1c). The mask is $\vec 0$ or $\vec 1$. Send $m_0 = \vec 0$ and $m_1 = 10\cdots0$. If the ciphertext is $\vec 0$ or $\vec 1$, then $b = 0$; otherwise $b = 1$. Always correct.

</details>

<details>
<summary>8. (Think) Given a cipher that is not perfectly secure in Shannon's sense, how do you build an attack-game adversary that wins with probability above $\tfrac12$?</summary>

Pick $M, M', C$ with $|K(M,C)| > |K(M',C)|$. Send $(M, M')$. If $c = C$ output $0$, else guess randomly. Given $c = C$ the key is uniform in $K(M,C) \cup K(M',C)$, and the larger part belongs to $b = 0$. The adversary wins with probability above $\tfrac12$.

</details>

Related worksheet tasks: [worksheet 1](/exam/worksheets/ws1), assignment 1 (six ciphers, count keys) and assignment 2 (the attack-game direction of the equivalence).

## Sources

- Slides: `01_security_stream` (Definitions 1 to 5, Theorems 1 to 4, annotated version for the teacher's handwriting: dual proofs of OTP correctness, the $\mathcal M^{-1}$ argument, the two-time pad derivation). Worksheet: `ws1_perfect_secrecy` and its solution, both assignments. The deck has no slides on stream ciphers.
- Lecture 1: 00:07:58 (own crypto), 00:22:29 to 00:25:07 (finite spaces, Caesar), 00:28:21 to 00:37:58 (informal security, length leak), 00:40:18 to 00:44:14 (bit operations), 00:50:42 (conditional probability), 00:55:40 to 01:06:13 (Shannon's definition, die analogy), 01:06:30 to 01:13:00 (OTP and proof), 01:13:43 to 01:16:44 (malleability, stream ciphers announced), 01:16:44 to 01:21:57 (two-time pad), 01:22:24 to 01:30:30 (practicality, Shannon's theorem), 01:30:52 to 01:37:02 (attack game, equivalence, worksheet). Exam remarks: `transcripts/EXAM_NOTES.md`.
- Unclear transcript spots, not used: 01:01:51 to 01:02:50 (garbled passage on probability update), 01:12:37 to 01:13:00 (garbled wording around the OTP guessing argument; only the plain $\tfrac12$ baseline is used), 01:24:36 ("ideal cipher where link").
