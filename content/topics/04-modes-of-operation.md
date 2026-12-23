---
title: Modes of operation
description: ECB, CBC and CTR, CPA security, why deterministic encryption fails, and probabilistic and nonce-based encryption.
---

# Modes of operation

**TL;DR**

- A block cipher locks one small block. A **mode of operation** is a recipe that turns it into a cipher for long messages.
- **ECB** locks every block on its own. Equal blocks give equal ciphertext, so patterns leak. **CBC** mixes each block with the previous ciphertext block (chaining). **CTR** uses the block cipher to make a keystream, like a stream cipher.
- **CPA security** is the semantic security game played over many rounds with one key and one secret bit. The adversary may pick the messages.
- **No deterministic cipher is CPA secure.** Encrypting the same message twice must give different ciphertexts, so encryption needs fresh randomness or a nonce.
- Randomized CBC and CTR are CPA secure. CBC needs an **unpredictable** $IV$, not just a new one.
- A **nonce** is a number that is never reused. Nonce-based CBC first encrypts the nonce under a second key. Nonce-based CTR only allows nonces that are multiples of $n$, the maximal number of blocks in a message.

::: exam

- The teacher gave no list of "learn this by heart" items for modes. What the teacher did say: incorrect use of <span class="lec" tabindex="0" data-t="Lecture 4, 01:03:37">CBC padding can cause security problems</span>. Homework 1 is a <span class="lec" tabindex="0" data-t="Lecture 9, 00:53:38">padding-oracle attack</span> on it (<span class="lec" tabindex="0" data-t="Lecture 9, 00:54:03">"the same as homework one"</span>).
- One exam question <span class="lec" tabindex="0" data-t="Lecture 4, 01:39:47">replays the homeworks</span>: how would you solve them, and what are the key aspects?
- Read the **counter-mode security proof** in worksheet 4 (<span class="lec" tabindex="0" data-t="Nonce video, 00:17:22">"I really encourage you to do so"</span>). It is a worked example of the reduction style that the <span class="lec" tabindex="0" data-t="Lecture 2, 01:25:41">hardest exam task</span> asks for.
- Do not mix up probabilistic and nonce-based encryption. They look alike but <span class="lec" tabindex="0" data-t="Lecture 4, 01:23:35">need different treatment</span>. CBC is where the difference matters (<span class="lec" tabindex="0" data-t="Lecture 4, 01:36:33">sources often use "random" and "nonce" loosely</span>).
- <span class="lec" tabindex="0" data-t="Lecture 12, 01:42:54">Exam problems are simpler than the worksheets</span>, but some ask you to think.
- There was no remark about memorizing the bounds in the security theorems. A safe approach: do not learn the exact constants. Know what each symbol means ($\varepsilon$, $q$, $n$, $|\mathcal X|$) and why the bounds grow with the number of blocks.

:::

## ECB: the baseline that fails
<span class="exam-tag idea">Know the idea</span>

**The problem.** A block cipher handles exactly one block, for example 128 bits. Real messages are longer. Something must say how to apply the cipher to many blocks.

**The idea.** The obvious answer is to cut the message into blocks and encrypt each block separately under the same key. This is **ECB** (electronic codebook). It is the baseline that the other modes improve on.

**Example.** Take a toy block cipher with 2-bit blocks. This is only a table of one key's permutation, and it is not secure. $D$ is its inverse (read the table backwards).

| block $x$ | 00 | 01 | 10 | 11 |
|---|---|---|---|---|
| $E(x)$ | 01 | 11 | 00 | 10 |
| $D(x)$ | 10 | 00 | 11 | 01 |

Encrypt the message $10\,10$ (two equal blocks) in ECB. Each block becomes $E(10) = 00$, so the ciphertext is $00\,00$. Anyone sees that the two plaintext blocks were equal, without knowing the key.

::: definition ECB mode

A block cipher $\mathcal E = (E, D)$ over $(\mathcal K, \mathcal X)$ with $\mathcal X = \{0,1\}^\ell$ handles one block of $\ell$ bits. Messages are sequences of at most $n$ blocks, so they lie in $\mathcal X^{\le n}$.

**ECB** applies $E(k,\cdot)$ to each block independently. Equal plaintext blocks give equal ciphertext blocks.

:::

::: pitfall

The plaintext pattern shows through. The slides' real-world example: in spring 2020, researchers found that Zoom used one AES-128 key in ECB mode for all participants of a meeting.

In theory ECB is semantically secure if no block repeats inside any message. The attack from the block-cipher lecture breaks it: submit one message with two equal blocks and one with two different blocks, and see whether the ciphertext blocks are equal.

:::

::: lecture Lecture 4, 00:47:08

If all inputs to a block cipher are distinct, its outputs look like independent random blocks, <span class="lec" tabindex="0" data-t="Lecture 4, 00:47:32">"something like if we actually used a one-time pad"</span>. So ECB is <span class="lec" tabindex="0" data-t="Lecture 4, 00:47:39">secure as long as no block repeats</span>.

That gives the goal for the two modes below: keep the inputs of the block cipher from repeating.

:::

## CBC and CTR
<span class="exam-tag must">Must know</span>

**The problem.** ECB repeats ciphertext blocks when plaintext blocks repeat. We want modes where every input to the block cipher is different, even for a message of identical blocks.

### CBC: chain the blocks

**The idea.** Before a block is encrypted, XOR (the symbol $\oplus$) it with the previous ciphertext block. The previous ciphertext looks like random noise, so repeated plaintext blocks no longer give repeated inputs. The first block has no predecessor, so it is XORed with a public starting value, the **initialization vector** ($IV$).

**Example.** Same toy cipher, message $10\,10$, $IV = 01$.

- Block 1: $y_1 = E(01 \oplus 10) = E(11) = 10$.
- Block 2: $y_2 = E(y_1 \oplus 10) = E(10 \oplus 10) = E(00) = 01$.
- The ciphertext is $10\,01$. The two equal plaintext blocks gave different ciphertext blocks.

Decryption undoes the steps in reverse. Block 2: $D(01) \oplus 10 = 00 \oplus 10 = 10$. Block 1: $D(10) \oplus IV = 11 \oplus 01 = 10$.

::: definition CBC (cipher block chaining)

Split the padded message into blocks $x_1, \dots, x_j$. Set $y_0 = IV$ and compute

$$
y_i = E(k,\, y_{i-1} \oplus x_i), \qquad c = y_1 \,\|\, y_2 \,\|\, \cdots \,\|\, y_j .
$$

The symbol $\|$ means writing strings one after the other (concatenation). Decryption needs the inverse block operation $D$ and the same $IV$:

$$
x_i = D(k, y_i) \oplus y_{i-1}, \qquad y_0 = IV .
$$

:::

Each plaintext block is masked by the previous ciphertext block before it enters the block cipher. The $IV$ is public (not secret), but sender and receiver must agree on it. CBC works only on full blocks, so the message must be padded (next section).

::: lecture Lecture 4, 00:53:47

Without the chaining this would be ECB. XORing each input with the previous ciphertext block, which looks like random noise, makes repeated block cipher inputs very unlikely. CBC <span class="lec" tabindex="0" data-t="Lecture 4, 00:55:37">"simulates ECB with a probabilistic guarantee"</span> of no repeats.

The receiver can remove the noise because the cipher computed it deterministically. The $IV$ is the noise for the first block.

:::

### CTR: a keystream from the block cipher

**The idea.** CTR (counter mode) never encrypts the message. It encrypts a counter, $IV$, $IV+1$, $IV+2$, and so on, and uses the outputs as a keystream. The message is XORed with the keystream, like in a [stream cipher](/topics/02-semantic-security). The block cipher acts as a pseudorandom generator.

Counters are all different, so the block cipher inputs are all different, and the keystream blocks cannot repeat.

**Example.** Same toy cipher, message $10\,10$, $IV = 01$. The counters are $01$ and $01 + 1 = 10$.

- Keystream: $z_1 = E(01) = 11$ and $z_2 = E(10) = 00$.
- Ciphertext: $c_1 = 10 \oplus 11 = 01$ and $c_2 = 10 \oplus 00 = 10$, so $c = 01\,10$.
- Decryption repeats the same XOR: $01 \oplus 11 = 10$ and $10 \oplus 00 = 10$. It uses $E$, not $D$.

::: definition CTR (counter mode)

Write $[i]_{\mathcal X}$ for the number $i$ as a bit vector of block length, and $\boxplus$ for addition modulo $2^\ell$ (the counter wraps around at the top). The keystream blocks and the encryption are

$$
z_i = E\bigl(k,\; IV \boxplus [i-1]_{\mathcal X}\bigr), \qquad c_i = x_i \oplus z_i .
$$

Decryption is the same XOR, $x_i = c_i \oplus z_i$, using $E$ and not $D$.

:::

The slides count the keystream from $i = 0$. This page counts blocks from 1, so $z_1$ uses the counter $IV$ itself.

::: lecture Lecture 4, 00:59:19

A truly random keystream could repeat a block. A CTR keystream cannot, <span class="lec" tabindex="0" data-t="Lecture 4, 00:59:40">since every block comes from a different counter value</span>. An adversary using that difference needs a repeat in a random keystream, which has probability about $2^{-128}$ per pair. This is the intuition behind the CTR proof.

:::

### CBC against CTR

| | CBC | CTR |
|---|---|---|
| Padding | needed (PKCS #7 is the usual choice) | not needed: discard unused keystream bits |
| Parallel | decryption only | encryption and decryption |
| Block cipher direction | $E$ to encrypt, $D$ to decrypt | $E$ only |
| Requirement on the $IV$ for CPA security | unpredictable | weaker (see below) |

The slides quote Bernstein: <span class="lec" tabindex="0" data-t="Lecture 4, 01:07:29">"CTR is all that you should be doing with AES"</span>, but only if you care about confidentiality alone. CBC survives as a building block for MACs, because its last block depends on the whole plaintext.

## Padding for CBC
<span class="exam-tag must">Must know</span>

**The problem.** CBC needs full blocks. A message of 5 bytes does not fill an 8-byte block, so the receiver must also be able to tell padding from message.

**The idea.** Fill the gap with bytes that say how many bytes were added. The receiver reads the last byte and removes that many bytes.

**Example** with 8-byte blocks. The message `HELLO` is 5 bytes, 3 are missing, so append `03 03 03`. The block is `48 45 4C 4C 4F 03 03 03` in hex. The receiver reads the last byte, 3, and removes 3 bytes. A message of exactly 8 bytes gets a whole extra block of `08` bytes.

::: definition PKCS #7 padding

If $r$ bytes are missing from the last block, append $r$ bytes, each with the value $r$. The receiver decrypts, reads the last byte $r$, and removes the last $r$ bytes.

If the message already fills the last block, a **whole block** of padding is still appended (for 16-byte blocks, 16 bytes of value `0x10`). The receiver then always removes something, and the scheme is unambiguous.

:::

::: pitfall

Why the whole extra block? Without it, an 8-byte message ending in `03 03 03` would look padded, and the receiver would wrongly cut 3 bytes.

Incorrect use of padding can also lead to real attacks. Homework 1 is a padding-oracle attack on CBC. See [homeworks](/exam/homeworks). Be able to apply the rule and explain what the decryptor does with the last block.

:::

::: lecture Lecture 4, 01:03:28

CTR <span class="lec" tabindex="0" data-t="Lecture 4, 01:03:17">"does not actually require padding the message, because it's a stream cipher"</span>. If the last block is partial, the rest of the keystream is discarded.

The teacher notes that <span class="lec" tabindex="0" data-t="Lecture 4, 01:03:37">incorrect use of the padding can lead to security problems</span> and mentions a homework aimed at CBC padding (the course code in the recording is garbled). Lecture 9 confirms that homework 1 is a padding-oracle attack (<span class="lec" tabindex="0" data-t="Lecture 9, 00:53:38">"as we did in homework one"</span>, <span class="lec" tabindex="0" data-t="Lecture 9, 00:54:03">"the same as homework one, some sort of padding oracle"</span>).

:::

## Security of one-time use: semantic security
<span class="exam-tag idea">Know the idea</span>

**The problem.** Are CBC and CTR secure at all? The first and weakest question: is one message under a fresh key safe? That is [semantic security](/topics/02-semantic-security).

**The idea.** Yes, if the block cipher is a good PRP (a pseudorandom permutation, see [block ciphers](/topics/03-block-ciphers)). The only difference between a real CTR keystream and a one-time pad is a repeated block, and that is unlikely.

::: definition Theorems 1 and 2 (slides)

If the block cipher is $\varepsilon$-secure (as a PRP), then for any fixed $IV$ both CBC and CTR are semantically secure.

For CTR, the cipher is $\delta$-secure with

$$
\delta = 2\varepsilon + \frac{n^2}{2|\mathcal X|} ,
$$

where $n$ is the maximal number of blocks per message and $|\mathcal X|$ is the number of possible blocks. The second term is the chance of a repeated block, the only way a real keystream differs from a one-time pad.

:::

What it means: the penalty term grows with the number of blocks that an adversary sees, so a key has a limited lifetime. With $|\mathcal X| = 2^{128}$ and $n = 2^{32}$ blocks the term is $2^{64} / 2^{129} = 2^{-65}$, still below $2^{-64}$.

::: lecture Lecture 4, 01:09:41

<span class="lec" tabindex="0" data-t="Lecture 4, 01:10:13">With $2^{128}$ possible blocks and $2^{32}$ blocks per message the term is still below $2^{-64}$.</span> Fix the attack probability you tolerate, and the bound tells you how many blocks you may encrypt before agreeing on a new key.

:::

Semantic security covers a single message. The next sections strengthen the definition.

## The CPA attack game
<span class="exam-tag must">Must know</span>

**The problem.** A real session sends many messages under one key, and an attacker can often make the sender encrypt text of its choosing. The slides give three examples: staged maneuvers in WWII, an e-mail the victim forwards, and a paid online ad whose encrypted delivery can be observed. Semantic security models neither many messages nor this influence.

**The idea.** Play the semantic security game for many rounds with the same key and the same secret bit. In each round the adversary sends two messages and gets one back encrypted. "CPA" means **chosen plaintext attack**.

**Example of how choosing works.** If the adversary sends the same message twice in a round ($m_0 = m_1$), the secret bit does not matter for that round. The adversary has then *forced* the challenger to encrypt exactly that message, and it sees the ciphertext. In at least one round the two messages must differ, or there is nothing to learn.

::: definition CPA attack game

Let $(E, D)$ be a cipher over $(\mathcal K, \mathcal M, \mathcal C)$.

1. The challenger samples a key $k \in \mathcal K$ and a bit $b \in \{0,1\}$ uniformly. The adversary learns neither. The adversary announces the number of rounds $q$.
2. In each round $1 \le j \le q$ the adversary computes two messages $m_0^j, m_1^j$ of equal length. It may choose them based on everything it has seen so far (adaptively) and may use randomness.
3. The challenger answers with $c^j \leftarrow E(k, m_b^j)$.
4. After the last round the adversary outputs a guess $g \in \{0,1\}$. It **wins** if $g = b$.

The same $k$ and $b$ are used in every round.

:::

<GameStepper game="cpa" />

::: definition CPA advantage and CPA secure

$\mathrm{Adv}_{\mathrm{CPA}}(\mathcal E, A) = \Pr[A \text{ wins}] - \tfrac12$.

$\mathcal E$ is **$\varepsilon$-CPA secure** if every efficient adversary has $\mathrm{Adv}_{\mathrm{CPA}}(\mathcal E, A) \le \varepsilon$. It is **CPA secure** if $\varepsilon$ is negligible.

An adversary is **$q$-bounded** if it plays at most $q$ rounds. The security theorems below are stated for $q$-bounded adversaries.

:::

::: lecture Lecture 4, 01:16:02

Semantic security is <span class="lec" tabindex="0" data-t="Lecture 4, 01:16:29">not chosen plaintext</span> even though the adversary picks two messages: it cannot force the challenger to encrypt a specific one, and it must guess right after its single ciphertext.

In the CPA game the adversary may choose <span class="lec" tabindex="0" data-t="Lecture 4, 01:19:52">$m_0^j = m_1^j$, which forces the encryption of exactly that plaintext</span>. In some round the two messages must differ, or there is nothing to learn.

:::

## Deterministic ciphers are never CPA secure
<span class="exam-tag must">Must know</span>

**The problem.** Is every cipher that is secure for one message also secure for many?

**The idea.** No. A deterministic cipher gives the same ciphertext for the same message every time. The adversary uses this to compare ciphertexts of two rounds.

**Example** with CBC and a fixed $IV = 01$ (deterministic) and the toy cipher. Round 1: send $(10, 10)$ and get $c^1 = E(01 \oplus 10) = E(11) = 10$. Round 2: send $(10, 11)$. If $b = 0$, the answer is $c^2 = 10 = c^1$. If $b = 1$, it is $E(01 \oplus 11) = E(10) = 00 \neq c^1$. The adversary compares and always wins.

::: definition Fact: no deterministic cipher is CPA secure

Take a two-round adversary:

- Round 1: $m_0^1 = m_1^1 = m$, any message. It receives $c^1 = E(k, m)$.
- Round 2: $m_0^2 = m$ and $m_1^2 = m'$, with $m' \ne m$ of the same length. It receives $c^2 = E(k, m_b^2)$.
- Guess $g = 0$ if $c^1 = c^2$, otherwise $g = 1$.

If $b = 0$ then $c^2 = E(k, m) = c^1$. If $b = 1$ then $c^2 = E(k, m') \ne c^1$, since a correct cipher never maps two different messages to the same ciphertext under one key. So $A$ always wins and has advantage $\tfrac12$, the maximum.

:::

<GameStepper game="cpa-deterministic" />

ECB, CBC with a fixed $IV$ and CTR with a fixed $IV$ are all deterministic, so none is CPA secure. A fixed $IV$ is the same as no $IV$.

The slides offer two ways out. Both change what a "cipher" is: **probabilistic** and **nonce-based** encryption.

::: lecture Lecture 4, 01:23:19

Textbooks and specifications <span class="lec" tabindex="0" data-t="Lecture 4, 01:23:35">blur the two</span> ("random", "nonce", "non-repeating" are used loosely). They are often realized similarly but need different treatment, and CBC is where the difference matters.

:::

## Probabilistic CBC and CTR
<span class="exam-tag must">Must know</span>

**The problem.** Encryption must not be deterministic. The same message and key must be able to give different ciphertexts.

**The idea.** Let the encryptor flip coins. The coins are the $IV$: pick it at random for every message and send it along with the ciphertext, in the clear. The receiver reads the $IV$ and decrypts as before. Two encryptions of the same message now use different $IV$s and look different.

::: definition Probabilistic cipher

A **probabilistic cipher** has a randomized encryption algorithm $E : \mathcal K \times \mathcal M \to \mathcal D(\mathcal C)$, where $\mathcal D(S)$ is the set of probability distributions over $S$. Encrypting means sampling a ciphertext from the distribution. Decryption stays deterministic and must still invert every possible ciphertext.

:::

::: definition Probabilistic CBC and CTR

For $M \in \{\mathrm{CBC}, \mathrm{CTR}\}$ the **probabilistic $M$ mode** $\mathcal E^P_M$ works like this.

- $E^P_M(k, m)$ samples $IV \in \mathcal X$ uniformly (with high-quality randomness, in particular for CBC), computes $e = E_{M(IV)}(k, m)$ and outputs $c = IV \,\|\, e$.
- $D^P_M(k, c)$ reads the first block as the $IV$ and decrypts the rest with it.

:::

The $IV$ travels in the clear with the ciphertext. It is not secret, but it must be unpredictable to the adversary.

::: lecture Lecture 4, 01:25:43

The $IV$ is like a <span class="lec" tabindex="0" data-t="Lecture 4, 01:26:35">per-message extension of the key</span>, but not part of it, since it is visible next to the ciphertext. It should come from <span class="lec" tabindex="0" data-t="Lecture 4, 01:27:15">the same kind of high-entropy source as the key</span>, and be <span class="lec" tabindex="0" data-t="Lecture 4, 01:36:57">truly random in the probabilistic modes</span>.

:::

### Predictable IV breaks CBC

**The problem.** Is "a new $IV$ every time" enough, for example $0, 1, 2, \dots$? No. If the adversary can predict the next $IV$, CBC is not CPA secure.

**The idea.** The adversary builds a message that cancels the next $IV$, so the block cipher sees an input it has already seen.

**Example** with the toy cipher. Let $IV_1 = 01$ and $IV_2 = 10$ (a counter). The adversary knows $IV_1$ (it is sent in the clear) and predicts $IV_2$.

- Round 1: send $(00, 00)$. The block cipher input is $IV_1 \oplus 00 = 01$, so $c^1 = E(01) = 11$.
- Round 2: send $m_0^2 = IV_1 \oplus IV_2 = 01 \oplus 10 = 11$ and $m_1^2 = 00$. If $b = 0$ the input is $IV_2 \oplus 11 = 01$, so $c^2 = E(01) = 11 = c^1$. If $b = 1$ the input is $IV_2 \oplus 00 = 10$, so $c^2 = E(10) = 00 \ne c^1$.
- Compare $c^1$ and $c^2$. The adversary always wins.

::: definition The attack in general

Write $IV_1, IV_2$ for the $IV$ values of rounds 1 and 2.

- Round 1: $m_0^1 = m_1^1 = 0^\ell$, a single zero block. The first ciphertext block is $c^1 = E(k, IV_1 \oplus 0^\ell) = E(k, IV_1)$.
- Round 2: $m_0^2 = IV_1 \oplus IV_2$, and $m_1^2$ any other block. If $b = 0$, the block cipher input is $IV_2 \oplus IV_1 \oplus IV_2 = IV_1$, so $c^2 = E(k, IV_1) = c^1$.
- Guess $b = 0$ if the first ciphertext blocks of $c^1$ and $c^2$ are equal, else $b = 1$.

If $b = 1$ the input differs from $IV_1$, so $E(k,\cdot)$ being a permutation gives a different block. The adversary wins with probability 1.

:::

::: lecture Lecture 4, 01:35:11

The $IV$ is public, yet it <span class="lec" tabindex="0" data-t="Lecture 4, 01:35:11">must be unpredictable</span>. So plain CBC with a nonce as $IV$ (a <span class="lec" tabindex="0" data-t="Lecture 4, 01:36:10">counter $0, 1, 2, \dots$ or a timer</span>) is insecure, since a nonce may be predictable. Hence the modified CBC for nonce-based use below.

:::

## CPA security of the randomized modes
<span class="exam-tag idea">Know the idea</span>

**The problem.** With random $IV$s, how secure are the modes?

**The idea.** Secure, with a price that depends on collisions. The adversary sees about $qn$ blocks in total. If two block cipher inputs ever collide, the ideal picture breaks. The probability of that grows like a birthday collision with the number of blocks seen, divided by $|\mathcal X|$.

::: definition Theorem 3 (randomized CBC)

Let $\mathcal E$ be an $\varepsilon$-secure block cipher over $(\mathcal K, \mathcal X)$ and $n$ the maximal number of blocks per message. Then $\mathcal E^P_{\mathrm{CBC}}$ is $\delta$-CPA secure against $q$-bounded adversaries for

$$
\delta = 2\varepsilon + 2\,\frac{q^2 n^2}{|\mathcal X|}.
$$

:::

::: definition Theorem 4 (randomized CTR)

Under the same assumptions, $\mathcal E^P_{\mathrm{CTR}}$ is $\delta$-CPA secure against $q$-bounded adversaries for

$$
\delta = 2\varepsilon + \frac{q^2 n}{|\mathcal X|} + \frac{q n^2}{|\mathcal X|}.
$$

:::

What it means:

- $q$ is the number of rounds (messages) and $n$ the number of blocks per message, so $qn$ is roughly the number of blocks the adversary sees. Both bounds are a collision price for that many blocks.
- CTR's terms $q^2 n$ and $qn^2$ are smaller than CBC's $q^2n^2$: no CTR term contains both $q^2$ and $n^2$. The penalty for more blocks grows more slowly for CTR.
- For $|\mathcal X| = 2^{128}$ and $qn = 2^{32}$ blocks, $q^2 n^2 / |\mathcal X| = 2^{64} / 2^{128} = 2^{-64}$.
- Keys have a limited lifetime, so replace them from time to time (<span class="lec" tabindex="0" data-t="Lecture 4, 01:38:07">a reminder, in the teacher's words</span>).

### Why CTR is secure: the worksheet proof in outline
<span class="exam-tag idea">Know the idea</span>

**The idea.** Replace the block cipher by a truly random permutation. Then CTR becomes a one-time pad with a random keystream, which no adversary beats. The two worlds differ only when two keystream blocks collide, and that is rare.

Worksheet 4, assignment 2 proves semantic security of CTR in full and sketches the CPA case as an extension of it. It is a model for the exam's reduction question: given an adversary $B$ against CTR with advantage $\delta$, build a PRP adversary $A$ that uses $B$ as a black box. This is the same pattern as the reduction on the [semantic security](/topics/02-semantic-security) page.

1. $A$ simulates the CPA game for $B$: it samples its own $b$ and plays the challenger. In each round it samples a fresh random $IV$, queries its PRP challenger with the counter blocks $IV, IV+1, \dots$, and XORs the answers onto $m_b$ to form the ciphertext.
2. $A$ outputs "fake" (a real cipher) if $B$ guessed $b$ correctly, otherwise "rand".
3. If the challenger's answers come from $E(k,\cdot)$, then $B$ sees a real CTR game and wins with probability $\tfrac12 + \delta$.
4. If they come from a random permutation, a cheating game with truly random keystream blocks is the one-time pad, where $B$ wins with probability exactly $\tfrac12$. The cheating game and the real one differ only if two queried blocks collide. That has probability at most $\frac{q n^2}{2|\mathcal X|}$ for two equal outputs inside one message, plus at most $\frac{n q^2}{|\mathcal X|}$ for overlapping counter ranges of two rounds.
5. Adding up the cases bounds $A$'s PRP advantage from below by $\delta/2$ minus half of each collision term (the cheating and real games are each played with probability $\tfrac12$): $\delta/2 - \frac{q n^2}{4|\mathcal X|} - \frac{n q^2}{2|\mathcal X|}$, as in [worksheet 4](/exam/worksheets/ws4). Since that advantage is at most $\varepsilon$, rearranging gives the shape of Theorem 4.

::: lecture Nonce video, 00:17:30

The proof shows that CTR <span class="lec" tabindex="0" data-t="Nonce video, 00:17:54">"more or less behaves like a one-time pad"</span>, with a tiny exception. What can go wrong is two rounds with overlapping keystreams, which happens exactly when their $IV$ values are <span class="lec" tabindex="0" data-t="Nonce video, 00:20:21">closer than $n$</span>. Random $IV$ values make that unlikely. It is the central point for nonces below.

:::

Practice: [worksheet 4, assignment 2](/exam/worksheets/) and the [reductions cookbook](/exam/reductions).

## Nonce-based encryption
<span class="exam-tag must">Must know</span>

**The problem.** Randomness is not always available or convenient. Sometimes both sides prefer a counter, or the $IV$ is chosen by someone the sender does not control.

**The idea.** A **nonce** is a "number only used once": no value is used twice within one key's lifetime (in the game: within the attack game). A nonce need not be random. It may be a counter $0, 1, 2, \dots$ known to both sides in advance, and then it does not even have to be transmitted (Alice and Bob must stay synchronized).

The price: the security definition lets the adversary choose the nonces. The only rule is that a nonce must be new.

::: definition Nonce-based cipher

A **nonce-based cipher** over $(\mathcal K, \mathcal N, \mathcal X)$ is a pair $\mathcal E = (E, D)$ with $E : \mathcal K \times \mathcal N \times \mathcal M \to \mathcal C$ and $D : \mathcal K \times \mathcal N \times \mathcal C \to \mathcal M$ such that $D(k, \nu, E(k, \nu, m)) = m$ for all $k, \nu, m$.

Here $\mathcal N$ is the set of allowed nonces and $\nu$ (the Greek letter nu) is one nonce.

:::

::: definition CPA game for nonce-based ciphers

As the plain CPA game, except that in round $i$ the adversary also sends a nonce $\nu_i \in \mathcal N \setminus \{\nu_1, \dots, \nu_{i-1}\}$ together with $m_{i,0}, m_{i,1}$, and the challenger answers $c_i = E(k, \nu_i, m_{i,b})$.

The adversary chooses the nonces itself; the only rule is that they must be new. The advantage is called the NCPA advantage and is defined as before. (This game uses the slides' indices $m_{i,b}$ and $N$ rounds.)

:::

<GameStepper game="cpa-nonce" />

::: lecture Nonce video, 00:03:24

A nonce is like a <span class="lec" tabindex="0" data-t="Nonce video, 00:03:24">"message-dependent and rapidly varying part of the key"</span>, but not key material: the key is secret, the nonce is public and may be adversary-controlled. <span class="lec" tabindex="0" data-t="Nonce video, 00:06:41">That control</span> is the problem for CBC: an adversary who picks the nonces can predict the $IV$.

:::

### Nonce-based CBC
<span class="exam-tag must">Must know</span>

**The problem.** CBC needs an unpredictable value XORed into the first block. A nonce may be predictable, even adversary-chosen.

**The idea.** What CBC needs is not that the $IV$ is unpredictable, but that the value XORed into the first block is. So pass the nonce through the block cipher under a second key $k'$ first. A PRP maps distinct inputs to random-looking outputs for anyone who does not know $k'$, so the result is unpredictable even for an adversary-chosen $\nu$.

::: definition Nonce-based CBC

The key is the pair $(k, k')$ and

$$
y_0 = E(k', \nu), \qquad y_i = E(k,\, y_{i-1} \oplus x_i), \qquad x_i = D(k, y_i) \oplus y_{i-1} .
$$

:::

The price of the fix is a key of double length.

::: definition Theorem 5

If $\mathcal E$ is an $\varepsilon$-secure block cipher, nonce-based CBC is $\delta$-secure against $q$-bounded adversaries with $\delta = 4\bigl(\varepsilon + \frac{q^2 n^2}{|\mathcal X|}\bigr)$.

:::

#### Why the second key must be different from the first

Suppose $y_0 = E(k, \nu)$ with the same key $k$. Then the nonce is just one more link of the same chain as the message blocks, and the adversary can continue a chain it has already seen.

Write $E_k^t(0)$ for $t$-fold encryption of the zero block: $E_k^2(0) = E_k(E_k(0))$, and so on.

- Round 1: nonce $\nu_1 = 0$, message of three zero blocks (the same in both slots). Then $y_0 = E_k^1(0)$ and the ciphertext blocks are $E_k^2(0), E_k^3(0), E_k^4(0)$. The XOR with the zero blocks changes nothing, so each block is one more encryption.
- Round 2: nonce $\nu_2 = E_k^2(0)$, the first ciphertext block of round 1. This is new unless $E_k^2(0) = 0$, which is negligibly unlikely. Messages: one block $0$ versus one block $1^\ell$. Now $y_0 = E_k^3(0)$, and for $b = 0$ the single ciphertext block is $E_k^4(0)$, equal to the third block of round 1. For $b = 1$ it differs.

The adversary wins with probability almost 1 in two rounds.

::: lecture Nonce video, 00:09:03

The teacher stresses that <span class="lec" tabindex="0" data-t="Nonce video, 00:08:52">"what is not immediately obvious"</span> is why the second key is needed. Using it costs <span class="lec" tabindex="0" data-t="Nonce video, 00:09:22">a double-size key: "That's unfortunate."</span>

:::

### Nonce-based CTR
<span class="exam-tag must">Must know</span>

**The problem.** In CTR the nonce is the starting counter. If the adversary may pick any new nonce, it can pick overlapping counter ranges, and then two messages share keystream.

**The idea.** Keep the counter ranges of different messages apart. If a message has at most $n$ blocks, it uses at most $n$ counter values, starting at its nonce. Allow only nonces that are multiples of $n$, and the ranges cannot overlap.

**Example** with $n = 2$ blocks per message. Nonce $0$ uses counters $0, 1$. Nonce $1$ would use $1, 2$, which overlaps with nonce $0$ on counter $1$. Nonce $2$ uses $2, 3$, which is clear of nonce $0$. So only $0, 2, 4, \dots$ are allowed.

::: definition Nonce-based CTR

Nonce-based CTR is vanilla CTR with the nonce as $IV$. Only the allowed nonces change: $\mathcal N = \{0, n, 2n, \dots\}$, the multiples of $n$, where $n$ is the maximal message length in blocks.

(The slide writes the set as $\{0, n, 2n, \dots, |\mathcal X|/n\}$; it has $|\mathcal X|/n$ elements, the largest being $|\mathcal X| - n$.)

Distinct nonces are then at least $n$ apart. The counter ranges $\nu, \dots, \nu + n - 1$ of different messages never overlap, so no two messages share a keystream block.

:::

::: definition Theorem 6

If $\mathcal E$ is an $\varepsilon$-secure block cipher, nonce-based CTR is $\bigl(\varepsilon + \frac{n^2}{|\mathcal X|}\bigr)$-secure against all adversaries, as stated on the slide.

:::

::: pitfall

Without the restriction, an adversary may pick $\nu_2 = \nu_1 + 1$. Then the keystreams overlap, and the adversary can exploit it.

- Round 1: nonce $\nu_1$, the two-block message $(x, x')$ in both slots. So $c^1 = (x \oplus z_1,\; x' \oplus z_2)$ with $z_1 = E(k, \nu_1)$ and $z_2 = E(k, \nu_1 + 1)$.
- Round 2: nonce $\nu_1 + 1$, one-block messages $x'$ and some $x'' \ne x'$, so $c^2 = m_b^2 \oplus z_2$.
- The first block of $c^2$ equals the second block of $c^1$ exactly when $b = 0$.

Overlapping keystream blocks act like a one-time pad used twice.

:::

::: lecture Nonce video, 00:22:45

The teacher calls this <span class="lec" tabindex="0" data-t="Nonce video, 00:23:07">"a sort of hack"</span>: nothing is changed in the cipher, only the requirement on its input. The teacher also says the full security theorem for nonce-based CTR is <span class="lec" tabindex="0" data-t="Nonce video, 00:23:40">not much different from the randomized one</span>.

:::

## Pitfalls
<span class="exam-tag must">Must know</span>

::: pitfall

- **ECB leaks equality of blocks**: repeated plaintext blocks are visible, as in the Zoom case.
- **Any deterministic mode is not CPA secure**, and a fixed $IV$ is the same as no $IV$.
- **Predictable $IV$ in CBC** gives the two-round attack above. Fresh is not enough; the $IV$ must be unpredictable.
- **Reused CTR nonce or $IV$** means the same keystream is used twice. Then $c \oplus c' = m \oplus m'$ for the two ciphertexts, a one-time pad used twice. The same happens when keystream ranges overlap.
- **Neither mode gives integrity.** In CTR, flipping a bit of $c_i$ flips exactly that bit of $x_i$. In CBC, flipping a bit of $y_i$ garbles all of $x_i$ (it comes out of $D$ as random-looking) and flips the same bit in $x_{i+1}$ (it is XORed in unchanged). The teacher's remark, "as long as you only care about confidentiality", is about this. (The bit-flip behaviour follows from the formulas above, but the sources do not discuss it; the integrity gap is the subject of the [authenticated encryption](/topics/07-authenticated-encryption) page.)
- **Bounds degrade with the number of blocks** under one key, so replace keys. **Padding mistakes** in CBC can break security: homework 1 is a padding-oracle attack.

:::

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
