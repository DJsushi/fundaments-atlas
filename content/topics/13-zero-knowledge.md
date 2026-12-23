---
title: Zero-knowledge proofs
description: Interactive proofs, sigma protocols, Schnorr identification and Fiat–Shamir. Not examined in 2026.
---

# Zero-knowledge proofs

<ExamFilter />

**TL;DR**

- Peggy wants to prove to Victor that she knows a secret (the secret key that belongs to her public key) without handing the secret over. A protocol where the two parties talk back and forth to do this is an **interactive proof system**. It must accept honest runs (**completeness**) and reject cheaters (**soundness**).
- **Zero knowledge** means Victor learns nothing from the conversation that he could not have worked out from the public key alone. The test is a **simulator**: a program that produces fake conversations without knowing the secret.
- **Fiat–Shamir** (square roots modulo $N$) is perfectly zero knowledge, but a cheater survives one round with probability $\tfrac12$, so it needs many rounds. **Schnorr** (discrete logarithm) needs one round, but is only known to be zero knowledge against an honest Victor.
- Both protocols have three moves: commitment, challenge, response. They are **sigma protocols**. The **Fiat–Shamir trick** replaces Victor's challenge by a hash. That turns Schnorr identification into the Schnorr signature of the [digital signatures](/topics/12-digital-signatures) page.

::: exam

- **Zero-knowledge proofs are not examined in 2026.** The teacher said this topic was an optional lecture and <span class="lec" tabindex="0" data-t="Lecture 12, 01:41:16">was skipped this semester</span>. <span class="lec" tabindex="0" data-t="Lecture 11, 00:06:35">Lecture 11 said the same</span>: self-study, not examined.
- This page covers the 2025 recording `lecture_13_2025`, the only lecture on the topic. Read it for curiosity, and for context: the Schnorr signature on the signatures page is exactly Schnorr identification plus the Fiat–Shamir trick.
- Nothing here needs to be memorized. The general exam remarks (<span class="lec" tabindex="0" data-t="Lecture 12, 01:42:54">problems simpler than the worksheets</span>, some questions ask you to think) are in the [exam guide](/exam-guide).

:::

## Authentication and interactive proofs
<span class="exam-tag skip">Don't memorize</span>

**The problem.** Peggy says "I am Peggy", and Victor answers "prove it". Peggy must show she holds a secret without letting anyone (Victor, an eavesdropper) copy it. In these protocols Peggy is the **prover** and Victor is the **verifier**.

### A first attempt: challenge–response

The simplest answer is **challenge–response**. Peggy and Victor share a secret key $k$ of a symmetric cipher. Victor sends a fresh random number $r$ (the *nonce*, a number used once). Peggy answers with an encryption of $r$ followed by some random padding $r'$ of her own. Victor decrypts and checks that $r$ is at the start.

::: definition Challenge–response with a symmetric key (slides)

1. Victor sends a random nonce $r$.
2. Peggy sends $x = E(k,\, r \,\|\, r')$ with her own random $r'$. ($\|$ is concatenation: $r$, then $r'$.)
3. Victor decrypts $x$ with $k$ and checks that $r$ is a prefix.

:::

A recording of this exchange is useless to an eavesdropper: next time Victor picks a fresh $r$, so the old answer no longer fits. Fresh random challenges stop **replays** of recorded answers.

But this protocol is not **zero knowledge**. A dishonest Victor can pick his challenges on purpose, and every answer is a ciphertext under Peggy's key. He uses her as an *encryption oracle*.

::: lecture 2025 lecture 13, 00:07:46

Each answer tells a false Victor something about the key. If the cipher is secure, perhaps only a negligible amount, but not nothing. The teacher says the point of the lecture is protocols where an impostor Victor learns nothing at all, not even a negligible amount. In such a protocol Victor <span class="lec" tabindex="0" data-t="2025 lecture 13, 00:09:37">"wouldn't even need to bother interacting with Peggy"</span>, because the talk gives him no information he could not compute alone.

:::

### Interactive proof systems

The general idea is easiest to see in the formal setting.

::: definition Interactive proof system (IPS)

An **interactive proof system** is a protocol between a prover $P$ and a verifier $V$. Both get an input string and exchange messages. At the end $V$ outputs *accept* or *reject*. The protocol also says what private computations each party must do to produce its messages.

Either party may be **dishonest**: it may deviate from those prescribed computations. In the cryptographic setting the input is Peggy's **public key** $k_p$, and the task is to show that she holds the matching secret key $k_s$.

:::

### The colour-blind puzzle

Before the formal definitions, the teacher gave a puzzle that shows the flavour.

::: lecture 2025 lecture 13, 00:09:53

The teacher plays a <span class="lec" tabindex="0" data-t="2025 lecture 13, 00:11:06">colour-blind verifier</span> who sees a red sheet and a green sheet as identical. Peggy writes 1 and 2 on the backs, shuffles behind her back, and the verifier asks which sheet is the 1. Peggy can answer correctly every time only if she really sees the colours. One correct answer could be luck (50%).

Repeating the round $n$ times pushes the cheating probability to <span class="lec" tabindex="0" data-t="2025 lecture 13, 00:14:16">$(\tfrac12)^n$</span>. And the verifier learns only that the colours differ, never which sheet is red. Zero-knowledge protocols have the same flavour: Peggy cannot answer unless she knows the secret or is lucky, and repetition removes the luck.

:::

For example, after 10 rounds a cheater who has to guess survives with probability $(\tfrac12)^{10} = \tfrac1{1024}$, less than 0.1%.

## Completeness, soundness and zero knowledge
<span class="exam-tag skip">Don't memorize</span>

**The problem.** "Peggy proves she knows the secret" needs a precise meaning. Three questions arise. Does an honest Peggy get accepted? Does a cheater get rejected? Does Victor learn nothing extra?

### Completeness and soundness

The first two questions are answered by a margin of error $p$.

::: definition Completeness and soundness

Fix an error margin $p < \tfrac12$. An IPS must satisfy:

- **Completeness:** there is an honest prover $P_h$, who knows the secret key, such that $I[P_h, V_c](k_p)$ accepts with probability at least $1 - p$.
- **Soundness:** there is a capable (honest) verifier $V_c$ such that every prover $P$ that does not know the secret key is rejected, $I[P, V_c](k_p) = \text{reject}$, with probability at least $1 - p$.

Here $I[P, V]$ is the protocol $I$ run with prover $P$ and verifier $V$.

:::

Any margin strictly below $\tfrac12$ is enough. Repeating the protocol shrinks the margin exponentially, as in the puzzle.

::: lecture 2025 lecture 13, 00:20:01

The teacher stresses that it is the margin $p < \tfrac12$ that matters, not zero. The first thing to check for any new protocol is the <span class="lec" tabindex="0" data-t="2025 lecture 13, 00:51:46">sanity check</span>: two honest parties must always end in accept.

:::

### Zero knowledge and the simulator

The third question is the new one. "Victor learns nothing" is hard to state, because he does learn *something*: he sees the messages. The trick is to compare with a world where the secret is absent.

The idea: if a program that does **not** know the secret can produce conversations that look exactly like real ones, then real conversations cannot contain the secret. Such a program is a **simulator**. The conversation, with every message and its direction, is called a **transcript**.

::: definition Honest-verifier zero knowledge (HVZK)

The protocol is HVZK if a randomized polynomial-time algorithm $\mathrm{Sim}$ exists such that, given only $k_p$, it outputs a transcript whose distribution is *identical* to the distribution of real transcripts of $I[P, V_h](k_p)$. ($V_h$ is an honest verifier.)

:::

What this means: whatever an observer computes from real transcripts, the observer can compute equally well from simulated ones, which were made without the secret. So the transcript carries no information beyond the public key and the protocol description.

::: definition Perfect zero knowledge (pZK)

Same definition, but for *every* verifier $V$, including a dishonest one. For each $V$ there is a simulator whose output has the distribution of the real transcripts of $I[P, V](k_p)$.

:::

Only the order of quantifiers changes: in HVZK one simulator for the honest verifier, in pZK a simulator for each verifier.

::: pitfall

HVZK protects only against an eavesdropper who watches honest runs. A dishonest Victor, who chooses his messages to extract information, is not covered. That is why pZK is the stronger property.

:::

::: lecture 2025 lecture 13, 00:24:17

The teacher calls HVZK <span class="lec" tabindex="0" data-t="2025 lecture 13, 00:24:17">weaker than true zero knowledge</span>, because Peggy cannot assume that Victor follows the protocol. In an RSA-based example, Victor sends $M^e$ and Peggy returns the $e$-th root. A simulator exists, but only against honest Victors.

A trick common to all the simulators in this lecture: <span class="lec" tabindex="0" data-t="2025 lecture 13, 00:36:59">the simulator does not produce the transcript in protocol order.</span> It samples one message first, then computes the other so that the pair has the right distribution. A dishonest Victor can break this, for instance by <span class="lec" tabindex="0" data-t="2025 lecture 13, 00:45:52">sending a number whose square root the simulator would have to compute</span>.

:::

## The Fiat–Shamir identification protocol
<span class="exam-tag skip">Don't memorize</span>

**The problem.** Give Peggy a way to prove she knows a square root, without revealing it, and with a fully zero-knowledge guarantee.

### The idea

Take a public number $k_p$ that is a square modulo a composite $N = pq$. Computing a square root modulo $N$ is easy if you know the factors $p$ and $q$ and hard otherwise. Peggy's secret is a square root of $k_p$. She proves she knows it by answering a random question that she could only answer with the root, but whose answer does not reveal the root.

Two terms. $\mathbb Z_N^\times$ is the set of numbers modulo $N$ that have a multiplicative inverse (the numbers sharing no factor with $N$). A **commitment** is a value sent first, to fix a choice before seeing the question.

### A small example

Take $N = 15 = 3 \cdot 5$ (far too small to be secure, since anyone can factor 15). Let $k_s = 2$ and $k_p = k_s^2 = 4$.

- Peggy picks $r = 7$ and sends $y = 7^2 = 49 \equiv 4 \pmod{15}$.
- If Victor sends $c = 0$, Peggy sends $z = 7$. Check: $z^2 = 49 \equiv 4 = y$. Accepted.
- If Victor sends $c = 1$, Peggy sends $z = 7 \cdot 2 = 14$. Check: $z^2 = 196 \equiv 1$, and $y \cdot k_p = 4 \cdot 4 = 16 \equiv 1$. Accepted.

Peggy's $z$ is $r$ or $r \cdot k_s$. Neither one alone gives away $k_s$.

### The protocol

::: definition Fiat–Shamir identification

Security rests on the hardness of square roots modulo a composite $N = pq$ whose factorization stays secret. The public key is $(N, k_p)$ with $k_p = k_s^2 \bmod N$. The secret key is $k_s$ (and the factorization). Each round has three messages:

1. Peggy samples $r \in \mathbb Z_N^\times$ and sends the **commitment** $y = r^2 \bmod N$.
2. Victor sends a random **challenge bit** $c \in \{0, 1\}$.
3. Peggy sends the **response** $z = r \cdot k_s^{\,c} \bmod N$.

Victor checks $z^2 \equiv y \cdot k_p^{\,c} \pmod N$. Repeat $k$ times, accept only if every round passes.

:::

Completeness is one line: $z^2 = r^2 k_s^{2c} = y\, k_p^c$.

### Soundness: why a cheater survives only half the time

A cheating Peggy who guesses $c$ *before* sending $y$ can win the round.

- For $c = 0$ she picks $z$ and sets $y = z^2$.
- For $c = 1$ she picks $z$ and sets $y = z^2 k_p^{-1}$.

She cannot prepare for both, since answering both challenges for one $y$ would reveal a square root of $k_p$. Victor's coin is fair, so she survives a round with probability $\tfrac12$, and $k$ rounds with $2^{-k}$.

In the small example, a cheater who bets on $c = 1$ picks $z = 2$ and sets $y = z^2 k_p^{-1}$. Since $4 \cdot 4 \equiv 1$, we have $k_p^{-1} = 4$, so $y = 4 \cdot 4 \equiv 1$. If Victor really sends $c = 1$, the check passes: $z^2 = 4$ and $y \cdot k_p = 1 \cdot 4 = 4$. If he sends $c = 0$, she is caught, since $z^2 = 4 \ne 1 = y$.

::: lecture 2025 lecture 13, 00:58:11

A single round is a weak authentication protocol, with a 50% chance for the impostor. <span class="lec" tabindex="0" data-t="2025 lecture 13, 01:06:41">Repeating about 100 times</span> makes cheating "quite unlikely", the same idea as the red and green sheets.

The teacher also explains why $c = 0$ is ever needed: it forces $y$ to be a genuine square of a number Peggy knows, so she cannot pick $y$ strategically. The teacher first suggests that <span class="lec" tabindex="0" data-t="2025 lecture 13, 00:53:59">a fixed $y = 1$ lets Peggy cheat</span>, then <span class="lec" tabindex="0" data-t="2025 lecture 13, 00:56:09">corrects this</span>: with $y = 1$ and $c = 1$, Victor demands a square root of $k_p$. <span class="lec" tabindex="0" data-t="2025 lecture 13, 01:02:10">The guessing argument above</span> is the one the teacher gives.

:::

### Zero knowledge

**HVZK.** The simulator picks a random bit $c$ and a random $z \in \mathbb Z_N^\times$. It then sets $y = z^2$ (if $c=0$) or $y = z^2 k_p^{-1}$ (if $c=1$). Its triples $(y, c, z)$ have the real distribution:

- $c$ is uniform.
- $z = r k_s^c$ is uniform, because multiplying by a fixed invertible number is a bijection on $\mathbb Z_N^\times$.
- $y$ is then determined by the verification equation.

In the example, the simulator picks $c = 1$ and $z = 2$, and outputs $(y, c, z) = (1, 1, 2)$. A real run with $r = 1$ and $c = 1$ gives the very same triple: $y = 1$, $z = 1 \cdot 2 = 2$. The simulator never used $k_s$.

**Perfect ZK.** Against a dishonest Victor the simulator uses $V$ as an oracle (a black box it can query). It simulates a transcript, asks $V$ which challenge it would send for that $y$, and keeps the transcript only if $V$ says the same $c$. Otherwise it starts again. Since $y$ is independent of $c$, a match happens with probability about $\tfrac12$ per attempt, so a few tries suffice.

::: pitfall

The oracle argument is a sketch. The teacher hand-waves the probability details, and a full proof needs more computation. Do not treat this paragraph as a complete proof.

:::

::: lecture 2025 lecture 13, 01:11:19

The teacher concludes that Fiat–Shamir is perfect zero knowledge, but sweeps <span class="lec" tabindex="0" data-t="2025 lecture 13, 01:12:44">"probabilistic arguments" under the rug</span> and says <span class="lec" tabindex="0" data-t="2025 lecture 13, 01:15:35">a full proof needs more computation</span>. In practice, the teacher says, Fiat–Shamir is mostly a textbook protocol: <span class="lec" tabindex="0" data-t="2025 lecture 13, 01:16:04">the need to repeat it many times is troublesome</span>.

:::

## Schnorr's protocol
<span class="exam-tag skip">Don't memorize</span>

**The problem.** Fiat–Shamir needs about 100 rounds because its challenge is a single bit. Can one round be enough?

### The idea

Use a challenge from a huge set, so guessing it is hopeless. The hard problem is now the **discrete logarithm**: given $b$ and $b^x$, find $x$ (see [Discrete log and Diffie–Hellman](/topics/10-discrete-log)). Peggy proves she knows $x = k_s$. She sends a masked version of $k_s$, where the mask is a fresh random number $r$ (the nonce).

### A small example

Work in the integers modulo 11. The number $b = 3$ has order $q = 5$: $3^1, 3^2, 3^3, 3^4, 3^5 \equiv 3, 9, 5, 4, 1 \pmod{11}$. Let $k_s = 2$ and $k_p = 3^2 = 9$.

- Peggy picks $r = 4$ and sends $y = 3^4 \equiv 4$.
- Victor sends $c = 2$.
- Peggy sends $z = k_s c + r = 4 + 4 = 8 \equiv 3 \pmod 5$. (Exponents are computed modulo $q = 5$.)
- Check: $b^z = 3^3 \equiv 5$, and $y \cdot k_p^c = 4 \cdot 9^2 = 4 \cdot 81 \equiv 4 \cdot 4 = 16 \equiv 5 \pmod{11}$. Equal, so accepted.

If Peggy had skipped the mask and sent $c \cdot k_s = 4$, Victor would compute $4 \cdot c^{-1} = 4 \cdot 3 = 12 \equiv 2 \pmod 5$ (because $2 \cdot 3 \equiv 1$). That is the secret key.

### The protocol

::: definition Schnorr identification

Parameters: a group $G$ and a generator $b$ of a subgroup of prime order $q$ (an elliptic-curve group works too). The secret key is $k_s \in \mathbb Z_q$ and the public key is $k_p = b^{k_s}$.

1. Peggy samples a nonce $r \in \mathbb Z_q^\times$ and sends $y = b^r$.
2. Victor sends a uniformly random challenge $c \in \mathbb Z_q^\times$ (the slides sample both $r$ and $c$ from $\mathbb Z_q^\times$).
3. Peggy sends $z = k_s \cdot c + r \bmod q$.

Victor accepts iff $b^z \cdot (k_p^{\,c})^{-1} = y$ in $G$, that is, $b^z = y\, k_p^{\,c}$.

:::

Honest parties pass: $b^{k_s c + r} = (b^{k_s})^c\, b^r$.

### Why it works

- **The nonce $r$ masks the key.** Without $r$, Peggy would send $c \cdot k_s$, and Victor could invert $c$ and read off the key, as in the example. With $r$ uniform, <span class="lec" tabindex="0" data-t="2025 lecture 13, 01:19:08">$z$ is uniform in $\mathbb Z_q$</span>.
- **One round is enough.** To cheat, Peggy would need to guess $c$ among $q-1$ values, which is <span class="lec" tabindex="0" data-t="2025 lecture 13, 01:20:20">negligible</span>. If she commits to $y$ first and then sees $c$, she has to find $z$ with $b^z = y\,k_p^c$, which is <span class="lec" tabindex="0" data-t="2025 lecture 13, 01:21:28">a discrete logarithm problem</span>.
- **HVZK.** The simulator samples $c$ and $z$ uniformly and sets $y = b^z k_p^{-c}$.
- **Not known to be perfect ZK.** The oracle trick from Fiat–Shamir would now <span class="lec" tabindex="0" data-t="2025 lecture 13, 01:23:01">succeed with probability $1/|\mathbb Z_q^\times|$ per attempt</span>, so the simulator needs exponentially many tries.

::: pitfall

"Not known to be perfect ZK" does not mean "known to leak". There is no proof of zero knowledge against arbitrary verifiers, and no known attack either.

:::

::: lecture 2025 lecture 13, 01:22:47

The teacher says there is no proof that Schnorr is zero knowledge against arbitrary verifiers, but also <span class="lec" tabindex="0" data-t="2025 lecture 13, 01:23:35">no known attack</span>. The only restriction the teacher knows that gives pZK is a smaller challenge space, which then <span class="lec" tabindex="0" data-t="2025 lecture 13, 01:24:15">costs more iterations</span> to keep soundness.
:::

## Sigma protocols and the Fiat–Shamir trick
<span class="exam-tag skip">Don't memorize</span>

**The problem.** So far Victor must be present and contribute a random challenge. Can the proof be made non-interactive, so Peggy produces it alone, even tied to a message?

### The common shape

Both protocols above have the same three moves. The slides call this shape a **$\Sigma$-protocol** (sigma protocol).

::: definition Sigma protocol

1. Peggy computes a commitment $y$ from a commitment space.
2. Victor sends a random challenge $c$ from a challenge space.
3. Peggy answers $z = f(k_s, y, c)$, and Victor evaluates a deterministic check $g(k_p, y, c, z) \in \{\text{accept}, \text{reject}\}$.

:::

In Fiat–Shamir the challenge space is $\{0,1\}$. In Schnorr it is $\mathbb Z_q^\times$.

### The Fiat–Shamir trick

The only job of Victor is to supply an unpredictable challenge. A **hash function** (a public function that scrambles its input so that the output looks random and cannot be steered) can do that job. If Peggy computes the challenge as a hash of her own commitment, <span class="lec" tabindex="0" data-t="2025 lecture 13, 01:27:15">she cannot choose it strategically</span>, because the hash fixes it as soon as $y$ is fixed.

::: definition Fiat–Shamir trick (heuristic)

Remove Victor. Peggy derives the challenge herself as $c = h(y)$, a hash of her commitment. She cannot choose $c$ strategically. The proof becomes **non-interactive**: Peggy hands over $(y, z)$ and anybody can check $g(k_p, y, h(y), z)$.

Hashing the **message** too, $c = h(m \,\|\, y)$, makes the pair a signature on $m$:

$$
\sigma = (y, z), \qquad \text{verify: } g\bigl(k_p,\; y,\; h(m \,\|\, y),\; z\bigr) = \text{accept}.
$$

:::

::: pitfall

The hash is the only reason the challenge is trustworthy. The non-interactive version is secure only if the hash behaves like a random function. This is a heuristic, not a proof from the sigma protocol alone. <!-- TODO(verify): the "random function / random oracle" remark is standard textbook material, not stated in the lecture. Checked: slide 16 says only "secure hash function" and the teacher calls the trick a "heuristic" (01:27:46). -->

:::

### Schnorr signatures

Apply the trick to Schnorr. The nonce $r$ is chosen once per message, $y = b^r$ is the first half of the signature, the challenge is $h(m \,\|\, y)$, and $z = h(m\|y) \cdot k_s + r$. The verification equation is the same as in Schnorr identification. This is exactly the Schnorr signature of the digital signatures page. (That page writes $k, \kappa, \rho$ for $k_s, k_p, y$.)

::: lecture 2025 lecture 13, 01:30:19

The teacher notes that <span class="lec" tabindex="0" data-t="2025 lecture 13, 01:30:58">ECDSA also uses one nonce per message</span>. Leaving out $m$ gives an offline authentication, <span class="lec" tabindex="0" data-t="2025 lecture 13, 01:33:03">"a digital signature for free"</span> once $m$ is hashed in. The use of a hash for the challenge echoes the NSA-curve discussion: <span class="lec" tabindex="0" data-t="2025 lecture 13, 01:27:24">a value derived by hashing is hard to pick strategically</span>. The teacher also calls the trick <span class="lec" tabindex="0" data-t="2025 lecture 13, 01:27:46">a heuristic</span>.

:::

## Self-check

<RevealAll />

<details>
<summary>1. State completeness and soundness for an interactive proof system.</summary>

Completeness: an honest prover who knows the secret key is accepted by the capable verifier with probability at least $1-p$. Soundness: any prover without the secret key is rejected with probability at least $1-p$. Here $p < \tfrac12$, and repetition shrinks the margin.

</details>

<details>
<summary>2. What is the simulator in the definition of HVZK, and what does it show?</summary>

A randomized polynomial-time algorithm that takes only the public key and outputs transcripts distributed exactly like honest transcripts. Since it works without the secret, the real transcripts cannot leak anything about it beyond what the public key already gives.

</details>

<details>
<summary>3. Why does Fiat–Shamir identification need many rounds, and Schnorr only one?</summary>

Fiat–Shamir has a one-bit challenge, so a cheater who guesses the bit survives a round with probability $\tfrac12$. Schnorr's challenge is from $\mathbb Z_q$, so guessing succeeds with probability about $1/q$.

</details>

<details>
<summary>4. In Schnorr's protocol, what goes wrong if Peggy sends $c \cdot k_s$ instead of $k_s c + r$?</summary>

Victor knows $c$, so he divides it out modulo $q$ and learns $k_s$. The random $r$ masks the key and makes $z$ uniform.

</details>

<details>
<summary>5. How does the Fiat–Shamir trick turn Schnorr identification into a signature?</summary>

Set the challenge $c = h(m \,\|\, y)$ with $y = b^r$, answer $z = k_s c + r \bmod q$, and output $(y, z)$. The verifier recomputes $c$ and checks $b^z = y\,k_p^c$.

</details>

<details>
<summary>6. (Think) Why is the symmetric challenge–response protocol not zero knowledge?</summary>

A dishonest Victor can choose challenges and obtain ciphertexts under Peggy's key, an encryption oracle. These pairs are information that he could not compute from public data alone.

</details>

## Sources

- Slides: `12_ipzp_annotated` (the only version; slides 1–17). No worksheet for this topic.
- Lecture 13 (2025 recording, source "2025 lecture 13"): 00:07:46–00:09:37 (symmetric challenge–response, why not ZK), 00:09:53–00:14:16 (colour-blind puzzle), 00:19:58–00:20:30 (soundness, completeness), 00:23:51–00:25:53 (HVZK, simulator), 00:36:59 (simulator trick), 00:43:29–00:47:43 (perfect ZK), 00:47:59–00:52:16 (Fiat–Shamir setup, sanity check), 01:06:12–01:11:19 (Fiat–Shamir soundness and simulator), 01:11:50–01:16:04 (dishonest verifier, sketch), 01:16:44–01:24:39 (Schnorr), 01:24:48–01:33:18 (sigma protocols, Fiat–Shamir trick, Schnorr signatures).
- Exam remarks: `transcripts/EXAM_NOTES.md` (not examined: Lecture 12, 01:41:16; Lecture 11, 00:06:35; problems simpler than the worksheets: Lecture 12, 01:42:54).
