---
title: Hash functions
description: Collision resistance, birthday attacks, Merkle–Damgård, Davies–Meyer, length extension, SHA-2 and SHA-3, Merkle trees.
---

# Hash functions

<ExamFilter />

**TL;DR**

- A **hash function** squeezes any message into a short fixed-size fingerprint. A good cryptographic one has three properties: given a fingerprint you cannot find a message for it (**one-way**), given a message you cannot find a second one with the same fingerprint (**2nd preimage resistance**), and you cannot find any two messages with the same fingerprint (**collision resistance**). The last one is the strictest.
- Blind guessing finds a message for a given fingerprint in about $2^{\ell}$ tries, where $\ell$ is the fingerprint length in bits. It finds *some* collision in only about $2^{\ell/2}$ tries (the **birthday attack**). So a 128-bit fingerprint gives only $2^{64}$ work, whatever the design.
- **Merkle–Damgård (MD)** builds a hash for long messages from a **compression function** for short inputs. It cuts the message into blocks and feeds them through the compression function one after another. A collision for the whole hash gives a collision for the compression function.
- MD has a built-in quirk, **length extension**: from the hash of a message and its length, anyone can compute the hash of a longer message, without knowing the original. Homework 2 is about it.
- Compression functions are built from block ciphers (Davies–Meyer). SHA-2 is MD. SHA-3 is a **sponge**, which hides part of its state and so resists length extension. A **Merkle tree** lets you prove that one item is in a long list with only a few hashes.

::: exam

- **Do not memorize the MD5 and SHA-1 circuitry.** The teacher: <span class="lec" tabindex="0" data-t="Lecture 5, 01:34:33">"by no means you don't really have to memorize this, you should have an intuition of what is happening inside."</span> The same goes for the SHA-2 round function.
- **Homework 2 is about length extension**, that is, exploiting Merkle–Damgård. One exam question replays the homeworks: how you would solve them and the key aspects. The teacher also said the attack on $h(k \,\|\, m)$ is <span class="lec" tabindex="0" data-t="Lecture 6, 00:53:29">"a part of exactly what we ask you to do in the second homework"</span>. See [homeworks](/exam/homeworks). Earlier hints: <span class="lec" tabindex="0" data-t="Lecture 5, 01:39:33">after the MD lecture</span>, <span class="lec" tabindex="0" data-t="Lecture 6, 00:01:42">at the start of the next one</span>, and <span class="lec" tabindex="0" data-t="Lecture 4, 01:39:47">in Lecture 4</span>.
- <span class="lec" tabindex="0" data-t="Lecture 2, 01:25:41">The hardest exam task is a reduction.</span> The MD collision proof (a collision for $h$ gives a collision for $f$) is a short, clean example of one. See the [reductions cookbook](/exam/reductions).
- <span class="lec" tabindex="0" data-t="Lecture 12, 01:42:54">Exam problems are simpler than the worksheets</span>, but some ask you to think. Worksheet 5 (below) is good practice.
- No other remark about what to memorize for hashes. A safe approach: know the three properties and their baselines, the birthday bound, the MD construction with its padding conditions and proof, length extension, and the sponge idea (rate, capacity).

:::

## What a hash function is, and what it should do
<span class="exam-tag must">Must know</span>

Often you need a short stand-in for a large piece of data. A fingerprint of a file lets you check later that the file did not change. You compare 32 bytes instead of 4 gigabytes.

A **hash function** is a fixed, public recipe that turns a message of any length (up to a huge limit) into a short string of fixed length. Everyone, including the adversary, knows exactly how it works. There is no secret key.

### A toy hash, and why it is bad

Take a toy recipe: add up the digits of a number and keep the last digit. So $h(123) = 6$, because $1+2+3 = 6$.

This recipe is a hash in the plain sense, since it makes every input short. But it is useless for security. The messages $123$, $321$ and $15$ all give $6$. Given the fingerprint $6$, the message $15$ is an immediate answer. A cryptographic hash must make exactly these two things hard.

### Collisions always exist

A hash has far more possible inputs than outputs, so it cannot give every input its own output. A tiny case shows this. A hash with 2-bit outputs has only 4 possible values. Any 5 messages must then contain two with the same hash (the pigeonhole principle).

Two different messages with the same hash are a **collision**. Collisions are unavoidable. The requirement is that nobody can *find* one.

::: definition Hash function

An **unkeyed hash function** maps messages $\mathcal M = \{0,1\}^{\le L}$ to hashes $\mathcal H = \{0,1\}^{\ell}$ with $\ell \ll L$. Here $\{0,1\}^{\le L}$ means all bit strings of length at most $L$, and $\{0,1\}^{\ell}$ means all bit strings of length exactly $\ell$.

A **keyed hash function** $h : \mathcal M \times \mathcal K \to \mathcal H$ is what is called a MAC (next page). On this page "hash function" always means unkeyed.

:::

### What hashes are used for

- **Integrity.** Store the hash of a file or message safely and compare it later.
- **Passwords.** The server stores hashes of passwords, not the passwords.
- **Signatures.** A digital signature is applied to the hash of a document, not to the document itself.

::: lecture Lecture 5, 00:05:29

Why hash before signing: signatures are public-key primitives, and slow, so one does not sign megabytes. The teacher adds that <span class="lec" tabindex="0" data-t="Lecture 5, 00:07:08">some signature schemes can only be proved secure when signing is preceded by hashing</span>.

:::

### The three properties

Each property answers a different attack. The table lists them from weakest to strictest. The attacker is always efficient.

::: definition The three security properties

| Property | Meaning |
|---|---|
| **One-way** (1st preimage resistant) | given $h(m)$, hard to compute any $m$ with that hash |
| **2nd preimage resistant** | given $m$ and $h(m)$, hard to compute $m' \ne m$ with $h(m') = h(m)$ |
| **Collision resistant** | hard to compute any $m \ne m'$ with $h(m) = h(m')$ |

:::

Collision resistance is the strictest (<span class="lec" tabindex="0" data-t="Lecture 5, 00:08:54">the teacher's wording</span>). A collision-finder gets no challenge at all, only the public description of $h$, and may analyze it for years. A 2nd preimage attacker at least gets a message that must be matched.

### The attack games

The slides define 1st and 2nd preimage resistance by the obvious games. The challenger gives $h(m)$, and the adversary outputs a message.

For collision resistance the game is more subtle. A fixed function always has a collision "hard-coded" into some adversary that simply prints it. So the slides add a random **salt**.

::: definition Collision attack game (with salt)

1. The challenger samples a salt $s \in \mathcal M$ uniformly and sends it.
2. The adversary outputs $m \ne m'$.
3. It **wins** if $h(s \,\|\, m) = h(s \,\|\, m')$.

Here $\|$ means concatenation, writing two strings one after the other.

:::

### In practice one collision is already fatal

::: pitfall

A collision often makes further collisions of a more specific form easy. So a function with even a single known collision is deemed insecure.

MD5 and SHA-1 were broken for collision resistance, so they are no longer secure. No widely used hash has been broken for one-wayness, MD5 included. One-wayness cannot be proved, since provably one-way functions would imply $\mathrm{P} \ne \mathrm{NP}$.

:::

::: lecture Lecture 5, 00:14:09

Why a single collision matters, with a contract example. A signature is made on $h(\text{contract})$. A malicious partner wants a second contract $M'$ (a million instead of a thousand euros) with $h(M') = h(M)$, so the same signature verifies.

A PDF has metadata and comment sections that change nothing visible. <span class="lec" tabindex="0" data-t="Lecture 5, 00:17:41">Altering 128 bits there gives $2^{128}$ variants of the document</span>, and among that many it is quite likely that a collision turns up. The follow-up: <span class="lec" tabindex="0" data-t="Lecture 5, 00:18:23">any known collision invalidates the hash function</span>.

:::

## Brute-force baselines and the birthday attack
<span class="exam-tag must">Must know</span>

The problem: how strong can a hash of $\ell$ bits be at best? The answer comes from an attacker who needs no cleverness and only guesses. If a design is weaker than guessing, it is broken. So guessing sets the **baseline**.

### The baselines

For a fixed target, a random message hits it with probability $2^{-\ell}$. So the expected number of trials is $2^{\ell}$. That settles the first two properties.

| Property | Baseline |
|---|---|
| 1st preimage resistance | $2^{\ell}$ |
| 2nd preimage resistance | $2^{\ell}$ |
| Collision resistance | $\sqrt{2^{\ell}} = 2^{\ell/2}$ |

The collision baseline is much smaller. The reason is the birthday paradox: a collision does not need to hit a fixed target, only to match *any* earlier value.

### The birthday paradox

Among 23 people, two share a birthday with probability 50.7%. Among 60 people it is above 99%. This feels wrong, because 365 looks much larger than 23.

The explanation is pairs. With 23 people there are $\binom{23}{2} = 253$ pairs, and each pair has a small chance of matching. You pay for one new person and get many new pairs.

### A tiny hash, with exact numbers

Take a toy hash with $\ell = 4$, so there are $N = 16$ possible hashes. Draw random messages one by one and hash them.

- A fixed target needs about $16$ draws on average.
- A collision is much cheaper. After 4 draws, all hashes are distinct with probability $\tfrac{16}{16}\cdot\tfrac{15}{16}\cdot\tfrac{14}{16}\cdot\tfrac{13}{16} = \tfrac{43680}{65536} \approx 0.667$. So a collision has probability about $0.333$.
- After 5 draws, all are distinct with probability $\tfrac{524160}{1048576} \approx 0.4999$. A collision now has probability just above $\tfrac12$.

So 5 draws, close to $\sqrt{16} = 4$, are enough for an even chance. The same shape holds for $N = 2^{\ell}$: about $2^{\ell/2}$ draws.

::: definition Theorem 1 (birthday theorem)

Draw items uniformly with replacement from a set of size $N$. Let $\mathrm{col}(N)$ be the least number of draws such that some item has been drawn twice with probability above $\tfrac12$. Then $\mathrm{col}(N) \in O(\sqrt N)$.

:::

For a hash with $N = 2^{\ell}$ outputs, $\sqrt N = 2^{\ell/2}$.

A standard approximation (textbook material, not on the slides) for $q$ draws is

$$
\Pr[\text{collision}] \approx 1 - e^{-q^2 / 2N},
$$

which gives 50% at $q = \sqrt{2 \ln 2}\,\sqrt N \approx 1.18\sqrt N$. For 23 people it gives $1 - e^{-23^2/730} \approx 0.52$, close to the exact 50.7%.

The teacher said a small constant <span class="lec" tabindex="0" data-t="Lecture 5, 00:27:35">"like 1.3" is hidden in the $O$</span> and did not claim it was exact. It is close to the expected number of draws until the first repeat, $\sqrt{\pi N / 2} \approx 1.25\sqrt N$. Only the order $\sqrt N$ matters.

### The generic birthday attack

The attack turns the theorem into an algorithm. It remembers every hash it has seen and stops when one repeats.

::: definition Algorithm 1 (generic birthday attack)

Keep a table of pairs $(m, h(m))$. Repeat:

1. Sample a message $m$ and compute $h(m)$.
2. If the hash is already in the table for a different message $m'$, output the collision $(m, m')$.
3. Otherwise add $(m, h(m))$ to the table.

After about $2^{\ell/2}$ iterations a collision is found with probability at least $\tfrac12$. So the expected cost is at most $\frac1p \cdot 2^{\ell/2}$ for a constant $p$.

:::

::: pitfall

**The speed depends only on the output length $\ell$**, however clever the inside of $h$ is. A hash with $\ell = 128$ has collision resistance at most $2^{64}$. No design can fix a hash that is too short.

:::

::: lecture Lecture 5, 00:23:31

With $\ell = 128$ the baseline collision attack costs $2^{64}$ hash evaluations. That is "not a very astronomical number": DES with $2^{56}$ keys can be brute-forced on today's hardware. If hashes are too short, no inner cleverness saves the function. With $\ell = 160$ (SHA-1) the birthday cost is about $2^{80}$ (<span class="lec" tabindex="0" data-t="Lecture 5, 01:35:24">SHA-1 slide</span>).

:::

Move the sliders to see how far apart the collision and preimage curves sit, and run the toy simulation on a short hash.

<BirthdayBound />

### The random oracle model

To analyze the birthday attack, one needs a clean model of a hash. The standard one is the **random oracle**: a black box that returns the same value for a repeated query, and a fresh uniform value from $\mathcal H$ for every new query.

::: lecture Lecture 5, 00:31:09

The textbook picture of a random oracle is a box with a gnome inside. The gnome has dice and a book. On a new message he rolls the dice and writes down the result. On a repeated message <span class="lec" tabindex="0" data-t="Lecture 5, 00:32:17">he looks it up and returns the same value</span>. Attack games involving hash functions model $h$ this way.

:::

### Making the attack practical: cycle detection
<span class="exam-tag idea">Know the idea</span>

The problem: Algorithm 1 needs a table with about $2^{\ell/2}$ entries. For $\ell = 128$ that is exabytes. Searching the table in every iteration would cost another factor $2^{\ell/2}$ unless the lookup is clever. Without a table, trying random pairs costs $2^{\ell}$ again.

**Cycle detection** removes the table. The idea: a hash output is itself a short string, so it can be hashed again. Start from a random message $x_0$ and iterate $x_{i+1} = h(x_i)$.

The values are finite, so the sequence must eventually repeat. Its shape is a **lasso**: a **stem** of length $i$, a **knot** where the loop is entered, and a **loop** of length $j$. The element just before the knot on the stem and the last element of the loop both hash to the knot. That is a collision.

The one bad case is a pure circle back to $x_0$, which has no stem and no collision. A random starting message makes it unlikely.

#### A toy lasso

Take a made-up function on 9 values, where $h$ sends each letter to the next one: A to B, B to C, C to D, D to E, E to F, F to G, G to H, H to I, and I back to E. Start at $x_0 = \mathrm A$.

The sequence is $x_0, x_1, \dots = $ A, B, C, D, E, F, G, H, I, E, F, G, H, I, E, …. The stem is A, B, C, D (length $i = 4$). The knot is E. The loop is E, F, G, H, I (length $j = 5$). This is the teacher's example.

- **Phase 1.** A slow pointer takes one step per round and a fast one takes two. After $n$ rounds they sit at $x_n$ and $x_{2n}$. For $n = 1, \dots, 4$ they differ (for example $x_4 = \mathrm E$ but $x_8 = \mathrm I$). At $n = 5$ both are F: $x_5 = x_{10}$.
- **Phase 2.** Start one pointer at $x_0 = \mathrm A$ and one at F, and advance both one step at a time. They are at (A, F), (B, G), (C, H), (D, I), and then both at E. They meet at the knot E.
- **The collision.** The two values just before the meeting are D and I. Both hash to E, and D $\ne$ I.

::: definition Theorem 2 (lasso-shaped sequences)

A sequence $x_1, x_2, \dots$ is lasso-shaped (ultimately periodic) if and only if some $n \ge 1$ has $x_n = x_{2n}$.

:::

In words, the two phases are:

- **Phase 1:** run a slow sequence $v_1 \leftarrow h(v_1)$ and a fast one $v_2 \leftarrow h(h(v_2))$ from $x_0$ until $v_1 = v_2$. The loop has then closed.
- **Phase 2:** advance one sequence from $x_0$ and one from the element found in phase 1, both one step at a time. They first meet at the knot. The two values just before the meeting are the collision $(m_1, m_2)$.

Why phase 1 stops: the loop positions of $x_n$ and $x_{2n}$ agree when $n$ is a multiple of $j$ with $n \ge i$. Why phase 2 meets at the knot: the knot is $i$ steps from $x_0$, and also $i$ steps from the element found in phase 1.

Only a handful of variables is stored. The expected cost stays $O(2^{\ell/2})$ hash evaluations.

::: lecture Lecture 5, 00:40:45

The teacher's worked example has stem length $i = 4$ and loop length $j = 5$. The smallest multiple $n$ of $j$ with $n - i \ge 0$ is $n = 5$, and indeed <span class="lec" tabindex="0" data-t="Lecture 5, 00:43:41">$x_5 = x_{10}$</span>.

Counting loop positions is counting modulo $j = 5$, <span class="lec" tabindex="0" data-t="Lecture 5, 00:46:13">like a clock but with five hours</span>. Phase 2 works because <span class="lec" tabindex="0" data-t="Lecture 5, 00:50:25">the knot is $i$ steps from $x_0$ and also $i$ steps from the element found in phase 1</span>. This needs no data structure, <span class="lec" tabindex="0" data-t="Lecture 5, 00:55:02">"just five variables"</span>.

:::

## Merkle–Damgård construction
<span class="exam-tag must">Must know</span>

The problem: designing a function that eats messages of any length is hard. Designing one that eats a *short, fixed-size* input is much easier. Two design paradigms turn the easy case into the hard one: Merkle–Damgård (SHA-2) and the sponge (SHA-3, later on this page).

The MD idea is an assembly line. Cut the message into blocks. A short **state** is carried along. At each step a small function mixes the current state with the next block into a new state. The final state is the hash.

### A toy chain

Use a silly mixing function $f(s, b) = (s + b) \bmod 10$ with initial state $s_0 = 0$, and ignore padding for now. Hash the blocks $3, 5, 8$:

- $s_1 = f(0, 3) = 3$,
- $s_2 = f(3, 5) = 8$,
- $s_3 = f(8, 8) = 16 \bmod 10 = 6$.

So the hash is $6$. This $f$ is terrible. The blocks $5, 3, 8$ give $s_1 = 5$, $s_2 = 8$, $s_3 = 6$, the same hash. So the whole hash can only be as good as $f$. This is exactly what Theorem 3 below makes precise.

::: definition Compression function

$f : \{0,1\}^{\ell} \times \{0,1\}^{k} \to \{0,1\}^{\ell}$ with $k \approx \ell$. Its first input is the $\ell$-bit **state**, the second is a $k$-bit **message block**.

It is lossy and has collisions, but it is expected to be collision resistant too (nobody can find one).

:::

::: definition MD hash function

An **MD hash function** $h : \{0,1\}^{\le L} \to \{0,1\}^{\ell}$ is given by three parameters:

- a compression function $f$,
- an initial state $s_0 \in \{0,1\}^{\ell}$, fixed by the specification,
- an **MD-compliant padding** $\mathrm{pad} : \{0,1\}^{\le L} \to \{0,1\}^{\times k}$, where $\{0,1\}^{\times k}$ means strings whose length is a multiple of $k$.

To compute $h(m)$: pad, split $\mathrm{pad}(m) = m_1 \,\|\, \cdots \,\|\, m_n$ into $k$-bit blocks, and chain

$$
s_i = f(s_{i-1}, m_i), \qquad h(m) = s_n .
$$

The hash depends on all bits of the padded message.

:::

### Padding

Messages rarely fill whole blocks, so they must be padded. But padding must be done carefully, or the security proof breaks.

::: definition MD-compliant padding

For all messages $m, m'$:

1. $m \ne m' \Rightarrow \mathrm{pad}(m) \ne \mathrm{pad}(m')$;
2. $\mathrm{len}(m) = \mathrm{len}(m') \Rightarrow \mathrm{len}(\mathrm{pad}(m)) = \mathrm{len}(\mathrm{pad}(m'))$;
3. $\mathrm{len}(m) \ne \mathrm{len}(m') \Rightarrow$ the last $k$-bit blocks of $\mathrm{pad}(m)$ and $\mathrm{pad}(m')$ differ.

Here $\mathrm{len}(m)$ is the length of $m$ in bits.

:::

In words: padding never merges two messages (1), depends on the length only through the length (2), and the last block always shows the length (3).

::: definition Merkle padding

$\mathrm{pad}(m) = m \,\|\, 1 \,\|\, 0^{d} \,\|\, \mathrm{len}(m)$, with the smallest $d \ge 0$ that makes the total a multiple of $k$, and $\mathrm{len}(m)$ a fixed-width binary number (typically 64 or 128 bits).

:::

Condition 3 is the point of the length field: the last block must carry information about the message length. The teacher left the check that Merkle padding satisfies the three conditions <span class="lec" tabindex="0" data-t="Lecture 5, 01:08:12">as an exercise</span> (it is self-check question 3).

#### A toy padding

Use block size $k = 8$ and a 3-bit length field (real hashes use 64 or 128 bits).

- $m = 101$ has length 3, written $011$. The padded string is $101 \,\|\, 1 \,\|\, 0^{d} \,\|\, 011$. The length is $3 + 1 + d + 3 = 7 + d$, so $d = 1$. Result: $10110011$, one block.
- $m = 1011$ has length 4, written $100$. Here $4 + 1 + d + 3 = 8 + d$, so $d = 0$. Result: $10111100$, one block.

The two last blocks differ. The length field is what makes them differ, and condition 3 is exactly this.

::: lecture Lecture 5, 01:04:47

The padding need not literally append bits. Any transformation works as long as it has the three properties. They are exactly what the security proof below needs: <span class="lec" tabindex="0" data-t="Lecture 5, 01:13:08">"the requirements of the padding functions are really made so that the proof comes through"</span>.

:::

### MD preserves collision resistance
<span class="exam-tag must">Must know</span>

The question: if the compression function $f$ is collision resistant, is the whole hash $h$ too? The answer is yes, by a reduction. The idea is to show the contrapositive. A collision for $h$ always contains a collision for $f$ hidden inside.

::: definition Theorem 3

Let $h$ be built from $f$ by the MD construction with MD-compliant padding. Given a collision $m \ne m'$ for $h$, one can efficiently (a constant number of evaluations of $h$) compute a collision for $f$. So if $f$ is collision resistant, so is $h$.

:::

This is a **reduction**: an adversary against $f$ runs a collision-finder for $h$ as a black box and post-processes its output. Write $b_i, s_i$ for the blocks and states of $m$ and $b'_i, s'_i$ for those of $m'$, and $n, n'$ for the numbers of blocks. A collision for $f$ means two *different* input pairs $(s, b) \ne (\tilde s, \tilde b)$ with the same output.

There are two cases, and the length of the messages decides.

#### Case 1: the lengths differ

By condition 3 the last blocks differ, $b_n \ne b'_{n'}$. The final calls give

$$
f(s_{n-1}, b_n) = h(m) = h(m') = f(s'_{n'-1}, b'_{n'}),
$$

with different inputs. This is a collision for $f$.

#### Case 2: the lengths are equal

By condition 2, both padded messages have $n$ blocks. Walk back from the end. At step $i = n, n-1, \dots$ the outputs $s_i = s'_i$ are equal.

- If $b_i \ne b'_i$ or $s_{i-1} \ne s'_{i-1}$, the inputs of that call differ and it is a collision for $f$. Stop.
- Otherwise the inputs are equal, so $s_{i-1} = s'_{i-1}$ and one step can be removed. Repeat the argument one step earlier.

If no step gives a collision, then $b_i = b'_i$ for all $i$, so $\mathrm{pad}(m) = \mathrm{pad}(m')$, which by condition 1 means $m = m'$. That contradicts $m \ne m'$.

::: pitfall

Read the theorem in one direction only: a collision-resistant $f$ gives a collision-resistant $h$. Other properties do not carry over. Length extension below is the example.

Padding that does not encode the length breaks case 1: messages of different lengths could end in the same last block.

:::

::: lecture Lecture 5, 01:12:30

The teacher presents case 2 as case 1 <span class="lec" tabindex="0" data-t="Lecture 5, 01:12:36">"with an induction on top"</span>, and closes with <span class="lec" tabindex="0" data-t="Lecture 5, 01:16:43">"Nothing very deep"</span>. Read the theorem in this direction: <span class="lec" tabindex="0" data-t="Lecture 5, 01:09:49">a collision-resistant $f$ gives a collision-resistant $h$</span>.

:::

## Building compression functions from block ciphers
<span class="exam-tag idea">Know the idea</span>

The problem: where does a good compression function come from? A compression function mixes two short strings (state and block) into one. A block cipher also mixes two short strings (input block and key) into one. So the tempting idea is to feed the state as the plaintext and the message block as the key.

### Why a bare block cipher fails

A bare block cipher is **not** collision resistant, because the adversary controls the key input. Take any $(k, m)$ with $c = E(k, m)$, pick another key $k' \ne k$, and set $m' = D(k', c)$. Then $E(k', m') = c$.

That is a collision, and its input pairs $(k, m)$ and $(k', m')$ differ. Decryption $D$ made it cheap.

### The Davies–Meyer fix

The fix is to add the input back with an XOR (a "feedforward"), as in ChaCha.

::: definition Davies–Meyer

$$
f(s, b) = E(b, s) \oplus s .
$$

Here $E(b, s)$ encrypts the state $s$ under the block $b$ used as the key, and $\oplus$ is bitwise XOR.

:::

Now to invert, the adversary would have to undo the XOR. That needs the output of the decryption, which itself depends on the value being solved for. This cyclic dependency blocks the trick above.

Two relatives from the slides, where $g$ maps states to keys:

- **Matyas–Meyer–Oseas:** $f(s, b) = E(g(s), b) \oplus b$;
- **Miyaguchi–Preneel:** $f(s, b) = E(g(s), b) \oplus b \oplus s$.

::: pitfall

Not every XOR combination is secure. Worksheet 5 shows broken ones, see the self-check.

:::

### Why custom ciphers and not AES

- Security proofs for Davies–Meyer assume an **ideal cipher**, a strong and controversial assumption.
- The usual notion of a secure block cipher assumes the key is outside the adversary's control. Here the key input holds message blocks the adversary chooses.
- AES is optimized for one key used for many blocks, while an MD hash changes the key every block.

Real hash functions therefore use tailor-made "block ciphers" inside the compression function.

::: lecture Lecture 5, 01:26:11

"Not all possible combinations" are secure, and <span class="lec" tabindex="0" data-t="Lecture 5, 01:26:25">"it would not be a good idea to just randomly exhaust stuff"</span>. The teacher announces that the next worksheet gives an example, which is worksheet 5, assignment 1.

On the ideal cipher: it is <span class="lec" tabindex="0" data-t="Lecture 5, 01:27:59">"a bit controversial"</span> whether the stronger notion is realistic, but these constructions have "some principled reasoning behind them".

:::

## MD5, SHA-1, SHA-2
<span class="exam-tag skip">Don't memorize</span>

Understand the intuition, do not memorize details (<span class="lec" tabindex="0" data-t="Lecture 5, 01:34:33">the teacher said so explicitly</span>). All three are MD hashes whose compression function comes from a custom block cipher in a Davies–Meyer style.

- **MD5** (Message Digest, not Merkle–Damgård): Davies–Meyer with a 128-bit state and 512-bit blocks. Its inner block cipher runs 4 rounds of 16 operations each (modular addition, rotation, bitwise nonlinear functions such as "choice" and "majority"). The teacher names the short 128-bit hash as its main weakness. It is still considered one-way.
- **SHA-1:** similar in spirit, 160-bit hash, birthday bound $2^{80}$. Collisions were found (two PDFs that differ visibly only in background colour, from the *shattered* project). Not secure.
- **SHA-2:** a family, most prominent SHA-256 and SHA-512. A modified Davies–Meyer in which the XOR with the previous state is replaced by wordwise addition modulo $2^{32}$ (as in ChaCha). SHA-256 has a 256-bit state and 512-bit blocks. The inner cipher SHACAL-2 has 64 rounds (80 for SHA-512) of additions, choice, majority, XORs and rotations. Considered secure and used in Bitcoin and other blockchains.

### Known attacks

The table is slide 27. "Best known attack" is the cost of the best published attack. Compare it with the baseline next to it.

| Function | Hash size | Property | Baseline | Best known attack |
|---|---|---|---|---|
| MD5 | 128 | collision | $2^{64}$ | $2^{18}$ |
| MD5 | 128 | 1st preimage | $2^{128}$ | $2^{123.4}$ |
| SHA-2 | 256 | collision | $2^{128}$ | 31 of 64 rounds in $2^{49.8}$; 28 of 64 in practice |
| SHA-2 | 256 | 1st preimage | $2^{256}$ | 43 of 64 rounds in $2^{255.5}$ |
| SHA-2 | 512 | collision | $2^{256}$ | 31 of 80 rounds in $2^{115.6}$; 27 of 80 in practice |
| SHA-2 | 512 | 1st preimage | $2^{512}$ | 50 of 80 rounds in $2^{511.5}$ |

Read the table like this. MD5 collisions cost $2^{18}$ against a baseline of $2^{64}$, which is $2^{46}$ times cheaper, so MD5 is broken for collisions. Its 1st preimage attack ($2^{123.4}$ against $2^{128}$) barely beats guessing, so MD5 is still one-way in practice.

For SHA-2 only versions with fewer rounds are attacked, and the numbers remain far from practical.

## Length extension
<span class="exam-tag must">Must know</span>

The problem: people want a keyed fingerprint to authenticate messages, and the obvious try is $h(k \,\|\, m)$, the hash of a secret key followed by the message. With an MD hash this is broken, and the reason is a property of MD itself.

The idea: the MD hash output *is* the final chain state. Whoever knows it can simply keep chaining from there, adding more blocks. They do not need the earlier input.

### A toy extension

Use the toy chain from before: $f(s,b) = (s + b) \bmod 10$, $s_0 = 0$, padding ignored. Suppose the secret message is the blocks $3, 5, 8$, and the attacker sees only the hash $6$.

The attacker wants the hash of the longer message $3, 5, 8, 2$. Without knowing $3, 5, 8$, they just start the chain at state $6$ and feed the block $2$: $f(6, 2) = 8$. And indeed hashing $3,5,8,2$ from scratch gives $s_4 = f(6, 2) = 8$.

Real MD hashes add padding, which the attacker must account for. That is what the theorem below does.

::: definition Theorem 4 (length extension)

Let $h$ be an MD hash with an MD-compliant padding such that $m$ is always a prefix of $\mathrm{pad}(m)$ and the suffix added by $\mathrm{pad}$ depends only on $\mathrm{len}(m)$ (Merkle padding qualifies). Then, given $h(m)$ and $\mathrm{len}(m)$, one can compute $h(\mathrm{pad}(m) \,\|\, m')$ for any string $m'$, **even without knowing $m$**.

:::

### Why it works

Let $y = \mathrm{pad}(m) \,\|\, m'$. Hashing $y$ means running the MD chain over $\mathrm{pad}(m)$, then over the blocks of $m'$, then over the final padding $\mathrm{pad}(y)$ (more precisely the padding blocks that $y$ needs). The state after the blocks of $\mathrm{pad}(m)$ is exactly $h(m)$. So:

1. Start the chain with initial state $s = h(m)$ instead of $s_0$.
2. Feed the blocks of $m'$ and then the padding that goes with a message of length $\mathrm{len}(y) = \mathrm{len}(\mathrm{pad}(m)) + \mathrm{len}(m')$.
3. The result is $h(y)$.

The length $\mathrm{len}(\mathrm{pad}(m))$ is known from $\mathrm{len}(m)$ and the padding rule, and $\mathrm{len}(m')$ is known because $m'$ is chosen by the attacker. The padding blocks therefore can be computed. In step 2 the attacker never touches $m$.

::: lecture Lecture 6, 00:04:10

The teacher walks through the picture for single-block $m$ and $m'$. The first two iterations (block $m$, then padding block $X$) end in a state equal to $h(m)$. <span class="lec" tabindex="0" data-t="Lecture 6, 00:07:20">"We can simply ignore this part altogether and basically initialize the hashing chain midway through."</span> The length of the whole preceding part is the sum of three known lengths: the original message, the padding, the extension.

:::

### What it breaks, and what it does not

- **It is not a collision attack.** The teacher: <span class="lec" tabindex="0" data-t="Lecture 6, 00:09:57">no known way to use it against collision resistance</span>. It is an indicator that MD hashes have special properties that can be exploited "in some contexts" when the hash is used inappropriately.
- **It breaks the secret-prefix MAC** $\mathrm{Tag}(k, m) = h(k \,\|\, m)$ even for a secure MD hash such as SHA-2 (<span class="lec" tabindex="0" data-t="Lecture 6, 00:51:11">the teacher's discussion</span>). Details are homework 2 and the [MACs page](/topics/06-macs).
- Details such as the exact padding bytes for SHA-256 are not on the slides.

### The forgery step by step

The key length is typically known and fixed, and the message is chosen by the adversary.

1. The adversary asks for the tag of some message $m$. The tag is $h(k \,\|\, m)$.
2. The adversary computes the padding $p$ that $h$ appends to $k \,\|\, m$. It depends only on the (known) length of $k \,\|\, m$.
3. The adversary outputs the new message $m \,\|\, p \,\|\, m'$ together with a tag computed by extension from the known tag. It never learns $k$.

The tag is valid, because $k \,\|\, m \,\|\, p \,\|\, m'$ is exactly the string that gets hashed. If $h$ were a sponge hash, this MAC would be secure.

Pick a secret and an appended string, and watch the attacker's chain, which never sees the secret, end in the same tag as the server's real chain.

<LengthExtension />

## Sponge construction and SHA-3
<span class="exam-tag must">Must know</span>

The problem: every standardized hash was Merkle–Damgård, and MD has the length-extension quirk. NIST therefore ran a competition for hash functions built on other paradigms. The winner is the **sponge construction**, a general way to turn arbitrary-length input into arbitrary-length output (hashing, but also PRGs).

The idea: keep a state *larger* than the output, and never reveal all of it. A sponge soaks up the message block by block into its state (absorbing), then you squeeze out as many output bits as you need. Part of the state is always hidden. That hidden part is what stops length extension.

### The parts of a sponge

::: definition Sponge

A sponge is given by:

- a state length $n = r + c$, split into the **rate** $r$ (the part that message blocks touch and that is output) and the **capacity** $c$ (the hidden part);
- a padding to a multiple of $r$ (any injective padding suffices, MD-compliance is not needed);
- a **round permutation** $\pi : \{0,1\}^n \to \{0,1\}^n$, complex and without structural weaknesses. It is the analog of the compression function. A permutation is a bijection, so it can be inverted by anyone, since $\pi$ is public.

:::

### Absorbing and squeezing

::: definition Sponge operation

**Absorbing.** Start at the all-zero state $0^r \,\|\, 0^c$. For each $r$-bit block $m_i$ of $\mathrm{pad}(m)$: XOR it onto the rate part (the capacity part is untouched), then apply $\pi$.

**Squeezing.** Output the rate part $z_1$. If more bits are needed, apply $\pi$ and output the rate part again. The hash is $z_1 \,\|\, z_2 \,\|\, \cdots$ up to the length needed.

:::

### Keccak (SHA-3)

State 1600 bits, so $r + c = 1600$. Padding $1 \,\|\, 0^* \,\|\, 1$. A permutation $\pi$ of 24 rounds (original submission) of rotations, XORs, permutations of sub-words, bitwise AND and round constants.

Variants write $\mathrm{kec}[c, \ell]$ for the sponge with capacity $c$ and output truncated to $\ell$ bits:

| Variant | Definition |
|---|---|
| SHA-3-224 | $\mathrm{kec}[448, 224](m \,\Vert \, 01)$ |
| SHA-3-256 | $\mathrm{kec}[512, 256](m \,\Vert \, 01)$ |
| SHA-3-384 | $\mathrm{kec}[768, 384](m \,\Vert \, 01)$ |
| SHA-3-512 | $\mathrm{kec}[1024, 512](m \,\Vert \, 01)$ |

In each, the capacity is twice the hash length, matching the birthday bound. For example, SHA-3-256 has $c = 512$, so the rate is $r = 1600 - 512 = 1088$ bits per block, and a hash of 256 bits fits in the first squeezed rate part.

### The capacity controls security

A larger rate processes the message faster (fewer, larger blocks), but leaves a smaller capacity. The teacher's argument for why capacity matters:

::: lecture Lecture 6, 00:21:23

Take capacity $c = 0$. Then the output $z_1$ reveals the whole state. The permutation $\pi$ is public and invertible, so invert it to get the previous state. If the message is a single block, that previous state is the block XORed onto the all-zero initial state. The function is then not even one-way, let alone collision resistant.

<span class="lec" tabindex="0" data-t="Lecture 6, 00:24:16">With $c = 16$ it is still insecure</span> but needs a brute-force guess of the hidden capacity part. This is worksheet 5, assignment 3.

:::

::: pitfall

A sponge with a small capacity loses one-wayness and collision resistance. Capacity, not rate, is the security parameter.

:::

### Sponges resist length extension

The attack needs the full internal state after the message. In a sponge with $c > 0$ the output shows only the rate part, so continuing the chain is impossible without knowing the capacity part (<span class="lec" tabindex="0" data-t="Lecture 6, 00:25:04">the teacher's explanation</span>). The sponge hash $h(k \,\|\, m)$ is thus safe from the attack above.

## Merkle trees
<span class="exam-tag idea">Know the idea</span>

The problem: you hold a long list of items and want a short checksum for it. Later someone should be able to prove that item $x_i$ is in the list, without sending the whole list.

The idea: hash the items, then hash pairs of hashes, then pairs of those, until one hash remains at the top. That top hash is the **Merkle root**, the checksum of the whole list. To prove one item, you only send the hashes needed to climb to the root.

::: definition Merkle tree

For a list $x_1, \dots, x_k$ ($k$ a power of 2):

- The leaves are $h(x_1), \dots, h(x_k)$.
- Every internal node is $h(\mathrm{left} \,\|\, \mathrm{right})$, the hash of its two children written one after the other.
- The root is the **Merkle root**, published as a checksum of the list. It must be public and its integrity protected (in Bitcoin, each block header contains the Merkle root of the block's transactions).

:::

### A tree with four items

Name the leaves $L_i = h(x_i)$ for $i = 1, \dots, 4$. Then $N_{12} = h(L_1 \,\|\, L_2)$, $N_{34} = h(L_3 \,\|\, L_4)$ and $\text{root} = h(N_{12} \,\|\, N_{34})$.

To prove that $x_3$ is in the list, the prover sends $L_4$ and $N_{12}$. The verifier then does three steps:

1. computes $L_3 = h(x_3)$,
2. computes $N_{34} = h(L_3 \,\|\, L_4)$,
3. computes $h(N_{12} \,\|\, N_{34})$ and checks that it equals the published root.

The proof has 2 hashes, and $\log_2 4 = 2$.

::: definition Membership proof

To prove $x_i = x$, the prover sends the hashes stored in the **siblings** of all nodes on the path from leaf $i$ to the root. The verifier computes the hashes along the path from $h(x)$ upwards and accepts if the root matches.

A tree with $k$ leaves has depth $\log_2 k$, so the proof has $\log_2 k$ hashes and the check costs $\log_2 k$ hash evaluations, instead of $k$ for rebuilding the tree.

:::

### Why cheating is hard

Fake sibling values would have to lead to the right root. In the best case the cheater reaches some value $y$ from $x$ and the honest siblings, and must find $z$ with $h(y \,\Vert\, z) = \text{root}$.

That is a preimage problem, a stricter variant of one-wayness, since half of the preimage is fixed. The same holds at every level of the path.

::: lecture Lecture 6, 00:28:35

A motivation from blockchains: a light node does not hold the whole ledger and may only download hashes of parts of it. It wants a full node to convince it that a transaction is in a block, without sending all the other transactions. The teacher: <span class="lec" tabindex="0" data-t="Lecture 6, 00:37:26">"I think you should at least know this as an interesting application of hash functions"</span>.

:::

## Pitfalls
<span class="exam-tag must">Must know</span>

::: pitfall

- **Short hashes.** Birthday cost is $2^{\ell/2}$ whatever the design. 128-bit hashes are too short for collision resistance.
- **One-wayness is not collision resistance.** MD5 is still believed one-way, yet collisions are cheap ($2^{18}$).
- **Using $h(k \,\|\, m)$ as a MAC** with an MD hash: length extension forges tags.
- **MD padding must encode the length.** Otherwise different-length messages can collide in the last block and the proof's case 1 fails.
- **Collision resistance of $f$ is not guaranteed by the block cipher being secure.** Davies–Meyer with a cipher that has the complementation property $E(k,x) = \overline{E(\bar k, \bar x)}$ and similar XOR constructions can break, see worksheet 5.
- **Sponge with small capacity** loses one-wayness and collision resistance.

:::

## Self-check

<RevealAll />

<details>
<summary>1. State the three security properties of a hash function. Which is the strictest, and what are the generic attack costs for hash length $\ell$?</summary>

One-wayness (1st preimage), 2nd preimage resistance, collision resistance. Collision resistance is the strictest (<span class="lec" tabindex="0" data-t="Lecture 5, 00:08:54">the teacher's wording</span>). The costs are $2^{\ell}$, $2^{\ell}$ and $2^{\ell/2}$ (birthday).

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
