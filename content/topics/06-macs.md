---
title: Message authentication codes
description: MAC security, PRF-based MACs, CBC-MAC, CMAC and HMAC.
---

# Message authentication codes

**TL;DR**

- Encryption hides a message but does not stop someone from changing it. A **MAC** (message authentication code) is a short **tag** that Alice attaches to a message. Bob, who shares a secret key with her, checks the tag and notices tampering. A MAC gives integrity and authenticity, and no secrecy.
- A MAC is secure if the attacker cannot forge. Even after getting tags for any messages it likes, it cannot produce a valid tag for a **new** message. This is the **existential forgery** game.
- A **PRF is already a MAC**: use its output as the tag. The proof is a security reduction, and it is a ready-made exam practice case.
- Building a MAC from a hash function is tricky. Putting the key in front ($h(k \| m)$) falls to length extension. Putting it behind ($h(m \| k)$) falls to known collisions. **HMAC** wraps the message in two hashes with two keys, and avoids both.
- Building a MAC from a block cipher: **vanilla CBC-MAC** is secure only if no queried message is a prefix of another. **ECBC-MAC** and **CMAC** repair this, each in its own way.
- **One-time MACs** (a polynomial mod a prime) are very cheap but break after two queries. **Carter-Wegman** hides the one-time tag under a block cipher output with a fresh random $r$, and becomes a many-time MAC.

::: exam

- The teacher made no explicit "this is on the exam" remark about MACs. What is on record: <span class="lec" tabindex="0" data-t="Lecture 6, 00:53:29">the length extension attack on $h(k \| m)$ is part of **homework 2**</span>, and <span class="lec" tabindex="0" data-t="Lecture 4, 01:39:47">the exam has one question replaying the homeworks</span>.
- <span class="lec" tabindex="0" data-t="Lecture 2, 01:25:41">The hardest exam task is a **security reduction**</span> with an answer that fits on one slide. Worksheet 6, assignment 1 (a PRF gives a MAC) is a ready-made practice case, see the [reductions cookbook](/exam/reductions).
- The teacher said <span class="lec" tabindex="0" data-t="Lecture 6, 01:25:02">the attack on ECBC-MAC re-encrypting under the same key is "maybe" part of the worksheets</span> (it is not in worksheet 6), and told students to <span class="lec" tabindex="0" data-t="Lecture 6, 01:03:17">work out the length extension on the nested construction by hand</span>.
- CMAC key derivation: <span class="lec" tabindex="0" data-t="Lecture 7, 00:19:07">"We don't have to learn this"</span>, only remember that it computes over a Galois field.
- <span class="lec" tabindex="0" data-t="Lecture 12, 01:42:49">Exam problems are simpler than the worksheets.</span> Know the game, each construction's idea, and the one attack that explains why each design choice exists.

:::

## Problem setup and syntax
<span class="exam-tag must">Must know</span>

Alice sends a message to Bob over a channel that an attacker controls. Encryption would hide the content, but privacy is out of scope here. Bob wants to be sure of two things: the message really came from Alice, and nobody changed it on the way.

The idea is simple. Alice and Bob share a secret key $k$. Alice computes a short **tag** from the key and the message, and sends the message together with the tag. Bob recomputes the tag, or checks it, and accepts only if it fits.

For example, Alice sends "pay Carol 10" together with its tag. An attacker changes the text to "pay Carol 90". The old tag no longer fits the new text, and the attacker cannot compute a fitting one without $k$. Bob rejects.

::: definition MAC

Let $\mathcal M$ be the message space (all messages), $\mathcal H$ the **tag space** (the course also calls it the hash space) and $\mathcal K$ the key space. A **MAC** over $(\mathcal K, \mathcal M, \mathcal H)$ is a pair $\mathrm{MAC} = (S, V)$ with

- $S : \mathcal K \times \mathcal M \to \mathcal D(\mathcal H)$, a possibly randomized **signing** algorithm. It takes a key and a message and gives a tag. The notation $\mathcal D(\mathcal H)$ means that the output is drawn from a distribution over tags, so one message can have many tags.
- $V : \mathcal K \times \mathcal M \times \mathcal H \to \{\mathrm{true}, \mathrm{false}\}$, a deterministic **verification** algorithm. It takes a key, a message and a tag and says whether the tag is valid.

They must satisfy $V(k, m, S(k,m)) = \mathrm{true}$ with probability one for all $k, m$. Honest tags are always accepted.

:::

If $S$ is deterministic, the verifier simply recomputes $S(k, m)$ and compares the two tags.

::: pitfall

The definition is only syntax. A verifier $V$ that always returns true satisfies it, and that is no protection at all. Security needs an attack game, which is the next section.

:::

::: lecture Lecture 6, 00:43:05

"Signing" is only a name: do not confuse MACs with digital signatures. Signatures are public-key primitives with broader guarantees and come at the end of the course. The word "tag" is used for the output to tell it apart from <span class="lec" tabindex="0" data-t="Lecture 6, 00:42:04">the output of a hash function</span>.

:::

## The existential forgery game
<span class="exam-tag must">Must know</span>

What should "secure" mean? The attacker may watch Alice sign messages, and may even choose which messages she signs. Afterwards it must not be able to sign anything new. This is the same kind of attack game as for ciphers, and its shape returns for every primitive in the course.

In the example above: the attacker asks for the tag of "pay Carol 10", gets $t$, and then tries to output a valid tag for "pay Carol 90". Sending back "pay Carol 10" with $t$ is not a forgery, because that pair is already known. The attacker wins only with a **new** pair that Bob accepts.

::: definition Existential forgery attack game

A game between a challenger and an adversary $A$, in the slides' notation:

1. The challenger samples a key $k \xleftarrow{R} \mathcal K$. The arrow $\xleftarrow{R}$ means "chosen uniformly at random".
2. The adversary chooses the number of rounds $N$.
3. In each round $i = 1, \dots, N$ the adversary sends a message $m_i$ and receives $t_i = S(k, m_i)$.
4. The adversary outputs $(m_{N+1}, t_{N+1}) \notin \{(m_1, t_1), \dots, (m_N, t_N)\}$ and **wins** if $V(k, m_{N+1}, t_{N+1}) = \mathrm{true}$.

:::

<GameStepper game="mac" />

::: definition Advantage and $\varepsilon$-secure MAC

$\mathrm{Adv}_{\mathrm{EF}}(\mathrm{MAC}, A) = \Pr[A \text{ wins}]$.

A MAC is **$\varepsilon$-secure** if $\mathrm{Adv}_{\mathrm{EF}}(\mathrm{MAC}, A) \le \varepsilon$ for every efficient adversary $A$.

:::

There are two differences from the CPA game of the [modes page](/topics/04-modes-of-operation). There is no secret bit, so blind guessing wins with probability about $0$, not $\tfrac12$. The advantage is therefore the plain winning probability. And the adversary builds an object (a tag) instead of guessing a bit.

The teacher's intuition: <span class="lec" tabindex="0" data-t="Lecture 6, 00:48:42">a tag should be hard to forge without the key</span>, and a tampered message should not be accepted with the old tag.

::: pitfall

**A MAC does not stop replay.** An attacker can resend an old message with its old valid tag, and Bob accepts it. The game only forbids a *forgery* from being a seen pair. Preventing replays needs more, such as counters or nonces.

:::

::: lecture Lecture 6, 00:46:28

Replaying a seen pair would be trivial, so the forgery must be new. New means the **pair** is new: either a valid tag on an unseen message, or <span class="lec" tabindex="0" data-t="Lecture 6, 00:47:14">a new valid tag on a seen message</span>. The second case exists only when signing is randomized, because then one message has many valid tags.

<span class="lec" tabindex="0" data-t="Lecture 6, 00:48:02">Guessing a tag at random</span> has a non-zero but negligible success probability, which is why the advantage is just the winning probability.

:::

## A PRF is a MAC: the reduction
<span class="exam-tag must">Must know</span>

The problem: how to get a secure MAC at all? The simplest answer is a **PRF** (pseudorandom function), a keyed function $F(k, \cdot)$ that no efficient adversary can tell apart from a truly random function. This page uses the PRF game in this form: the challenger flips a coin, answers either with the real $F$ ("fake") or with a random function ("rand"), and the adversary guesses which. Its PRF advantage is its winning probability minus $\tfrac12$.

The idea: use the PRF output as the tag. A truly random function gives a forger nothing. The value on an unseen message is a uniform number that the forger can only guess, with probability $\frac{1}{|\mathcal H|}$. A PRF is indistinguishable from such a function, so it should be almost as good.

This is worksheet 6, assignment 1. It is not covered in the slides.

::: definition PRF-based MAC and its security

Let $F : \mathcal K \times \mathcal M \to \mathcal H$ be a PRF. Define $S(k,m) = F(k,m)$, and $V(k,m,t)$ accepts iff $F(k,m) = t$. This is a deterministic MAC.

**Claim.** If $F$ is an $\varepsilon$-secure PRF, the MAC is $\delta$-secure with $\delta = 2\varepsilon + \frac{1}{|\mathcal H|}$.

:::

A small example of the numbers. Let tags be one byte, so $|\mathcal H| = 256$, and let $F$ be a $0.01$-secure PRF. Then no efficient forger wins with probability above $2 \cdot 0.01 + \tfrac{1}{256} \approx 0.0239$. With real 128-bit tags the second term is $2^{-128}$, which is negligible.

### The reduction

We assume an EF adversary $B$ with advantage $\delta$ exists, and build a PRF adversary $A$ that uses $B$ as a black box. $A$ plays the MAC challenger towards $B$, and uses its own PRF challenger to produce the tags.

::: definition The reduction A

1. $A$ asks $B$ for $N$ and announces $N + 1$ queries to its own PRF challenger. The extra query is for checking the forgery.
2. For each message $m_i$ from $B$, $A$ forwards it to its challenger and returns the answer $y_i$ to $B$ as the tag.
3. $B$ outputs a forgery $(m, t)$. $A$ queries $m$, gets $y$, and answers "fake" if $y = t$, else "rand".

:::

Why step 3 is needed: the pair $(m, t)$ is new. A deterministic MAC has only one valid tag per message, so a *winning* forgery uses a new message. But $B$ may also output a seen message with a wrong tag, and $A$ must handle that too.

### The probabilities

Each world has probability $\tfrac12$.

**Challenger is fake** (it uses the real $F$). Every $y_i = F(k, m_i) = S(k, m_i)$, so $B$ plays the real EF game. With probability at least $\delta$ it forges. Then $y = t$ and $A$ is right. So $\Pr[A \text{ wins} \mid \text{fake}] \ge \delta$.

**Challenger is rand** (it uses a random function). There are two cases.

- If $m$ is new, $y$ is uniform and independent of everything $B$ saw, so $\Pr[y = t] = \frac{1}{|\mathcal H|}$.
- If $m$ was queried before, $y$ is that earlier answer. It differs from $t$ because the pair is new, so $A$ is right.

$A$ is wrong only when $y = t$. So $\Pr[A \text{ wins} \mid \text{rand}] \ge 1 - \frac{1}{|\mathcal H|}$.

Together,
$$
\Pr[A \text{ wins}] \ge \tfrac12 \delta + \tfrac12\Bigl(1 - \tfrac{1}{|\mathcal H|}\Bigr) = \tfrac12 + \tfrac{\delta}{2} - \tfrac{1}{2|\mathcal H|}.
$$
So $A$ has PRF advantage (winning probability minus $\tfrac12$, as defined at the start of worksheet 3) at least $\frac{\delta}{2} - \frac{1}{2|\mathcal H|}$. This is at most $\varepsilon$, so $\delta \le 2\varepsilon + \frac{1}{|\mathcal H|}$.

::: pitfall

The worksheet solution contains small slips: the second case is labelled "fake" twice, and the target advantage is left as "$\varepsilon = \dots$". The structure above is what it intends.

:::

## MACs from hash functions
<span class="exam-tag must">Must know</span>

The problem: hash functions are fast and available everywhere, but a hash $h$ has no key. Anyone can compute $h(m)$, so it proves nothing about who wrote $m$.

The idea: build the tag as a hash of a string made from the key $k$ and the message $m$ in a fixed way. The lecture calls the whole class "HMAC" (a MAC from a hash function) and then presents the HMAC standard as one member of it. The two obvious ways to mix in the key are both broken.

### Secret prefix: $h(k \| m)$

The tag is $S(k,m) = h(k \| m)$. The symbol $\|$ means concatenation. This is **not generally secure**.

Recall how Merkle-Damgård hashes work (see the [hash functions page](/topics/05-hash-functions)). The message is cut into blocks, and a state is updated block by block. The final state, after the padding, is the hash. So the tag $h(k \| m)$ is the chain state after $k \| m \| \text{padding}$.

**Length extension.** The adversary queries $m$ and gets this state. It continues the chain from there with a block $m'$ of its choice. The result is a valid tag for $m \| \text{padding} \| m'$, computed without knowing $k$. This breaks every Merkle-Damgård hash, even SHA-2.

The construction is secure with a sponge hash, hence KMAC (Keccak-based MAC). Filling in this attack is part of homework 2, see [homeworks](/exam/homeworks).

::: pitfall

Do not conclude that the tag leaks the key. <span class="lec" tabindex="0" data-t="Lecture 6, 00:51:31">The tags of $h(k \| m)$ need not leak the key, since $h$ is one-way.</span> The problem is that the tag gives away a **state** from which the adversary can continue the hash.

:::

### Secret suffix: $h(m \| k)$

The tag is $S(k,m) = h(m \| k)$. Length extension does not help here, because the key sits at the end. But a known collision $h(m_1) = h(m_2)$ does.

If the hash chains of $m_1$ and $m_2$ end in the same state, then any common suffix, including $k$, continues both chains identically. So $h(m_1 \| k) = h(m_2 \| k)$. The attack: query $m_1$, and forge on $m_2$ with the same tag.

::: lecture Lecture 6, 00:57:50

Why not simply rely on collision resistance? A good MAC should force the adversary to **observe many tags**. With $h(m \| k)$ the adversary can search for a collision offline, without talking to the challenger, and then needs a single query.

Hash functions and MACs make different demands, so basing a MAC on collision resistance is <span class="lec" tabindex="0" data-t="Lecture 6, 00:58:46">"too strong of an assumption"</span>.

:::

### HMAC

The problem: neither placement of one key works. The idea: hash twice, with a key in front of each hash.

The ideal form uses two independent keys: $S(k_1, k_2, m) = h(k_2 \| h(k_1 \| m))$. The first hash is the inner one. It takes the message with a secret in front, so known collisions do not help: the unknown secret is prepended to what the adversary controls. Length extension fails, because appending a block $a$ to $m$ changes the **inner** hash input, so the observed tag is not a valid chain state for the extended message.

Two independent keys double the key length. The standard therefore uses one master key $k$ and derives an inner and an outer key by XOR with fixed constants.

::: definition HMAC

Let $j$ be the block length of the compression function. Hash $k$ if it is longer than $j$, then zero-pad it to $j$. Then

$$
\begin{aligned}
k_i &= k \oplus \mathrm{ipad}, \qquad k_o = k \oplus \mathrm{opad}, \\
S_{\mathrm{HMAC}}(k, m) &= h\bigl(k_o \,\|\, h(k_i \,\|\, m)\bigr),
\end{aligned}
$$
where $\mathrm{ipad}$ is the byte `0x36` and $\mathrm{opad}$ the byte `0x5c`, each repeated to the key length. HMAC is deterministic, so verification recomputes the tag.

:::

What to remember:

- The proof relies on the compression function behaving as a PRF even under related-key attacks (attacks where the adversary knows how the keys are related). It does **not** assume collision resistance.
- Used widely in SSH, TLS and IPsec.

::: lecture Lecture 6, 01:03:49

<span class="lec" tabindex="0" data-t="Lecture 6, 01:03:57">The proof also works for related subkeys</span>, so one master key is enough. The constants are chosen so that the inner and outer keys "look very different", but they are still easily derived from the same master. The verification goes as for any deterministic MAC.

:::

## Vanilla CBC-MAC and prefix-free security
<span class="exam-tag must">Must know</span>

The problem: a MAC from a block cipher instead of a hash. The idea: use CBC mode (the block cipher chaining from the [modes page](/topics/04-modes-of-operation)), keep only the last block and call it the tag. The last block depends on every input bit.

Concretely, **vanilla CBC-MAC** runs CBC with $IV = 0$ over the padded message $x_1, \dots, x_j$. The chain is $y_1 = E(k, x_1)$ and $y_i = E(k, y_{i-1} \oplus x_i)$, and the tag is $y_j$. Here $E$ is the block cipher and $\ell$ the block length. This construction is insecure.

### A forgery with one query

1. Query the one-block message $0^\ell$ (all zero bits) and receive $t_1 = E(k, 0^\ell)$.
2. Submit the two-block message $0^\ell \| t_1$ with tag $t_1$.
3. The chain gives $y_1 = E(k, 0^\ell) = t_1$. The second block input is $y_1 \oplus t_1 = 0^\ell$, so the final tag is $E(k, 0^\ell) = t_1$.

The tag is valid, the message is new, and the probability of success is 1.

<GameStepper game="cbc-mac-forgery" />

The forged message is an **extension** of the queried one, and that is the only weakness. The next definition rules it out.

::: definition Prefix-free adversary

An adversary is **prefix-free** if no message it queries, including the final forgery, is a proper prefix of another message of the same game.

:::

For example, with blocks $A, B, C$ the queries $\{AB, AC, B\}$ are prefix-free. The queries $\{A, AB\}$ are not, because $A$ is a proper prefix of $AB$. The forgery above queries $0^\ell$ and forges $0^\ell \| t_1$, so it is not prefix-free.

::: definition Theorem 1

If the block cipher is $\varepsilon$-secure with negligible $\varepsilon$, vanilla CBC-MAC is $\delta$-secure with negligible $\delta$ for prefix-free adversaries.

:::

::: pitfall

Real adversaries are not prefix-free, and the attack above uses exactly that. So vanilla CBC-MAC is not safe for messages of chosen length. The next two constructions repair this.

:::

::: lecture Lecture 6, 01:11:36

The teacher had students find the forgery themselves. The forged message is an **extension** of the queried one, and that is the only weakness (<span class="lec" tabindex="0" data-t="Lecture 6, 01:15:15">the first query is a prefix of the forgery</span>).

Intuition: <span class="lec" tabindex="0" data-t="Lecture 6, 01:17:13">the block cipher acts as a randomizer</span>, so the adversary can predict the last output only if it has seen that input before. To force the last input it must control the chaining value, and this value is also a block cipher output, which it has seen only if it queried a prefix.

:::

## ECBC-MAC
<span class="exam-tag must">Must know</span>

The problem: vanilla CBC-MAC breaks when one message extends another, because the adversary gets to see the last chaining value as a tag. The idea: **hide the last chaining value** by encrypting it once more under a second key.

::: definition ECBC-MAC

**ECBC-MAC** (encrypted CBC-MAC) uses a key pair $(k_1, k_2)$. Pad the message to a multiple of $\ell$, run the CBC chain under $k_1$ ($y_1 = E(k_1, x_1)$, $y_i = E(k_1, y_{i-1} \oplus x_i)$), and output the **re-encrypted** last block

$$
S_{\mathrm{ECBC}}((k_1, k_2), m) = E(k_2, y_j).
$$

It is deterministic. The padding **must be injective**: different messages must stay different after padding. A block-aligned message therefore gets a full extra block of padding.

:::

Each design choice has a reason.

- *Why re-encryption helps.* <span class="lec" tabindex="0" data-t="Lecture 6, 01:22:47">The value $y_j$ never appears as an output</span>, so seeing tags does not reveal the chaining values an attacker would need to control the last block.
- *Why $k_2 \ne k_1$.* Re-encrypting under the same key fails for the same reason as the nonce-based CBC with one key, see the [modes page](/topics/04-modes-of-operation#nonce-based-cbc).
- *Why injective padding.* Take 4-bit blocks and pad only unaligned messages with $10^*$ (a 1 followed by zeros). The short message $1$ becomes $1100$. The adversary queries $1$, then submits $1100$ itself as a full-block message. That message is not padded, so it has the same chain and the same tag, and it is new. <span class="lec" tabindex="0" data-t="Lecture 6, 01:25:29">With injective padding the aligned message gets a whole extra block</span>, so the two differ.

::: definition Theorem 2

Let $E$ be an $\varepsilon$-secure block cipher with block space $\mathcal X$, messages of at most $n$ blocks, and adversaries playing at most $N \ge 1$ rounds. Then ECBC-MAC with injective padding is $\delta$-secure for
$$
\delta = 2\varepsilon + O\!\left(\frac{(Nn)^2}{|\mathcal X|}\right).
$$

:::

The $O(\cdot)$ means "up to a constant factor". The total number of blocks seen is about $Nn$, and the bound grows with its square. It is the birthday bound: it matters when $Nn$ approaches $\sqrt{|\mathcal X|}$.

### The bound is tight

The birthday term is a real attack, not only a weak proof. Suppose $S(k,m) = S(k,m')$ and both lengths are multiples of the block length. Then the chains merged, so $S(k, m \| x) = S(k, m' \| x)$ for every block $x$.

The adversary finds such a pair by querying messages until two tags collide, which takes about $\sqrt{|\mathcal X|}$ queries (both messages get queried during the search). Then it queries $m \| x$ for a fresh $x$ and forges on $m' \| x$ with the same tag. For a 128-bit block this is about $2^{64}$ queries.

::: pitfall

The security of ECBC-MAC degrades with the number of blocks seen under one key. CBC-MAC is standardized by ANSI and widely used in banking and retail, so this limit is real. The padding in practice: append $10^*$, with a new block if the length is a multiple of the block size.

:::

::: lecture Lecture 6, 01:29:26

This is an **online** birthday attack: the adversary queries many messages until two tags collide, then extends both by the same new block, queries one extension and submits the other as the forgery. Security therefore degrades with the number of blocks seen (<span class="lec" tabindex="0" data-t="Lecture 6, 01:27:20">the bound is tight</span>).

The transcript's wording swaps the capital and small $n$ of the slide. Follow the slide: $N$ rounds, $n$ blocks per message.

:::

## CMAC
<span class="exam-tag idea">Know the idea</span>

The problem: ECBC-MAC needs two keys and an extra padding block for aligned messages. CMAC is the NIST-standardized variant that uses a single master key and needs no extra block. It rests on vanilla CBC-MAC being secure for prefix-free adversaries.

The idea: before signing, change the message so that one message being a prefix of another becomes negligibly likely. Do this by XORing a mask into the **last block**. The mask can be neither random (the verifier could not recompute it) nor public (the adversary sees it and can again make its queries prefix-related). So it must be secret and **derived from the key**.

::: definition CMAC

$\mathrm{CMAC\text{-}Keygen}(k)$ gives subkeys $k_0 = k$, $k_1$, $k_2$. Then:

- if $|m|$ is a multiple of $\ell$: XOR the last block with $k_1$;
- otherwise: pad with $10^*$ and XOR the last block with $k_2$;
- return the vanilla CBC-MAC of the result under $k_0$.

:::

Why two subkeys? Take 4-bit blocks again. The short message $1$ is padded to the block $1100$. The adversary queries $1$ and submits $1100$ as a full-block message. With one mask both messages end in the same masked block, so they share a tag, and that is a forgery. With $k_1 \ne k_2$ the second message is masked with a different key, so its tag no longer matches.

**Subkeys.** Let $M = E(k, 0^\ell)$. Then $k_1 = x \cdot M$ and $k_2 = x^2 \cdot M$ in $GF(2^{128})$ modulo $x^{128} + x^7 + x^2 + x + 1$. In practice this means: shift left by one bit, and XOR with a constant when the top bit was set. Do not memorize this, only remember that Galois field arithmetic is used.

CMAC comes with a security theorem whose proof is beyond the lecture (<span class="lec" tabindex="0" data-t="Lecture 7, 00:20:29">stated, not proved</span>).

::: lecture Lecture 7, 00:08:29

The teacher built CMAC by first showing why the obvious fixes fail. A random mask must be sent to the verifier. Then the adversary queries the zero block, sees the mask $R$, knows the CBC input was $R$, and starts its forgery message with $R$: prefix-related again.

Hence <span class="lec" tabindex="0" data-t="Lecture 7, 00:10:22">the mask must be hidden from the adversary but available to both parties</span>, so it comes from the shared secret. The key is expanded into $k_0$ for the chain and $k_1, k_2$ as masks. Using two subkeys avoids the extra full padding block, so <span class="lec" tabindex="0" data-t="Lecture 7, 00:15:17">CMAC's padding is not injective in general</span>.

:::

## One-time MACs
<span class="exam-tag must">Must know</span>

The problem: CBC-based MACs call the block cipher on every block, which is slow. The idea: a very cheap MAC that is safe for **one** message only, and a trick to extend it afterwards. The cheap MAC evaluates a polynomial with a secret point.

::: definition One-time existential forgery game

The EF game with a single query. The challenger samples $k$, the adversary sends $m$ and receives $S(k, m)$, then outputs $m' \ne m$ and a tag $t$. It **wins** if $V(k, m', t) = \mathrm{true}$.

A MAC is **$\varepsilon$-one-time secure** if every efficient adversary wins with probability at most $\varepsilon$.

:::

Two observed pairs may already break such a MAC. Here is the standard example.

::: definition Modular polynomial MAC

Let $p > 2^\ell$ be prime, $\mathcal H = \mathbb Z_p$ (numbers $0, \dots, p-1$ with arithmetic mod $p$) and $\mathcal K = \mathbb Z_p^2$. Read blocks as numbers mod $p$. For $m = m_1 \| \cdots \| m_j$ define
$$
\begin{aligned}
P_m(y) &= y^{j+1} + m_j y^j + \dots + m_1 y, \\
S((a, b), m) &= P_m(a) + b \pmod p.
\end{aligned}
$$
The key is the pair $(a, b)$. The first part $a$ is the point where the polynomial is evaluated, and $b$ is a mask added at the end.

:::

Example from the lecture: $p = 17$, key $(a, b) = (2, 3)$, message $(3, 8)$, so $m_1 = 3$ and $m_2 = 8$. Then $P(y) = y^3 + 8y^2 + 3y$ and $P(2) = 8 + 32 + 6 = 46 \equiv 12 \pmod{17}$. The tag is $12 + 3 = 15$.

This is the core of **Poly1305** (<span class="lec" tabindex="0" data-t="Lecture 7, 00:23:52">Lecture 7</span>). **GHASH**, used in GCM, is the same idea with arithmetic in $GF(2^{128})$.

### Why one query is all it allows

Use the same key $(2, 3)$ mod 17. Query the one-block message $1$: the tag is $a^2 + a + b = 4 + 2 + 3 = 9$. Query the block $0$: the tag is $a^2 + b = 4 + 3 = 7$. The difference is $9 - 7 = 2 = a$. Then $b = 7 - a^2 = 7 - 4 = 3$. The adversary now knows the whole key and can sign anything, for example the block $5$: $4 + 10 + 3 = 17 \equiv 0$.

::: lecture Lecture 7, 00:30:39

Why the constant $b$? Without it, query one zero block: $P(y) = y^2$, tag $a^2$. Three zero blocks give $P(y) = y^4$ and tag $a^4 = (a^2)^2$, which the adversary computes from the observed tag without knowing $a$.

The key part $b$ acts as <span class="lec" tabindex="0" data-t="Lecture 7, 00:36:33">a random mask on the polynomial value</span>. It masks only once: <span class="lec" tabindex="0" data-t="Lecture 7, 00:37:51">two queries break it</span> (the block $1$ and the block $0$ give $a^2 + a + b$ and $a^2 + b$, whose difference is $a$, and then $b$ follows). So it is exactly a one-time MAC.

:::

### Worksheet 6, assignment 2: why prime modulus

Replace $p$ by $N = 2^{128}$ (keys, blocks and tag computed mod $2^{128}$). The adversary queries the block $0$, gets $t = a^2 + b$, and forges $(2^{127}, t)$. Then $S((a,b), 2^{127}) = a^2 + 2^{127} a + b$, and $2^{127} a \equiv 0 \pmod{2^{128}}$ whenever $a$ is even, so the tag is accepted with probability $\tfrac12$.

Multiplication by $2^{127}$ acts as a shift: the product is $2^{127}$ if $a$ is odd and $0$ if even. A small version: take $N = 16$ and forge on the block $8$. For even $a$ we get $8a \equiv 0 \pmod{16}$, and for odd $a$ we get $8$. So the tag $t$ is accepted exactly when $a$ is even.

::: pitfall

Do not replace the prime by a power of two for convenience. Modulo $2^{128}$ some nonzero numbers multiply to zero, as $2^{127}$ times an even $a$ does, and that is what the forgery uses. Modulo a prime, a product of nonzero numbers is never zero.

:::

## Carter-Wegman MACs
<span class="exam-tag must">Must know</span>

The problem: a one-time MAC is cheap but unusable for many messages. The idea: **Carter-Wegman** hides each one-time tag under a mask. The mask is a block cipher output on a fresh random value $r$, which the receiver gets together with the tag. The adversary then never sees a one-time tag, so the one-time limit is never hit.

::: definition Carter-Wegman MAC

Let $E$ be a block cipher over $(\mathcal K_1, \mathcal H)$ and $\mathrm{MAC}_{ot} = (S_{ot}, V_{ot})$ a one-time MAC over $(\mathcal K_2, \mathcal M, \mathcal H)$. The CW MAC has key $(k_1, k_2)$ and

$$
S((k_1, k_2), m) = \bigl(r,\; E(k_1, r) \oplus S_{ot}(k_2, m)\bigr), \quad r \xleftarrow{R} \mathcal H,
$$
$$
V((k_1, k_2), m, (r, t)) = V_{ot}\bigl(k_2, m, E(k_1, r) \oplus t\bigr).
$$

:::

In words: the tag is the pair $(r, t)$. The verifier recomputes the mask $E(k_1, r)$ from the received $r$, removes it from $t$, and checks the one-time tag.

A small example with the modular version used in worksheet 6, where the mask is added instead of XORed. Take $p = 17$, the one-time key $(2, 3)$ and the message $(3, 8)$ from above, whose one-time tag is $15$. Let the random value be $r = 5$, and suppose the block cipher gives $E(k_1, 5) = 11$ (an invented value for the example). The tag is $(5, 11 + 15 \bmod 17) = (5, 9)$. Bob computes $9 - 11 \equiv 15 \pmod{17}$ and checks it against the one-time tag of the message. It matches.

::: lecture Lecture 7, 00:43:54

The mask $E(k_1, r)$ must be specific to each message, otherwise the adversary could XOR tags and cancel it. It must depend on something Bob receives, here $r$, and stay hidden, so it is a block cipher output under a secret key. The adversary never sees a one-time tag, so the one-time limit is not hit.

This is the course's <span class="lec" tabindex="0" data-t="Lecture 7, 00:46:57">first randomized MAC</span>: one message has many valid tags. The advantage is speed: the cheap polynomial runs over the whole message, and the expensive block cipher is called once, on one block (<span class="lec" tabindex="0" data-t="Lecture 7, 00:47:30">the question about the advantage over other MACs</span>). A CBC-based MAC calls the block cipher on every block.

:::

### Worksheet 6, assignment 3: broken randomness

Use the modular version, $S = (r, E(k_1, r) + S_{ot}((a,b), m) \bmod p)$. Suppose the randomness always returns the same $r_0$. Then the mask $E(k_1, r_0)$ is the same in every tag and cancels in a difference.

The adversary queries the block $0$ and the block $1$, receives $t_0 = E(k_1, r_0) + a^2 + b$ and $t_1 = E(k_1, r_0) + a^2 + a + b$, and computes $a = t_1 - t_0$. It then forges $m = 2$ (a single block, never queried) with tag $(r_0, t_1 + a)$. The unmasked value is $a^2 + 2a + b = S_{ot}((a,b), 2)$, so $V$ accepts with probability 1.

A numeric check with $p = 17$, key $(2, 3)$ and a constant mask $E(k_1, r_0) = 11$: $t_0 = 11 + 7 = 18 \equiv 1$ and $t_1 = 11 + 9 = 20 \equiv 3$. So $a = 3 - 1 = 2$, and the forged tag is $t_1 + a = 5$. Verification gives $5 - 11 \equiv 11 \pmod{17}$, which equals $a^2 + 2a + b = 4 + 4 + 3 = 11$.

::: pitfall

The fresh $r$ is what protects the one-time MAC. A broken $r$ generator brings the two-query attack back. (The worksheet solution names the two tags $t_1$ twice; the first one is $t_0$.)

:::

Practice: [worksheet 6](/exam/worksheets/ws6).

## Pitfalls
<span class="exam-tag must">Must know</span>

The traps of this page in one list. Each has a section above that shows the attack.

- **$h(k \| m)$ with a Merkle-Damgård hash**: length extension forges a tag. **$h(m \| k)$**: offline collisions, then one query. Use HMAC (or KMAC with a sponge).
- **Vanilla CBC-MAC with chosen-length messages**: a one-query forgery. It is safe only for prefix-free adversaries.
- **ECBC-MAC with one key**, or **non-injective padding**: the attacks above work.
- **Birthday bound**: ECBC-MAC security degrades with the number of blocks seen under one key, and the bound is tight.
- **Deterministic MAC and replay**: a MAC does not stop an adversary from replaying a seen pair. The game only forbids a forgery from being one.
- **One-time MAC key reuse**: two queries recover the key. Carter-Wegman avoids it with a fresh masked $r$ per message, and a broken $r$ generator brings back the attack.
- **Combining a MAC with encryption ad hoc** is dangerous. This is the subject of the [authenticated encryption](/topics/07-authenticated-encryption) page.

## Self-check

<RevealAll />

<details>
<summary>1. Why does the EF game forbid the pair $(m_i, t_i)$ as a forgery, and when can a seen message still be forged?</summary>

A replay is trivial. A seen message can still be forged when signing is randomized: a new valid tag for it counts as a new pair. For a deterministic MAC the forgery must use a new message.

</details>

<details>
<summary>2. Show that $S(k,m) = F(k,m)$ is a secure MAC when $F$ is a PRF. Which bound results?</summary>

Reduction $A$ runs forger $B$, relays its queries to the PRF challenger (announcing $N+1$ rounds), then queries the forged message and answers "fake" iff $y = t$. With a real PRF it wins with probability at least $\delta$. With a random function it errs only with probability $\frac{1}{|\mathcal H|}$. So $\delta \le 2\varepsilon + \frac{1}{|\mathcal H|}$.

</details>

<details>
<summary>3. Break $h(k \| m)$ for a Merkle-Damgård hash $h$, and $h(m \| k)$ for a hash with a known collision.</summary>

First: query $m$, get $h(k\|m)$, which is the chain state after $k \| m \| \text{padding}$. Continue the chain with a chosen suffix to get the tag of $m \| \text{pad} \| m'$. Second: with $h(m_1) = h(m_2)$ (equal chain states), $h(m_1 \| k) = h(m_2 \| k)$. Query $m_1$, forge on $m_2$ with the same tag.

</details>

<details>
<summary>4. Forge vanilla CBC-MAC with one query. Which property of the adversary makes the construction secure again?</summary>

Query $0^\ell$, get $t_1$. Submit $0^\ell \| t_1$ with tag $t_1$. Prefix-freeness: if no queried or forged message is a proper prefix of another, the construction is secure.

</details>

<details>
<summary>5. (Think) Why does ECBC-MAC need a second key and an injective padding?</summary>

The second key hides the chain: the last chaining value is never output, so tags do not reveal values the adversary could use to steer the last block cipher input. With one key the same attack as for one-key nonce CBC applies. Padding only unaligned messages lets the adversary submit the padded form of a queried short message as a new full-block message with the same tag.

</details>

<details>
<summary>6. (Think) CMAC uses $k_1$ for aligned and $k_2$ for padded messages. What would go wrong with one subkey?</summary>

A short message $m$ padded with $10^*$ gives a block $B$. The adversary queries $m$ and submits $B$ itself as a full-block message. With one mask, both end in the same masked block and share a tag, a forgery. With $k_1 \ne k_2$ the second message is masked differently.

</details>

<details>
<summary>7. Compute the tag of the message $(3, 8)$ for $p = 17$ and key $(2, 3)$. How do two queries break the scheme?</summary>

$P(y) = y^3 + 8y^2 + 3y$, $P(2) = 46 \equiv 12$, tag $15$. Queries $1$ and $0$ give $a^2 + a + b$ and $a^2 + b$. Their difference is $a$, and subtracting $a^2$ from the second gives $b$.

</details>

<details>
<summary>8. In Carter-Wegman, why is the one-time MAC masked by $E(k_1, r)$ with a fresh $r$? What if $r$ is constant?</summary>

The mask hides the one-time tag so the adversary never sees one, and each message gets its own mask. A constant $r_0$ gives a constant mask, which cancels in differences of tags, and the two-query attack on the one-time MAC works again (worksheet 6, assignment 3).

</details>

Related worksheet tasks: [worksheet 6](/exam/worksheets/ws6), assignment 1 (PRF gives a MAC, reduction), assignment 2 (modulus $2^{128}$), assignment 3 (Carter-Wegman with a broken $r$). Length extension is also the subject of [homework 2](/exam/homeworks) and the [hash functions](/topics/05-hash-functions) page.

## Sources

- Slides: `06_macs` (22 slides; the annotated deck has the same text). Worksheet: `ws6_macs` and its solution, assignments 1 to 3.
- Lecture 6: 00:40:14 to 00:49:26 (setup, syntax, game), 00:49:39 to 01:07:18 (hash-based MACs, HMAC), 01:07:39 to 01:31:20 (vanilla CBC-MAC, prefix-free, ECBC-MAC, padding, bound), 01:32:25 (CMAC preview).
- Lecture 7: 00:00:07 to 00:20:45 (prefix-free recap, CMAC), 00:20:59 to 00:40:49 (one-time MACs, polynomial MAC), 00:41:22 to 00:49:26 (Carter-Wegman). Authenticated encryption in the rest of that lecture belongs to the next page.
- Exam remarks: `transcripts/EXAM_NOTES.md`. Not used: lecture passages the notes list as unclear (for example Lecture 6, 00:56:26 and 00:57:25, 01:13:51, 01:24:38).
