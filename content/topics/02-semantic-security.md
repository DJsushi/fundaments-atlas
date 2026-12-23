---
title: Semantic security and PRGs
description: Attack games, negligible functions, pseudorandom generators and security reductions.
---

# Semantic security and PRGs

<ExamFilter />

**TL;DR**

- **Semantic security** relaxes perfect secrecy: the same attack game, but only *efficient* adversaries, and an advantage up to a small $\varepsilon$ is allowed. It is "secure" if $\varepsilon$ is **negligible**.
- A **PRG** $G : S \to R$ deterministically stretches a short random seed into a long keystream. It is secure if no efficient adversary can tell $G(s)$ from a truly random string (the **PRG attack game**).
- A **stream cipher** XORs the message with the first $\mathrm{len}(m)$ bits of $G(k)$. If $G$ is $\varepsilon$-secure, the stream cipher is $2\varepsilon$-semantically secure (Theorem 1).
- The theorem is proved by a **security reduction**: from a cipher adversary $B$ build a PRG adversary $A$ that uses $B$ as a black box. This is the pattern of the hardest exam task.
- No PRG is proven secure. Real PRGs such as ChaCha are trusted because nobody has found an attack.

::: exam

- **The hardest exam task is a security reduction you have not necessarily seen.** The answer fits on one slide: draw how the reduction "box" looks, say how it is used, and analyze its probabilities. Practice on the reductions in the lectures and worksheets. This page contains the first one (Theorem 1). *(Lecture 2, 01:25:41–01:26:28)* The full recipe is on [Reductions cookbook](/exam/reductions).
- The definitions have the same structure for every primitive: once you understand them for one, the rest follow. *(Lecture 2, 00:22:56)* Learn this game shape well, it returns for PRPs, CPA, MACs and signatures.
- Be careful with how far a number is from the negligible threshold: the exponent works against intuition. *(Lecture 2, 00:30:25–00:31:16)*
- **ChaCha internals are not to be memorized**: "not to learn anything here, not to memorize anything here". The quarter round is "definitely something that you should not" need to learn. One thing worth remembering: ChaCha uses only addition, rotation and XOR (ARX). *(Lecture 3, 00:13:08, 00:27:34, 00:28:38)*
- Exam problems are simpler than the worksheets, but some ask you to think. *(Lecture 12, 01:41:16)*

:::

## From perfect to semantic security
<span class="exam-tag must">Must know</span>

Recall the **perfect security attack game** from [perfect secrecy](/topics/01-perfect-secrecy): the adversary crafts two messages, the challenger encrypts one of them, and the adversary guesses which. A perfectly secure cipher (such as the one-time pad) leaves every adversary at exactly $\tfrac12$. The price is a key as long as the message (worksheet 2, assignment 1 shows $|\mathcal K| \ge |\mathcal M|$ is unavoidable).

Semantic security keeps the game and relaxes two things:

1. Only **efficient** adversaries count: algorithms that run in reasonable time. A computation of a million years is not an efficient adversary. The formal reading is *polynomial time in the security parameter* (the key length, for example).
2. The adversary may win with probability slightly above $\tfrac12$.

**Semantic security attack game.** The challenger samples a key $k \in \mathcal K$ and a bit $b \in \{0,1\}$ uniformly at random and reveals neither. The adversary (possibly randomized) crafts two messages $m_0, m_1$ of equal length. The challenger sends $c = E(k, m_b)$. The adversary analyzes $c$ and outputs a guess $g \in \{0,1\}$. It wins if $g = b$. (The slides call the secret bit $i$ in the text and $b$ in the picture; this page uses $b$.)

<GameStepper game="ss" />

**Definition 1 (semantic advantage).**
$$
\mathrm{Adv}_{\mathrm{Sem}}(\mathcal E, A) = \Pr[A \text{ wins the semantic attack game against } \mathcal E] - \tfrac12 .
$$

**Definition 2 (semantically secure cipher).** $\mathcal E$ is **$\varepsilon$-semantically secure** if every efficient adversary has $\mathrm{Adv}_{\mathrm{Sem}}(\mathcal E, A) \le \varepsilon$. It is **semantically secure** if it is $\varepsilon$-semantically secure for a negligible $\varepsilon$.

::: lecture Lecture 2, 00:20:56

Perfect security means advantage exactly zero. Semantic security allows "$\tfrac12$ plus some small advantage" (00:20:56, 00:23:40). The advantage is the extra probability the adversary gets beyond blind guessing, and that extra comes from extracting information from the ciphertext (00:25:39). With a free parameter $\varepsilon$ the definition alone says nothing: every cipher is 1-semantically secure, since no adversary wins with probability above 1 (00:26:06). That is why "negligible" is needed.

:::

## Negligible and efficient
<span class="exam-tag must">Must know</span>

The slides give two answers to "what is negligible?", a simplified one and a proper one.

- **Practical (scalar) view.** $\varepsilon$ is negligible if an event of that probability is never observed in practice, say $\varepsilon \le 2^{-128}$.
- **Functional view.** Now $\varepsilon$ is a function of a security parameter $n$ (key length and so on). It is negligible if it decreases faster than the inverse of any polynomial:
  $$
  \forall \text{ polynomials } p\ \ \exists n_0\ \ \forall n \ge n_0 : \quad \varepsilon(n) < \frac{1}{p(n)} .
  $$

The two notions fit together: efficient means polynomial time, negligible means below every inverse polynomial. An efficient adversary therefore cannot turn a negligible advantage into a large one by repeating the attack polynomially many times.

::: lecture Lecture 2, 00:28:41

Is $2^{-56}$ negligible? The class voted no: it is the number of DES keys, and DES was brute-forced on real hardware (00:28:41–00:29:51). The comparison is with any envisioned hardware (00:30:14). Exponents mislead: a number whose exponent lies midway between two others is, as a number, far closer to the smaller one, so one has to be careful how far from the threshold a value is (00:30:25–00:31:16). $2^{-128}$ counts as negligible because AES with 128-bit keys is used routinely, and each +1 in the exponent doubles the work (00:31:23–00:31:55). Why the two definitions fit: an unbounded adversary could repeat a negligible-probability attack astronomically often and push its success towards 1, a polynomially bounded one cannot (00:34:46–00:35:13).

:::

## Pseudorandom generators
<span class="exam-tag must">Must know</span>

Motivation: the one-time pad needs a key as long as the message. The idea is to transport only a short key and **expand it deterministically** into a long one. The expansion must not lose the randomness of the seed: its output has to look like a truly random long string. A deterministic expansion cannot add entropy, so the output cannot be random, only *indistinguishable* from random by efficient adversaries. The tools doing this are pseudorandom generators.

**Definition (PRG).** A PRG is a function $G : S \to R$ between finite sets, the **seed space** and the **output space**. On this page $S = \{0,1\}^\ell$ and $R = \{0,1\}^L$ with $\ell \ll L$. Outputs are called **keystreams**.

Ordinary programming-language generators (`rand()`) are not enough: cryptography needs generators whose non-randomness is hard to exploit by efficient adversaries.

::: lecture Lecture 2, 00:40:14

Key transfer is the problem: Alice and Bob would need to exchange a key as long as the message. The first, naive idea is to compress the key, but a uniformly random string has maximal entropy and cannot be compressed (00:39:20–00:40:01). Nothing needs to be "decompressed" though: both parties can exchange a short random key and apply a deterministic *expansion* (00:40:14–00:40:54). The expansion must keep the entropy up to that of the long string, which is the tricky part and what a PRG achieves (00:41:28–00:42:56). OS randomness (for example from hardware noise) is a source of random seeds, not an expander.

:::

### The PRG attack game

Let $G : S \to R$ be a PRG. A **PRG adversary** is a probabilistic algorithm that receives $r \in R$ and outputs $\mathit{rand}$ or $\mathit{fake}$.

1. The challenger samples $i \in \{\mathit{rand}, \mathit{fake}\}$ uniformly. If $i = \mathit{rand}$ she samples $r \in R$ uniformly. If $i = \mathit{fake}$ she samples a seed $s \in S$ uniformly and sets $r = G(s)$. She sends $r$.
2. The adversary analyzes $r$ and outputs a guess $g \in \{\mathit{rand}, \mathit{fake}\}$. It wins if $g = i$.

<GameStepper game="prg" />

**Definition 3 (PRG advantage).**
$$
\mathrm{Adv}_{\mathrm{PRG}}(G, A) = \Pr[A \text{ wins the PRG attack game against } G] - \tfrac12 .
$$

**Definition 4 (secure PRG).** $G$ is **$\varepsilon$-secure** if every efficient PRG adversary has $\mathrm{Adv}_{\mathrm{PRG}}(G, A) \le \varepsilon$. It is **secure** if $\varepsilon$ is negligible.

### An insecure PRG

Take $G(s) = s \,\|\, s$ for a 128-bit seed $s$ (the teacher's example, copying the seed). The adversary checks whether the first 128 bits of $r$ equal the next 128 bits: if yes it answers $\mathit{fake}$, otherwise $\mathit{rand}$.

- If $i = \mathit{fake}$, the halves are always equal, so $A$ wins with probability 1.
- If $i = \mathit{rand}$, $A$ errs only if the random string happens to have equal halves: probability $2^{-128}$. So it wins with probability $1 - 2^{-128}$.
- By the law of total probability, $\Pr[A \text{ wins}] = \tfrac12 \cdot 1 + \tfrac12(1 - 2^{-128})$, an advantage of $\tfrac12 - 2^{-129}$, nearly the maximum possible.

<GameStepper game="prg-copy" />

The stepper above shows who sends what. To see the numbers, play the game thousands of times: pick a generator and a test, and watch the win rate settle on the exact value.

<AdvantageLab />

The pattern for every "this PRG is insecure" proof: describe the distinguisher, compute $\Pr[\text{wins} \mid \mathit{fake}]$ and $\Pr[\text{wins} \mid \mathit{rand}]$, combine with the law of total probability (each world has probability $\tfrac12$), and show the advantage is not negligible. Worksheet 2, assignment 2, does this twice (see the self-check).

::: lecture Lecture 2, 00:56:29

On the board the teacher first sketches the adversary (compare the two halves of $r$, guess fake if they match), then computes the probability: the fake case is "100% success rate" (00:59:13–00:59:17), and in the random case the adversary errs only if the random string has the matching structure. The first 128 bits are free, the next 128 are then fixed, so each of those bits matches with probability $\tfrac12$, giving $2^{-128}$ (01:01:56–01:02:29). The transcript of the final sum is garbled, but the conclusion, an advantage close to $\tfrac12$, is clear.

:::

## Stream ciphers
<span class="exam-tag must">Must know</span>

**Definition 5 (stream cipher).** Let $G : \{0,1\}^\ell \to \{0,1\}^L$ be a PRG, and write $x[..i]$ for the first $i$ bits of $x$. The stream cipher $\mathcal E_G = (E_G, D_G)$ over $(\{0,1\}^\ell, \{0,1\}^{\le L}, \{0,1\}^{\le L})$ is

$$
E_G(k, m) = m \oplus G(k)[..\mathrm{len}(m)], \qquad D_G(k, c) = c \oplus G(k)[..\mathrm{len}(c)] .
$$

It is a one-time pad whose key is the first $\mathrm{len}(m)$ bits of $G(k)$: the key of the cipher is the seed of the PRG, and only a prefix of the keystream is used.

Because it is a one-time pad in disguise, it keeps the pad's limits, even with a secure $G$:

- **Malleable.** Flipping a bit of $c$ flips the same bit of the plaintext, so it must be combined with an authentication mechanism (see [MACs](/topics/06-macs)).
- **Insecure under key reuse** (the "two-time pad"). In practice, reuse is mitigated with nonces.

::: lecture Lecture 2, 01:07:55

"One key can be used at most for a single message" (01:08:20). The semantic security game involves exactly one encryption, so there is no key reuse in the model so far (01:08:33–01:08:51). Nonce-based encryption comes in a later lecture; it is the subject of [modes of operation](/topics/04-modes-of-operation).

:::

## Theorem 1 and the security reduction
<span class="exam-tag must">Must know</span>

**Theorem 1.** Let $G : S \to R$ be an $\varepsilon$-secure PRG. Then the stream cipher $\mathcal E_G$ is $2\varepsilon$-semantically secure.

If $\varepsilon$ is negligible, so is $2\varepsilon$, so a secure PRG gives a semantically secure stream cipher. The teacher calls this the "security transfer" theorem (01:09:18–01:09:59): the security of the construction *hinges on* the security of its component.

**The proof is a security reduction, by contraposition.** Instead of showing "secure PRG $\Rightarrow$ secure cipher" directly, show "cipher is insecure $\Rightarrow$ PRG is insecure". The assumption on the left-hand side gives us something to use: if the cipher is insecure there *exists* a good cipher adversary $B$. We do not know how $B$ works, it is a **black box**. We build a PRG adversary $A$ that runs $B$ inside itself.

::: lecture Lecture 2, 01:13:57

The teacher draws $B$ as a box labeled "cipher adversary" next to the new adversary $A$ and calls it "some sort of black box that we don't know how it works, we just know it exists" (01:13:57). $A$ plays the role of **challenger** towards $B$ in the cipher game (01:15:30). $A$ is specifically good at attacking stream ciphers whose keystream comes from a PRG (01:16:04), and it does not attack the PRG by its own means, only through $B$ (01:17:37).

:::

**The adversary $A$** receives $r \in R$ from the PRG challenger (which world, $\mathit{rand}$ or $\mathit{fake}$, it does not know). Then:

1. Ask $B$ for its two messages $m_0, m_1 \in \mathcal M$ of equal length $j$.
2. Sample a bit $b \in \{0,1\}$ and compute $c = r[..j] \oplus m_b$.
3. Give $c$ to $B$ and read its guess $g$.
4. If $g = b$ ($B$ guessed correctly), output $\mathit{fake}$. Otherwise output $\mathit{rand}$.

**The probabilities.** Write $\delta$ for the advantage of $B$ against $\mathcal E_G$, so $B$ wins its game with probability $\tfrac12 + \delta$.

- **World $\mathit{fake}$** ($r = G(s)$ for a random seed). Then $c = m_b \oplus G(s)[..j]$ is exactly an encryption under $\mathcal E_G$, so $A$ simulates the real cipher game perfectly. $B$ guesses correctly with probability $\tfrac12 + \delta$, and in that case $A$ says $\mathit{fake}$, which is right. So $\Pr[A \text{ wins} \mid \mathit{fake}] = \tfrac12 + \delta$.
- **World $\mathit{rand}$** ($r$ uniform). Then $r[..j]$ is a uniform pad, so $c$ is a one-time pad encryption. The one-time pad is perfectly secure, so no adversary, $B$ included, guesses $b$ with probability above $\tfrac12$. $A$ says $\mathit{rand}$ exactly when $B$ is wrong, so $\Pr[A \text{ wins} \mid \mathit{rand}] = \tfrac12$.
- **Total.** $\Pr[A \text{ wins}] = \tfrac12 \cdot \tfrac12 + \tfrac12 \cdot (\tfrac12 + \delta) = \tfrac12 + \tfrac{\delta}{2}$. So $\mathrm{Adv}_{\mathrm{PRG}}(G, A) = \delta/2$.

If $G$ is $\varepsilon$-secure, then $\delta/2 \le \varepsilon$, that is $\delta \le 2\varepsilon$. This is the factor 2 in the theorem: the reduction loses a factor of 2 because the pad in the random world gives no information, but only half of the time $A$ gets to profit from $B$. $A$ is efficient whenever $B$ is, since it only adds sampling a bit and one XOR.

**Slide error.** The proof text on the Theorem 1 slide has the two advantages swapped: it says $B$ has advantage $\varepsilon$ and $A$ gets $2\varepsilon$. That cannot prove the theorem. The statement above is the correct one, and it is what the teacher computes on the board: $B$ with advantage $\delta$ gives $A$ advantage $\delta/2$, hence $\delta \le 2\varepsilon$.

::: lecture Lecture 2, 01:24:31

On the board the teacher computes $\tfrac12 \cdot \tfrac12 + \tfrac12 \cdot (\tfrac12 + \varepsilon) = \tfrac12 + \tfrac{\varepsilon}{2}$ (01:24:18–01:24:31) and concludes that the adversary built "has advantage $\varepsilon/2$" (01:24:42–01:24:53), consistent with "just half the advantage" announced earlier (01:11:31). The slide text has the constants swapped (see the slide error above); the board version is the one that proves $2\varepsilon$. The intuition for the two worlds: with a random $r$ the cipher is a one-time pad (01:20:06–01:20:12), with a fake $r$ it is exactly the cipher game (01:19:35–01:19:46).

:::

### What to write in the exam

The teacher's description of the expected answer: "how the box looks, how it is used, and analyze the probabilities of it" (01:26:09). Applied to Theorem 1:

| Part | Theorem 1 |
|---|---|
| Assume | a cipher adversary $B$ with advantage $\delta$ against $\mathcal E_G$ |
| Goal | a PRG adversary $A$ with non-negligible advantage against $G$ |
| The box | $A$ contains $B$; $A$ plays the cipher challenger towards $B$, using its own input $r$ as the keystream |
| How the input is simulated | $c = r[..j] \oplus m_b$ with a bit $b$ chosen by $A$ |
| Answer rule | $\mathit{fake}$ if $B$ guessed $b$, else $\mathit{rand}$ |
| Probabilities | per world, then total probability: $\tfrac12 + \delta/2$ |

The full step-by-step recipe, with more examples, is on [Reductions cookbook](/exam/reductions). Worksheet 2, assignment 4, is the converse reduction and a good second example.

## Do secure PRGs exist?
<span class="exam-tag idea">Know the idea</span>

- It is **not known** whether secure PRGs exist, and no PRG has been proven secure. A proof of existence would imply $\mathrm{P} \ne \mathrm{NP}$, a major open problem. (The teacher says "probably" about this implication, 01:28:32.)
- "Conditionally secure" PRGs exist, whose security rests on the hardness of a problem such as integer factoring. They are too slow for practice, since integer arithmetic is far heavier than the lightweight constructions that make symmetric cryptography attractive (01:29:44–01:29:56).
- In practice one uses PRGs considered secure because no efficient attack with non-negligible advantage is known, typically *iterative* (round) constructions such as Salsa20 (Bernstein, 2005) and ChaCha (Bernstein, 2008).

::: lecture Lecture 2, 01:32:43

None of the ciphers used in practice is mathematically proven secure (01:32:43). Games still earn their keep: they state exactly what is expected from a construction and what is not (01:33:11–01:33:23), they make weaknesses easy to formalize (the broken PRG above, 01:33:23–01:33:40), and they let one prove that a composition is secure if its building blocks are. For the basic blocks (PRGs, block ciphers) security cannot be proved, but the proofs about compositions can (01:34:05–01:34:35).

:::

## ChaCha, a peek
<span class="exam-tag skip">Don't memorize</span>

The teacher shows ChaCha only "to get a peek into how it operates under the hood", not for learning by heart. Facts worth knowing:

- ChaCha maps a 256-bit seed (plus a 64-bit nonce, taken as zero for now) to a keystream of $2^{64}$ blocks of 512 bits, $b_0 \| b_1 \| \cdots \| b_{2^{64}-1}$. Block $b_i = B_{\mathrm{CH}}(i, s, n)$ depends only on the index, seed and nonce, so blocks can be computed in parallel.
- The block function pads $(\text{constants}, s, i, n)$ into a $4 \times 4$ matrix of 32-bit words, applies a permutation made of 20 rounds of the *quarter round* (columns, then diagonals), and **adds the input back** word-wise (mod $2^{32}$).
- The permutation is invertible and key-independent, and its input contains the key. The final addition is crucial: without it, anyone holding the output block could invert the permutation and read off the key. With it, recovering the permutation output needs the input, which is what is unknown ("some sort of circularity"). *(Lecture 3, 00:10:28–00:12:39)*
- ChaCha is an **ARX** cipher: only addition, rotation and XOR (Lecture 3, 00:28:38). The best public cryptanalysis breaks 8 of the 20 rounds, which is the security margin (Lecture 3, 00:31:22–00:31:48). ChaCha is typically faster than AES on hardware without AES acceleration, and ChaCha20-Poly1305 adds authentication.

The teacher describes the nonce as a "message variable extension of the key", an intuition only (Lecture 3, 00:03:30). Nonces are treated in the nonce-based lectures.

## Self-check

<RevealAll />

<details>
<summary>1. Give the semantic security game and define semantic advantage. What changes compared to perfect security?</summary>

Same game: $k$ and $b$ random, adversary sends $m_0, m_1$ of equal length, gets $E(k, m_b)$, guesses $g$, wins if $g = b$. Advantage $= \Pr[\text{win}] - \tfrac12$. Perfect security requires advantage 0 against all adversaries; semantic security only bounds it by a negligible $\varepsilon$ and only against efficient adversaries.

</details>

<details>
<summary>2. Is $2^{-56}$ negligible? Is $2^{-128}$? What is the functional definition?</summary>

$2^{-56}$ is not (it is the DES key count, brute-forced in practice). $2^{-128}$ is, by the teacher's rule of thumb. Functionally: $\varepsilon(n) < 1/p(n)$ for every polynomial $p$ and all large enough $n$.

</details>

<details>
<summary>3. Why can an efficient adversary not amplify a negligible advantage by repetition?</summary>

A polynomially bounded adversary can only repeat the attack polynomially many times, and a polynomial times a negligible function is still negligible. An unbounded adversary could repeat it astronomically often.

</details>

<details>
<summary>4. Show that $G(s) = s \,\|\, s$ is insecure. What is the advantage? ($\tfrac12 - 2^{-129}$ for 128-bit seeds.)</summary>

The adversary outputs $\mathit{fake}$ iff the two halves of $r$ are equal. Fake world: always right. Random world: wrong with probability $2^{-128}$. Total $\Pr[\text{win}] = \tfrac12 + \tfrac12(1 - 2^{-128})$, advantage $\tfrac12 - 2^{-129}$.

</details>

<details>
<summary>5. (Worksheet 2, assignment 2) Why are $G_1(s) = s \| 1$ and $G_2(s) = s \| \bigoplus_i s[i]$ (seed 127 bits, output 128 bits) insecure?</summary>

$G_1$: output $\mathit{fake}$ iff the last bit is 1. Fake world wins always, random world wins with probability $\tfrac12$, so $\Pr[\text{win}] = \tfrac34$, advantage $\tfrac14$. $G_2$: output $\mathit{fake}$ iff the last bit equals the XOR of the first 127 bits. Fake world always, random world with probability $\tfrac12$ (two independent uniform bits match), advantage $\tfrac14$ again. Both advantages are far from negligible.

</details>

<details>
<summary>6. Prove Theorem 1: draw the reduction and compute the probabilities.</summary>

$A$ gets $r$, asks $B$ for $m_0, m_1$ (length $j$), picks $b$, gives $B$ the ciphertext $r[..j] \oplus m_b$, and outputs $\mathit{fake}$ if $B$ guesses $b$, else $\mathit{rand}$. In the fake world this is the cipher game, $B$ wins with $\tfrac12 + \delta$. In the random world it is a one-time pad, $B$ wins with $\tfrac12$ and $A$ then answers $\mathit{rand}$ correctly with probability $\tfrac12$. Total $\tfrac12 + \delta/2$. So $G$ $\varepsilon$-secure implies $\delta \le 2\varepsilon$.

</details>

<details>
<summary>7. (Worksheet 2, assignment 3) Why is $y = x \oplus G(s)$ uniform when $x$ is uniform and $s$ is a random seed? Where is it used?</summary>

For a fixed $\bar r$ and target $\bar y$ exactly one $x$ gives $x \oplus \bar r = \bar y$, with probability $2^{-L}$. Summing over all values $\bar r$ of the keystream (law of total probability), $\Pr[y = \bar y] = 2^{-L} \sum_{\bar r} \Pr[r = \bar r] = 2^{-L}$. It is the key step in assignment 4: a random message XORed with a keystream looks uniform.

</details>

<details>
<summary>8. (Think, worksheet 2, assignment 4) Give the converse reduction: if $\mathcal E_G$ is $\varepsilon$-semantically secure, then $G$ is $\varepsilon$-secure.</summary>

Given a PRG adversary $B$, build a cipher adversary $A$: send $m_0 = 0^L$ and a uniform $m_1$, receive $c = G(k) \oplus m_b$, feed $c$ to $B$, guess $b = 0$ if $B$ says $\mathit{fake}$ and $b = 1$ if $B$ says $\mathit{rand}$. If $b = 0$, $c = G(k)$ is fake. If $b = 1$, $c$ is uniform by assignment 3, so rand. $A$ wins exactly when $B$ wins, so the advantages are equal, with no loss of a factor.

</details>

<details>
<summary>9. (Think) Why can a stream cipher with a secure PRG still be insecure in use?</summary>

It is a one-time pad in structure: reuse of the key leaks $m \oplus m'$ and ciphertexts are malleable. Semantic security models a single message and no tampering.

</details>

Related: [worksheet 2](/exam/worksheets/ws2) (assignments 1–4 are all used above), [Reductions cookbook](/exam/reductions), and the [glossary](/exam/glossary).

## Sources

- Slides: `02_security_theory` (and `_annotated`, same text plus the teacher's handwriting on the "Insecure PRG" and "Proof (in picture)" slides), slides 1–19 and the ChaCha slides 19–24. Worksheet: `ws2_semantic_security_prg` and its solution, assignments 1–4.
- Lecture 2: 00:20:56–00:26:06 (semantic security), 00:26:30–00:35:13 (negligible, efficient), 00:36:26–00:42:56 (key expansion, motivation), 00:49:48–00:51:46 (PRG game), 00:56:29–01:02:29 (insecure PRG), 01:07:55–01:08:51 (stream cipher limits), 01:09:18–01:24:53 (Theorem 1 and reduction), 01:25:41–01:26:36 (exam remark), 01:28:25–01:34:35 (existence of PRGs, why games). Not used: the garbled passages listed in the notes, including 00:04:30–00:05:30 and 01:02:00–01:03:30.
- Lecture 3 (ChaCha, start): 00:02:31–00:03:40, 00:10:28–00:13:08, 00:27:34–00:28:55, 00:31:22–00:31:48. Exam remarks: `transcripts/EXAM_NOTES.md`.
