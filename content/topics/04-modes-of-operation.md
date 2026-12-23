---
title: Modes of operation
description: ECB, CBC and CTR, CPA security, why deterministic encryption fails, and probabilistic and nonce-based encryption.
---

# Modes of operation

**TL;DR**

- A **mode** turns a block cipher into a cipher for long messages. ECB encrypts block by block and leaks repeated blocks; CBC chains blocks; CTR turns the block cipher into a stream cipher.
- **CPA security**: many messages under one key, with chosen plaintexts. It is the semantic security game played for $q$ rounds with one key and one secret bit.
- **No deterministic cipher is CPA secure** (submit $m, m$, then $m, m'$). Encryption must be randomized or nonce-based.
- Randomized CBC and CTR are CPA secure. CBC needs an unpredictable $IV$, not just a fresh one.
- Nonce-based CBC encrypts the nonce under a second key first. Nonce-based CTR requires every nonce to be a multiple of $n$, the maximal number of blocks per message.

::: exam

- The teacher gave no list of "learn this by heart" items for modes. What the teacher did say: incorrect use of **CBC padding** can cause security problems (*Lecture 4, 01:03:37*), and homework 1 is a padding-oracle attack on it (*Lecture 9, 00:53:38 and 00:54:03*). One exam question replays the homeworks, asking how you would solve them and what the key aspects are. *(Lecture 4, 01:03:37 and 01:39:47)*
- Read the **counter-mode security proof** in worksheet 4 ("I really encourage you to do so"). It is a worked example of the reduction style the hardest exam task asks for. *(Nonce video, 00:17:22; Lecture 2, 01:25:41)*
- Do not mix up probabilistic and nonce-based encryption. They look alike but need different treatment. *(Lecture 4, 01:23:19 and 01:36:33)*
- Exam problems are simpler than the worksheets, but some ask you to think. *(Lecture 12, 01:42:13)*
- There was no remark about memorizing the bounds in the security theorems. A safe approach: rather than the exact constants, know what each symbol means ($\varepsilon$, $q$, $n$, $|\mathcal X|$) and why the bounds grow with the number of blocks.

:::

## ECB: the baseline that fails
<span class="exam-tag idea">Know the idea</span>

A block cipher $\mathcal E = (E, D)$ over $(\mathcal K, \mathcal X)$ with $\mathcal X = \{0,1\}^\ell$ handles one block. Messages are sequences of blocks, $\mathcal X^{\le n}$. **ECB** applies $E(k,\cdot)$ to each block independently, so equal plaintext blocks give equal ciphertext blocks and the pattern of the plaintext shows through. The slides' real-world example: in spring 2020, researchers found that Zoom used one AES-128 key in ECB mode for all participants of a meeting.

In theory ECB is semantically secure if no block repeats inside any message; the attack from the block-cipher lecture submits one message with two equal blocks and one with two different blocks.

::: lecture Lecture 4, 00:47:08

If all inputs to a block cipher are distinct, its outputs look like independent random blocks, "something like a one-time pad". The two modes below both try to keep the block cipher inputs from repeating.

:::

## CBC and CTR
<span class="exam-tag must">Must know</span>

**CBC (cipher block chaining).** Split the padded message into blocks $x_1, \dots, x_j$. Start with the initialization vector $y_0 = IV$ and chain:

$$
y_i = E(k,\, y_{i-1} \oplus x_i), \qquad c = y_1 \,\|\, y_2 \,\|\, \cdots \,\|\, y_j .
$$

Decryption needs the inverse block operation $D$ and the same $IV$:

$$
x_i = D(k, y_i) \oplus y_{i-1}, \qquad y_0 = IV .
$$

Each plaintext block is masked by the previous ciphertext block before it enters the block cipher. The $IV$ is public, but sender and receiver must agree on it. CBC works only on full blocks, so the message must be padded (next section).

::: lecture Lecture 4, 00:53:47

Without the chaining this would be ECB. XORing each input with the previous ciphertext block, which looks like random noise, makes repeated block cipher inputs very unlikely, so CBC "simulates ECB with a probabilistic guarantee" of no repeats. The receiver can remove the noise because the cipher computed it deterministically. The $IV$ is the noise for the first block.

:::

**CTR (counter mode).** CTR uses the block cipher only in the forward direction, as a pseudorandom generator. Write $[i]_{\mathcal X}$ for the number $i$ as a bit vector of block length and $\boxplus$ for addition modulo $2^\ell$ (the counter wraps around). The keystream blocks and the encryption are

$$
z_i = E\bigl(k,\; IV \boxplus [i-1]_{\mathcal X}\bigr), \qquad c_i = x_i \oplus z_i .
$$

(The slides count the keystream from $i = 0$; this page counts blocks from 1, so $z_1$ uses the counter $IV$ itself.) Decryption is the same XOR, $x_i = c_i \oplus z_i$, using $E$, not $D$.

::: lecture Lecture 4, 00:59:19

A truly random keystream could repeat a block, a CTR keystream cannot, since every block comes from a different counter value. An adversary using that difference needs a repeat in a random keystream, which has probability about $2^{-128}$ per pair. This is the intuition behind the CTR proof.

:::

**CBC against CTR.**

| | CBC | CTR |
|---|---|---|
| Padding | needed (PKCS #7 is the usual choice) | not needed: discard unused keystream bits |
| Parallel | decryption only | encryption and decryption |
| Block cipher direction | $E$ to encrypt, $D$ to decrypt | $E$ only |
| Requirement on the $IV$ for CPA security | unpredictable | weaker (see below) |

The slides quote Bernstein: "CTR is all that you should be doing with AES", but only if you care about confidentiality alone. CBC survives as a building block for MACs, because its last block depends on the whole plaintext (*Lecture 4, 01:07:29*).

## Padding for CBC
<span class="exam-tag must">Must know</span>

CBC needs a multiple of the block length. The usual scheme is **PKCS #7**: if $r$ bytes are missing, append $r$ bytes, each with the value $r$ (three missing bytes: append `03 03 03`). The receiver decrypts, reads the last byte $r$, and removes the last $r$ bytes. If the message already fills the last block, a **whole block** of padding is still appended (for 16-byte blocks, 16 bytes of value `0x10`), so that the receiver always removes something and the scheme is unambiguous.

The teacher notes that incorrect use of padding can lead to security problems (*Lecture 4, 01:03:37*) and mentions a homework aimed at CBC padding (01:03:46). Lecture 9 confirms that homework 1 is a padding-oracle attack ("as we did in homework one", 00:53:38; "the same as homework one, some sort of padding oracle", 00:54:03). See [homeworks](/exam/homeworks). Be able to apply the rule and explain what the decryptor does with the last block.

## Security of one-time use: semantic security
<span class="exam-tag idea">Know the idea</span>

If the block cipher is $\varepsilon$-secure (as a PRP), then for any fixed $IV$ both CBC and CTR are semantically secure (Theorems 1 and 2). For CTR, $\delta = 2\varepsilon + \frac{n^2}{2|\mathcal X|}$ with $n$ the maximal number of blocks per message. The second term is the chance of a repeated block, the only way a real keystream differs from a one-time pad.

::: lecture Lecture 4, 01:09:41

The penalty term grows with the number of blocks the adversary sees, so keys have a limited lifetime. With $|\mathcal X| = 2^{128}$ and $n = 2^{32}$ blocks the term is still below $2^{-64}$. Fix the attack probability you tolerate, and the bound tells you how many blocks you may encrypt before agreeing on a new key.

:::

Semantic security covers a single message. The next sections strengthen the definition.

## The CPA attack game
<span class="exam-tag must">Must know</span>

A session sends many messages under one key, and an adversary can often make the sender encrypt text of its choosing: the slides give staged maneuvers in WWII, an e-mail the victim forwards, and a paid online ad whose encrypted delivery can be observed. Semantic security models neither many messages nor this influence.

::: lecture Lecture 4, 01:16:02

Semantic security is not chosen plaintext even though the adversary picks two messages: it cannot force the challenger to encrypt a specific one, and it must guess right after its single ciphertext. In the CPA game the adversary may choose $m_0^j = m_1^j$, which forces the encryption of exactly that plaintext (01:19:40). In some round the two messages must differ, or there is nothing to learn.

:::

**CPA attack game** against a cipher $(E, D)$ over $(\mathcal K, \mathcal M, \mathcal C)$. The challenger samples $k \in \mathcal K$ and $b \in \{0,1\}$ uniformly; the adversary learns neither and announces the number of rounds $q$. In round $1 \le j \le q$ the adversary computes (adaptively, possibly randomized) two messages $m_0^j, m_1^j$ of equal length; the challenger answers with $c^j \leftarrow E(k, m_b^j)$. Finally the adversary outputs $g \in \{0,1\}$ and wins if $g = b$. The same $k$ and $b$ are used in every round.

<GameStepper game="cpa" />

**Definition (CPA advantage).** $\mathrm{Adv}_{\mathrm{CPA}}(\mathcal E, A) = \Pr[A \text{ wins}] - \tfrac12$.

**Definition (CPA secure).** $\mathcal E$ is $\varepsilon$-CPA secure if every efficient adversary has $\mathrm{Adv}_{\mathrm{CPA}}(\mathcal E, A) \le \varepsilon$. It is CPA secure if $\varepsilon$ is negligible.

An adversary is **$q$-bounded** if it plays at most $q$ rounds. The security theorems below are stated for $q$-bounded adversaries.

## Deterministic ciphers are never CPA secure
<span class="exam-tag must">Must know</span>

**Fact.** No deterministic cipher can be CPA secure. Take a two-round adversary:

- Round 1: $m_0^1 = m_1^1 = m$, any message. It receives $c^1 = E(k, m)$.
- Round 2: $m_0^2 = m$ and $m_1^2 = m'$, with $m' \ne m$ of the same length. It receives $c^2 = E(k, m_b^2)$.
- Guess $g = 0$ if $c^1 = c^2$, otherwise $g = 1$.

If $b = 0$ then $c^2 = E(k, m) = c^1$. If $b = 1$ then $c^2 = E(k, m') \ne c^1$, since a correct cipher never maps two different messages to the same ciphertext under one key. So $A$ always wins and has advantage $\tfrac12$, the maximum.

<GameStepper game="cpa-deterministic" />

ECB, CBC with a fixed $IV$ and CTR with a fixed $IV$ are all deterministic, so none is CPA secure. The slides offer two ways out, both changing what a "cipher" is: **probabilistic** and **nonce-based** encryption.

::: lecture Lecture 4, 01:23:19

Textbooks and specifications blur the two ("random", "nonce", "non-repeating" are used loosely). They are often realized similarly but need different treatment, and CBC is where the difference matters.

:::

## Probabilistic CBC and CTR
<span class="exam-tag must">Must know</span>

A **probabilistic cipher** has an encryption algorithm that is randomized: $E : \mathcal K \times \mathcal M \to \mathcal D(\mathcal C)$, where $\mathcal D(S)$ is the set of probability distributions over $S$. Decryption stays deterministic and must still invert every possible ciphertext.

For $M \in \{\mathrm{CBC}, \mathrm{CTR}\}$ the **probabilistic $M$ mode** $\mathcal E^P_M$ does the following. $E^P_M(k, m)$ samples $IV \in \mathcal X$ uniformly (with high-quality randomness, in particular for CBC), computes $e = E_{M(IV)}(k, m)$ and outputs $c = IV \,\|\, e$. $D^P_M(k, c)$ reads the first block as the $IV$ and decrypts the rest with it. The $IV$ travels in the clear with the ciphertext: it is not secret, but it must be unpredictable to the adversary.

::: lecture Lecture 4, 01:26:22

The $IV$ is like a per-message extension of the key, but not part of it, since it is visible next to the ciphertext. It should come from the same kind of high-entropy source as the key, and be truly random in the probabilistic modes (01:36:57).

:::

### Predictable IV breaks CBC

If the adversary can predict the next $IV$, CBC is not CPA secure. Write $IV_1, IV_2$ for the $IV$ values of rounds 1 and 2. The adversary knows $IV_1$ because it is sent along with $c^1$, and it can predict $IV_2$.

- Round 1: $m_0^1 = m_1^1 = 0^\ell$, a single zero block. The first ciphertext block is $c^1 = E(k, IV_1 \oplus 0^\ell) = E(k, IV_1)$.
- Round 2: $m_0^2 = IV_1 \oplus IV_2$, and $m_1^2$ any other block. If $b = 0$, the block cipher input is $IV_2 \oplus IV_1 \oplus IV_2 = IV_1$, so $c^2 = E(k, IV_1) = c^1$.
- Guess $b = 0$ if the first ciphertext blocks of $c^1$ and $c^2$ are equal, else $b = 1$.

If $b = 1$ the input differs from $IV_1$, so $E(k,\cdot)$ being a permutation gives a different block. The adversary wins with probability 1.

::: lecture Lecture 4, 01:35:11

The $IV$ is public, yet it must be unpredictable. So plain CBC with a nonce as $IV$ (a counter $0, 1, 2, \dots$ or a timer) is insecure, since a nonce may be predictable. Hence the modified CBC for nonce-based use below.

:::

## CPA security of the randomized modes
<span class="exam-tag idea">Know the idea</span>

**Theorem 3 (randomized CBC).** Let $\mathcal E$ be an $\varepsilon$-secure block cipher over $(\mathcal K, \mathcal X)$ and $n$ the maximal number of blocks per message. Then $\mathcal E^P_{\mathrm{CBC}}$ is $\delta$-CPA secure against $q$-bounded adversaries for
$$
\delta = 2\varepsilon + 2\,\frac{q^2 n^2}{|\mathcal X|}.
$$

**Theorem 4 (randomized CTR).** Under the same assumptions, $\mathcal E^P_{\mathrm{CTR}}$ is $\delta$-CPA secure against $q$-bounded adversaries for
$$
\delta = 2\varepsilon + \frac{q^2 n}{|\mathcal X|} + \frac{q n^2}{|\mathcal X|}.
$$

The product $qn$ is roughly the number of blocks the adversary sees, and both bounds are a birthday-style collision price for that many blocks. CTR's terms $q^2 n$ and $qn^2$ are smaller than CBC's $q^2n^2$: no CTR term contains both $q^2$ and $n^2$. For $|\mathcal X| = 2^{128}$ and $qn = 2^{32}$ blocks, $q^2 n^2 / |\mathcal X| = 2^{-64}$.

### Why CTR is secure: the worksheet proof in outline
<span class="exam-tag idea">Know the idea</span>

Worksheet 4, assignment 2 proves semantic security of CTR in full and sketches the CPA case as an extension of it. It is a model for the exam's reduction question: given an adversary $B$ against CTR with advantage $\delta$, build a PRP adversary $A$ that uses $B$ as a black box.

1. $A$ simulates the CPA game for $B$: it samples its own $b$ and plays the challenger. In each round it samples a fresh random $IV$, queries its PRP challenger with the counter blocks $IV, IV+1, \dots$, and XORs the answers onto $m_b$ to form the ciphertext.
2. $A$ outputs "fake" (a real cipher) if $B$ guessed $b$ correctly, otherwise "rand".
3. If the challenger's answers come from $E(k,\cdot)$, then $B$ sees a real CTR game and wins with probability $\tfrac12 + \delta$.
4. If they come from a random permutation, a cheating game with truly random keystream blocks is the one-time pad, where $B$ wins with probability exactly $\tfrac12$. The cheating game and the real one differ only if two queried blocks collide. That has probability at most $\frac{q n^2}{2|\mathcal X|}$ for two equal outputs inside one message, plus at most $\frac{n q^2}{|\mathcal X|}$ for overlapping counter ranges of two rounds.
5. Adding up the cases bounds $A$'s PRP advantage from below by $\delta/2$ minus half of each collision term (the cheating and real games are each played with probability $\tfrac12$): $\delta/2 - \frac{q n^2}{4|\mathcal X|} - \frac{n q^2}{2|\mathcal X|}$, as in [worksheet 4](/exam/worksheets/ws4). Since that advantage is at most $\varepsilon$, rearranging gives the shape of Theorem 4.

::: lecture Nonce video, 00:17:30

The proof shows that CTR "more or less behaves like a one-time pad", with a tiny exception. What can go wrong is two rounds with overlapping keystreams, which happens exactly when their $IV$ values are closer than $n$. Random $IV$ values make that unlikely. It is the central point for nonces below.

:::

Practice: [worksheet 4, assignment 2](/exam/worksheets/) and the [reductions cookbook](/exam/reductions).

## Nonce-based encryption
<span class="exam-tag must">Must know</span>

A **nonce** is a "number only used once": no value is used twice within one key's lifetime (in the game: within the attack game). Nonces may be random, but they may also be predictable, e.g. a counter $0, 1, 2, \dots$ known to both sides in advance, in which case the nonce need not even be transmitted (Alice and Bob must stay synchronized).

Formally, a **nonce-based cipher** over $(\mathcal K, \mathcal N, \mathcal X)$ is a pair $\mathcal E = (E, D)$ with $E : \mathcal K \times \mathcal N \times \mathcal M \to \mathcal C$ and $D : \mathcal K \times \mathcal N \times \mathcal C \to \mathcal M$ such that $D(k, \nu, E(k, \nu, m)) = m$ for all $k, \nu, m$.

**CPA game for nonce-based ciphers.** As the plain game, except that in round $i$ the adversary also sends a nonce $\nu_i \in \mathcal N \setminus \{\nu_1, \dots, \nu_{i-1}\}$ together with $m_{i,0}, m_{i,1}$, and the challenger answers $c_i = E(k, \nu_i, m_{i,b})$. The adversary chooses the nonces itself; the only rule is that they must be new. The advantage is called the NCPA advantage and is defined as before. (This game uses the slides' indices $m_{i,b}$ and $N$ rounds.)

<GameStepper game="cpa-nonce" />

::: lecture Nonce video, 00:03:24

A nonce is like a "message-dependent and rapidly varying part of the key", but not key material: the key is secret, the nonce is public and may be adversary-controlled. That control (00:06:41) is the problem for CBC: an adversary who picks the nonces can predict the $IV$.

:::

### Nonce-based CBC
<span class="exam-tag must">Must know</span>

What CBC needs is not that the $IV$ is unpredictable, but that the value XORed into the first block is. The fix is to pass the nonce through the block cipher under a second key $k'$ first. The key is the pair $(k, k')$ and

$$
y_0 = E(k', \nu), \qquad y_i = E(k,\, y_{i-1} \oplus x_i), \qquad x_i = D(k, y_i) \oplus y_{i-1} .
$$

A PRP maps distinct inputs to random-looking outputs for anyone who does not know $k'$, so $y_0$ is unpredictable even for an adversary-chosen $\nu$.

**Why $k' \ne k$ matters.** Suppose $y_0 = E(k, \nu)$ with the same key. Write $E_k^t(0)$ for $t$-fold encryption of the zero block. Then:

- Round 1: nonce $\nu_1 = 0$, message of three zero blocks (the same in both slots). Then $y_0 = E_k^1(0)$ and the ciphertext blocks are $E_k^2(0), E_k^3(0), E_k^4(0)$.
- Round 2: nonce $\nu_2 = E_k^2(0)$, the first ciphertext block of round 1. This is new unless $E_k^2(0) = 0$, which is negligibly unlikely. Messages: one block $0$ versus one block $1^\ell$. Now $y_0 = E_k^3(0)$, and for $b = 0$ the single ciphertext block is $E_k^4(0)$, equal to the third block of round 1. For $b = 1$ it differs.

The adversary wins with probability almost 1 in two rounds. The price of the fix is a key of double length.

**Theorem 5.** If $\mathcal E$ is an $\varepsilon$-secure block cipher, nonce-based CBC is $\delta$-secure against $q$-bounded adversaries with $\delta = 4\bigl(\varepsilon + \frac{q^2 n^2}{|\mathcal X|}\bigr)$.

### Nonce-based CTR
<span class="exam-tag must">Must know</span>

Nonce-based CTR is vanilla CTR with the nonce as $IV$, and only the allowed nonces change: $\mathcal N = \{0, n, 2n, \dots\}$, the multiples of $n$, where $n$ is the maximal message length in blocks. (The slide writes the set as $\{0, n, 2n, \dots, |\mathcal X|/n\}$; it has $|\mathcal X|/n$ elements, the largest being $|\mathcal X| - n$.) Distinct nonces are then at least $n$ apart, so the counter ranges $\nu, \dots, \nu + n - 1$ of different messages never overlap and no two messages share a keystream block.

Why this is needed: if the adversary may pick $\nu_2 = \nu_1 + 1$, the keystreams overlap, and an adversary can exploit that. Round 1: nonce $\nu_1$, the two-block message $(x, x')$ in both slots, so $c^1 = (x \oplus z_1,\; x' \oplus z_2)$ with $z_1 = E(k, \nu_1)$, $z_2 = E(k, \nu_1 + 1)$. Round 2: nonce $\nu_1 + 1$, one-block messages $x'$ and some $x'' \ne x'$, so $c^2 = m_b^2 \oplus z_2$. The first block of $c^2$ equals the second block of $c^1$ exactly when $b = 0$. Overlapping keystream blocks act like a one-time pad used twice.

::: lecture Nonce video, 00:22:45

The teacher calls this "a sort of hack" (00:23:07): nothing is changed in the cipher, only the requirement on its input. The teacher also says the full security theorem for nonce-based CTR is not much different from the randomized one (00:23:40).

:::

**Theorem 6.** If $\mathcal E$ is an $\varepsilon$-secure block cipher, nonce-based CTR is $\bigl(\varepsilon + \frac{n^2}{|\mathcal X|}\bigr)$-secure against all adversaries, as stated on the slide.

## Pitfalls
<span class="exam-tag must">Must know</span>

- **ECB leaks equality of blocks**: repeated plaintext blocks are visible, as in the Zoom case.
- **Any deterministic mode is not CPA secure**, and a fixed $IV$ is the same as no $IV$.
- **Predictable $IV$ in CBC** gives the two-round attack above. Fresh is not enough; the $IV$ must be unpredictable.
- **Reused CTR nonce or $IV$** means the same keystream is used twice. Then $c \oplus c' = m \oplus m'$ for the two ciphertexts, a one-time pad used twice. The same happens when keystream ranges overlap.
- **Neither mode gives integrity.** In CTR, flipping a bit of $c_i$ flips exactly that bit of $x_i$. In CBC, flipping a bit of $y_i$ garbles all of $x_i$ (it comes out of $D$ as random-looking) and flips the same bit in $x_{i+1}$ (it is XORed in unchanged). The teacher's remark, "as long as you only care about confidentiality", is about this. (The bit-flip behaviour follows from the formulas above, but the sources do not discuss it; the integrity gap is the subject of the [authenticated encryption](/topics/07-authenticated-encryption) page.)
- **Bounds degrade with the number of blocks** under one key, so replace keys. **Padding mistakes** in CBC can break security: homework 1 is a padding-oracle attack.

Try these pitfalls yourself: tamper with CBC and CTR ciphertexts, see ECB keep an image's outline, and reuse an IV or nonce.

<ModesPlayground />

## Self-check

<RevealAll />

<details>
<summary>1. Write down CBC encryption and decryption in the slides' notation. If one bit of $y_i$ is flipped in transit, which plaintext blocks change?</summary>

Formulas as above. $x_i$ is computed from the flipped $y_i$ via $D$, so it becomes random-looking. $x_{i+1}$ uses $y_i$ only in the XOR, so exactly the flipped bit changes. All other blocks are unaffected.

</details>

<details>
<summary>2. Why does CTR need no padding, and why can a CTR keystream not repeat a block within one message?</summary>

The keystream is cut to the message length, so a partial last block uses part of the last keystream block. The inputs $IV \boxplus [i-1]$ are all different, so the outputs are too, since $E(k,\cdot)$ is a permutation.

</details>

<details>
<summary>3. Show that a deterministic cipher is not CPA secure.</summary>

Two rounds. Round 1: $(m, m)$. Round 2: $(m, m')$ with $m' \ne m$ of equal length. Output $0$ if $c^1 = c^2$, else $1$. Always correct, advantage $\tfrac12$.

</details>

<details>
<summary>4. Why does a predictable $IV$ break CBC's CPA security? Which messages does the adversary send?</summary>

Round 1: a zero block twice, giving $c^1 = E(k, IV_1)$. Round 2: with predicted $IV_2$, send $IV_1 \oplus IV_2$ against some different block. When $b = 0$ the block cipher input equals $IV_1$ again, so $c^2 = c^1$. Compare the two first blocks.

</details>

<details>
<summary>5. (Think) You use nonce-based CBC with a single key and encrypt the nonce under that key. Why is this insecure, and what is the fix?</summary>

With one key, $y_0 = E(k, \nu)$ is a link of the same chain as the message blocks. The adversary picks the nonce, so in round 2 it uses a ciphertext block of round 1. The new chain then continues one that it has already seen, and a block repeats exactly when the message was the zero block (the two-round attack above). The fix is a separate key $k'$ for the nonce, at the cost of a double-length key.

</details>

<details>
<summary>6. (Think) In nonce-based CTR the adversary may choose any new nonce. Which choice hurts, and which restriction stops it?</summary>

A nonce $\nu_2 = \nu_1 + 1$: the keystreams of the two messages overlap in all but one block. Requiring every nonce to be a multiple of $n$ keeps different messages at least $n$ blocks apart, so their keystreams do not overlap.

</details>

<details>
<summary>7. Encrypt a 13-byte message with PKCS #7 for 16-byte blocks. What if the message has 16 bytes?</summary>

13 bytes: add $3$ bytes `03 03 03`. 16 bytes: add a full extra block of 16 bytes `10`.

</details>

<details>
<summary>8. What is the difference between probabilistic and nonce-based encryption, for CBC in particular?</summary>

Probabilistic: the encryptor samples a random $IV$ and sends it along; it must be unpredictable. Nonce-based: the nonce comes from outside, may be predictable or adversary-chosen, and only has to be new. Plain CBC suits the first setting only; the second needs the nonce encrypted under $k'$.

</details>

Related worksheet tasks: [worksheet 4, assignment 2](/exam/worksheets/) (counter-mode security proof). Assignment 1 of that worksheet, multiplication in $GF(2^8)$, belongs to the AES page, [block ciphers](/topics/03-block-ciphers).

## Sources

- Slides: `04_block_modes` (Theorems 1–6) and `04b_nonce` (same content as slides 22–27 of the first deck). Worksheet: `ws4-ctr` and its solution, assignment 2.
- Lecture 4: 00:43:17–00:47:55 (ECB), 00:49:01–00:55:51 (CBC), 00:56:24–01:02:18 (CTR), 01:02:51–01:07:29 (CTR vs CBC, padding), 01:09:41–01:11:19 (bounds), 01:13:52–01:23:19 (CPA game, deterministic ciphers), 01:23:19–01:36:57 (probabilistic modes, predictable IV, nonces), 01:37:07–01:38:37 (theorems), 01:39:47 (homework).
- Nonce video: 00:00:03–00:07:38 (nonces, game), 00:07:38–00:16:44 (nonce-based CBC), 00:17:22–00:23:40 (nonce-based CTR, proof). Exam remarks: `transcripts/EXAM_NOTES.md`. The start of lecture 5 (2026) is about hash functions and adds nothing on modes.
