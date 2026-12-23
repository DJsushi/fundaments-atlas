---
title: Message authentication codes
description: MAC security, PRF-based MACs, CBC-MAC, CMAC and HMAC.
---

# Message authentication codes

**TL;DR**

- A **MAC** $(S, V)$ lets Alice and Bob, who share a key, detect tampering. It gives integrity and authenticity, no secrecy. Security is the **existential forgery** game: after seeing tags on messages of its choice, the adversary must output a new valid pair.
- A **PRF is already a MAC** ($S(k,m) = F(k,m)$). The reduction gives $\delta = 2\varepsilon + \frac{1}{|H|}$ (worksheet 6, assignment 1).
- Hash-based: $h(k \| m)$ falls to length extension, $h(m \| k)$ to known collisions. **HMAC** nests two keys: $h(k_o \| h(k_i \| m))$.
- Block-cipher-based: **vanilla CBC-MAC** is secure only against prefix-free adversaries. **ECBC-MAC** re-encrypts the last block under a second key and needs injective padding. **CMAC** masks the last block with a key-derived subkey and needs one key only.
- **One-time MACs** (polynomial MAC over $\mathbb{Z}_p$) are cheap but break after two queries. **Carter-Wegman** masks the one-time tag with a block cipher output on a fresh random $r$ and gives a many-time MAC.

::: exam

- The teacher made no explicit "this is on the exam" remark about MACs. What is on record: the length extension attack on $h(k \| m)$ is part of **homework 2**, and the exam has one question replaying the homeworks. *(Lecture 6, 00:53:29; Lecture 4, 01:39:47)*
- The hardest exam task is a **security reduction** with an answer that fits on one slide. Worksheet 6, assignment 1 (PRF gives a MAC) is a ready-made practice case, see the [reductions cookbook](/exam/reductions). *(Lecture 2, 01:25:41)*
- The teacher said the attack on ECBC-MAC re-encrypting under the same key is "maybe" part of the worksheets (it is not in worksheet 6), and told students to work out the length extension on the nested construction by hand. *(Lecture 6, 01:25:02 and 01:03:17)*
- CMAC key derivation: "We don't have to learn this", only remember that it computes over a Galois field. *(Lecture 7, 00:19:07 and 00:20:12)*
- Exam problems are simpler than the worksheets. *(Lecture 12, 01:42:49)* Know the game, each construction's idea, and the one attack that explains why each design choice exists.

:::

## Problem setup and syntax
<span class="exam-tag must">Must know</span>

Alice sends a message to Bob over an insecure channel. Privacy is out of scope. Bob wants assurance that the message really came from Alice and arrived as she intended. Alice and Bob share a secret key.

**Definition (MAC).** Let $\mathcal M$ be the message space, $\mathcal H$ the hash (tag) space and $\mathcal K$ the key space. A MAC over $(\mathcal K, \mathcal M, \mathcal H)$ is a pair $\mathrm{MAC} = (S, V)$ with

- $S : \mathcal K \times \mathcal M \to \mathcal D(\mathcal H)$, a possibly randomized **signing** algorithm, and
- $V : \mathcal K \times \mathcal M \times \mathcal H \to \{\mathrm{true}, \mathrm{false}\}$, a deterministic **verification** algorithm,

such that $V(k, m, S(k,m)) = \mathrm{true}$ with probability one for all $k, m$.

This is only syntax. A $V$ that always returns true satisfies it, so security needs a game. If $S$ is deterministic, the verifier recomputes $S(k, m)$ and compares tags.

::: lecture Lecture 6, 00:43:05

"Signing" is only a name: do not confuse MACs with digital signatures. Signatures are public-key primitives with broader guarantees and come at the end of the course. The word "tag" is used for the output to tell it apart from the output of a hash function. *(00:42:04 on the naming.)*

:::

## The existential forgery game
<span class="exam-tag must">Must know</span>

**Existential forgery attack game** between a challenger and an adversary $A$, in the slides' notation:

1. The challenger samples $k \xleftarrow{R} \mathcal K$.
2. The adversary chooses the number of rounds $N$.
3. In each round $i = 1, \dots, N$ the adversary sends a message $m_i$ and receives $t_i = S(k, m_i)$.
4. The adversary outputs $(m_{N+1}, t_{N+1}) \notin \{(m_1, t_1), \dots, (m_N, t_N)\}$ and wins if $V(k, m_{N+1}, t_{N+1}) = \mathrm{true}$.

<GameStepper game="mac" />

**Advantage:** $\mathrm{Adv}_{\mathrm{EF}}(\mathrm{MAC}, A) = \Pr[A \text{ wins}]$. A MAC is **$\varepsilon$-secure** if $\mathrm{Adv}_{\mathrm{EF}}(\mathrm{MAC}, A) \le \varepsilon$ for every efficient $A$.

Two differences from the CPA game of the [modes page](/topics/04-modes-of-operation): there is no secret bit, so the baseline is $0$, not $\tfrac12$; and the adversary builds an object (a tag) instead of guessing.

::: lecture Lecture 6, 00:46:28

Replaying a seen pair would be trivial, so the forgery must be new. New means the **pair** is new: either a valid tag on an unseen message, or a new valid tag on a seen message. The second case exists only when signing is randomized, because then one message has many valid tags. Guessing a tag at random has a non-zero but negligible success probability, which is why the advantage is just the winning probability. *(Also 00:47:14 and 00:48:02.)*

:::

The teacher's intuition: a tag should be hard to forge without the key, and a tampered message should not be accepted with the old tag (00:48:42 to 00:49:26).

## A PRF is a MAC: the reduction
<span class="exam-tag must">Must know</span>

This is worksheet 6, assignment 1, not covered in the slides. Let $F : \mathcal K \times \mathcal M \to \mathcal H$ be a PRF. Define $S(k,m) = F(k,m)$, and $V(k,m,t)$ accepts iff $F(k,m) = t$ (deterministic MAC).

**Claim.** If $F$ is an $\varepsilon$-secure PRF, the MAC is $\delta$-secure with $\delta = 2\varepsilon + \frac{1}{|\mathcal H|}$.

Intuition: a truly random function gives a forger nothing, since the tag of an unseen message is a uniform value that the forger can only guess, with probability $\frac{1}{|\mathcal H|}$.

**The reduction.** Let $B$ be an EF adversary with advantage $\delta$. Build a PRF adversary $A$ that runs $B$ as a black box and answers "fake" (real $F$) or "rand" (random function):

1. $A$ asks $B$ for $N$ and announces $N + 1$ queries to its own PRF challenger.
2. For each message $m_i$ from $B$, $A$ forwards it to its challenger and returns the answer $y_i$ to $B$ as the tag.
3. $B$ outputs a forgery $(m, t)$. The pair is new. A deterministic MAC has only one valid tag per message, so a *winning* forgery uses a new message, but $B$ may still output a seen message with a wrong tag. $A$ queries $m$, gets $y$, and answers "fake" if $y = t$, else "rand".

**Probabilities.**

- *Challenger is fake* (probability $\tfrac12$): every $y_i = F(k, m_i) = S(k, m_i)$, so $B$ plays the real EF game. With probability at least $\delta$ it forges, then $y = t$ and $A$ is right. So $\Pr[A \text{ wins} \mid \text{fake}] \ge \delta$.
- *Challenger is rand* (probability $\tfrac12$): if $m$ is new, $y$ is uniform and independent of everything $B$ saw, so $\Pr[y = t] = \frac{1}{|\mathcal H|}$. If $m$ was queried before, $y$ is that earlier answer, which differs from $t$ because the pair is new, so $A$ is right. $A$ is wrong only when $y = t$. So $\Pr[A \text{ wins} \mid \text{rand}] \ge 1 - \frac{1}{|\mathcal H|}$.

Together,
$$
\Pr[A \text{ wins}] \ge \tfrac12 \delta + \tfrac12\Bigl(1 - \tfrac{1}{|\mathcal H|}\Bigr) = \tfrac12 + \tfrac{\delta}{2} - \tfrac{1}{2|\mathcal H|}.
$$
So $A$ has PRF advantage (winning probability minus $\tfrac12$, as defined at the start of worksheet 3) at least $\frac{\delta}{2} - \frac{1}{2|\mathcal H|}$. This is at most $\varepsilon$, so $\delta \le 2\varepsilon + \frac{1}{|\mathcal H|}$.

The worksheet solution contains small slips (the second case is labelled "fake" twice, and the target advantage is left as "$\varepsilon = \dots$"). The structure above is what it intends.

## MACs from hash functions
<span class="exam-tag must">Must know</span>

**Idea:** the tag is a hash of a string built from $k$ and $m$ in some deterministic way. The lecture calls the whole class "HMAC" (a MAC from a hash function) and then presents the HMAC standard as one member.

- **Secret prefix, $S(k,m) = h(k \| m)$.** Not generally secure. If $h$ is built by Merkle-Damgård (even SHA-2) it falls to **length extension**: the adversary queries $m$, then outputs a forgery on an extension of $m \| \text{padding}$ whose tag it computes from the old tag without knowing $k$. It is secure with a sponge hash, hence KMAC (Keccak-based MAC). Filling in this attack is part of homework 2, see [homeworks](/exam/homeworks).
- **Secret suffix, $S(k,m) = h(m \| k)$.** Length extension does not help here, but a known collision $h(m_1) = h(m_2)$ does. If the hash chains of $m_1$ and $m_2$ end in the same state, any common suffix (including $k$) gives the same tag. One query for $m_1$ then forges $m_2$.

::: lecture Lecture 6, 00:57:50

Why not simply rely on collision resistance? A good MAC should force the adversary to **observe many tags**. With $h(m \| k)$ the adversary can search for a collision offline, without talking to the challenger, and then needs a single query. Hash functions and MACs make different demands, so basing a MAC on collision resistance is "too strong of an assumption" (00:58:46). Tags of $h(k \| m)$ need not leak the key, since $h$ is one-way (00:51:31).

:::

**HMAC.** The ideal form uses two independent keys: $S(k_1, k_2, m) = h(k_2 \| h(k_1 \| m))$. Known collisions do not help, because the unknown secret is prepended to what the adversary controls. Length extension fails, because appending $a$ to $m$ changes the **inner** hash input, so the observed tag is not a valid chain state for the extended message.

Two independent keys double the key length. The standard uses one master key $k$ and derives an inner and an outer key by XOR with fixed constants. In outline (the algorithm on the slide): let $j$ be the block length of the compression function, hash $k$ if it is longer than $j$, zero-pad it to $j$, then

$$
\begin{aligned}
k_i &= k \oplus \mathrm{ipad}, \qquad k_o = k \oplus \mathrm{opad}, \\
S_{\mathrm{HMAC}}(k, m) &= h\bigl(k_o \,\|\, h(k_i \,\|\, m)\bigr),
\end{aligned}
$$
where $\mathrm{ipad}$ is the byte `0x36` and $\mathrm{opad}$ the byte `0x5c`, each repeated to the key length. HMAC is deterministic, so verification recomputes the tag.

- The proof relies on the compression function behaving as a PRF even under related-key attacks. It does **not** assume collision resistance.
- Used widely in SSH, TLS and IPsec.

::: lecture Lecture 6, 01:03:49

The proof also works for related subkeys, so one master key is enough (01:03:57). The constants are chosen so that the inner and outer keys "look very different", but they are still easily derived from the same master (01:04:37 to 01:05:02). The verification goes as for any deterministic MAC (01:06:22).

:::

## Vanilla CBC-MAC and prefix-free security
<span class="exam-tag must">Must know</span>

Run CBC with $IV = 0$ over the padded message and output the last block as the tag. The last block depends on every input bit. This is **vanilla CBC-MAC**, and it is insecure.

**Forgery with one query.** Query the zero block $0^\ell$ and receive $t_1 = E(k, 0^\ell)$. Submit the two-block message $0^\ell \| t_1$ with tag $t_1$. The chain gives $y_1 = E(k, 0^\ell) = t_1$, and the second block input is $y_1 \oplus t_1 = 0^\ell$, so the final tag is $E(k, 0^\ell) = t_1$. The probability of success is 1.

<GameStepper game="cbc-mac-forgery" />

::: lecture Lecture 6, 01:11:36

The teacher had students find the forgery themselves. The forged message is an **extension** of the queried one, and that is the only weakness (01:15:15 to 01:15:30). Intuition (01:17:13 to 01:21:15): the block cipher acts as a randomizer, so the adversary can predict the last output only if it has seen that input before. To force the last input it must control the chaining value, and this value is also a block cipher output, which it has seen only if it queried a prefix.

:::

**Definition.** An adversary is **prefix-free** if no message it queries, including the final forgery, is a proper prefix of another message of the same game.

**Theorem 1.** If the block cipher is $\varepsilon$-secure with negligible $\varepsilon$, vanilla CBC-MAC is $\delta$-secure with negligible $\delta$ for prefix-free adversaries. Real adversaries are not prefix-free, so the next two constructions repair this.

## ECBC-MAC
<span class="exam-tag must">Must know</span>

**ECBC-MAC** (encrypted CBC-MAC) uses a key pair $(k_1, k_2)$. Pad the message to a multiple of $\ell$, run the CBC chain under $k_1$ ($y_1 = E(k_1, x_1)$, $y_i = E(k_1, y_{i-1} \oplus x_i)$), and output the **re-encrypted** last block

$$
S_{\mathrm{ECBC}}((k_1, k_2), m) = E(k_2, y_j).
$$

It is deterministic. The padding **must be injective**: different messages must stay different after padding. A block-aligned message therefore gets a full extra block of padding.

- *Why re-encryption helps.* The value $y_j$ never appears as an output, so seeing tags does not reveal the chaining values an attacker would need to control the last block (01:22:47 to 01:24:11).
- *Why $k_2 \ne k_1$.* Re-encrypting under the same key fails for the same reason as the nonce-based CBC with one key, see the [modes page](/topics/04-modes-of-operation#nonce-based-cbc) (01:24:16 to 01:24:45).
- *Why injective padding.* Pad only unaligned messages with $10^*$, and the adversary queries a short message, then submits its padded form as a full-block message. This is a different message with the same chain and tag (01:25:29 to 01:26:43).

**Theorem 2.** Let $E$ be an $\varepsilon$-secure block cipher with block space $\mathcal X$, messages of at most $n$ blocks, and adversaries playing at most $N \ge 1$ rounds. Then ECBC-MAC with injective padding is $\delta$-secure for
$$
\delta = 2\varepsilon + O\!\left(\frac{(Nn)^2}{|\mathcal X|}\right).
$$

**The bound is tight.** If $S(k,m) = S(k,m')$ and both lengths are multiples of the block length, then $S(k, m \| x) = S(k, m' \| x)$ for every $x$, since the chains merged. A birthday attack with about $\sqrt{|\mathcal X|}$ queries finds such a pair $m, m'$ (both get queried during the search). Then the adversary queries $m \| x$ for a fresh $x$ and forges on $m' \| x$ with the same tag.

::: lecture Lecture 6, 01:29:26

This is an **online** birthday attack: the adversary queries many messages until two tags collide, then extends both by the same new block, queries one extension and submits the other as the forgery. Security therefore degrades with the number of blocks seen (01:27:20 to 01:27:55). The transcript's wording swaps the capital and small $n$ of the slide; follow the slide: $N$ rounds, $n$ blocks per message.

:::

CBC-MAC is standardized by ANSI and widely used in banking and retail. The padding in practice: append $10^*$, with a new block if the length is a multiple of the block size.

## CMAC
<span class="exam-tag idea">Know the idea</span>

CMAC is the NIST-standardized variant. It uses a single master key and needs no extra padding block for aligned messages. It rests on vanilla CBC-MAC being secure for prefix-free adversaries.

**Idea.** Before signing, change the message so that one message being a prefix of another becomes negligibly likely: XOR the last block with a mask. The mask can be neither random (the verifier could not recompute it) nor public (the adversary sees it and can again make its queries prefix-related). So it must be secret and **derived from the key**.

**Construction.** $\mathrm{CMAC\text{-}Keygen}(k)$ gives subkeys $k_0 = k$, $k_1$, $k_2$. Then:

- if $|m|$ is a multiple of $\ell$: XOR the last block with $k_1$;
- otherwise: pad with $10^*$ and XOR the last block with $k_2$;
- return the vanilla CBC-MAC of the result under $k_0$.

The two subkeys make the padded and the aligned case differ: the short message padded to a full block would be an aligned message in a forgery, but it then uses $k_1$ instead of $k_2$, so the tag no longer matches.

**Subkeys.** $M = E(k, 0^\ell)$, then $k_1 = x \cdot M$ and $k_2 = x^2 \cdot M$ in $GF(2^{128})$ modulo $x^{128} + x^7 + x^2 + x + 1$: shift left by one bit, and XOR with a constant when the top bit was set. Do not memorize this, only remember that Galois field arithmetic is used.

::: lecture Lecture 7, 00:08:29

The teacher built CMAC by first showing why the obvious fixes fail. A random mask must be sent to the verifier. Then the adversary queries the zero block, sees the mask $R$, knows the CBC input was $R$, and starts its forgery message with $R$: prefix-related again. Hence the mask comes from the shared secret (00:10:22), and the key is expanded into $k_0$ for the chain and $k_1, k_2$ as masks (00:11:06 to 00:12:37). Using two subkeys avoids the extra full padding block, so CMAC's padding is not injective in general (00:15:17 to 00:15:52).

:::

CMAC comes with a security theorem whose proof is beyond the lecture (Lecture 7, 00:20:29).

## One-time MACs
<span class="exam-tag must">Must know</span>

A **one-time existential forgery game** is the EF game with a single query: the challenger samples $k$, the adversary sends $m$ and receives $S(k, m)$, then outputs $m' \ne m$ and a tag $t$. It wins if $V(k, m', t) = \mathrm{true}$. A MAC is **$\varepsilon$-one-time secure** if every efficient adversary wins with probability at most $\varepsilon$. Two observed pairs may already break such a MAC.

**Modular polynomial MAC.** Let $p > 2^\ell$ be prime, $\mathcal H = \mathbb Z_p$, $\mathcal K = \mathbb Z_p^2$. Read blocks as numbers mod $p$. For $m = m_1 \| \cdots \| m_j$ define
$$
\begin{aligned}
P_m(y) &= y^{j+1} + m_j y^j + \dots + m_1 y, \\
S((a, b), m) &= P_m(a) + b \pmod p.
\end{aligned}
$$
Example from the lecture: $p = 17$, key $(2, 3)$, message $(3, 8)$. Then $P(y) = y^3 + 8y^2 + 3y$, $P(2) = 46 \equiv 12$, and the tag is $12 + 3 = 15$.

This is the core of **Poly1305** (Lecture 7, 00:23:52). **GHASH**, used in GCM, is the same idea with arithmetic in $GF(2^{128})$ (00:40:49).

::: lecture Lecture 7, 00:30:39

Why the constant $b$? Without it, query one zero block: $P(y) = y^2$, tag $a^2$. Three zero blocks give $P(y) = y^4$ and tag $a^4 = (a^2)^2$, which the adversary computes from the observed tag without knowing $a$. The key part $b$ acts as a random mask on the polynomial value (00:36:33). It masks only once: two queries (the block $1$ and the block $0$) give $a^2 + a + b$ and $a^2 + b$, whose difference is $a$, and then $b$ follows (00:37:51 to 00:40:25). So it is exactly a one-time MAC.

:::

### Worksheet 6, assignment 2: why prime modulus

Replace $p$ by $N = 2^{128}$ (keys, blocks and tag computed mod $2^{128}$). The adversary queries the block $0$, gets $t = a^2 + b$, and forges $(2^{127}, t)$. Then $S((a,b), 2^{127}) = a^2 + 2^{127} a + b$, and $2^{127} a \equiv 0 \pmod{2^{128}}$ whenever $a$ is even, so the tag is accepted with probability $\tfrac12$. Multiplication by $2^{127}$ acts as a shift: the product is $2^{127}$ if $a$ is odd and $0$ if even.

## Carter-Wegman MACs
<span class="exam-tag must">Must know</span>

A one-time MAC is cheap but unusable for many messages. **Carter-Wegman** turns it into a many-time MAC. Let $E$ be a block cipher over $(\mathcal K_1, \mathcal H)$ and $\mathrm{MAC}_{ot} = (S_{ot}, V_{ot})$ a one-time MAC over $(\mathcal K_2, \mathcal M, \mathcal H)$. The CW MAC has key $(k_1, k_2)$ and

$$
S((k_1, k_2), m) = \bigl(r,\; E(k_1, r) \oplus S_{ot}(k_2, m)\bigr), \quad r \xleftarrow{R} \mathcal H,
$$
$$
V((k_1, k_2), m, (r, t)) = V_{ot}\bigl(k_2, m, E(k_1, r) \oplus t\bigr).
$$

::: lecture Lecture 7, 00:43:54

The mask $E(k_1, r)$ must be specific to each message, otherwise the adversary could XOR tags and cancel it. It must depend on something Bob receives, here $r$, and stay hidden, so it is a block cipher output under a secret key. The adversary never sees a one-time tag, so the one-time limit is not hit. This is the course's **first randomized MAC** (00:46:57): one message has many valid tags. The advantage is speed: the cheap polynomial runs over the whole message, and the expensive block cipher is called once, on one block (00:47:30 to 00:49:11). A CBC-based MAC calls the block cipher on every block.

:::

### Worksheet 6, assignment 3: broken randomness

Use the modular version, $S = (r, E(k_1, r) + S_{ot}((a,b), m) \bmod p)$. Suppose the randomness always returns the same $r_0$. Then the mask $E(k_1, r_0)$ is the same in every tag and cancels in a difference. The adversary queries the block $0$ and the block $1$, receives $t_0 = E(k_1, r_0) + a^2 + b$ and $t_1 = E(k_1, r_0) + a^2 + a + b$, and computes $a = t_1 - t_0$. It then forges $m = 2$ (a single block, never queried) with tag $(r_0, t_1 + a)$. The unmasked value is $a^2 + 2a + b = S_{ot}((a,b), 2)$, so $V$ accepts with probability 1. (The worksheet solution names the two tags $t_1$ twice; the first one is $t_0$.) Lesson: the fresh $r$ is what protects the one-time MAC.

Practice: [worksheet 6](/exam/worksheets/ws6).

## Pitfalls
<span class="exam-tag must">Must know</span>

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
