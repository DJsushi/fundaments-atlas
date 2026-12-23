---
title: Hash functions
description: Collision resistance, birthday attacks, Merkle–Damgård, Davies–Meyer, length extension, SHA-2 and SHA-3, Merkle trees.
---

# Hash functions

<ExamFilter />

**TL;DR**

- A hash function $h : \{0,1\}^{\le L} \to \{0,1\}^{\ell}$ compresses long strings to short ones. Cryptographic hashes should be **one-way** (1st preimage resistant), **2nd preimage resistant** and **collision resistant**. Collision resistance is the strictest.
- Guessing costs about $2^{\ell}$ for a preimage but only about $2^{\ell/2}$ for a collision (**birthday attack**). Output length alone caps security: a 128-bit hash gives only $2^{64}$ work.
- **Merkle–Damgård (MD)** chains a compression function $f$ over padded message blocks. With MD-compliant padding, a collision for $h$ gives a collision for $f$.
- MD has a built-in quirk, **length extension**: from $h(m)$ and $\mathrm{len}(m)$ anyone can compute $h(\mathrm{pad}(m) \,\|\, m')$ without knowing $m$. Homework 2 is about it.
- Compression functions come from block ciphers (Davies–Meyer: $f(s,b) = E(b,s) \oplus s$). SHA-2 is MD, SHA-3 (Keccak) is a **sponge**, which resists length extension. A **Merkle tree** gives short membership proofs.

::: exam

- **Do not memorize the MD5 and SHA-1 circuitry.** The teacher: "by no means you don't really have to memorize this, you should have an intuition of what is happening inside." The same goes for the SHA-2 round function. *(Lecture 5, 01:34:33)*
- **Homework 2 is about length extension**, i.e. exploiting Merkle–Damgård. One exam question replays the homeworks: how you would solve them and the key aspects. The teacher also said the attack on $h(k \,\|\, m)$ is "a part of exactly what we ask you to do in the second homework". See [homeworks](/exam/homeworks). *(Lecture 5, 01:39:33; Lecture 6, 00:01:42 and 00:53:29; Lecture 4, 01:39:47)*
- The hardest exam task is a reduction. The MD collision proof (collision for $h$ gives collision for $f$) is a short, clean example of one. See the [reductions cookbook](/exam/reductions). *(Lecture 2, 01:25:41)*
- Exam problems are simpler than the worksheets, but some ask you to think. Worksheet 5 (below) is good practice. *(Lecture 12, 01:42:13)*
- No other remark about what to memorize for hashes. A safe approach: know the three properties and their baselines, the birthday bound, the MD construction with its padding conditions and proof, length extension, and the sponge idea (rate, capacity).

:::

## What a hash function is, and what it should do
<span class="exam-tag must">Must know</span>

An **unkeyed hash function** maps messages $\mathcal M = \{0,1\}^{\le L}$ to hashes $\mathcal H = \{0,1\}^{\ell}$ with $\ell \ll L$. A **keyed hash function** $h : \mathcal M \times \mathcal K \to \mathcal H$ is what is called a MAC (next page). On this page "hash function" always means unkeyed. Everyone, including the adversary, knows the details of $h$.

Uses of unkeyed hashes: checking file or message integrity (store the hash safely, compare later), password storage (the server stores hashes of passwords), and digital signatures, which are applied to a hash of the document and not to the document itself.

Desired properties:

| Property | Meaning |
|---|---|
| **One-way** (1st preimage resistant) | given $h(m)$, hard to compute any $m$ with that hash |
| **2nd preimage resistant** | given $m$ and $h(m)$, hard to compute $m' \ne m$ with $h(m') = h(m)$ |
| **Collision resistant** | hard to compute any $m \ne m'$ with $h(m) = h(m')$ |

Collision resistance is the strictest: a collision-finder has no challenge at all, only the public description of $h$, and may analyze it for years. Collisions always exist, since $h$ maps a huge set into a small one and cannot be injective. The requirement is that nobody can find one.

**Attack games.** The slides define 1st and 2nd preimage resistance by the obvious games (the challenger gives $h(m)$, the adversary outputs a message). For collision resistance the game is more subtle, since a fixed function always has a collision hard-coded into some adversary. The slides use a random **salt**: the challenger samples $s \in \mathcal M$, and the adversary must output $m \ne m'$ with $h(s \,\|\, m) = h(s \,\|\, m')$.

**In practice one known collision is already fatal.** A collision often makes further collisions of more specific form easy, so a function with even a single known collision is deemed insecure. MD5 and SHA-1 were broken for collision resistance, so they are no longer secure. No widely used hash has been broken for one-wayness, MD5 included. One-wayness cannot be proved, since provably one-way functions would imply $\mathrm{P} \ne \mathrm{NP}$.

::: lecture Lecture 5, 00:14:09

Why a single collision matters, with a contract example. A signature is made on $h(\text{contract})$. A malicious partner wants a second contract $M'$ (a million instead of a thousand euros) with $h(M') = h(M)$, so the same signature verifies. A PDF has metadata and comment sections that change nothing visible. Altering 128 bits there gives $2^{128}$ variants of the document, and among that many it is quite likely that a collision turns up (00:17:41 to 00:18:14). The follow-up (00:18:23): any known collision invalidates the hash function.

:::

::: lecture Lecture 5, 00:05:29

Why hash before signing: signatures are public-key primitives, and slow, so one does not sign megabytes. The teacher adds that some signature schemes can only be proved secure when signing is preceded by hashing (00:07:08).

:::

## Brute-force baselines and the birthday attack
<span class="exam-tag must">Must know</span>

Security is judged against baseline adversaries that just guess. For hash length $\ell$:

| Property | Baseline |
|---|---|
| 1st preimage resistance | $2^{\ell}$ |
| 2nd preimage resistance | $2^{\ell}$ |
| Collision resistance | $\sqrt{2^{\ell}} = 2^{\ell/2}$ |

A random message hits a fixed target with probability $2^{-\ell}$, hence $2^{\ell}$ expected trials for the first two rows. The collision baseline is smaller because of the birthday paradox.

**Birthday paradox.** Among 23 people, two share a birthday with probability 50.7%. Among 60 people it is above 99%. 365 looks much larger than 23, so this feels wrong.

**Theorem 1 (birthday theorem).** Draw items uniformly with replacement from a set of size $N$. Let $\mathrm{col}(N)$ be the least number of draws such that some item has been drawn twice with probability above $\tfrac12$. Then $\mathrm{col}(N) \in O(\sqrt N)$.

For a hash with $N = 2^{\ell}$ outputs, $\sqrt N = 2^{\ell/2}$. A standard approximation (textbook material, not on the slides) for $q$ draws is

$$
\Pr[\text{collision}] \approx 1 - e^{-q^2 / 2N},
$$

which gives 50% at $q = \sqrt{2 \ln 2}\,\sqrt N \approx 1.18\sqrt N$. The teacher said a small constant "like 1.3" is hidden in the $O$ and did not claim it was exact (Lecture 5, 00:27:35). It is close to the expected number of draws until the first repeat, $\sqrt{\pi N / 2} \approx 1.25\sqrt N$. Only the order $\sqrt N$ matters. For 23 people it gives $1 - e^{-23^2/730} \approx 0.52$, close to the exact 50.7%.

**Generic birthday attack (Algorithm 1).** Keep a table of pairs $(m, h(m))$. Repeat: sample a message $m$, compute $h(m)$. If the hash is already in the table for a different message, output the pair. Otherwise add the entry. After about $2^{\ell/2}$ iterations a collision is found with probability at least $\tfrac12$, so the expected cost is at most $\frac1p \cdot 2^{\ell/2}$ for a constant $p$. **The speed depends only on the output length $\ell$**, however clever the inside of $h$ is.

::: lecture Lecture 5, 00:23:31

With $\ell = 128$ the baseline collision attack costs $2^{64}$ hash evaluations. That is "not a very astronomical number": DES with $2^{56}$ keys can be brute-forced on today's hardware. If hashes are too short, no inner cleverness saves the function. With $\ell = 160$ (SHA-1) the birthday cost is about $2^{80}$ (01:35:24).

:::

Move the sliders to see how far apart the collision and preimage curves sit, and run the toy simulation on a short hash.

<BirthdayBound />

**Random oracle model.** When the birthday attack is analyzed, $h$ is modeled as a **random oracle**: a black box that returns the same value for a repeated query and a fresh uniform value from $\mathcal H$ for a new one.

::: lecture Lecture 5, 00:31:09

The textbook picture of a random oracle is a box with a gnome inside. The gnome has dice and a book. On a new message he rolls the dice and writes down the result. On a repeated message he looks it up and returns the same value (00:32:17 to 00:32:49). Attack games involving hash functions model $h$ this way.

:::

### Making the attack practical: cycle detection
<span class="exam-tag idea">Know the idea</span>

The table has a problem: storage is about $2^{\ell/2}$ entries (for $\ell = 128$, exabytes), and searching it in every iteration would cost another factor $2^{\ell/2}$ unless the lookup is clever. Without the table, trying random pairs costs $2^{\ell}$ again. **Cycle detection** removes the table.

Start from a random message $x_0$ and iterate $x_{i+1} = h(x_i)$ (hashes are short strings, so they can be hashed again). The sequence is finite-valued, so it must eventually repeat and form a **lasso**: a **stem** of length $i$, a **knot** where the loop is entered, and a **loop** of length $j$. The element before the knot on the stem and the last element of the loop both hash to the knot, which is a collision. The one bad case is a pure circle back to $x_0$, which has no stem and no collision. A random starting message makes it unlikely.

**Theorem 2.** A sequence $x_1, x_2, \dots$ is lasso-shaped (ultimately periodic) if and only if some $n \ge 1$ has $x_n = x_{2n}$.

- **Phase 1:** run a slow sequence $v_1 \leftarrow h(v_1)$ and a fast one $v_2 \leftarrow h(h(v_2))$ from $x_0$ until $v_1 = v_2$. The loop has then closed. The loop positions of $x_n$ and $x_{2n}$ agree when $n$ is a multiple of $j$ with $n \ge i$.
- **Phase 2:** advance one sequence from $x_0$ and one from the element found in phase 1, both one step at a time. They first meet at the knot. The two values just before the meeting are the collision $(m_1, m_2)$.

Only a handful of variables is stored. The expected cost stays $O(2^{\ell/2})$ hash evaluations.

::: lecture Lecture 5, 00:40:45

The teacher's worked example has stem length $i = 4$ and loop length $j = 5$. The smallest multiple $n$ of $j$ with $n - i \ge 0$ is $n = 5$, and indeed $x_5 = x_{10}$ (00:43:41 to 00:44:37). Counting loop positions is counting modulo $j = 5$, like a clock but with five hours (00:46:13). Phase 2 works because the knot is $i$ steps from $x_0$ and also $i$ steps from the element found in phase 1 (00:50:25 to 00:53:13). This needs no data structure, "just five variables" (00:55:02).

:::

## Merkle–Damgård construction
<span class="exam-tag must">Must know</span>

Two design paradigms exist: Merkle–Damgård (SHA-2) and sponge (SHA-3). MD extends a function that hashes short inputs to arbitrary lengths.

**Compression function.** $f : \{0,1\}^{\ell} \times \{0,1\}^{k} \to \{0,1\}^{\ell}$ with $k \approx \ell$. Its first input is the $\ell$-bit **state**, the second is a $k$-bit **message block**. It is lossy and has collisions, but it is expected to be collision resistant too.

An **MD hash function** $h : \{0,1\}^{\le L} \to \{0,1\}^{\ell}$ is given by three parameters: a compression function $f$, an initial state $s_0 \in \{0,1\}^{\ell}$ (fixed by the specification), and an **MD-compliant padding** $\mathrm{pad} : \{0,1\}^{\le L} \to \{0,1\}^{\times k}$ (strings whose length is a multiple of $k$).

To compute $h(m)$: pad, split $\mathrm{pad}(m) = m_1 \,\|\, \cdots \,\|\, m_n$ into $k$-bit blocks, and chain

$$
s_i = f(s_{i-1}, m_i), \qquad h(m) = s_n .
$$

The hash depends on all bits of the padded message.

**Definition (MD-compliant padding).** For all $m, m'$:

1. $m \ne m' \Rightarrow \mathrm{pad}(m) \ne \mathrm{pad}(m')$;
2. $\mathrm{len}(m) = \mathrm{len}(m') \Rightarrow \mathrm{len}(\mathrm{pad}(m)) = \mathrm{len}(\mathrm{pad}(m'))$;
3. $\mathrm{len}(m) \ne \mathrm{len}(m') \Rightarrow$ the last $k$-bit blocks of $\mathrm{pad}(m)$ and $\mathrm{pad}(m')$ differ.

**Merkle padding:** $\mathrm{pad}(m) = m \,\|\, 1 \,\|\, 0^{d} \,\|\, \mathrm{len}(m)$, with the smallest $d \ge 0$ that makes the total a multiple of $k$, and $\mathrm{len}(m)$ a fixed-width binary number (typically 64 or 128 bits). Condition 3 is the point of the length field: the last block must carry information about the message length. The teacher left the check that Merkle padding satisfies the three conditions as an exercise (01:08:12).

::: lecture Lecture 5, 01:04:47

The padding need not literally append bits. Any transformation works as long as it has the three properties. They are exactly what the security proof below needs: "the requirements of the padding functions are really made so that the proof comes through" (01:13:08 to 01:13:16).

:::

### MD preserves collision resistance
<span class="exam-tag must">Must know</span>

**Theorem 3.** Let $h$ be built from $f$ by the MD construction with MD-compliant padding. Given a collision $m \ne m'$ for $h$, one can efficiently (a constant number of evaluations of $h$) compute a collision for $f$. So if $f$ is collision resistant, so is $h$.

This is a **reduction**: an adversary against $f$ runs a collision-finder for $h$ as a black box and post-processes its output. Write $b_i, s_i$ for the blocks and states of $m$ and $b'_i, s'_i$ for those of $m'$, and $n, n'$ for the numbers of blocks. A collision for $f$ means two *different* input pairs $(s, b) \ne (\tilde s, \tilde b)$ with the same output.

- **Case 1: $\mathrm{len}(m) \ne \mathrm{len}(m')$.** By condition 3 the last blocks differ, $b_n \ne b'_{n'}$. The final calls give $f(s_{n-1}, b_n) = h(m) = h(m') = f(s'_{n'-1}, b'_{n'})$ with different inputs, so this is a collision for $f$.
- **Case 2: $\mathrm{len}(m) = \mathrm{len}(m')$.** By condition 2, both padded messages have $n$ blocks. Walk back from the end. At step $i = n, n-1, \dots$ the outputs $s_i = s'_i$ are equal. If $b_i \ne b'_i$ or $s_{i-1} \ne s'_{i-1}$, the inputs of that call differ and it is a collision for $f$. Otherwise the inputs are equal, so $s_{i-1} = s'_{i-1}$ and one step can be removed, and the argument repeats. If no step gives a collision, then $b_i = b'_i$ for all $i$, so $\mathrm{pad}(m) = \mathrm{pad}(m')$, which by condition 1 means $m = m'$. That contradicts $m \ne m'$.

::: lecture Lecture 5, 01:12:30

The teacher presents case 2 as case 1 "with an induction on top", and closes with "Nothing very deep" (01:16:43). Read the theorem in this direction: a collision-resistant $f$ gives a collision-resistant $h$ (01:09:49 to 01:09:58). Other properties do not carry over, as length extension shows below.

:::

## Building compression functions from block ciphers
<span class="exam-tag idea">Know the idea</span>

A compression function mixes two short strings (state and block) into one, and a block cipher mixes two short strings (input block and key) into one. The tempting idea is to feed the state as the plaintext and the message block as the key. A bare block cipher is **not** collision resistant: take any $(k, m)$ with $c = E(k, m)$, pick another key $k' \ne k$, and set $m' = D(k', c)$. Then $E(k', m') = c$, a collision whose first input pair differs.

**Davies–Meyer** adds a feedforward XOR, as in ChaCha:

$$
f(s, b) = E(b, s) \oplus s .
$$

Now to invert, the adversary would have to undo the XOR, which needs the output of the decryption that itself depends on the value being solved for. This cyclic dependency blocks the trick above. Two relatives from the slides, where $g$ maps states to keys:

- **Matyas–Meyer–Oseas:** $f(s, b) = E(g(s), b) \oplus b$;
- **Miyaguchi–Preneel:** $f(s, b) = E(g(s), b) \oplus b \oplus s$.

Not every XOR combination is secure. Worksheet 5 shows broken ones, see the self-check.

**Why custom ciphers and not AES.** Security proofs for Davies–Meyer assume an **ideal cipher**, a strong and controversial assumption. The usual notion of a secure block cipher assumes the key is outside the adversary's control, but here the key input holds message blocks the adversary chooses. Also, AES is optimized for one key used for many blocks, while an MD hash changes the key every block. Real hash functions therefore use tailor-made "block ciphers" inside the compression function.

::: lecture Lecture 5, 01:26:11

"Not all possible combinations" are secure, and "it would not be a good idea to just randomly exhaust stuff" (01:26:11 to 01:26:25). The teacher announces that the next worksheet gives an example, which is worksheet 5, assignment 1. On the ideal cipher: it is "a bit controversial" whether the stronger notion is realistic, but these constructions have "some principled reasoning behind them" (01:27:48 to 01:28:09).

:::

## MD5, SHA-1, SHA-2
<span class="exam-tag skip">Don't memorize</span>

Understand the intuition, do not memorize details. *(Lecture 5, 01:34:33)*

- **MD5** (Message Digest, not Merkle–Damgård): Davies–Meyer with a 128-bit state and 512-bit blocks. Its inner block cipher runs 4 rounds of 16 operations each (modular addition, rotation, bitwise nonlinear functions such as "choice" and "majority"). The teacher names the short 128-bit hash as its main weakness. It is still considered one-way.
- **SHA-1:** similar in spirit, 160-bit hash, birthday bound $2^{80}$. Collisions were found (two PDFs that differ visibly only in background colour, from the *shattered* project). Not secure.
- **SHA-2:** a family, most prominent SHA-256 and SHA-512. A modified Davies–Meyer in which the XOR with the previous state is replaced by wordwise addition modulo $2^{32}$ (as in ChaCha). SHA-256 has a 256-bit state and 512-bit blocks. The inner cipher SHACAL-2 has 64 rounds (80 for SHA-512) of additions, choice, majority, XORs and rotations. Considered secure and used in Bitcoin and other blockchains.

**Known attacks (slide 27).**

| Function | Hash size | Property | Baseline | Best known attack |
|---|---|---|---|---|
| MD5 | 128 | collision | $2^{64}$ | $2^{18}$ |
| MD5 | 128 | 1st preimage | $2^{128}$ | $2^{123.4}$ |
| SHA-2 | 256 | collision | $2^{128}$ | 31 of 64 rounds in $2^{49.8}$; 28 of 64 in practice |
| SHA-2 | 256 | 1st preimage | $2^{256}$ | 43 of 64 rounds in $2^{255.5}$ |
| SHA-2 | 512 | collision | $2^{256}$ | 31 of 80 rounds in $2^{115.6}$; 27 of 80 in practice |
| SHA-2 | 512 | 1st preimage | $2^{512}$ | 50 of 80 rounds in $2^{511.5}$ |

Read the table like this: MD5 collisions are far below the baseline, so MD5 is broken. For SHA-2 only versions with fewer rounds are attacked, and the numbers remain far from practical.

## Length extension
<span class="exam-tag must">Must know</span>

**Theorem 4.** Let $h$ be an MD hash with an MD-compliant padding such that $m$ is always a prefix of $\mathrm{pad}(m)$ and the suffix added by $\mathrm{pad}$ depends only on $\mathrm{len}(m)$ (Merkle padding qualifies). Then, given $h(m)$ and $\mathrm{len}(m)$, one can compute $h(\mathrm{pad}(m) \,\|\, m')$ for any string $m'$, **even without knowing $m$**.

**Why.** Let $y = \mathrm{pad}(m) \,\|\, m'$. Hashing $y$ means running the MD chain over $\mathrm{pad}(m)$, then over the blocks of $m'$, then over the final padding $\mathrm{pad}(y)$ (more precisely the padding blocks that $y$ needs). The state after the blocks of $\mathrm{pad}(m)$ is exactly $h(m)$. So:

1. Start the chain with initial state $s = h(m)$ instead of $s_0$.
2. Feed the blocks of $m'$ and then the padding that goes with a message of length $\mathrm{len}(y) = \mathrm{len}(\mathrm{pad}(m)) + \mathrm{len}(m')$.
3. The result is $h(y)$.

The length $\mathrm{len}(\mathrm{pad}(m))$ is known from $\mathrm{len}(m)$ and the padding rule, and $\mathrm{len}(m')$ is known because $m'$ is chosen by the attacker. The padding blocks therefore can be computed. In step 2 the attacker never touches $m$.

::: lecture Lecture 6, 00:04:10

The teacher walks through the picture for single-block $m$ and $m'$. The first two iterations (block $m$, then padding block $X$) end in a state equal to $h(m)$. "We can simply ignore this part altogether and basically initialize the hashing chain midway through." The length of the whole preceding part is the sum of three known lengths: the original message, the padding, the extension (00:08:26 to 00:08:56).

:::

**What it breaks, and what it does not.**

- It is **not a collision attack**. The teacher: no known way to use it against collision resistance. It is an indicator that MD hashes have special properties that can be exploited "in some contexts" when the hash is used inappropriately. *(Lecture 6, 00:09:57 to 00:10:38)*
- It breaks the **secret-prefix MAC** $\mathrm{Tag}(k, m) = h(k \,\|\, m)$ even for a secure MD hash such as SHA-2. The key length is typically known and fixed, the message is chosen by the adversary. The adversary asks for the tag of some $m$, then outputs the new message $m \,\|\, p \,\|\, m'$ with the computed tag, without knowing $k$. Here $p$ is the padding that $h$ appends to $k \,\|\, m$, so that $k \,\|\, m \,\|\, p \,\|\, m'$ is the hashed string. $p$ depends only on the (known) length of $k \,\|\, m$. If $h$ were a sponge hash, this MAC would be secure. *(Lecture 6, 00:51:11 to 00:53:57; details are homework 2 and the [MACs page](/topics/06-macs))*
- Details such as the exact padding bytes for SHA-256 are not on the slides.

Pick a secret and an appended string, and watch the attacker's chain, which never sees the secret, end in the same tag as the server's real chain.

<LengthExtension />

## Sponge construction and SHA-3
<span class="exam-tag must">Must know</span>

NIST ran a competition for hash functions on alternative paradigms, because every standardized hash was Merkle–Damgård. The winner is the **sponge construction**, a general way to turn arbitrary-length input into arbitrary-length output (hashing, but also PRGs).

A sponge is given by:

- a state length $n = r + c$, split into the **rate** $r$ and the **capacity** $c$;
- a padding to a multiple of $r$ (any injective padding suffices, MD-compliance is not needed);
- a **round permutation** $\pi : \{0,1\}^n \to \{0,1\}^n$, complex and without structural weaknesses (the analog of the compression function).

**Absorbing.** Start at the all-zero state $0^r \,\|\, 0^c$. For each $r$-bit block $m_i$ of $\mathrm{pad}(m)$: XOR it onto the rate part (the capacity part is untouched), then apply $\pi$.

**Squeezing.** Output the rate part $z_1$. If more bits are needed, apply $\pi$ and output the rate part again. The hash is $z_1 \,\|\, z_2 \,\|\, \cdots$ up to the length needed.

**Keccak (SHA-3).** State 1600 bits, so $r + c = 1600$. Padding $1 \,\|\, 0^* \,\|\, 1$. A permutation $\pi$ of 24 rounds (original submission) of rotations, XORs, permutations of sub-words, bitwise AND and round constants. Variants write $\mathrm{kec}[c, \ell]$ for the sponge with capacity $c$ and output truncated to $\ell$ bits:

| Variant | Definition |
|---|---|
| SHA-3-224 | $\mathrm{kec}[448, 224](m \,\Vert \, 01)$ |
| SHA-3-256 | $\mathrm{kec}[512, 256](m \,\Vert \, 01)$ |
| SHA-3-384 | $\mathrm{kec}[768, 384](m \,\Vert \, 01)$ |
| SHA-3-512 | $\mathrm{kec}[1024, 512](m \,\Vert \, 01)$ |

In each, the capacity is twice the hash length, matching the birthday bound.

**The capacity controls security.** A larger rate processes the message faster (fewer, larger blocks), but leaves a smaller capacity. The teacher's argument for why capacity matters:

::: lecture Lecture 6, 00:21:23

Take capacity $c = 0$. Then the output $z_1$ reveals the whole state. The permutation $\pi$ is public and invertible, so invert it to get the previous state. If the message is a single block, that previous state is the block XORed onto the all-zero initial state. The function is then not even one-way, let alone collision resistant (00:21:23 to 00:23:56). With $c = 16$ it is still insecure but needs a brute-force guess of the hidden capacity part (00:24:16). This is worksheet 5, assignment 3.

:::

**Sponges resist length extension.** The attack needs the full internal state after the message. In a sponge with $c > 0$ the output shows only the rate part, so continuing the chain is impossible without knowing the capacity part. *(Lecture 6, 00:25:04 to 00:26:35)* The sponge hash $h(k \,\|\, m)$ is thus safe from the attack above.

## Merkle trees
<span class="exam-tag idea">Know the idea</span>

*Goal.* For a list $x_1, \dots, x_k$ ($k$ a power of 2), check the integrity of the list, and prove that $x_i = x$ without revealing the rest of the list.

*Construction.* Leaves are $h(x_1), \dots, h(x_k)$. Every internal node is $h(\mathrm{left} \,\|\, \mathrm{right})$. The root is the **Merkle root**, published as a checksum of the list. It must be public and its integrity protected (in Bitcoin, each block header contains the Merkle root of the block's transactions).

*Membership proof for $x_i$.* The prover sends the hashes stored in the **siblings** of all nodes on the path from leaf $i$ to the root. The verifier computes the hashes along the path from $h(x)$ upwards and accepts if the root matches. A tree with $k$ leaves has depth $\log_2 k$, so the proof has $\log_2 k$ hashes and the check costs $\log_2 k$ hash evaluations, instead of $k$ for rebuilding the tree.

*Why cheating is hard.* Fake sibling values would have to lead to the right root. In the best case the cheater reaches some value $y$ from $x$ and the honest siblings, and must find $z$ with $h(y \,\|\, z) = \text{root}$. That is a preimage problem, a stricter variant of one-wayness, since half of the preimage is fixed. The same holds at every level of the path.

::: lecture Lecture 6, 00:28:35

A motivation from blockchains: a light node does not hold the whole ledger and may only download hashes of parts of it. It wants a full node to convince it that a transaction is in a block, without sending all the other transactions (00:28:39 to 00:29:33). The teacher: "I think you should at least know this as an interesting application of hash functions" (00:37:26).

:::

## Pitfalls
<span class="exam-tag must">Must know</span>

- **Short hashes.** Birthday cost is $2^{\ell/2}$ whatever the design. 128-bit hashes are too short for collision resistance.
- **One-wayness is not collision resistance.** MD5 is still believed one-way, yet collisions are cheap ($2^{18}$).
- **Using $h(k \,\|\, m)$ as a MAC** with an MD hash: length extension forges tags.
- **MD padding must encode the length.** Otherwise different-length messages can collide in the last block and the proof's case 1 fails.
- **Collision resistance of $f$ is not guaranteed by the block cipher being secure.** Davies–Meyer with a cipher that has the complementation property $E(k,x) = \overline{E(\bar k, \bar x)}$ and similar XOR constructions can break, see worksheet 5.
- **Sponge with small capacity** loses one-wayness and collision resistance.

## Self-check

<RevealAll />

<details>
<summary>1. State the three security properties of a hash function. Which is the strictest, and what are the generic attack costs for hash length $\ell$?</summary>

One-wayness (1st preimage), 2nd preimage resistance, collision resistance. Collision resistance is the strictest (the teacher's wording, Lecture 5, 00:08:54). The costs are $2^{\ell}$, $2^{\ell}$ and $2^{\ell/2}$ (birthday).

</details>

<details>
<summary>2. Why is the collision baseline $2^{\ell/2}$ and not $2^{\ell}$? What does the attack store and how does cycle detection avoid the storage?</summary>

Birthday theorem: about $\sqrt N = 2^{\ell/2}$ random draws from $N = 2^{\ell}$ values already collide with constant probability, because there are $\binom{q}{2}$ pairs, not $q$ targets. The naive attack stores about $2^{\ell/2}$ pairs. Cycle detection iterates $x_{i+1} = h(x_i)$ from a random start. Phase 1 finds $x_n = x_{2n}$ with a slow and a fast pointer. Phase 2 advances one pointer from $x_0$ and one from the found element in lockstep until they meet at the knot, and the values before it are the collision.

</details>

<details>
<summary>3. Give the three conditions of MD-compliant padding and show Merkle padding satisfies them.</summary>

(1) Injective on messages, (2) equal message lengths give equal padded lengths, (3) different message lengths give different last blocks. Merkle padding is $m \,\|\, 1 \,\|\, 0^d \,\|\, \mathrm{len}(m)$. (1) Messages of equal length differ in the prefix $m$. For different lengths the fixed-width length fields differ, and they sit at the end of the padded string (or the padded lengths differ). (2) $d$ and the length field depend only on $\mathrm{len}(m)$. (3) The last block contains the fixed-width field $\mathrm{len}(m)$ at its end, and different lengths give different fields.

</details>

<details>
<summary>4. Prove that a collision for an MD hash gives a collision for the compression function. Where is each padding condition used?</summary>

See Theorem 3. Case $\mathrm{len}(m) \ne \mathrm{len}(m')$: condition 3 gives different last blocks, so the last calls of $f$ collide. Case equal lengths: condition 2 aligns the chains. Walk back from the end until two calls have different inputs (a collision for $f$). If none does, all blocks are equal, so $\mathrm{pad}(m) = \mathrm{pad}(m')$, and condition 1 gives $m = m'$, a contradiction.

</details>

<details>
<summary>5. (Think) Explain the length extension attack. Given $h(m)$ and $\mathrm{len}(m)$, how do you compute $h(\mathrm{pad}(m) \,\|\, m')$? Why does it break $h(k \,\|\, m)$ as a MAC but not collision resistance?</summary>

The final hash of $m$ is the full chain state after $\mathrm{pad}(m)$. Start the chain from that state, feed the blocks of $m'$ and the padding for total length $\mathrm{len}(\mathrm{pad}(m)) + \mathrm{len}(m')$. For $h(k \,\|\, m)$ the key length is known: query a tag for $m$, output $m \,\|\, p \,\|\, m'$ ($p$ = the padding of $k \,\|\, m$) with the computed tag, a valid forgery on a new message without $k$. Collision resistance is untouched: the attack computes hashes of related strings but does not produce two strings with the same hash.

</details>

<details>
<summary>6. (Worksheet 5, assignment 1) Find collisions for $f_1(a,b) = E(b,a) \oplus b$ and $f_2(a,b) = E(a, a \oplus b) \oplus a$ in constant time.</summary>

$f_1$: pick any $a, b$ and $b' \ne b$. Compute $c = f_1(a,b)$ and $a' = D(b', c \oplus b')$. Then $f_1(a', b') = E(b', a') \oplus b' = (c \oplus b') \oplus b' = c$, and the pairs differ since $b \ne b'$. $f_2$: pick $a, b$ and $a' \ne a$, compute $c = f_2(a,b)$ and set $b' = a' \oplus D(a', c \oplus a')$. Then $a' \oplus b' = D(a', c \oplus a')$ and $f_2(a', b') = (c \oplus a') \oplus a' = c$. Both use only the inverse $D$, which the adversary can compute because the key (the second input for $f_1$, the first for $f_2$) is under its control.

</details>

<details>
<summary>7. (Worksheet 5, assignment 2) Show that Davies–Meyer $f(a,b) = E(a,b) \oplus b$ has an efficient collision if $E$ has the complementation property.</summary>

Here $E(\bar k, \bar x) = \overline{E(k, x)}$ for the bitwise complement, the property of DES and 3DES. With $\bar x = x \oplus \vec 1$ one computes $f(\bar a, \bar b) = \overline{E(a,b)} \oplus \bar b = E(a,b) \oplus \vec 1 \oplus b \oplus \vec 1 = f(a,b)$, so $(a,b)$ and $(\bar a, \bar b)$ always collide in constant time, and they differ. The lesson: a cipher that is secure in practice can still give an insecure Davies–Meyer function, which is why the theorems need the ideal cipher assumption.

</details>

<details>
<summary>8. (Worksheet 5, assignment 3) A sponge hash has rate 1584, capacity 16, zero initial state, public invertible $\pi$. Find a preimage and a collision.</summary>

Preimage of $y$ (a preimage of at most one block): for each of the $2^{16}$ values $c$, compute $s = \pi^{-1}(y \,\|\, c)$. Accept if the capacity part of $s$ is $0^{16}$ and the rate part ends in $1 0^n 1$. Removing that padding suffix gives the message. Collision: find $m \ne m'$ whose states after one block have equal capacity part (birthday, about $2^8$ tries, or brute force $2^{16}$). Their rate parts $r = h(m)$, $r' = h(m')$ may differ. Extend by a block that cancels the rate: $M = \mathrm{pad}(m) \,\|\, r$, $M' = \mathrm{pad}(m') \,\|\, r'$. After absorbing it both states are $\pi(0 \,\|\, c)$, the same padding block follows, so $h(M) = h(M')$ with $M \ne M'$.

</details>

<details>
<summary>9. Why does a sponge hash resist length extension while an MD hash does not?</summary>

The MD hash output is the whole chain state, so an attacker can continue from it. A sponge outputs only the rate part, the capacity part stays hidden, and continuing needs the full state. With capacity $0$ the whole state would be visible and the function would not even be one-way.

</details>

<details>
<summary>10. How many hash values does a Merkle membership proof contain for a list of 1024 items? What would a cheating prover have to do?</summary>

$\log_2 1024 = 10$ sibling hashes. The prover must find a sibling value $z$ such that $h(y \,\|\, z)$ equals the node it needs to match at some level, which is inverting the hash with half of the input fixed.

</details>

Worksheet: [worksheet 5](/exam/worksheets/ws5) (three assignments, all covered above). Related: [homeworks](/exam/homeworks) for homework 2, [MACs](/topics/06-macs) for the length extension attack in context.

## Sources

- Slides: `05_hashes` (37 slides; the annotated version adds one note slide on Merkle trees, the root and the proof). Worksheet: `ws5_hashes` and `ws5_hashes_solution`, assignments 1 to 3.
- Lecture 5 (2026): 00:00:12–00:02:33 (what a hash is), 00:03:43–00:07:32 (uses), 00:07:32–00:13:26 (properties, attack game), 00:14:09–00:18:32 (contract example), 00:19:05–00:30:05 (baselines, birthday theorem and attack), 00:30:43–00:33:10 (random oracle), 00:33:10–00:36:12 (memory problem), 00:36:21–00:55:17 (cycle detection), 00:55:51–01:17:05 (MD construction, padding, proof), 01:17:05–01:30:26 (block ciphers as compression functions), 01:30:43–01:39:19 (MD5, SHA-1, SHA-2, attacks), 01:39:19–01:39:48 (homework hint).
- Lecture 6 (2026): 00:00:09–00:10:44 (length extension), 00:10:54–00:26:35 (sponge, Keccak, capacity), 00:27:25–00:37:35 (Merkle trees), 00:49:39–00:53:57 (secret-prefix MAC and length extension). Exam remarks: `transcripts/EXAM_NOTES.md`.
