---
title: Zero-knowledge proofs
description: Interactive proofs, sigma protocols, Schnorr identification and Fiat–Shamir. Not examined in 2026.
---

# Zero-knowledge proofs

<ExamFilter />

**TL;DR**

- An **interactive proof system** lets a prover (Peggy) convince a verifier (Victor) that she knows a secret, for example the secret key behind a public key. It is judged by **completeness** (honest runs are accepted) and **soundness** (cheaters are rejected).
- **Zero knowledge** means the conversation reveals nothing the verifier could not have computed from the public key alone. The formal tool is a **simulator** that fakes transcripts without the secret.
- **Fiat–Shamir** (square roots modulo $N$) is perfect zero knowledge but needs many repetitions, because a cheater survives a round with probability $\tfrac12$. **Schnorr** (discrete logarithm) needs one round, but is only known to be honest-verifier zero knowledge.
- Both are three-move **sigma protocols**: commitment, challenge, response. The **Fiat–Shamir trick** replaces the challenge by a hash of the commitment and the message. This turns Schnorr identification into the Schnorr signature of the [digital signatures](/topics/12-digital-signatures) page.

::: exam

- **Zero-knowledge proofs are not examined in 2026.** The teacher said the topic was an optional lecture and was skipped. *(Lecture 12, 01:41:16; Lecture 11, 00:06:35)*
- This page covers the 2025 recording `lecture_13_2025`, which is the only lecture on the topic. Read it for curiosity, and for context: the Schnorr signature on the signatures page is exactly Schnorr identification plus the Fiat–Shamir trick.
- Nothing here needs to be memorized for the exam. The general exam remarks (simpler problems than the worksheets, some questions ask you to think) are in the [exam guide](/exam-guide).

:::

## Authentication and interactive proofs
<span class="exam-tag skip">Don't memorize</span>

Peggy claims to be Peggy, and Victor says "prove it". The simplest answer is **challenge–response**. In the symmetric variant on the slides, Victor sends a random nonce $r$, and Peggy sends back $x = E(k,\, r \,\|\, r')$ with her own random $r'$. Victor decrypts with the shared key and checks that $r$ is a prefix. Fresh random challenges stop replays of recorded answers.

::: lecture 2025 lecture 13, 00:07:46

This symmetric protocol is not zero knowledge. A false Victor can pick his challenges strategically and use Peggy as an encryption oracle. Each answer tells him something about the key, perhaps a negligible amount if the cipher is secure, but not nothing. The teacher says the point of the lecture is protocols where an impostor Victor learns nothing at all, not even a negligible amount. In such a protocol Victor "wouldn't even need to bother interacting with Peggy" (00:09:37), because the talk gives him no information he could not compute alone.

:::

An **interactive proof system** (IPS) is a protocol between a prover $P$ and a verifier $V$, which both get an input string and exchange messages. At the end $V$ outputs accept or reject. Either party may be dishonest and deviate from the internal computations prescribed by the protocol. In the cryptographic setting the input is Peggy's **public key** $k_p$ and the task is to show that she holds the matching secret key $k_s$.

::: lecture 2025 lecture 13, 00:09:53

The teacher motivates the idea with a puzzle. In the puzzle the teacher plays a colour-blind verifier (00:11:06) who sees two sheets, one red and one green, as identical. Peggy writes 1 and 2 on the backs, shuffles behind her back, and the verifier asks which sheet is the 1. Peggy can answer only by actually seeing the colours, so a correct answer is evidence that the colours differ, but one answer could be luck (50%). Repeating the round $n$ times pushes the cheating probability to $(\tfrac12)^n$ (00:14:16). And the verifier learns only that the colours differ, never which is which. Zero-knowledge protocols have the same flavour: Peggy cannot answer unless she knows the secret or is lucky, and repetition removes the luck.

:::

## Completeness, soundness and zero knowledge
<span class="exam-tag skip">Don't memorize</span>

Fix an error margin $p < \tfrac12$. An IPS must satisfy:

- **Completeness:** there is an honest prover $P_h$, who knows the secret key, such that $I[P_h, V_c](k_p)$ accepts with probability at least $1 - p$.
- **Soundness:** there is a capable (honest) verifier $V_c$ such that every prover $P$ that does not know the secret key is rejected, $I[P, V_c](k_p) = \text{reject}$, with probability at least $1 - p$.

::: lecture 2025 lecture 13, 00:20:01

Any margin strictly below $\tfrac12$ suffices, because repeating the protocol shrinks the margin exponentially. The first thing to check for any protocol is that two honest parties always end in accept (00:51:46).

:::

**Honest-verifier zero knowledge (HVZK).** The protocol is HVZK if a randomized polynomial-time **simulator** $\mathrm{Sim}$ exists such that, given only $k_p$, it outputs a **transcript** (the ordered messages with their directions) whose distribution is *identical* to the distribution of real transcripts of $I[P, V_h](k_p)$. Whatever an observer computes from real transcripts, the observer can compute equally well from simulated ones, which were made without the secret. So the transcript carries no information beyond the public key and the protocol description.

**Perfect zero knowledge (pZK).** Same definition, but for *every* verifier $V$, including a dishonest one: for each $V$ there is a simulator whose output has the distribution of the real transcripts of $I[P, V](k_p)$. Only the order of quantifiers changes.

::: lecture 2025 lecture 13, 00:24:17

HVZK protects against an eavesdropper who watches honest runs. The teacher calls it weaker than true zero knowledge, because Peggy cannot assume that Victor follows the protocol (00:24:17). In an RSA-based example, Victor sends $M^e$ and Peggy returns the $e$-th root. A simulator exists, but only against honest Victors. A trick common to all the simulators in this lecture (00:36:59): the simulator does not produce the transcript in protocol order. It samples one message first, then computes the other one so that the pair has the right distribution. A dishonest Victor can break this, for instance by sending a number whose square root the simulator would have to compute (00:45:52).

:::

## The Fiat–Shamir identification protocol
<span class="exam-tag skip">Don't memorize</span>

Security rests on the hardness of square roots modulo a composite $N = pq$ whose factorization stays secret. The public key is $(N, k_p)$ with $k_p = k_s^2 \bmod N$, and the secret key is $k_s$ (and the factorization). Each round has three messages:

1. Peggy samples $r \in \mathbb Z_N^\times$ and sends the **commitment** $y = r^2 \bmod N$.
2. Victor sends a random **challenge bit** $c \in \{0, 1\}$.
3. Peggy sends the **response** $z = r \cdot k_s^{\,c} \bmod N$.

Victor checks $z^2 \equiv y \cdot k_p^{\,c} \pmod N$. Repeat $k$ times, accept only if every round passes. Completeness is one line: $z^2 = r^2 k_s^{2c} = y\, k_p^c$.

**Soundness.** A cheating Peggy who guesses $c$ before sending $y$ can win the round. For $c = 0$ she picks $z$ and sets $y = z^2$. For $c = 1$ she picks $z$ and sets $y = z^2 k_p^{-1}$. She cannot prepare for both, since answering both challenges for one $y$ would reveal a square root of $k_p$. Victor's coin is fair, so she survives a round with probability $\tfrac12$, and $k$ rounds with $2^{-k}$.

::: lecture 2025 lecture 13, 00:58:11

A single round is a weak authentication protocol, with a 50% chance for the impostor. Repeating about 100 times makes cheating "quite unlikely", the same idea as the red and green sheets (01:06:41 to 01:07:06). The teacher also explains why $c = 0$ is ever needed (00:58:11): it forces $y$ to be a genuine square of a number Peggy knows, so she cannot pick $y$ strategically. The teacher first suggests (00:53:59) that a fixed $y = 1$ lets Peggy cheat, then corrects this (00:56:09): with $y = 1$ and $c = 1$, Victor demands a square root of $k_p$. The guessing argument above is the one the teacher gives at 01:02:10 to 01:06:08.

:::

**HVZK.** The simulator picks a random bit $c$ and a random $z \in \mathbb Z_N^\times$, then sets $y = z^2$ (if $c=0$) or $y = z^2 k_p^{-1}$ (if $c=1$). Its triples $(y, c, z)$ have the real distribution: $c$ is uniform, $z = r k_s^c$ is uniform because multiplication by a fixed unit is a bijection on $\mathbb Z_N^\times$, and $y$ is then determined by the verification equation.

**Perfect ZK.** Against a dishonest Victor the simulator uses $V$ as an oracle: it simulates a transcript, asks $V$ which challenge it would send for that $y$, and keeps the transcript only if $V$ says the same $c$; otherwise it starts again. Since $y$ is independent of $c$, a match happens with probability about $\tfrac12$ per attempt, so a few tries suffice.

::: lecture 2025 lecture 13, 01:11:19

The teacher concludes that Fiat–Shamir is perfect zero knowledge, but sweeps "probabilistic arguments" under the rug (01:12:44) and says a full proof needs more computation (01:15:35). Treat the oracle argument as a sketch. In practice, the teacher says, Fiat–Shamir is mostly a textbook protocol: the need to repeat it many times is troublesome (01:16:04).

:::

## Schnorr's protocol
<span class="exam-tag skip">Don't memorize</span>

Schnorr's protocol uses the discrete logarithm problem. Parameters: a group $G$ and a generator $b$ of a subgroup of prime order $q$ (an elliptic-curve group works too). The secret key is $k_s \in \mathbb Z_q$ and the public key is $k_p = b^{k_s}$.

1. Peggy samples a nonce $r \in \mathbb Z_q^\times$ and sends $y = b^r$.
2. Victor sends a uniformly random challenge $c \in \mathbb Z_q^\times$ (the slides sample both $r$ and $c$ from $\mathbb Z_q^\times$).
3. Peggy sends $z = k_s \cdot c + r \bmod q$.

Victor accepts iff $b^z \cdot (k_p^{\,c})^{-1} = y$ in $G$, that is, $b^z = y\, k_p^{\,c}$. Honest parties pass: $b^{k_s c + r} = (b^{k_s})^c\, b^r$.

- **The nonce $r$ masks the key.** Without $r$, Peggy would send $c \cdot k_s$, and Victor could invert $c$ and read off the key. With $r$ uniform, $z$ is uniform in $\mathbb Z_q$ (01:19:08).
- **One round is enough.** To cheat, Peggy would need to guess $c$ among $q-1$ values, which is negligible (01:20:20). If she commits to $y$ first and then sees $c$, she has to find $z$ with $b^z = y\,k_p^c$, which is a discrete logarithm problem (01:21:28).
- **HVZK.** The simulator samples $c$ and $z$ uniformly and sets $y = b^z k_p^{-c}$.
- **Not known to be perfect ZK.** The oracle trick from Fiat–Shamir would now succeed with probability $1/|\mathbb Z_q^\times|$ per attempt (01:23:01), so the simulator needs exponentially many tries.

::: lecture 2025 lecture 13, 01:22:47

The teacher says there is no proof that Schnorr is zero knowledge against arbitrary verifiers, but also no known attack (01:23:35). The only restriction the teacher knows that gives pZK is a smaller challenge space, which then costs more iterations to keep soundness (01:24:15).

:::

## Sigma protocols and the Fiat–Shamir trick
<span class="exam-tag skip">Don't memorize</span>

Both protocols have the same three-move shape, which the slides call a **$\Sigma$-protocol**:

1. Peggy computes a commitment $y$ from a commitment space.
2. Victor sends a random challenge $c$ from a challenge space.
3. Peggy answers $z = f(k_s, y, c)$, and Victor evaluates a deterministic check $g(k_p, y, c, z) \in \{\text{accept}, \text{reject}\}$.

**Fiat–Shamir trick (heuristic).** Remove Victor. Peggy derives the challenge herself as a hash $c = h(y)$ of her commitment. She cannot choose $c$ strategically, because the hash fixes it as soon as $y$ is fixed (01:27:15). The proof becomes **non-interactive**: Peggy hands over $(y, z)$ and anybody can check $g(k_p, y, h(y), z)$. Hashing the **message** too, $c = h(m \,\|\, y)$, makes the pair a signature on $m$:

$$
\sigma = (y, z), \qquad \text{verify: } g\bigl(k_p,\; y,\; h(m \,\|\, y),\; z\bigr) = \text{accept}.
$$

::: lecture 2025 lecture 13, 01:30:19

Apply the trick to Schnorr (the signatures page writes $k, \kappa, \rho$ for $k_s, k_p, y$): the nonce $r$ is chosen once per message, $y = b^r$ is the first half of the signature, the challenge is $h(m \,\|\, y)$, and $z = h(m\|y) \cdot k_s + r$. The verification equation is the same as in Schnorr identification. That is exactly the Schnorr signature of the previous lecture, and the teacher notes that ECDSA also uses one nonce per message (01:30:58). Leaving out $m$ gives an offline authentication, "a digital signature for free" once $m$ is hashed in (01:33:03). The use of a hash for the challenge echoes the NSA-curve discussion: a value derived by hashing is hard to pick strategically (01:27:24).

:::

The hash is the only reason the challenge is trustworthy, so the non-interactive version is secure only if the hash behaves like a random function: a heuristic, not a proof from the sigma protocol alone. <!-- TODO(verify): the "random function / random oracle" remark is standard textbook material, not stated in the lecture. Checked: slide 16 says only "secure hash function" and the teacher calls the trick a "heuristic" (01:27:46). -->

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
- Exam remarks: `transcripts/EXAM_NOTES.md` (not examined: Lecture 12, 01:41:16; Lecture 11, 00:06:35).
