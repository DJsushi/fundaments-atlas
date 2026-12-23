---
title: Block ciphers
description: Pseudorandom permutations and functions, DES and AES.
---

# Block ciphers

<ExamFilter />

**TL;DR**

- A **block cipher** scrambles one fixed-size chunk of data (a *block*, for example 128 bits) under a key. For each key it is a reversible shuffle of all possible blocks. It is a building block, not yet a cipher. Real ciphers come from **modes of operation** (next page).
- Its security notion is **PRP security** (PRP = pseudorandom permutation): with the key hidden, the cipher must look like a randomly chosen shuffle, even to an adversary who may ask for many encryptions. Semantic security is the wrong notion here. The one-time pad is perfectly secure, yet it is a terrible block cipher.
- To break a PRP, find a property that the cipher always has and a random shuffle almost never has, test it with a few queries, and compute the advantage. Worksheet 3 trains exactly this.
- **DES** (56-bit key, 64-bit block) died of its short key. **AES** (128-bit block, 128/192/256-bit key) repeats four simple steps for 10, 12 or 14 rounds. One step does arithmetic on bytes in a special number system called $GF(2^8)$.
- No known attack on AES is much better than trying all keys. The practical danger is a leaky implementation (side channels).

::: exam

- The teacher gave **no list of "learn this" items** for block ciphers or AES. The teacher did say that the textbook PRP definition is the one to work with, and that showing the two PRP definitions equivalent is <span class="lec" tabindex="0" data-t="Lecture 3, 01:00:56">"a nice exercise again in working with these attack games"</span>.
- **Reductions are the hardest exam task.** The answer fits on one slide: the box, how it is used, the probabilities. <span class="lec" tabindex="0" data-t="Lecture 2, 01:25:41">Practice them.</span> Worksheet 3 assignment 1 (PRG to PRF) is a small, clean reduction to practice on. See [Reductions cookbook](/exam/reductions).
- **Do not memorize ChaCha internals.** <span class="lec" tabindex="0" data-t="Lecture 3, 00:13:08">The teacher said not to memorize anything there.</span> The one thing to remember is that ChaCha is an **ARX** cipher: addition mod $2^{32}$, rotation, XOR. The teacher repeated it <span class="lec" tabindex="0" data-t="Lecture 3, 00:27:34">here</span> and <span class="lec" tabindex="0" data-t="Lecture 3, 00:28:55">here</span>.
- A block cipher <span class="lec" tabindex="0" data-t="Lecture 3, 00:39:09">"is not a cipher, it's a building block for some ciphers"</span>. This wording is likely to come back.
- <span class="lec" tabindex="0" data-t="Lecture 3, 00:34:11">"You just don't need to default to AES in whatever application you have in mind"</span>: ChaCha can be faster on hardware without AES instructions.
- There was no remark about learning the AES S-box, the key schedule or the exact MixColumns matrix. A safe reading: know the round structure and what each step is for, and be able to multiply two bytes in $GF(2^8)$ (worksheet 4 assignment 1). <span class="lec" tabindex="0" data-t="Lecture 12, 01:42:54">Exam problems are simpler than the worksheets.</span>

:::

## Block cipher = pseudorandom permutation
<span class="exam-tag must">Must know</span>

Many systems need a primitive that scrambles a fixed-size chunk of data under a key and can undo it with the same key. That primitive is the block cipher. Its security is not the same as the security of a cipher (see below), so the slides prefer to define it without calling it a cipher at all.

The idea: for every key, the block cipher is a **shuffle** of all possible blocks. Every input block goes to exactly one output block, and no two inputs share an output, so the shuffle can be undone.

A tiny example with 2-bit blocks. There are four blocks, $00, 01, 10, 11$, and one key could select this shuffle:

| input | $00$ | $01$ | $10$ | $11$ |
|---|---|---|---|---|
| output | $10$ | $00$ | $11$ | $01$ |

Every output appears exactly once, so reading the table backwards decrypts. A different key selects a different shuffle. For real blocks of 128 bits, such a table would have $2^{128}$ rows, so the cipher must compute the shuffle by a short procedure from a short key instead.

::: definition Block cipher (PRP)

A **block cipher** over a keyspace $\mathcal K$ and a block space $\mathcal X$ is a pair of functions $E, D : \mathcal K \times \mathcal X \to \mathcal X$ such that for every key $k$ the function $E(k,\cdot)$ is a **permutation** of $\mathcal X$ whose inverse is $D(k,\cdot)$.

Typically $\mathcal X = \{0,1\}^\ell$ with $\ell$ at most a few hundred bits. Such a keyed family of permutations is also called a **pseudorandom permutation (PRP)**.

:::

"Permutation" means bijection here: injective (no two inputs collide) and surjective (every block is hit), hence invertible. It does not mean the combinatorial object "an ordering of a list".

The slides give two definitions. The "standard confusing" one says a block cipher is a symmetric cipher $(E, D)$ over $(\mathcal K, \mathcal M, \mathcal C)$ with $\mathcal M = \mathcal C =: \mathcal X$. The one above does not call it a cipher at all, and the teacher prefers it.

How block ciphers relate to what came before:

| basic primitive | what is built from it |
|---|---|
| PRG | stream cipher |
| block cipher (PRP) | block cipher *mode of operation* (next page) |

::: pitfall

A block cipher is a primitive, not an encryption scheme. It only encrypts one block. Using it on a long message needs a mode of operation.

:::

::: lecture Lecture 3, 00:39:09

The teacher dislikes the name "block cipher" and says to read it as a primitive. <span class="lec" tabindex="0" data-t="Lecture 3, 00:38:34">The security that is natural for ciphers, semantic security, is not what is expected of a block cipher.</span> Cipher design is also confusing in practice. <span class="lec" tabindex="0" data-t="Lecture 3, 00:35:16">The ChaCha PRG looks like a block cipher inside</span> (fixed-size block in, fixed-size block out), but ChaCha is a stream cipher because it is built on a PRG.

An <span class="lec" tabindex="0" data-t="Lecture 4, 00:00:24">"ideal" block cipher</span> is a black box with a key inside. For each *new* input block it returns a fresh random block, and the only exception is that the same input must always give the same output.

:::

## ECB and why semantic security is not enough
<span class="exam-tag idea">Know the idea</span>

The problem: a message is usually longer than one block. The obvious idea is **ECB** (electronic codebook): cut the message into blocks and encrypt each block separately with the same key.

::: definition ECB

$$
E_{\mathrm{ECB}}(k, m) = E(k,m_1) \,\|\, E(k,m_2) \,\|\, \cdots \,\|\, E(k,m_j) ,
$$

where $m = m_1 \| \cdots \| m_j$ is the message cut into blocks and $\|$ means concatenation.

:::

A small example. Use 2-bit blocks and the toy cipher $E(k,x) = x \oplus k$ with key $k = 10$ (only to show the effect). The message $00\,00\,11\,00$ becomes $10\,10\,01\,10$. The three equal plaintext blocks $00$ became three equal ciphertext blocks $10$. An observer sees where the message repeats itself.

The slides show the same effect on a picture encrypted with AES in ECB mode: the outline of the image is clearly visible. Details and the CBC and CTR fixes are on the [modes of operation](/topics/04-modes-of-operation) page.

::: pitfall

ECB loses even the semantic security game, with probability 1. The adversary sends $m_0 = (0^\ell, 0^\ell)$ and $m_1 = (0^\ell, 1^\ell)$. If the two ciphertext blocks are equal it guesses $b=0$, otherwise $b=1$. Equal inputs give equal outputs because $E(k,\cdot)$ is a fixed function. Different inputs give different outputs because it is a permutation.

In the toy example with $k = 10$: $m_0 = (00,00)$ gives $(10,10)$, and $m_1 = (00,11)$ gives $(10,01)$. The first pair is equal, the second is not.

:::

::: lecture Lecture 3, 00:47:21

The picture is not a failure of AES. The image has many repeated blocks (large all-white regions). ECB maps each repetition to the same ciphertext block, so the transitions between regions stay visible: <span class="lec" tabindex="0" data-t="Lecture 3, 00:48:55">"it can easily hide a structure hidden within particular blocks, but not any structure that is actually spread over multiple blocks"</span>. The teacher shows <span class="lec" tabindex="0" data-t="Lecture 3, 00:50:41">the attack above</span> right after.

:::

### Why not just demand semantic security from a block cipher?

Semantic security is a one-shot game: the adversary sees a single ciphertext. A block cipher is typically used so that an adversary sees *many* blocks under one key. The slides repair the game in two steps.

1. **First attempt.** Before the usual semantic security game, let the adversary query $N$ blocks $x_1, \dots, x_N$ and receive $y_j = E(k, x_j)$ (an information-gathering phase). This is broken: the adversary queries $x_1, x_2$, then submits $m_0 = x_1$ and $m_1 = x_2$. It compares the challenge $c$ with the answers it already holds, and always wins.
2. **Corrected version.** Require $m_0, m_1 \notin \{x_1, \dots, x_N\}$.

::: lecture Lecture 3, 00:58:48

The restriction makes the game fair: an adversary that already holds the plaintext–ciphertext pair has not broken the cipher. <span class="lec" tabindex="0" data-t="Lecture 3, 00:59:11">The pair may come from luck, social engineering or offline playing with the cipher.</span> The teacher says this corrected game is the right target, but the textbook PRP game below is simpler. Showing that the two are equivalent is <span class="lec" tabindex="0" data-t="Lecture 3, 01:00:56">an exercise of the worksheet</span>.

:::

## The PRP attack game
<span class="exam-tag must">Must know</span>

The problem: we need a precise meaning of "the cipher looks like a random shuffle". As with PRGs, the meaning is an attack game.

The idea: the adversary talks to a black box that computes some function $f$. In one world $f$ is a uniformly random shuffle of all blocks. In the other world $f$ is the cipher $E(k,\cdot)$ under a secret random key. The adversary may feed in blocks and see the answers, and must tell the worlds apart.

For scale, take 2-bit blocks. There are $4! = 24$ possible shuffles. A cipher with, say, 4 keys uses only 4 of them. For 128-bit blocks, the cipher uses at most $2^{128}$ shuffles out of $(2^{128})!$ possible ones, a vanishing fraction. "Looks random" means that no efficient adversary can tell this small family from the full set.

Let $\Pi(\mathcal X)$ be the set of all permutations of $\mathcal X$.

::: definition PRP attack game

The game against a block cipher $(E, D)$ over $(\mathcal K, \mathcal X)$ has three stages.

1. The challenger samples $i \in \{\mathsf{rand}, \mathsf{fake}\}$ uniformly.
   - If $i = \mathsf{rand}$, it samples $f \in \Pi(\mathcal X)$ uniformly.
   - If $i = \mathsf{fake}$, it samples $k \in \mathcal K$ uniformly and sets $f = E(k,\cdot)$.

   None of $i, k, f$ is revealed. The adversary chooses the number of rounds $N$ (efficient, so polynomial in the security parameter).
2. In round $j \le N$ the adversary sends a block $x_j$ and receives $y_j = f(x_j)$. It may choose $x_j$ adaptively, that is, depending on all previous answers.
3. The adversary outputs a guess $g \in \{\mathsf{rand}, \mathsf{fake}\}$ and **wins** if $g = i$.

:::

::: definition PRP advantage and secure PRP

$$
\mathrm{Adv}_{\mathrm{PRP}}((E,D), A) = \Pr[A \text{ wins}] - \tfrac12 .
$$

$(E, D)$ is **$\varepsilon$-secure** if every efficient adversary has advantage at most $\varepsilon$. It is **secure** if $\varepsilon$ is negligible.

:::

::: pitfall

The slides write the subscript "Sem" on this advantage. It is a copy-paste leftover. The game is the PRP game.

:::

The adversary knows the algorithm $E$ (only $k$ is secret). So it can evaluate $E(k', \cdot)$ for any key $k'$ it likes. Winning is a statement about the *behaviour* of $f$, not about hiding the construction.

### Computing an advantage

Split the winning probability by the two worlds. Each has probability $\tfrac12$.

$$
\Pr[A \text{ wins}] = \tfrac12 \Pr[g = \mathsf{fake} \mid i = \mathsf{fake}] + \tfrac12 \Pr[g = \mathsf{rand} \mid i = \mathsf{rand}].
$$

The worksheet solutions all follow this shape: the adversary is always right when $i = \mathsf{fake}$ and is wrong when $i = \mathsf{rand}$ only with a tiny or constant probability.

::: lecture Lecture 3, 01:01:37

**Why the definition looks this way.** A *perfect* block cipher would pick, for each of the $2^\ell$ inputs, an independent random output (re-sampling on collisions so the table stays a permutation). Its key is the whole table, <span class="lec" tabindex="0" data-t="Lecture 3, 01:05:10">far too large for $\ell = 128$</span>. A PRP replaces the table by a deterministic function that expands a short key (about 128 bits) into <span class="lec" tabindex="0" data-t="Lecture 3, 01:06:41">a table that no efficient adversary can tell from a random one</span>. The adversary cannot read the whole exponential table, so <span class="lec" tabindex="0" data-t="Lecture 3, 01:09:10">it asks for polynomially many rows</span>. Compare the PRG: <span class="lec" tabindex="0" data-t="Lecture 3, 01:07:19">a short key is expanded into a long string</span>.

:::

## Pseudorandom functions
<span class="exam-tag idea">Know the idea</span>

The problem: sometimes the object we care about is not a reversible shuffle but just a keyed function that looks random. Worksheet 3 introduces it as a generalization of the PRP, the **PRF** (pseudorandom function). It need not be injective and may map into any set.

The idea: the PRF game is the PRP game with one change. The "random world" is now a uniformly random *function* instead of a random shuffle.

::: definition PRF

A **PRF** from $\mathcal X$ to $\mathcal Y$ is a function $E : \mathcal K \times \mathcal X \to \mathcal Y$.

The **PRF attack game** is the PRP game with one change: if $i = \mathsf{rand}$, the challenger samples $f$ uniformly from the set $\mathcal Y^{\mathcal X}$ of *all functions* $\mathcal X \to \mathcal Y$. Advantage and security are defined as before.

:::

A PRF cannot be used for encryption directly, because it may not be invertible. It matters in theory:

- From a secure PRF one builds a secure PRP (a Feistel construction, Boneh and Shoup section 4.5, as a pointer on the worksheet).
- From a secure PRG one builds a secure PRF (the tree construction, Boneh and Shoup section 4.6).

Together these give *provably* secure block ciphers from PRGs, but such constructions are too slow for use. Practical ciphers are iterated round constructions (below).

### Worked reduction: PRG to PRF (worksheet 3, assignment 1)
<span class="exam-tag must">Must know</span>

The problem: show that a secure PRG gives a secure PRF. This is a small, clean security reduction, the proof pattern from the [semantic security](/topics/02-semantic-security) page.

The idea: a PRG output is a very long string. Cut it into blocks and let the input $x$ say which block to return. Then asking the PRF for $x$ is the same as reading one block of the PRG output.

A toy version. Let the toy PRG output $8$ bits, read as $4$ blocks of $2$ bits, say $G(k) = 11\,00\,10\,01$. The inputs are the positions $0,1,2,3$ (written $00,01,10,11$ in binary), counted from the left starting at 0. Then $E(k, 00) = 11$, $E(k, 01) = 00$, $E(k, 10) = 10$ and $E(k, 11) = 01$. A different seed gives a different string and so a different table.

::: definition Claim (worksheet 3, assignment 1)

Let $G : \{0,1\}^{128} \to \{0,1\}^{2^{128}\cdot 128}$ be a PRG. Read $G(k)$ as $2^{128}$ blocks of 128 bits. Define $E(k, x)$ as the block of $G(k)$ at the position whose number is $x$ read as a binary number.

If $G$ is an $\varepsilon$-secure PRG, then $E$ is an $\varepsilon$-secure PRF.

:::

This is slow to evaluate (the string is astronomically long), but the point is the security argument. The proof is by contraposition, the reduction technique: if someone could break the PRF, someone could break the PRG.

::: definition The reduction

Let $B$ be a PRF adversary with advantage $\ge \varepsilon$. Build a PRG adversary $A$:

1. $A$ receives a string $r$ from its PRG challenger, either $G(k)$ or uniform.
2. $A$ simulates the PRF game for $B$: when $B$ queries $x_j$, read it as a number $n$ and answer with the $n$-th block of $r$.
3. $A$ outputs "pseudorandom" ($\mathsf{fake}$) if $B$ guesses $\mathsf{fake}$ and "random" ($\mathsf{rand}$) if $B$ guesses $\mathsf{rand}$.

:::

**Analysis.** If $r = G(k)$, the answers are exactly those of the PRF challenger with $i = \mathsf{fake}$. If $r$ is uniform, every block is an independent uniform block, which is exactly a random function with $i = \mathsf{rand}$. So $B$ sees a perfect simulation in both cases, $A$ wins exactly when $B$ wins, and $A$'s advantage equals $B$'s. There is no loss, hence the same $\varepsilon$.

## Breaking bad PRPs
<span class="exam-tag must">Must know</span>

The problem: to see what PRP security means, break some ciphers that fail it. This is also what worksheet 3 asks for.

The recipe has three steps.

1. Find a **distinguishing property**: something $E(k,\cdot)$ always has and a random shuffle almost never has.
2. Query so as to test the property, and say $\mathsf{fake}$ if it holds, $\mathsf{rand}$ otherwise.
3. Compute $\Pr[A \text{ wins} \mid \mathsf{fake}]$ and $\Pr[A \text{ wins} \mid \mathsf{rand}]$, combine them as in the PRP game above.

### The one-time pad as a block cipher

Take $E(k, x) = x \oplus k$. The one-time pad is a perfect cipher, but as a block cipher it is terrible: XORing with $k$ never changes the *difference* between two inputs. If $y_1 = x_1 \oplus k$ and $y_2 = x_2 \oplus k$, then $y_1 \oplus y_2 = x_1 \oplus x_2$.

#### Tiny version

Take $\mathcal K = \mathcal X = \{0,1\}^2$. The adversary queries $x_1 = 00$ and $x_2 = 01$ and guesses $\mathsf{fake}$ if $y_1 \oplus y_2 = 01$, else $\mathsf{rand}$.

- $i = \mathsf{fake}$: $y_1 \oplus y_2 = 00 \oplus 01 = 01$ always, so $A$ is right.
- $i = \mathsf{rand}$: $y_1$ is a uniform block and $y_2$ is uniform among the 3 other blocks. Exactly one of those 3, namely $y_1 \oplus 01$, makes the test pass. So $A$ is wrong with probability $\tfrac13$.
- $\Pr[A \text{ wins}] = \tfrac12 \cdot 1 + \tfrac12 \cdot \tfrac23 = \tfrac56$. The advantage is $\tfrac56 - \tfrac12 = \tfrac13$.

#### The real size

Take $\mathcal K = \mathcal X = \{0,1\}^{128}$. Query $x_1 = 0^{128}$ and $x_2 = 0^{127}1$, receive $y_1, y_2$. Guess $\mathsf{fake}$ if $y_1 \oplus y_2 = 0^{127}1$, else $\mathsf{rand}$.

- $i = \mathsf{fake}$: $y_1 \oplus y_2 = x_1 \oplus x_2 = 0^{127}1$ always, so $A$ is right.
- $i = \mathsf{rand}$: $y_2$ is uniform apart from $y_1$, so it hits the one value $y_1 \oplus 0^{127}1$ with probability about $2^{-128}$, and $A$ errs only then.

$A$ wins with probability about $1 - 2^{-129}$, so the advantage is about $\tfrac12$.

The teacher's variant uses an adaptive query: query $x_1 = 0^{128}$, get $y_1$, then query $x_2 = y_1$. For the pad, $y_2 = y_1 \oplus y_1 = 0^{128}$, which a random permutation rarely returns (<span class="lec" tabindex="0" data-t="Lecture 3, 01:24:48">the adaptive variant</span>).

::: lecture Lecture 3, 01:15:45

<span class="lec" tabindex="0" data-t="Lecture 3, 01:15:45">"We have one time pad, which is a perfect cipher, but it is a terrible block cipher"</span>: the lesson is that cipher security and PRP security are different properties. <span class="lec" tabindex="0" data-t="Lecture 3, 01:17:56">A single round is not enough but two rounds are</span>. The adaptive variant shows the adversary may use earlier answers.

:::

### Worksheet 3, assignment 2

Show that these are insecure PRPs on $\mathcal K = \mathcal X = \{0,1\}^{128}$.

**1. Addition.** $E(k, x) = x \boxplus k$ (addition mod $2^{128}$). Query $x_1 = 0^{128}$ and $x_2 = 0^{127}1$ (the number 1), and guess $\mathsf{fake}$ iff $y_2 = y_1 + 1 \pmod{2^{128}}$.

- Under $\mathsf{fake}$ this always holds: $y_1 = k$ and $y_2 = k + 1$.
- Under $\mathsf{rand}$ it fails except with probability $\frac{1}{2^{128}-1}$.
- The advantage is about $\tfrac12$.

**2. Rotation and XOR.** $E(k,x) = \mathrm{ROTR}(x \oplus k, 1) \oplus k$. Here $\mathrm{ROTR}(\cdot, 1)$ rotates the bits one place to the right, so the last bit moves to the front.

This map preserves the XOR of all bits (the *checksum* $C(x) = \bigoplus_j x[j]$), that is, $C(E(k,x)) = C(x)$. A toy check with 4-bit blocks: let $k = 1011$ and $x = 0000$. Then $x \oplus k = 1011$, rotating right gives $1101$, and XOR with $k$ gives $1101 \oplus 1011 = 0110$. The checksum of $x$ is $0$ and the checksum of $y = 0110$ is also $0$.

One query suffices: send $x = 0^{128}$ and guess $\mathsf{fake}$ iff $C(y) = 0$.

- Under $\mathsf{fake}$ the checksum is always $0$, so $A$ is right.
- Under $\mathsf{rand}$ the checksum of $y$ is a fair coin, so $A$ is right with probability $\tfrac12$.
- $\Pr[A \text{ wins}] = \tfrac12 \cdot 1 + \tfrac12 \cdot \tfrac12 = \tfrac34$, so the advantage is $\tfrac14$.

The solution also gives a "key recovery" adversary. From $y = \mathrm{ROTR}(k,1) \oplus k$ (query $x = 0^{128}$) the bits of $k$ telescope and determine $k$ up to complement. Complementary keys give the same permutation ($E(\bar k, x) = E(k, x)$), so the adversary can predict $E(k,\cdot)$ everywhere and wins with two queries.

### Worksheet 3, assignment 3

For a PRP $E$ on $\{0,1\}^{128}$, each property below makes it insecure.

| Property | Adversary | Advantage |
|---|---|---|
| first bit of $E(k,x)$ equals first bit of $x$, for all $k, x$ | any one query, guess $\mathsf{fake}$ iff first bits agree | $\tfrac14$ |
| known pair $(x^*, y^*)$ with $E(k, x^*) = y^*$ for all $k$ | query $x^*$, guess $\mathsf{fake}$ iff answer is $y^*$ | about $\tfrac12$ |
| $E(k,x) \oplus E(k,y) = E(k, x \oplus y)$ for all $k, x, y$ | taking $y = x$ gives $E(k, 0^{128}) = 0^{128}$; query $0^{128}$, guess $\mathsf{fake}$ iff answer is $0^{128}$ | about $\tfrac12$ |

In every case a random permutation satisfies the property only by chance (probability $\tfrac12$ for one bit, $2^{-128}$ for a fixed output). That is where the advantages come from. For the first row, $\Pr[A \text{ wins}] = \tfrac12 \cdot 1 + \tfrac12 \cdot \tfrac12 = \tfrac34$, advantage $\tfrac14$. The third property is the **linearity** the next section warns about.

::: pitfall

A cipher is a bad PRP as soon as it preserves anything a random shuffle does not: a bit, a checksum, a fixed output, XOR-linearity. One or two queries then suffice.

:::

Practice: [worksheet 3](/exam/worksheets/ws3).

## Design of practical block ciphers: confusion and diffusion
<span class="exam-tag idea">Know the idea</span>

The problem: the provable constructions above (PRG, PRF, PRP) are too slow. Practice uses **iterative (round) constructions**: a simple scrambling step is repeated many times, as in the ChaCha permutation. The slides name two properties, due to Shannon, that a good round construction must achieve.

- **Confusion.** The arithmetic relationships between plaintext, ciphertext and key must be as complex as possible. In particular, linear relations must be avoided.
- **Diffusion.** Statistical regularities of the plaintext are spread uniformly over the ciphertext and mixed with the key entropy. Changing one plaintext (or key) bit should flip about half of the ciphertext bits.

The XOR cipher $E(k,x) = x \oplus k$ has neither. It is fully linear, and flipping one input bit flips exactly one output bit, so nothing spreads.

::: lecture Lecture 3, 01:28:54

A *linear* relation is <span class="lec" tabindex="0" data-t="Lecture 3, 01:29:16">an XOR of some key bits, plaintext bits and ciphertext bits that holds for all inputs</span>. Under chosen plaintext (like the information-gathering phase of the game) the adversary collects many pairs satisfying it and <span class="lec" tabindex="0" data-t="Lecture 3, 01:30:37">gains information about key bits</span>, so a lack of confusion is a real break. Diffusion also means <span class="lec" tabindex="0" data-t="Lecture 3, 01:32:38">one cannot predict *which* half of the output bits flips</span>.

:::

## DES and 3-DES
<span class="exam-tag idea">Know the idea</span>

**DES (Data Encryption Standard).** Developed in 1975 at IBM at the request of the US National Bureau of Standards (today NIST). It was the first standardized and widely used block cipher.

- A 16-round **Feistel network** with a **56-bit key** and **64-bit block**. A Feistel network splits the block into a left and a right half. In each round, the new left half is the old right half, and the new right half is the old left half XORed with a scrambled copy of the old right half (the scrambling depends on a round key). The scrambling function need not be invertible, yet the whole network can be undone by running the rounds backwards with the round keys reversed.
- Parts of the design were kept secret, which led to suspicion of backdoors. The design was published in 1994. Later it became clear that the design resisted **differential cryptanalysis**, published only in the early 1990s.

Try a toy 16-bit Feistel ladder (the construction behind DES and the PRF-to-PRP step in [Pseudorandom functions](#pseudorandom-functions)): step through the rounds, decrypt with the keys reversed, and flip a bit to see why one or two rounds hide almost nothing.

<FeistelViewer />

The real weakness of DES is the **small key space**, criticised already at publication. $2^{56}$ keys is $2^{72}$ times fewer than $2^{128}$. Brute force with consumer hardware was possible from the late 1990s (slide: the DES challenge, $250,000 hardware in 1998, $10,000 in 2007).

**3-DES.** The fix is to run DES three times with three keys:

$$
E_{3\text{-}\mathrm{DES}}(k, m) = E_{\mathrm{DES}}(k_3, D_{\mathrm{DES}}(k_2, E_{\mathrm{DES}}(k_1, m)))
$$

with a 168-bit key $k = k_1 \| k_2 \| k_3$. It is respected, needing $2^{112}$ steps to brute force, but it is too slow. This led NIST to hold the competition for AES.

::: pitfall

A good design does not rescue a short key. DES is not broken mathematically, it is broken by $2^{56}$ being too few keys for real hardware.

:::

::: lecture Lecture 3, 01:33:55

The teacher's reading of the DES history: <span class="lec" tabindex="0" data-t="Lecture 3, 01:34:02">the design was in fact very good</span>, and some opaque choices were there to resist an attack found only 20 years later. The moral is that security <span class="lec" tabindex="0" data-t="Lecture 3, 01:35:34">"is not really only about clever design and mathematical security, but also about just setting some constants high enough to match possible advances in hardware"</span>. Compare this with ChaCha's "nothing-up-my-sleeve" constants, which address the same trust issue the other way.

:::

## AES: history and parameters
<span class="exam-tag idea">Know the idea</span>

The problem: DES was too weak and 3-DES too slow. NIST wanted a new standard, and wanted it chosen openly this time.

In 1997 NIST published a call for a new standard. It received 15 submissions, which were narrowed to five finalists in 1999 after open symposia: **MARS, RC6, Rijndael, Serpent, Twofish**. The criteria were security (resistance to rigorous cryptanalysis) and performance. In 2000 **Rijndael** (Vincent Rijmen and Joan Daemen) won and became AES.

AES always has a 128-bit block. Only the key size, and with it the number of rounds, changes.

| version | key size | block size | rounds |
|---|---|---|---|
| AES-128 | 128 | 128 | 10 |
| AES-192 | 192 | 128 | 12 |
| AES-256 | 256 | 128 | 14 |

::: lecture Lecture 3, 01:37:12

The teacher's point about the competition is trust. After DES, the process was open: <span class="lec" tabindex="0" data-t="Lecture 3, 01:37:17">an open call for the whole community</span>, public symposia, public analysis and voting through several stages. All finalists were considered well designed and <span class="lec" tabindex="0" data-t="Lecture 3, 01:38:40">differed in their trade-off between security and efficiency</span>. <span class="lec" tabindex="0" data-t="Lecture 4, 00:01:44">Larger key sizes are advised</span> if you also want to withstand future quantum attacks.

:::

## AES: the structure of one encryption
<span class="exam-tag idea">Know the idea</span>

The problem: scramble a 128-bit block so that confusion and diffusion both hold, using only cheap steps. The idea of AES: repeat a short round many times. Each round does four things in turn: mix in a round key, replace bytes through a table, shuffle bytes between columns, and mix within columns.

AES works on a 128-bit state, drawn as a $4 \times 4$ matrix of bytes $x_1, \dots, x_{16}$, filled row by row:

$$
x = \begin{pmatrix} x_1 & x_2 & x_3 & x_4 \\ x_5 & x_6 & x_7 & x_8 \\ x_9 & x_{10} & x_{11} & x_{12} \\ x_{13} & x_{14} & x_{15} & x_{16} \end{pmatrix}.
$$

A **key schedule** derives round keys $rk_1, \dots, rk_{10}$ from the master key (for AES-128). The slides' pseudocode for AES-128 is:

```text
for i = 1 .. 10:
    x <- x XOR rk_i
    x <- SubBytes(x)
    x <- ShiftRows(x)
    if i < 10: x <- MixColumns(x)
return x
```

In words: add the round key, substitute every byte, shift the rows, and (except in the last round) mix the columns. Every step is easy to invert once the round keys are known, which gives decryption.

::: pitfall

**Source note.** The slides' pseudocode adds one round key per round, at the start: 10 round keys, no key addition after round 10. The handwritten structure diagram on the annotated slide 22 shows round keys $rk_1, \dots, rk_{11}$, the full round (SubBytes, ShiftRows, MixColumns) in the first 9 rounds, a modified last round without MixColumns, and a final XOR with $rk_{11}$. That matches standard AES-128: 11 round keys (an initial key addition plus one after each round).

Without the final addition the last SubBytes and ShiftRows could be undone without the key. The structure is the same, and the exam is unlikely to hinge on this.

The slides number the state bytes row by row. The AES standard numbers the input bytes column by column, so its labels are the transpose of the slides'. The operations below act on the rows and columns of the matrix, so the labelling does not change them.

:::

::: lecture Lecture 4, 00:02:40

The XOR with the round key is <span class="lec" tabindex="0" data-t="Lecture 4, 00:03:32">"basically the only way"</span> that key entropy enters the block. The key schedule exists to <span class="lec" tabindex="0" data-t="Lecture 4, 00:03:22">spread the key over the rounds and to make every round different</span>. <span class="lec" tabindex="0" data-t="Lecture 4, 00:04:16">The last round omits MixColumns.</span> The teacher calls the exact behaviour of the key schedule <span class="lec" tabindex="0" data-t="Lecture 4, 00:03:01">technically not important to know</span> and only sketches it <span class="lec" tabindex="0" data-t="Lecture 4, 00:40:15">later</span>. SubBytes is <span class="lec" tabindex="0" data-t="Lecture 4, 00:08:53">"the key source of confusion"</span> and MixColumns the main source of diffusion.

:::

### SubBytes
<span class="exam-tag idea">Know the idea</span>

Each of the 16 bytes is replaced by $S_{\mathrm{AES}}(b)$, where $S_{\mathrm{AES}} : \{0,1\}^8 \to \{0,1\}^8$ is a fixed non-linear permutation given by a 256-entry look-up table (the analogue of the DES S-boxes). It has no fixed points ($S_{\mathrm{AES}}(b) \ne b$) and no inverse fixed points ($S_{\mathrm{AES}}(b) \ne \neg b$). It is easily invertible and is the "main source of confusion in AES".

Example from the lecture: input `e1` gives `f8`. Look up row `e`, column `1` of the standard's table. The teacher admits that <span class="lec" tabindex="0" data-t="Lecture 4, 00:07:35">the example is weak</span>.

### ShiftRows
<span class="exam-tag idea">Know the idea</span>

A linear byte permutation: row 1 stays, row 2 rotates left by one byte, row 3 by two, row 4 by three.

$$
\begin{pmatrix} x_1 & x_2 & x_3 & x_4 \\ x_5 & x_6 & x_7 & x_8 \\ x_9 & x_{10} & x_{11} & x_{12} \\ x_{13} & x_{14} & x_{15} & x_{16} \end{pmatrix} \mapsto \begin{pmatrix} x_1 & x_2 & x_3 & x_4 \\ x_6 & x_7 & x_8 & x_5 \\ x_{11} & x_{12} & x_9 & x_{10} \\ x_{16} & x_{13} & x_{14} & x_{15} \end{pmatrix}.
$$

Why this helps: before the shift, the first column holds $x_1, x_5, x_9, x_{13}$. After it, the first column holds $x_1, x_6, x_{11}, x_{16}$, one byte from each old column. The next step, MixColumns, works column by column, so ShiftRows makes sure that different columns get mixed together over the rounds.

### MixColumns
<span class="exam-tag idea">Know the idea</span>

Each column of the state is multiplied by a fixed matrix, where all arithmetic is in $GF(2^8)$ (next section) and $[n]$ is the byte for the number $n$:

$$
\mathrm{MixColumns}(x) = \begin{pmatrix} [2] & [3] & [1] & [1] \\ [1] & [2] & [3] & [1] \\ [1] & [1] & [2] & [3] \\ [3] & [1] & [1] & [2] \end{pmatrix} \cdot x .
$$

It is linear but complex, and provides **diffusion**. The matrix is invertible over $GF(2^8)$, so the step is invertible.

A tiny example of the diffusion. Feed in the column $(\texttt{01}, 0, 0, 0)$, where one byte is non-zero. The output is the first column of the matrix times $\texttt{01}$, that is $(\texttt{02}, \texttt{01}, \texttt{01}, \texttt{03})$. One changed byte has changed all four output bytes.

<!-- Checked against the PDF (slide 32): the matrix above is the one printed there and is the standard AES MixColumns matrix. -->

::: lecture Lecture 4, 00:09:04

ShiftRows and MixColumns are both linear. <span class="lec" tabindex="0" data-t="Lecture 4, 00:09:35">Without SubBytes the whole cipher would be a linear map</span>, which is easy to invert and solve as a system of equations. SubBytes carries the cryptographic complexity. ShiftRows only moves bytes around, and <span class="lec" tabindex="0" data-t="Lecture 4, 00:10:37">"the main source of diffusion in AES is actually the third operation called mixed columns"</span>.

:::

## Arithmetic in GF(2⁸)
<span class="exam-tag must">Must know</span>

<!-- Tagged "must" because worksheet 4 assignment 1 asks for a $GF(2^8)$ multiplication, which can reasonably be an exam exercise. The teacher made no explicit exam remark. -->

The problem: MixColumns needs "addition" and "multiplication" on bytes, but ordinary integer arithmetic does not work. Multiplying bytes as integers can exceed 255. For example $255 \cdot 2 = 510$ does not fit in a byte. Discarding the overflow loses information. For example, $128 \cdot 2 = 256$ becomes $0$, the same as $0 \cdot 2$, so two inputs give one output and the step could not be inverted. AND is not invertible either (<span class="lec" tabindex="0" data-t="Lecture 4, 00:12:09">the teacher explains this</span>).

What is needed: operations on bytes that obey the usual laws (associativity, distributivity, inverses), and whose results stay bytes. Such a number system is called a **field**.

The idea: treat each byte as a polynomial with 0/1 coefficients. Add by XOR. Multiply as polynomials, then take the remainder after dividing by one fixed polynomial, so that the result is a byte again.

### Addition

Addition is XOR. It is commutative, associative, invertible (every byte is its own inverse) and stays inside the bytes.

Identify a byte $a_7 a_6 \dots a_1 a_0$ with the polynomial $a_7 x^7 + \dots + a_1 x + a_0$ over $\mathbb Z_2$. Here $\mathbb Z_2$ means the bits $0,1$ with addition = XOR and multiplication = AND. Polynomial addition is then bitwise XOR.

### Multiplication

Multiply the two polynomials over $\mathbb Z_2$. The result may have degree up to 14, which is more than a byte holds. So take the **remainder modulo the fixed irreducible polynomial**

$$
m(x) = x^8 + x^4 + x^3 + x + 1 \qquad (\text{hex } \texttt{0x11B}).
$$

("Irreducible" means it cannot be written as a product of two smaller polynomials, like a prime number.) Division with remainder over $\mathbb Z_2$ is unique: $p = q \cdot h + r$ with $\deg r < \deg q$. The remainder has degree at most 7, so it is a byte again.

::: definition The field GF(2⁸)

The set of all bytes with $\oplus$ as addition and this multiplication $\bullet$ is the **Galois field** $GF(2^8)$ of order 256.

:::

#### Shortcut for MixColumns

Multiplying by $[2]$ is "shift left by one bit, and if the top bit fell out, XOR with `0x1B`". The value `0x1B` is the low 8 bits of $m$, because $x^8 \equiv x^4 + x^3 + x + 1$. Multiplying by $[3]$ is $[2]\bullet a \oplus a$. So the products by 2 and 3 in MixColumns need only shifts and XORs (slide: "purely via bit-level XORs"). This shortcut is standard AES material, not stated in the slides in these words.

Example: $\texttt{0x57} = 0101\,0111_2$. Shifting left gives $1010\,1110_2 = \texttt{0xAE}$ and no top bit fell out, so $\texttt{0x57}\bullet[2] = \texttt{0xAE}$. Doing it again, $1010\,1110_2$ shifted left gives $0101\,1100_2$ and the top bit fell out, so XOR with `0x1B`: $\texttt{0x5C} \oplus \texttt{0x1B} = \texttt{0x47}$. Finally $\texttt{0x57}\bullet[3] = \texttt{0xAE} \oplus \texttt{0x57} = \texttt{0xF9}$.

### Worked example (worksheet 4, assignment 1)

Compute $\texttt{0x57} \bullet \texttt{0x13}$. Here $\texttt{0x57} = 0101\,0111_2 = x^6 + x^4 + x^2 + x + 1$ and $\texttt{0x13} = x^4 + x + 1$.

1. Multiply over $\mathbb Z_2$: $a(x)\,x^4 + a(x)\,x + a(x)$ equals
   $$
   \begin{aligned}
   &x^{10} + x^8 + x^6 + x^5 + x^4 \\
   {}+{} &x^7 + x^5 + x^3 + x^2 + x \\
   {}+{} &x^6 + x^4 + x^2 + x + 1 .
   \end{aligned}
   $$
   Terms that appear twice cancel (coefficients mod 2), leaving
   $$
   P(x) = x^{10} + x^8 + x^7 + x^3 + 1 .
   $$
2. Reduce modulo $m(x)$. Subtract (add) $x^2\, m(x) = x^{10} + x^6 + x^5 + x^3 + x^2$ and get $x^8 + x^7 + x^6 + x^5 + x^2 + 1$. Subtract $m(x)$ once more and get
   $$
   r(x) = x^7 + x^6 + x^5 + x^4 + x^3 + x^2 + x = 1111\,1110_2 = \texttt{0xFE}.
   $$

**Lecture example.** $\texttt{0x80} \bullet \texttt{0x80}$: $x^7 \cdot x^7 = x^{14}$. Using $x^8 \equiv x^4 + x^3 + x + 1$ reduces this to $x^7 + x^4 + x^3 + x = 1001\,1010_2 = \texttt{0x9A}$. The teacher got 9a but was unsure of the arithmetic (<span class="lec" tabindex="0" data-t="Lecture 4, 00:38:18">the value is correct</span>).

::: pitfall

Do not forget the reduction. A product of two bytes is a polynomial of degree up to 14, so it must be divided by $m(x)$ and only the remainder is kept. And all coefficients are mod 2, so $x + x = 0$: equal terms cancel instead of doubling.

:::

::: lecture Lecture 4, 00:34:48

The teacher loses the alignment while reducing $x^{14}$ on the board (<span class="lec" tabindex="0" data-t="Lecture 4, 00:37:41">00:37:41</span>), but the method is the same one as above: <span class="lec" tabindex="0" data-t="Lecture 4, 00:33:08">"I take, multiply the two bytes, I divide by this polynomial, and I look at the remainder"</span>. The teacher also did a warm-up with ordinary polynomial long division, <span class="lec" tabindex="0" data-t="Lecture 4, 00:21:24">$(x^2 + 3x + 5) \div (x+1) = x + 2$ remainder $3$</span>, then repeated it mod 2. Modern CPUs have instructions for these operations, so <span class="lec" tabindex="0" data-t="Lecture 4, 00:39:30">AES is fast on such hardware</span> and slower than simpler ciphers elsewhere.

:::

Practice: [worksheet 4, assignment 1](/exam/worksheets/ws4).

## Security of AES
<span class="exam-tag idea">Know the idea</span>

How safe is AES? The best attacks known on the full cipher gain almost nothing over trying every key.

| variant | brute force | best known key-recovery attack |
|---|---|---|
| AES-128 | $2^{128}$ | $2^{126.1}$ |
| AES-192 | $2^{192}$ | $2^{189.74}$ |
| AES-256 | $2^{256}$ | $2^{254.42}$ |

For AES-128 the attack saves a factor of about $2^{1.9}$, less than 4. That is no practical help.

AES-256 also has a **related-key** attack in time about $2^{99.95}$. It needs ciphertexts under keys with a known arithmetic relation, which proper key generation (independent uniform keys) avoids. The most practical attacks on AES target the *implementation* (side channels such as timing and power consumption), not the mathematics.

::: lecture Lecture 4, 00:41:01

<span class="lec" tabindex="0" data-t="Lecture 4, 00:41:01">"No known published reasonably efficient attacks"</span>: the best attacks are barely better than brute force. <span class="lec" tabindex="0" data-t="Lecture 4, 00:41:25">If AES is used incorrectly the picture changes.</span> Further reading on implementation attacks is in later courses (course names garbled in the transcript). The teacher rounds the AES-256 related-key attack to <span class="lec" tabindex="0" data-t="Lecture 4, 00:41:34">$2^{100}$</span>.

:::

## ChaCha, for contrast
<span class="exam-tag skip">Don't memorize</span>

ChaCha itself is covered on the [semantic security](/topics/02-semantic-security) page. Here are only the points that touch block ciphers.

- Its internals are **not for memorization**.
- It is an **ARX** design: addition mod $2^{32}$, rotation, XOR only, all cheap on any hardware.
- AES needs lookup tables and $GF(2^8)$ arithmetic, so ChaCha can be faster than AES without AES acceleration. The teacher's advice is not to default to AES.

## Pitfalls

::: pitfall

- **Block cipher is not a cipher.** Encrypting long messages with a bare block cipher means ECB, which leaks which blocks are equal. Use a mode, see the [next page](/topics/04-modes-of-operation).
- **Semantic security is not PRP security.** The one-time pad is a perfect cipher and an insecure PRP.
- **Linear or structure-preserving maps are insecure PRPs.** If $E(k,\cdot)$ preserves anything a random permutation does not (a bit, a checksum, XOR-linearity, a fixed point for all keys), a one- or two-query adversary wins.
- **Short keys kill good designs** (DES, 56 bits).
- **Unrelated keys.** The related-key attack on AES-256 only applies if keys are related. Sample keys independently and uniformly.

:::

## Self-check

<RevealAll />

<details>
<summary>1. State the PRP attack game and the definition of an $\varepsilon$-secure block cipher.</summary>

Challenger samples $i \in \{\mathsf{rand}, \mathsf{fake}\}$; for $\mathsf{rand}$ a uniform permutation $f$, for $\mathsf{fake}$ a uniform key $k$ and $f = E(k,\cdot)$. The adversary picks $N$, queries $x_1, \dots, x_N$ adaptively and gets $f(x_j)$, then guesses $g$. Advantage is $\Pr[g = i] - \tfrac12$. The cipher is $\varepsilon$-secure if every efficient adversary has advantage at most $\varepsilon$.

</details>

<details>
<summary>2. Why is semantic security not an adequate definition for a block cipher, and what is wrong with the "first attempt" game with an information-gathering phase?</summary>

Semantic security gives the adversary one ciphertext, while a block cipher is used for many blocks under one key. In the first attempt the adversary can query $x_1, x_2$ and then submit them as $m_0, m_1$, compare the challenge with the answers it already has, and always win. The fix forbids challenge messages among the queried blocks.

</details>

<details>
<summary>3. Show that the one-time pad $E(k,x) = x \oplus k$ is not a secure PRP. What is the advantage?</summary>

Query $0^{128}$ and $0^{127}1$, guess $\mathsf{fake}$ iff the two answers differ exactly in the last bit. Always right for $\mathsf{fake}$, wrong for $\mathsf{rand}$ only with probability about $2^{-128}$. Advantage about $\tfrac12$.

</details>

<details>
<summary>4. (Worksheet 3, assignment 3) A block cipher has $E(k, x_1)\oplus E(k, x_2) = E(k, x_1 \oplus x_2)$ for all $k, x_1, x_2$. Give an adversary.</summary>

Put $x_2 = x_1$: $E(k, 0^{128}) = 0^{128}$ for every key. Query $0^{128}$; answer $0^{128}$ means $\mathsf{fake}$, otherwise $\mathsf{rand}$. Always right when $\mathsf{fake}$, wrong with probability $2^{-128}$ when $\mathsf{rand}$.

</details>

<details>
<summary>5. (Think) Sketch the reduction showing that a PRG gives a PRF in the construction of worksheet 3, assignment 1. Why is there no loss in advantage?</summary>

$A$ (PRG adversary) gets $r$, answers each query $x_j$ of the PRF adversary $B$ with the block of $r$ numbered $x_j$, and outputs $\mathsf{fake}$ exactly when $B$ does. If $r = G(k)$ this is the $\mathsf{fake}$ PRF game, if $r$ is uniform it is the $\mathsf{rand}$ game. So $A$ wins whenever $B$ wins, with the same probability.

</details>

<details>
<summary>6. What do confusion and diffusion mean, and which AES step provides which?</summary>

Confusion: complex, non-linear relations between plaintext, ciphertext and key (AES SubBytes with the S-box). Diffusion: a one-bit change spreads over about half of the output bits (AES MixColumns mainly, with ShiftRows moving bytes between columns). Without SubBytes, ShiftRows and MixColumns are linear, so the cipher would be one linear map.

</details>

<details>
<summary>7. Why does DES fail and why is 3-DES not the answer?</summary>

DES has a 56-bit key and is within brute-force reach of cheap hardware (late 1990s). 3-DES with a 168-bit key needs $2^{112}$ steps to break, so it is secure, but it is too slow, so NIST ran the AES competition.

</details>

<details>
<summary>8. Compute $\texttt{0x57} \bullet \texttt{0x13}$ in $GF(2^8)$ with $m(x) = x^8 + x^4 + x^3 + x + 1$.</summary>

$(x^6 + x^4 + x^2 + x + 1)(x^4 + x + 1) = x^{10} + x^8 + x^7 + x^3 + 1$, reduced mod $m(x)$ gives $x^7 + x^6 + x^5 + x^4 + x^3 + x^2 + x$, that is $\texttt{0xFE}$.

</details>

Related worksheet tasks: [worksheet 3](/exam/worksheets/ws3) (PRG to PRF reduction, breaking PRPs), [worksheet 4, assignment 1](/exam/worksheets/ws4) ($GF(2^8)$ multiplication; assignment 2 of that worksheet is the counter-mode proof, see the [modes page](/topics/04-modes-of-operation)).

## Sources

- Slides: `03_block_basics` (and `03_block_basics_annotated`, which differs in its text only by one extra $GF(2^8)$ slide; its handwritten notes live only in the PDF, e.g. the AES structure diagram). Worksheet: `ws3_block_ciphers` with solution (assignments 1 to 3); `ws4-ctr` with solution, assignment 1.
- Lecture 3: 00:34:11 (AES not default), 00:35:16 (stream vs block), 00:38:34 and 00:39:09 (definitions), 00:45:50–00:52:22 (ECB, attack), 00:53:34–01:00:56 (block queries, corrected game), 01:00:56–01:09:54 (perfect block cipher, PRP game), 01:15:45–01:24:48 (OTP is not a PRP), 01:27:35–01:32:43 (round constructions, confusion, diffusion), 01:32:57–01:35:51 (DES), 01:36:18–01:38:51 (AES competition).
- Lecture 4: 00:00:24–00:01:33 (ideal block cipher, AES versions), 00:02:40–00:10:37 (round structure, SubBytes, ShiftRows, MixColumns), 00:12:09–00:34:05 (why not integers, fields, polynomials), 00:34:48–00:39:30 ($GF(2^8)$ example, hardware), 00:41:01–00:42:29 (AES security). Modes start at 00:42:58 and are on the next page.
- Exam remarks: `transcripts/EXAM_NOTES.md`. Not a conflict: Lecture 3 (01:36:02) says 3-DES effectively triples the key size (to 168 bits), and the slide gives the brute-force cost as $2^{112}$ steps.
