---
title: Perfect secrecy and stream ciphers
description: Shannon's perfect secrecy, the one-time pad, Shannon's key-length theorem, the attack-game definition, and the road to stream ciphers.
---

# Perfect secrecy and stream ciphers

**TL;DR**

- A **cipher** is a pair of functions: one scrambles a message with a key, the other unscrambles it. The definition only demands that decrypting gives the message back. It says nothing about security.
- **Perfect security (Shannon)** means that seeing the scrambled message tells the attacker nothing new about the original, except its length. Formally: for a random key, every message is equally likely to have produced the ciphertext you see.
- The **one-time pad** (XOR the message with a random key of the same length) is perfectly secure. It is malleable, and using a key twice is fatal (the "two-time pad").
- **Shannon's theorem**: a perfectly secure cipher needs a key space at least as big as the message space. Keys must be as long as messages, so practice uses weaker, computational notions.
- The **attack game** (guess which of two messages was encrypted, win probability at most $\tfrac12$) is an equivalent definition. Stream ciphers replace the pad with a generated one (next page).

::: exam

- The teacher said **nothing about what is examined** in lecture 1. No "learn this", no "skip this". The exam remarks that apply to the whole course are in the [exam guide](/exam-guide).
- The teacher stressed these ideas, which are safe to know cold: <span class="lec" tabindex="0" data-t="Lecture 1, 00:07:58">never design or implement your own cryptography</span>; <span class="lec" tabindex="0" data-t="Lecture 1, 01:16:15">ciphers do not give integrity</span>; <span class="lec" tabindex="0" data-t="Lecture 1, 01:17:23">never reuse an OTP key</span>; <span class="lec" tabindex="0" data-t="Lecture 1, 01:23:49">the key space must be at least as large as the message space</span>.
- On proofs: <span class="lec" tabindex="0" data-t="Lecture 1, 01:09:16">"we don't really care about proving the stuff"</span>, a proof is "a vehicle for understanding" the objects. Know why each statement is true, not the exact wording of the proof. (The explicit "do not memorize proofs" remark is about the group theory and RSA part, lecture 8 at 00:05:06.)
- <span class="lec" tabindex="0" data-t="Lecture 2, 01:25:41">The hardest exam task is a security reduction</span>. Worksheet 1 assignment 2 is the first small example of reasoning about an adversary against a definition.
- <span class="lec" tabindex="0" data-t="Lecture 12, 01:42:54">Exam problems will be simpler than the worksheets</span>, but some ask you to think. For this page, the worksheet 1 style "is this cipher perfectly secure? count keys" is the natural exercise.

:::

## Ciphers and the setting
<span class="exam-tag must">Must know</span>

Alice wants to send Bob a message over a channel that an eavesdropper can read. ("Sending" may also mean storing a file for later.) Without a secret, anyone could read it. So Alice and Bob share a secret, a **key**. This is the *symmetric* setting: both use the same key. It is the first half of the course. The asymmetric setting comes later.

The idea is simple. Alice **encrypts** the message with the key and sends the scrambled result, the **ciphertext**. Bob **decrypts** it with the same key and gets the message back. The eavesdropper sees only the ciphertext.

We need names for the three sets involved. $\mathcal K$ is the set of possible keys, $\mathcal M$ the set of possible messages, $\mathcal C$ the set of possible ciphertexts. All three are finite.

::: definition Cipher

A (symmetric) **cipher** over $(\mathcal K, \mathcal M, \mathcal C)$ is a pair of computable functions $E : \mathcal K \times \mathcal M \to \mathcal C$ (encryption) and $D : \mathcal K \times \mathcal C \to \mathcal M$ (decryption) such that

$$
\forall m \in \mathcal M\ \forall k \in \mathcal K : \quad D(k, E(k,m)) = m .
$$

Equivalently, $D(k,\cdot)$ is the inverse of $E(k,\cdot)$ for every $k$. The functions are normally required to be efficient.

:::

Read the formula as: for every message and every key, encrypting and then decrypting gives the message back. That is all. The definition asks for no security: a function that returns $m$ unchanged is a cipher.

::: pitfall

A cipher is **not** automatically secure. "Cipher" only means "decryption undoes encryption". Whether it hides anything is a separate question, and the rest of this page is about answering it.

:::

Finiteness is a formality. Messages have some maximal length, possibly astronomically large. The slides use bit-vectors: $\{0,1\}^\ell$ is the set of bit strings of length exactly $\ell$, and $\{0,1\}^{\le \ell}$ the strings of length at most $\ell$. Typically $\mathcal M = \{0,1\}^{\le \ell}$ for a huge $\ell$ and $\mathcal K = \{0,1\}^j$ with $j$ much smaller.

### Bit operations

Three operations on bit-vectors are used throughout the course.

- **XOR**, written $\oplus$: add bit by bit, with $1 \oplus 1 = 0$. For example $0110 \oplus 1010 = 1100$.
- **Addition modulo $2^\ell$**, written $\boxplus_\ell$. It is the same as unsigned addition in C: the result wraps around.
- **Rotations** $\mathrm{ROTL}(x,n)$ and $\mathrm{ROTR}(x,n)$ (also written $x \lll n$, $x \ggg n$). Bits that fall off one end re-enter on the other end. A shift, in contrast, fills with zeros and loses information.

::: lecture Lecture 1, 00:44:14

Rotating `1001` left by one gives `0011`: the first bit re-enters on the right. Primitives mostly use rotations because they are reversible and lose nothing. For addition mod $2^\ell$: `1110` (14) plus `0101` (5) is 19, which is 3 modulo 16. <span class="lec" tabindex="0" data-t="Lecture 1, 00:40:18">The XOR and addition examples are worked on the board here.</span>

:::

### Caesar's cipher

The slides' historical example is **Caesar's cipher**. Messages and ciphertexts are strings of letters $a, \dots, z$ of the same length $\ell$, and the key is a number $k \in \{0,\dots,25\}$. Shift every letter by $k$ positions.

::: lecture Lecture 1, 00:24:49

With key 4, E becomes I, A becomes E, L becomes P. It is only a toy to map the symbols of the definition onto something concrete. On why finite spaces are fine: <span class="lec" tabindex="0" data-t="Lecture 1, 00:22:29">no message will be longer than the number of atoms in the universe</span>.

:::

## What "secure" should mean
<span class="exam-tag idea">Know the idea</span>

Before a formal definition, ask what we want. The informal slide says: given $E(k,m)$, the adversary cannot extract any *statistical* information about $m$ without $k$. The teacher's handwriting next to this slide points at one exception, the length of $m$ (see below).

The lecture walks through why weaker requirements fail. Each fails for the same reason: some leaked piece may be exactly what matters.

::: lecture Lecture 1, 00:28:15

<span class="lec" tabindex="0" data-t="Lecture 1, 00:28:15">"Recover only 90% of the message"</span> is bad, and so is "recover one bit": the answer to a military message "attack tomorrow, yes or no" is one bit. An attack that recovers the message for only 5% of ciphertexts is still bad, since that 5% may carry the crucial information.

A success rate of $2^{-100}$ is different: the adversary would need about $2^{100}$ intercepted messages for one success. The teacher calls this <span class="lec" tabindex="0" data-t="Lecture 1, 00:34:11">practically secure</span> and would be happy with exponent 200. Such statements are fuzzy, which is the reason to state requirements mathematically and prove them.

Message **length** leaks, e.g. a yes/no answer has a known length. This is accepted: the usual fix is padding to fixed sizes, and length-based leaks are side-channel attacks, which the course does not cover.

:::

## Probability toolkit
<span class="exam-tag idea">Know the idea</span>

The definitions need only discrete probability. This section recalls the few facts used later. If you know probability, skim the boxes.

### Basic words

A **probability space** is a finite set $\Omega$ of outcomes with a distribution $d : \Omega \to [0,1]$ whose values sum to 1. An **event** is a set $E \subseteq \Omega$ of outcomes, and its probability is the sum of the outcome probabilities. Example: roll a fair die. $\Omega = \{1,\dots,6\}$, each outcome has probability $\tfrac16$, and the event "even" $= \{2,4,6\}$ has probability $\tfrac12$.

Two events are **independent** if knowing one does not change the chance of the other: $\mathbb P(E_1 \cap E_2) = \mathbb P(E_1)\,\mathbb P(E_2)$.

### Conditional probability

How likely is $E$ once we know that $F$ happened? Restrict attention to the outcomes in $F$.

::: definition Conditional probability

For $\mathbb P(F) > 0$:
$$
\mathbb P(E \mid F) = \frac{\mathbb P(E \cap F)}{\mathbb P(F)} .
$$

:::

Die example: given that the roll is even, $\mathbb P(\text{six} \mid \text{even}) = \dfrac{1/6}{1/2} = \tfrac13$. Among the three even outcomes, six is one.

### Law of total probability

The problem: an event is hard to compute directly, but easy once you split into cases. Cut the outcomes into parts that do not overlap and cover everything (a **partition**), compute the event inside each part, and add up.

::: definition Law of total probability

If $B, C$ partition $\Omega$ with positive probabilities, then $\mathbb P(A) = \mathbb P(B)\,\mathbb P(A \mid B) + \mathbb P(C)\,\mathbb P(A \mid C)$.

More generally $\mathbb P(E \mid F) = \sum_i \mathbb P(F_i \mid F)\,\mathbb P(E \mid F_i)$ for a partition $F_1,\dots,F_k$ of $F$.

:::

Die example: let $A$ = "roll a six", $B$ = even, $C$ = odd. Then $\mathbb P(A) = \tfrac12 \cdot \tfrac13 + \tfrac12 \cdot 0 = \tfrac16$, as it should be.

The law is the main tool in later reductions: split by "what happened in this branch" and bound each branch.

::: lecture Lecture 1, 00:50:42

The teacher expects the law of total probability to appear constantly in the worksheet solutions, as in "decompose by the if-branch and the else-branch", provided the events form a partition.

:::

## Shannon's perfect secrecy
<span class="exam-tag must">Must know</span>

**The problem.** We want to say "the ciphertext reveals nothing about the message". How do we turn that into a testable statement?

**The idea.** Think of the attacker's belief. Before seeing anything, every message is equally plausible to it. After seeing the ciphertext $c$, the belief should not change: every message must still be equally plausible. In the key-counting view, this means that for a given $c$, every message must be produced by the same share of keys.

::: lecture Lecture 1, 01:03:33

The die analogy for why this is the right requirement. You expect a fair die. If ten rolls in a row show six, you update your belief and suspect a loaded die. Before seeing the ciphertext, the adversary considers all (well-formed) messages equally likely. Perfect secrecy says that after seeing $c$ the adversary has nothing to update: every message is still equally likely.

Real English messages are not equally likely, but <span class="lec" tabindex="0" data-t="Lecture 1, 01:05:14">the requirement is about the adversary's belief not changing</span>. The teacher calls this <span class="lec" tabindex="0" data-t="Lecture 1, 01:05:59">"the best explanation I can give"</span> and promises the attack-game definition as a second view.

:::

### Counting keys

Pick the key $k$ uniformly from $\mathcal K$, so each key has probability $1/|\mathcal K|$. For a message $m$ and a ciphertext $c$, collect the keys that turn $m$ into $c$:

$$
K(m,c) = \{\, k \in \mathcal K \mid E(k,m) = c \,\}.
$$

::: definition Perfect security (Shannon)

A cipher $(E,D)$ over $(\mathcal K, \mathcal M, \mathcal C)$ is **perfectly secure** if for every $m, m' \in \mathcal M$ and every $c \in \mathcal C$

$$
\mathbb P\bigl(K(m,c)\bigr) = \mathbb P\bigl(K(m',c)\bigr).
$$

:::

What it means. Since the key is uniform, $\mathbb P(K(m,c)) = |K(m,c)|/|\mathcal K|$. So the test is **counting keys**: $|K(m,c)|$ must not depend on $m$. In words: given $c$, all plaintexts are equally likely to have produced it when $k$ is random.

A toy example. Take 2-bit messages, 2-bit keys, and $E(k,m) = m \oplus k$. The table shows the ciphertext for every pair:

| | $k=00$ | $k=01$ | $k=10$ | $k=11$ |
|---|---|---|---|---|
| $m=00$ | $00$ | $01$ | $10$ | $11$ |
| $m=01$ | $01$ | $00$ | $11$ | $10$ |
| $m=10$ | $10$ | $11$ | $00$ | $01$ |
| $m=11$ | $11$ | $10$ | $01$ | $00$ |

Fix the ciphertext $c = 11$. Look for $11$ in each row: it appears exactly once per row (key $11$, $10$, $01$, $00$ for the four messages). So $|K(m, 11)| = 1$ for every $m$, and the probability is $\tfrac14$ for each message. The same holds for every other ciphertext. This cipher is perfectly secure, and it is the one-time pad for $\ell = 2$.

Caesar's cipher is not perfectly secure. Fix a ciphertext $c$: only plaintexts that are a shift of $c$ can produce it, so $K(m,c) = \emptyset$ for all other $m$, while for a shift of $c$ it has one element. (The counting argument here follows directly from the definition, not from the lecture. The slides leave the "Illustration on Caesar's cipher" slide as a picture, and <span class="lec" tabindex="0" data-t="Lecture 1, 01:06:13">the lecture skips it</span>.)

::: pitfall

Fixing $c$ and comparing across *messages* is the point. A cipher where some key happens to map $m$ to $c$ is not enough. It must be equally many keys for every $m$. A message with zero keys for $c$ is ruled out by seeing $c$, and that is a leak.

:::

## The one-time pad
<span class="exam-tag must">Must know</span>

**The problem.** Is perfect security achievable at all?

**The idea.** Yes. Use one fresh random key bit for every message bit. XOR hides each bit completely, because a random coin flip is added to it.

::: definition One-time pad (OTP)

$\mathcal M = \mathcal C = \mathcal K = \{0,1\}^\ell$, with
$$
E_{\mathrm{OTP}}(k,m) = m \oplus k, \qquad D_{\mathrm{OTP}}(k,c) = c \oplus k .
$$

:::

**Correctness.** $D(k, E(k,m)) = (m \oplus k) \oplus k = m \oplus (k \oplus k) = m$, since $x \oplus x = \vec 0$ (all zeros) and $\oplus$ is associative. The teacher's handwriting on the slide shows exactly this.

Example with $\ell = 4$: $m = 0110$, $k = 1010$. Then $c = 0110 \oplus 1010 = 1100$. Decrypting: $1100 \oplus 1010 = 0110$. The message is back.

::: definition Theorem 2

The OTP is perfectly secure.

:::

*Proof.* Fix $m$ and $c$. The equation $m \oplus k = c$ determines each bit of $k$: bit $j$ of $k$ must equal $m[j] \oplus c[j]$. So exactly one key, $k = m \oplus c$, lies in $K(m,c)$, and

$$
\mathbb P\bigl(K(m,c)\bigr) = \frac{1}{|\mathcal K|} \quad \text{for all } m, c .
$$

This does not depend on $m$. $\square$

The 2-bit table above is this proof in action: every ciphertext appears exactly once in every row.

::: lecture Lecture 1, 01:09:16

The proof is one line, and the teacher says proofs are there for understanding. Intuition: every key bit is a fresh coin that masks a message bit. <span class="lec" tabindex="0" data-t="Lecture 1, 01:11:43">Unless the adversary knows the coin, it cannot tell the original bit.</span> With a one-bit message, the best guess succeeds with probability $\tfrac12$, which is the baseline everybody gets from random guessing.

:::

Choose two messages and a key distribution to compare what an eavesdropper sees for each one.

<PadLab part="secrecy" />

### Malleability
<span class="exam-tag must">Must know</span>

The OTP gives secrecy and nothing else. Look at what an attacker can do without the key. Flipping bit $j$ of $c$ flips bit $j$ of $m$ after decryption, so an attacker can make targeted changes to the plaintext without decrypting.

Example with the numbers above: $c = 1100$ decrypts to $0110$ (the number 6). Flip the last bit of $c$ to get $1101$. It decrypts to $1101 \oplus 1010 = 0111$, the number 7. The attacker changed the value by one without knowing the key or the message.

::: pitfall

Perfect secrecy is not integrity. A perfectly secure cipher can still let an attacker change what the receiver reads, and the receiver notices nothing. The repair is the subject of the [MACs](/topics/06-macs) and [authenticated encryption](/topics/07-authenticated-encryption) pages.

:::

::: lecture Lecture 1, 01:14:25

Boneh's textbook example, told by the teacher. Employee payrolls are stored OTP-encrypted on a server you can access. Somewhere is a 16-bit field with your bonus. You do not know its value, but flipping a chosen bit of that range in the ciphertext flips the same bit after decryption. The teacher says this raises the bonus by $2^{16}$ (strictly, flipping the bit of weight $2^j$ changes the value by $\pm 2^j$, and raises it if that bit was 0).

The lesson: each primitive has its own objective, and you must not rely on a primitive for an objective it was not designed for. <span class="lec" tabindex="0" data-t="Lecture 1, 01:16:15">Ciphers do not provide integrity.</span>

:::

### Key reuse: the two-time pad
<span class="exam-tag must">Must know</span>

The "one-time" in the name is a rule. What goes wrong with two messages under the same key? Say $c_1 = m_1 \oplus k$ and $c_2 = m_2 \oplus k$. XOR the two ciphertexts:

$$
c_1 \oplus c_2 = (m_1 \oplus k) \oplus (m_2 \oplus k) = m_1 \oplus m_2 .
$$

The key cancels, so the randomness of the key is gone. What remains is the XOR of two natural-language texts, which keeps their statistical structure.

Example: $m_1 = 0110$, $m_2 = 0011$, $k = 1010$. Then $c_1 = 1100$ and $c_2 = 1001$. The attacker computes $c_1 \oplus c_2 = 0101$, and indeed $m_1 \oplus m_2 = 0110 \oplus 0011 = 0101$. If the attacker guesses a piece of $m_1$, say all of it, then $m_2 = 0101 \oplus 0110 = 0011$ comes out, and so does the key: $k = c_1 \oplus m_1 = 1010$.

::: pitfall

Used once, the OTP is perfectly secure. Used twice with the same key, it is not a perfect cipher any more. Never reuse a pad.

:::

::: lecture Lecture 1, 01:18:38

If $m_1, m_2$ are encoded English, frequent trigrams such as "THE" will sometimes align in $m_1 \oplus m_2$ and show a detectable pattern. <span class="lec" tabindex="0" data-t="Lecture 1, 01:19:41">That reveals part of the key and, with guessing, the rest.</span>

The historical case is the <span class="lec" tabindex="0" data-t="Lecture 1, 01:17:43">Venona project</span>: US agencies broke Soviet traffic because the Soviets reused pads in a cyclic scheme. Recovering a message bit from a single OTP ciphertext means recovering the corresponding key bit, which is itself random, so <span class="lec" tabindex="0" data-t="Lecture 1, 01:21:43">nothing is learned from one ciphertext alone</span>.

:::

Try the reuse yourself: encrypt two messages under one key, then slide a guessed word along the xor of the ciphertexts.

<PadLab part="reuse" />

Modern modes that reuse a keystream fail in the same way: see the pitfalls on the [modes of operation](/topics/04-modes-of-operation) page.

## Shannon's theorem: keys must be long
<span class="exam-tag must">Must know</span>

**The problem.** The OTP key is as long as the message. Could a cleverer perfectly secure cipher use a shorter key?

**The answer is no.** The idea is pigeonholes: with too few keys, some message cannot reach some ciphertext, and an attacker who sees that ciphertext rules the message out.

A toy example. Messages: 2-bit strings (4 of them). Keys: one bit, so only 2 keys. Let $E(k,m) = m \oplus kk$, where $kk$ is the key bit written twice ($k=0$ gives mask $00$, $k=1$ gives mask $11$). Fix $c = 00$. Message $00$ reaches it with key $0$, message $11$ reaches it with key $1$, and messages $01$, $10$ cannot reach it at all. So $|K(00,00)| = 1$ but $|K(01,00)| = 0$: not perfectly secure. With 2 keys the ciphertext $00$ can come from at most 2 messages.

::: definition Theorem 3 (Shannon)

If $(E,D)$ is perfectly secure over $(\mathcal K, \mathcal M, \mathcal C)$, then $|\mathcal K| \ge |\mathcal M|$.

:::

*Proof (by contradiction).* Suppose $|\mathcal K| < |\mathcal M|$.

1. Pick any $m$ and $k$, and let $c = E(k,m)$. Then $k \in K(m,c)$, so $\mathbb P(K(m,c)) > 0$.
2. Let $\mathcal M^{-1}(c) = \{m' \mid \exists k : E(k,m') = c\}$, the messages that can produce $c$. Each such $m'$ uses some key $k$ with $E(k,m') = c$. Two different messages cannot use the same key for the same $c$, otherwise $D(k,c)$ would be ambiguous. So $|\mathcal M^{-1}(c)| \le |\mathcal K|$.
3. Because $|\mathcal K| < |\mathcal M|$, some message $m_{\mathrm{out}} \in \mathcal M \setminus \mathcal M^{-1}(c)$ exists. It cannot be encrypted to $c$ by any key, so $\mathbb P(K(m_{\mathrm{out}}, c)) = 0 \ne \mathbb P(K(m,c))$.

This violates the definition. $\square$

The teacher's handwritten version on the slide has the same three steps (the set $\mathcal M^{-1}$, its size at most $|\mathcal K|$, a message outside it).

::: pitfall

"Almost OTP with a short key" is not perfectly secure, however random the key looks. The theorem is about counting, not about how good the key is.

:::

::: lecture Lecture 1, 01:22:24

Practical consequence: in the OTP the key has the length of the message, and in symmetric cryptography it must be exchanged beforehand. Terabytes of daily Internet traffic cannot be secured by pre-arranging terabytes of key.

It is acceptable for high-stakes uses. The example is the Washington to Moscow <span class="lec" tabindex="0" data-t="Lecture 1, 01:22:56">"red line"</span>, a teletype link that used a one-time pad, where diplomats carried tapes of key in suitcases between the cities. Shannon's theorem is an impossibility result: secure ciphers exist, but their keys must be long. So the course moves to <span class="lec" tabindex="0" data-t="Lecture 1, 01:30:19">less restrictive notions of security</span>, covered from the next lecture on.

:::

## Stream ciphers: the bridge
<span class="exam-tag idea">Know the idea</span>

The slides of this lecture do not define stream ciphers. The lecture only announces them: a whole class of practical ciphers is based on the OTP idea, called stream ciphers, covered in the next lecture.

::: lecture Lecture 1, 01:13:43

Stream ciphers are not perfectly secure, unlike the OTP, but most observations about the OTP carry over to them: malleability, and never reusing the key stream.

:::

The idea follows from Shannon's theorem, and is standard textbook material. A short key cannot give perfect secrecy. So replace the truly random pad by a **pseudorandom** one: a generator $G$ expands a short key $k$ into a long stream $G(k)$ that only *looks* random. The cipher is then

$$
E_G(k,m) = m \oplus G(k)[..\mathrm{len}(m)], \qquad D_G(k,c) = c \oplus G(k)[..\mathrm{len}(c)].
$$

Only as many keystream bits are used as the message has (this is Definition 5 on the `02_security_theory` slides). Security is then only computational: it holds if nobody efficient can tell $G(k)$ from a random pad. Making this precise (pseudorandom generators, negligible functions, semantic security) is the work of the [semantic security and PRGs](/topics/02-semantic-security) page. <!-- Checked against slides/02_security_theory.txt (Definition 5) and page 2: formula matches. It is not on deck 01. -->

## The attack-game definition
<span class="exam-tag must">Must know</span>

**The problem.** Shannon's definition is easy to compute with but does not describe an attacker. How do we say the same thing as a game?

**The idea.** Let the adversary choose two messages. The challenger encrypts one of them, picked by a secret coin flip. If the ciphertext reveals anything, the adversary can tell which one was encrypted. A perfectly secure cipher gives it nothing better than guessing. This is also the template for almost every later security definition in the course.

::: definition Perfect security attack game

Against a cipher $(E,D)$ over $(\mathcal K, \mathcal M, \mathcal C)$:

1. The challenger samples $k \xleftarrow{R} \mathcal K$ and $b \xleftarrow{R} \{0,1\}$ uniformly. Both stay secret. (The arrow with $R$ means "sampled uniformly at random".)
2. The adversary crafts two messages $m_0, m_1 \in \mathcal M$ with $|m_0| = |m_1|$ and sends them.
3. The challenger computes $c \leftarrow E(k, m_b)$ and sends $c$ back.
4. The adversary analyses $c$ and outputs a guess $g \in \{0,1\}$. It **wins** if $g = b$.

:::

::: definition Perfect security (attack game)

$(E,D)$ is perfectly secure if every adversary wins with probability at most $\tfrac12$.

:::

Guessing at random gives exactly $\tfrac12$, so $\tfrac12$ is the baseline.

A toy break. Use the weak cipher from the last section: 2-bit messages, one key bit, $E(k,m) = m \oplus kk$. The adversary sends $m_0 = 00$ and $m_1 = 01$. If $b = 0$, the ciphertext is $00$ or $11$. If $b = 1$, it is $01$ or $10$. The two sets are disjoint, so the adversary reads $b$ off the ciphertext and wins every time. Probability $1 > \tfrac12$, so the cipher is not perfectly secure.

::: lecture Lecture 1, 01:35:27

A student asked why "exactly $\tfrac12$": an adversary that is good at the cipher but deliberately flips its answer would win with less than $\tfrac12$. Flipping the guess again turns that into an adversary that wins with more. So what matters is the distance from $\tfrac12$ (the student's point, which the teacher confirms), and for a perfectly secure cipher the win probability is exactly $\tfrac12$.

The teacher notes that <span class="lec" tabindex="0" data-t="Lecture 1, 01:33:45">the adversary has full control of the messages</span>, can embed any statistical or algebraic structure, and only has to learn enough to tell the two apart. The definition is easier to feel as a model of an adversary, while Shannon's is <span class="lec" tabindex="0" data-t="Lecture 1, 01:36:05">easier to work with</span>.

:::

::: definition Theorem 4

A cipher is perfectly secure in Shannon's sense if and only if it is perfectly secure in the attack-game sense.

:::

The two directions, in outline.

**Shannon $\Rightarrow$ attack game** (shown "next time" in the lecture). Fix a message $m_{\mathrm{fixed}}$. The map $\delta(c) = \mathbb P(K(m_{\mathrm{fixed}}, c))$ is a probability distribution over $\mathcal C$ (the slides' Lemma). It sums to $1$ because every key sends $m_{\mathrm{fixed}}$ to exactly one ciphertext, so the sets $K(m_{\mathrm{fixed}},c)$ partition $\mathcal K$.

By perfect security, $E(k, m)$ has the same distribution $\delta$ for every $m$. So in the real game the ciphertext has distribution $\delta$ whether $b = 0$ or $b = 1$: this is the slides' **cheating game**, where the challenger just sends $c \sim \delta$. In it, $c$ carries no information about $b$, so every adversary wins with probability exactly $\tfrac12$.

**Attack game $\Rightarrow$ Shannon.** Contraposition, worksheet 1 assignment 2, below.

### Worksheet 1: the adversary from a bad cipher
<span class="exam-tag must">Must know</span>

The task: if a cipher is not perfectly secure in Shannon's sense, build an adversary that wins the game with probability above $\tfrac12$. (Then a cipher that is secure in the game must be Shannon-secure.)

Assume $E$ is not perfectly secure. Then some $M, M'$ and $C$ have $\mathbb P(K(M,C)) > \mathbb P(K(M',C))$, i.e. more keys map $M$ to $C$ than $M'$. The adversary $A$:

- Phase 2: $m_0 = M$, $m_1 = M'$.
- Phase 4: if $c \ne C$, guess uniformly at random. If $c = C$, output $0$.

The idea: when $c = C$, message $M$ is the likelier source, because more keys lead there. So bet on $M$.

By the law of total probability,
$$
\begin{aligned}
\mathbb P(A \text{ wins}) &= \mathbb P(A \text{ wins} \mid c = C)\,\mathbb P(c = C) \\
&\quad + \mathbb P(A \text{ wins} \mid c \ne C)\,\mathbb P(c \ne C).
\end{aligned}
$$
The second conditional probability is $\tfrac12$. Given $c = C$, the used key lies in $K(M,C) \cup K(M',C)$ and is uniform there, and $K(M,C)$ is the larger part, so $A$ wins with probability $> \tfrac12$. The sum is therefore $> \tfrac12\bigl(\mathbb P(c=C) + \mathbb P(c \ne C)\bigr) = \tfrac12$.

Check on the toy cipher ($E(k,m) = m \oplus kk$ on 2-bit messages). Take $M = 00$, $M' = 01$, $C = 00$. Then $|K(M,C)| = 1 > 0 = |K(M',C)|$. Case $c = 00$: it occurs only if $b = 0$ and $k = 0$, so $\mathbb P(c = 00) = \tfrac12 \cdot \tfrac12 = \tfrac14$, and $A$ outputs $0$ and is right. Case $c \ne 00$: probability $\tfrac34$, a random guess is right half the time. Total: $\tfrac14 \cdot 1 + \tfrac34 \cdot \tfrac12 = \tfrac58 > \tfrac12$.

::: pitfall

The solution points out a trap: $\mathbb P(K(M,C) \mid c = C)$ in the attack game is a different measure than the plain key-sampling measure $\mathbb P_{k \leftarrow \mathcal K}$ used in Shannon's definition. The argument works because only keys in $K(M,C) \cup K(M',C)$ are possible given $c = C$. Keep the two measures apart.

:::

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

::: pitfall

- **A cipher is not automatically secure.** The definition only needs $D(k,E(k,m)) = m$. Worksheet items b, c and e are legal ciphers that are insecure.
- **OTP key reuse** gives $c_1 \oplus c_2 = m_1 \oplus m_2$. Never use a pad twice.
- **OTP is malleable.** Perfect secrecy is not integrity.
- **Perfect secrecy needs $|\mathcal K| \ge |\mathcal M|$.** "Almost OTP with a short key" is not perfectly secure, however random the key looks.
- **Length leaks.** Perfect security hides content, not length. The game demands $|m_0| = |m_1|$ for that reason.
- **Wrong measure.** In the equivalence proof, keep the key-sampling measure of Shannon's definition apart from the measure of the whole attack game.
- **Do not roll your own crypto.** Use standardized libraries, which are <span class="lec" tabindex="0" data-t="Lecture 1, 00:08:50">"probably the best thing we can get"</span>.

:::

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
