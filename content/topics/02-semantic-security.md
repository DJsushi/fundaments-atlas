---
title: Semantic security and PRGs
description: Attack games, negligible functions, pseudorandom generators and security reductions.
---

# Semantic security and PRGs

<ExamFilter />

**TL;DR**

- The one-time pad is perfectly secure, but its key is as long as the message. **Semantic security** is a weaker promise that needs a much shorter key: no *realistic* attacker can do noticeably better than guessing.
- "Realistic" has two parts. The attacker must be **efficient** (it finishes in reasonable time), and its edge over guessing must be **negligible** (so tiny it never matters in practice).
- A **pseudorandom generator (PRG)** stretches a short random seed into a long string that looks random to every efficient observer. It is secure if no efficient adversary can tell its output from truly random bits.
- A **stream cipher** is a one-time pad whose pad comes from a PRG. If the PRG is secure, the cipher is semantically secure (Theorem 1). The proof is a **security reduction**: a cipher breaker is turned into a PRG breaker. This is the pattern of the hardest exam task.
- No PRG is proven secure. Real ones such as ChaCha are trusted because nobody has found an attack.

::: exam

- **The hardest exam task is a security reduction you have not necessarily seen.** The answer fits on one slide: draw how the reduction "box" looks, say how it is used, and analyze its probabilities. <span class="lec" tabindex="0" data-t="Lecture 2, 01:25:41">Practice on the reductions in the lectures and worksheets.</span> This page contains the first one (Theorem 1). The full recipe is on [Reductions cookbook](/exam/reductions).
- The definitions have the same structure for every primitive: once you understand them for one, the rest follow. <span class="lec" tabindex="0" data-t="Lecture 2, 00:22:56">Learn this game shape well</span>, it returns for PRPs, CPA, MACs and signatures.
- Be careful with how far a number is from the negligible threshold: <span class="lec" tabindex="0" data-t="Lecture 2, 00:30:25">the exponent works against intuition.</span>
- **ChaCha internals are not to be memorized**: <span class="lec" tabindex="0" data-t="Lecture 3, 00:13:08">"not to learn anything here, not to memorize anything here"</span>. The quarter round is "definitely something that you should not" need to learn. One thing worth remembering: ChaCha uses only addition, rotation and XOR (ARX).
- <span class="lec" tabindex="0" data-t="Lecture 12, 01:42:54">Exam problems are simpler than the worksheets</span>, but some ask you to think.

:::

## From perfect to semantic security
<span class="exam-tag must">Must know</span>

Perfect secrecy has a price. The key must be at least as long as the message (worksheet 2, assignment 1 shows $|\mathcal K| \ge |\mathcal M|$ is unavoidable). Here $\mathcal K$ is the set of keys and $\mathcal M$ the set of messages. A one-time pad for a 1 GB file needs a 1 GB key, and a key can only be used once.

The idea is to give up a little security and get a short key in return. Semantic security keeps the attack game from [perfect secrecy](/topics/01-perfect-secrecy) and relaxes it in two ways.

1. **Only efficient adversaries count.** An adversary is an algorithm that runs in reasonable time. A computation that takes a million years is not an efficient adversary. The formal reading is *polynomial time in the security parameter* (the key length, for example).
2. **A tiny edge is allowed.** In the perfect game every adversary wins with probability exactly $\tfrac12$, which is a coin flip. Now it may win with probability slightly above $\tfrac12$.

### The game, and how to measure the edge

Recall the game from the perfect secrecy page: the adversary crafts two messages, the challenger encrypts one of them, and the adversary guesses which. Nothing about the rules changes. Only the question changes: how much above $\tfrac12$ can the adversary get, and how much computing does it need?

::: definition Semantic security attack game

1. The challenger samples a key $k \in \mathcal K$ and a bit $b \in \{0,1\}$ uniformly at random. She reveals neither.
2. The adversary (possibly randomized) crafts two messages $m_0, m_1$ of equal length and sends them.
3. The challenger sends the ciphertext $c = E(k, m_b)$. Here $E$ is the encryption algorithm of the cipher.
4. The adversary analyzes $c$ and outputs a guess $g \in \{0,1\}$. It **wins** if $g = b$.

(The slides call the secret bit $i$ in the text and $b$ in the picture. This page uses $b$.)

:::

<GameStepper game="ss" />

Winning probability alone is a poor measure, because blind guessing already wins half of the time. What counts is the *extra* beyond a guess. That extra is called the advantage.

::: definition Semantic advantage (Definition 1)

$$
\begin{aligned}
\mathrm{Adv}_{\mathrm{Sem}}(\mathcal E, A) = {}&\Pr[A \text{ wins the semantic}\\
&\quad \text{attack game against } \mathcal E] - \tfrac12 .
\end{aligned}
$$

:::

For example, an adversary that wins 51 games out of 100 on average has advantage $0.01$. A pure guesser has advantage $0$. Perfect security means advantage exactly $0$ for every adversary.

The edge we are willing to accept is a small number $\varepsilon$ (the Greek letter epsilon).

::: definition Semantically secure cipher (Definition 2)

A cipher $\mathcal E$ is **$\varepsilon$-semantically secure** if every efficient adversary $A$ has $\mathrm{Adv}_{\mathrm{Sem}}(\mathcal E, A) \le \varepsilon$.

It is **semantically secure** if it is $\varepsilon$-semantically secure for a negligible $\varepsilon$. The next section says what negligible means.

:::

::: pitfall

Without the word "negligible" the definition says nothing. A probability never exceeds 1, so every cipher is 1-semantically secure. The bound $\varepsilon$ only means something once it is required to be tiny.

:::

::: lecture Lecture 2, 00:20:56

Perfect security means advantage exactly zero. Semantic security allows <span class="lec" tabindex="0" data-t="Lecture 2, 00:23:40">"$\tfrac12$ plus some small advantage"</span>.

The advantage is the extra probability the adversary gets beyond blind guessing. That extra comes from extracting information from the ciphertext.

The teacher stresses that with a free parameter $\varepsilon$ the definition alone says nothing: <span class="lec" tabindex="0" data-t="Lecture 2, 00:26:06">every cipher is 1-semantically secure</span>, since no adversary wins with probability above 1. That is why "negligible" is needed.

:::

## Negligible and efficient
<span class="exam-tag must">Must know</span>

The definition above says "negligible $\varepsilon$" and "efficient adversary". Both words need a precise meaning. The slides give two answers for "negligible", a simple one and a proper one.

### The practical view

A probability is negligible if an event with that probability never shows up in practice. The usual rule of thumb is $\varepsilon \le 2^{-128}$. That is about $3 \cdot 10^{-39}$: guessing a 128-bit key on the first try succeeds with that probability.

This view treats $\varepsilon$ as one fixed number, for one fixed key length. It cannot say what happens when the key length grows.

### The functional view

Now $\varepsilon$ is a function of a **security parameter** $n$ (the key length, for example). The function is negligible if it shrinks faster than any inverse polynomial, like $\tfrac1{n^2}$ or $\tfrac1{n^{10}}$.

::: definition Negligible function

$\varepsilon(n)$ is **negligible** if

$$
\forall \text{ polynomials } p\ \ \exists n_0\ \ \forall n \ge n_0 : \quad \varepsilon(n) < \frac{1}{p(n)} .
$$

In words: pick any polynomial $p$. From some point $n_0$ on, $\varepsilon(n)$ stays below $1/p(n)$.

:::

Two examples. The function $2^{-n}$ is negligible, because $2^n$ eventually outgrows every polynomial. The function $1/n^2$ is not negligible. Take $p(n) = n^3$: then $1/n^2 < 1/n^3$ is false for every $n > 1$.

### Why the two views fit together

Efficient means polynomial time. Negligible means below every inverse polynomial. These are matched on purpose.

Suppose an attack succeeds with negligible probability. An efficient adversary can repeat it only polynomially many times. A polynomial number of tries times a negligible chance per try is still negligible. So repeating the attack does not turn a negligible advantage into a large one.

::: pitfall

An *unbounded* adversary can repeat a negligible-probability attack astronomically often and push its success probability towards 1. That is exactly why the definition only talks about efficient adversaries.

:::

::: lecture Lecture 2, 00:28:41

Is $2^{-56}$ negligible? The teacher asked the class, and <span class="lec" tabindex="0" data-t="Lecture 2, 00:28:41">the class voted no</span>. $2^{56}$ is the number of DES keys, and DES was brute-forced on real hardware. The comparison is always with any envisioned hardware.

Exponents mislead. As an example (the numbers are this page's, not the teacher's), the exponent $-92$ lies exactly midway between $-56$ and $-128$. But the number $2^{-92}$ is far closer to $2^{-128}$ than to $2^{-56}$. The teacher's lesson: <span class="lec" tabindex="0" data-t="Lecture 2, 00:30:25">be careful how far from the threshold a value is.</span>

$2^{-128}$ counts as negligible because <span class="lec" tabindex="0" data-t="Lecture 2, 00:31:23">AES with 128-bit keys is used routinely</span>. Each +1 in the exponent doubles the work.

Why the two definitions fit: <span class="lec" tabindex="0" data-t="Lecture 2, 00:34:46">an unbounded adversary could repeat a negligible-probability attack astronomically often and push its success towards 1</span>. A polynomially bounded one cannot.

:::

## Pseudorandom generators
<span class="exam-tag must">Must know</span>

The problem is the same as before: the one-time pad needs a key as long as the message, and Alice and Bob must somehow share that key. The idea is to share only a short key and **expand it deterministically** into a long one. Two parties who share a short seed can then both compute the same long pad.

The expanded string must look like a truly random long string. A tiny example shows why this cannot be fully true. Let the seed have 2 bits and the output 4 bits. There are only 4 seeds, so at most 4 different outputs. But there are 16 strings of 4 bits. Most strings never appear as outputs, so the output is not random. What we can hope for is that an efficient adversary cannot tell the difference.

That is the whole idea of a PRG: output that is **indistinguishable** from random by efficient adversaries, even though it is generated from a short random seed.

::: definition PRG

A **pseudorandom generator (PRG)** is a function $G : S \to R$ between finite sets, the **seed space** $S$ and the **output space** $R$.

On this page $S = \{0,1\}^\ell$ and $R = \{0,1\}^L$ with $\ell \ll L$. Here $\{0,1\}^\ell$ means all bit strings of length $\ell$. Outputs are called **keystreams**.

:::

::: pitfall

Ordinary programming-language generators (`rand()`) are not enough. Cryptography needs generators whose non-randomness is hard to exploit by efficient adversaries, and `rand()` was never designed for that.

:::

::: lecture Lecture 2, 00:40:14

Key transfer is the problem: Alice and Bob would need to exchange a key as long as the message.

The first, naive idea is to compress the key. But <span class="lec" tabindex="0" data-t="Lecture 2, 00:39:20">a uniformly random string has maximal entropy and cannot be compressed</span>.

Nothing needs to be "decompressed" though. Both parties can exchange a short random key and apply a deterministic *expansion*. The expansion must keep the entropy up to that of the long string, which is <span class="lec" tabindex="0" data-t="Lecture 2, 00:41:28">the tricky part and what a PRG achieves</span>.

OS randomness (for example from hardware noise) is a source of random seeds, not an expander.

:::

### The PRG attack game

"Looks random" needs a precise test, and the test is an attack game again. A **PRG adversary** is a probabilistic algorithm. It is shown one string $r \in R$ and must say where it came from: truly random ($\mathit{rand}$) or produced by the generator ($\mathit{fake}$).

::: definition PRG attack game

Let $G : S \to R$ be a PRG.

1. The challenger samples $i \in \{\mathit{rand}, \mathit{fake}\}$ uniformly.
   - If $i = \mathit{rand}$, she samples $r \in R$ uniformly.
   - If $i = \mathit{fake}$, she samples a seed $s \in S$ uniformly and sets $r = G(s)$.

   She sends $r$.
2. The adversary analyzes $r$ and outputs a guess $g \in \{\mathit{rand}, \mathit{fake}\}$. It **wins** if $g = i$.

:::

<GameStepper game="prg" />

The advantage is defined as before: the extra winning probability over blind guessing.

::: definition PRG advantage and secure PRG (Definitions 3 and 4)

$$
\mathrm{Adv}_{\mathrm{PRG}}(G, A) = \Pr[A \text{ wins the PRG attack game against } G] - \tfrac12 .
$$

$G$ is **$\varepsilon$-secure** if every efficient PRG adversary has $\mathrm{Adv}_{\mathrm{PRG}}(G, A) \le \varepsilon$. It is **secure** if $\varepsilon$ is negligible.

:::

### An insecure PRG

The easiest way to see what the game means is to break a generator. Take the generator that just copies its seed: $G(s) = s \,\|\, s$. The symbol $\|$ means concatenation (writing two strings one after the other).

#### Tiny version

Let the seed have 2 bits, so the output has 4 bits. The four possible seeds give these outputs:

| seed $s$ | $G(s) = s \,\Vert\, s$ |
|---|---|
| $00$ | $0000$ |
| $01$ | $0101$ |
| $10$ | $1010$ |
| $11$ | $1111$ |

The adversary checks whether the first half of $r$ equals the second half. If yes it answers $\mathit{fake}$, otherwise $\mathit{rand}$.

- In the fake world every output has equal halves, so the adversary is always right.
- In the random world $r$ is one of 16 strings. Exactly 4 of them have equal halves (the table above). The adversary is wrong with probability $\tfrac4{16} = \tfrac14$ and right with probability $\tfrac34$.
- Each world has probability $\tfrac12$, so $\Pr[A \text{ wins}] = \tfrac12 \cdot 1 + \tfrac12 \cdot \tfrac34 = \tfrac78$. The advantage is $\tfrac78 - \tfrac12 = \tfrac38$.

#### The real size

Now the teacher's example: a 128-bit seed $s$ (copying the seed). The adversary checks whether the first 128 bits of $r$ equal the next 128 bits.

- If $i = \mathit{fake}$, the halves are always equal, so $A$ wins with probability 1.
- If $i = \mathit{rand}$, $A$ errs only if the random string happens to have equal halves. That has probability $2^{-128}$. So it wins with probability $1 - 2^{-128}$.
- By the law of total probability, $\Pr[A \text{ wins}] = \tfrac12 \cdot 1 + \tfrac12(1 - 2^{-128})$. The advantage is $\tfrac12 - 2^{-129}$, nearly the maximum possible.

The tiny version has the same shape: $\tfrac38 = \tfrac12 - 2^{-3}$, which is $\tfrac12 - 2^{-(\ell+1)}$ for $\ell = 2$.

<GameStepper game="prg-copy" />

The stepper above shows who sends what. To see the numbers, play the game thousands of times: pick a generator and a test, and watch the win rate settle on the exact value.

<AdvantageLab />

::: definition The recipe for "this PRG is insecure"

1. Describe the distinguisher (what it checks, and what it answers).
2. Compute $\Pr[\text{wins} \mid \mathit{fake}]$ and $\Pr[\text{wins} \mid \mathit{rand}]$.
3. Combine them with the law of total probability. Each world has probability $\tfrac12$.
4. Show the advantage is not negligible.

:::

Worksheet 2, assignment 2, does this twice (see the self-check).

::: lecture Lecture 2, 00:56:29

On the board the teacher first sketches the adversary: compare the two halves of $r$, guess fake if they match.

Then comes the probability. The fake case is <span class="lec" tabindex="0" data-t="Lecture 2, 00:59:13">"100% success rate"</span>. In the random case the adversary errs only if the random string has the matching structure. The first 128 bits are free, the next 128 are then fixed, so each of those bits matches with probability $\tfrac12$, giving <span class="lec" tabindex="0" data-t="Lecture 2, 01:01:56">$2^{-128}$</span>.

The transcript of the final sum is garbled, but the conclusion, an advantage close to $\tfrac12$, is clear.

:::

## Stream ciphers
<span class="exam-tag must">Must know</span>

We now have a long pseudorandom string from a short seed. The natural use is as the pad of a one-time pad. That is exactly a stream cipher.

The idea: the key of the cipher is the seed of the PRG. To encrypt a message $m$, expand the key, cut the keystream to the length of $m$, and XOR. The symbol $\oplus$ is bitwise XOR.

Example with a 2-bit key and a 4-bit PRG, say $G(10) = 1010$. Encrypt $m = 0110$:

$$
c = m \oplus G(k) = 0110 \oplus 1010 = 1100 .
$$

Decrypt with the same key: $1100 \oplus 1010 = 0110$. A shorter message uses only a prefix of the keystream. For $m = 011$ the pad is the first 3 bits, $101$, so $c = 011 \oplus 101 = 110$.

::: definition Stream cipher (Definition 5)

Let $G : \{0,1\}^\ell \to \{0,1\}^L$ be a PRG, and write $x[..i]$ for the first $i$ bits of $x$. The **stream cipher** $\mathcal E_G = (E_G, D_G)$ over $(\{0,1\}^\ell, \{0,1\}^{\le L}, \{0,1\}^{\le L})$ is

$$
E_G(k, m) = m \oplus G(k)[..\mathrm{len}(m)], \qquad D_G(k, c) = c \oplus G(k)[..\mathrm{len}(c)] .
$$

Here $\mathrm{len}(m)$ is the length of $m$ in bits, and $\{0,1\}^{\le L}$ means bit strings of any length up to $L$.

:::

It is a one-time pad whose key is the first $\mathrm{len}(m)$ bits of $G(k)$. The key of the cipher is the seed of the PRG, and only a prefix of the keystream is used.

Because it is a one-time pad in disguise, it keeps the pad's limits, even with a secure $G$.

::: pitfall

- **Malleable.** Flipping a bit of $c$ flips the same bit of the plaintext. In the example, changing $c = 1100$ to $0100$ makes the receiver read $0100 \oplus 1010 = 1110$, the message with its first bit flipped. A stream cipher must be combined with an authentication mechanism (see [MACs](/topics/06-macs)).
- **Insecure under key reuse** (the "two-time pad"). Two ciphertexts under the same key reveal $m \oplus m'$. In practice, reuse is mitigated with nonces.

:::

::: lecture Lecture 2, 01:07:55

<span class="lec" tabindex="0" data-t="Lecture 2, 01:08:20">"One key can be used at most for a single message"</span>.

The semantic security game involves exactly one encryption, so there is no key reuse in the model so far. Nonce-based encryption comes in a later lecture. It is the subject of [modes of operation](/topics/04-modes-of-operation).

:::

## Theorem 1 and the security reduction
<span class="exam-tag must">Must know</span>

The question: if the PRG is secure, is the stream cipher secure? The answer is yes, and the proof technique matters more than the result.

::: definition Theorem 1

Let $G : S \to R$ be an $\varepsilon$-secure PRG. Then the stream cipher $\mathcal E_G$ is $2\varepsilon$-semantically secure.

:::

If $\varepsilon$ is negligible, so is $2\varepsilon$. So a secure PRG gives a semantically secure stream cipher. The teacher calls this the <span class="lec" tabindex="0" data-t="Lecture 2, 01:09:18">"security transfer"</span> theorem: the security of the construction *hinges on* the security of its component.

### The idea of a reduction

We cannot show directly that no adversary breaks the cipher. We argue by contraposition: show that **if someone could break the cipher, someone could break the PRG**. The PRG is assumed secure, so nobody can break it, so nobody can break the cipher.

In steps:

- Assume the cipher is insecure. Then there *exists* a good cipher adversary $B$.
- We do not know how $B$ works. It is a **black box**: we only know it exists and what it does (it wins the cipher game with some advantage).
- We build a PRG adversary $A$ that runs $B$ inside itself.

The adversary $A$ plays the role of the **challenger** towards $B$. $B$ believes it is playing the cipher game. In truth $A$ is using $B$'s answer to decide its own answer in the PRG game.

::: lecture Lecture 2, 01:13:57

The teacher draws $B$ as a box labeled "cipher adversary" next to the new adversary $A$. $B$ is <span class="lec" tabindex="0" data-t="Lecture 2, 01:13:57">"some sort of black box that we don't know how it works, we just know it exists"</span>.

$A$ plays the role of **challenger** towards $B$ in the cipher game. $A$ is specifically good at attacking stream ciphers whose keystream comes from a PRG, and it does not attack the PRG by its own means, only through $B$.

:::

### The adversary *A*

$A$ receives a string $r \in R$ from the PRG challenger. It does not know which world it is in ($\mathit{rand}$ or $\mathit{fake}$).

::: definition The reduction A

1. Ask $B$ for its two messages $m_0, m_1 \in \mathcal M$ of equal length $j$.
2. Sample a bit $b \in \{0,1\}$ and compute $c = r[..j] \oplus m_b$.
3. Give $c$ to $B$ and read its guess $g$.
4. If $g = b$ ($B$ guessed correctly), output $\mathit{fake}$. Otherwise output $\mathit{rand}$.

:::

Why this is sensible. If $r$ really came from the generator, $c$ is a genuine stream cipher ciphertext, so $B$ should succeed more often than not. If $r$ is truly random, $c$ is a one-time pad ciphertext, so $B$ is reduced to guessing. $A$ turns "$B$ succeeds" into "this looks fake".

### The probabilities

Write $\delta$ for the advantage of $B$ against $\mathcal E_G$, so $B$ wins its game with probability $\tfrac12 + \delta$. The two worlds have probability $\tfrac12$ each.

**World $\mathit{fake}$** ($r = G(s)$ for a random seed).

- $c = m_b \oplus G(s)[..j]$ is exactly an encryption under $\mathcal E_G$. So $A$ simulates the real cipher game perfectly.
- $B$ guesses correctly with probability $\tfrac12 + \delta$. In that case $A$ says $\mathit{fake}$, which is right.
- So $\Pr[A \text{ wins} \mid \mathit{fake}] = \tfrac12 + \delta$.

**World $\mathit{rand}$** ($r$ uniform).

- $r[..j]$ is a uniform pad, so $c$ is a one-time pad encryption. The one-time pad is perfectly secure, so no adversary, $B$ included, guesses $b$ with probability above $\tfrac12$.
- $A$ says $\mathit{rand}$ exactly when $B$ is wrong, so $\Pr[A \text{ wins} \mid \mathit{rand}] = \tfrac12$.

**Total.** $\Pr[A \text{ wins}] = \tfrac12 \cdot \tfrac12 + \tfrac12 \cdot (\tfrac12 + \delta) = \tfrac12 + \tfrac{\delta}{2}$. So $\mathrm{Adv}_{\mathrm{PRG}}(G, A) = \delta/2$.

#### A numeric check

Let $B$ have advantage $\delta = 0.2$, so $B$ wins with probability $0.7$.

- Fake world: $A$ wins with probability $0.7$.
- Random world: $A$ wins with probability $0.5$.
- Total: $\tfrac12 \cdot 0.7 + \tfrac12 \cdot 0.5 = 0.6$, an advantage of $0.1 = \delta/2$.

If $G$ is $\varepsilon$-secure with $\varepsilon = 0.1$, then no efficient adversary has advantage above $0.1$. So $\delta/2 \le 0.1$, that is $\delta \le 0.2 = 2\varepsilon$.

#### Where the factor 2 comes from

In general: $G$ is $\varepsilon$-secure, so $\delta/2 \le \varepsilon$, that is $\delta \le 2\varepsilon$. The loss of a factor 2 has a simple cause. $A$ only profits from $B$ in the fake world, and that world is chosen half of the time. In the random world $B$ learns nothing, so that half of the games contributes no advantage.

$A$ is efficient whenever $B$ is, since it only adds sampling a bit and one XOR.

::: pitfall

**Slide error.** The proof text on the Theorem 1 slide has the two advantages swapped. It says $B$ has advantage $\varepsilon$ and $A$ gets $2\varepsilon$. That cannot prove the theorem.

The statement above is the correct one, and it is what the teacher computes on the board: $B$ with advantage $\delta$ gives $A$ advantage $\delta/2$, hence $\delta \le 2\varepsilon$.

:::

::: lecture Lecture 2, 01:24:31

On the board the teacher computes <span class="lec" tabindex="0" data-t="Lecture 2, 01:24:18">$\tfrac12 \cdot \tfrac12 + \tfrac12 \cdot (\tfrac12 + \varepsilon) = \tfrac12 + \tfrac{\varepsilon}{2}$</span> (the board uses $\varepsilon$ for what this page calls $\delta$). The adversary built <span class="lec" tabindex="0" data-t="Lecture 2, 01:24:42">"has advantage $\varepsilon/2$"</span>, consistent with <span class="lec" tabindex="0" data-t="Lecture 2, 01:11:31">"just half the advantage"</span> announced earlier.

The slide text has the constants swapped (see the slide error above). The board version is the one that proves $2\varepsilon$.

The intuition for the two worlds: with a random $r$ the cipher is <span class="lec" tabindex="0" data-t="Lecture 2, 01:20:06">a one-time pad</span>, with a fake $r$ it is <span class="lec" tabindex="0" data-t="Lecture 2, 01:19:35">exactly the cipher game</span>.

:::

### What to write in the exam

The teacher's description of the expected answer: <span class="lec" tabindex="0" data-t="Lecture 2, 01:26:09">"how the box looks, how it is used, and analyze the probabilities of it"</span>. Applied to Theorem 1:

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

Everything above assumed a secure PRG. Does one exist? Nobody knows.

- It is **not known** whether secure PRGs exist, and no PRG has been proven secure. A proof of existence would imply $\mathrm{P} \ne \mathrm{NP}$, a major open problem. (The teacher says <span class="lec" tabindex="0" data-t="Lecture 2, 01:28:32">"probably"</span> about this implication.)
- "Conditionally secure" PRGs exist, whose security rests on the hardness of a problem such as integer factoring. They are too slow for practice, since <span class="lec" tabindex="0" data-t="Lecture 2, 01:29:44">integer arithmetic is far heavier</span> than the lightweight constructions that make symmetric cryptography attractive.
- In practice one uses PRGs considered secure because no efficient attack with non-negligible advantage is known. They are typically *iterative* (round) constructions such as Salsa20 (Bernstein, 2005) and ChaCha (Bernstein, 2008).

::: lecture Lecture 2, 01:32:43

None of the ciphers used in practice is mathematically proven secure. Games still earn their keep:

- they state exactly what is expected from a construction and what is not,
- they make weaknesses easy to formalize (the broken PRG above),
- they let one prove that a composition is secure if its building blocks are.

For the basic blocks (PRGs, block ciphers) security cannot be proved, but <span class="lec" tabindex="0" data-t="Lecture 2, 01:34:05">the proofs about compositions can</span>.

:::

## ChaCha, a peek
<span class="exam-tag skip">Don't memorize</span>

ChaCha is a real, widely used PRG. The teacher shows it only "to get a peek into how it operates under the hood", not for learning by heart. Facts worth knowing:

- ChaCha maps a 256-bit seed (plus a 64-bit nonce, taken as zero for now) to a keystream of $2^{64}$ blocks of 512 bits, $b_0 \| b_1 \| \cdots \| b_{2^{64}-1}$. Block $b_i = B_{\mathrm{CH}}(i, s, n)$ depends only on the index, seed and nonce, so blocks can be computed in parallel.
- The block function pads $(\text{constants}, s, i, n)$ into a $4 \times 4$ matrix of 32-bit words, applies a permutation made of 20 rounds of the *quarter round* (columns, then diagonals), and **adds the input back** word-wise (mod $2^{32}$).
- The permutation is invertible and key-independent, and its input contains the key. The final addition is crucial: without it, anyone holding the output block could invert the permutation and read off the key. With it, recovering the permutation output needs the input, which is what is unknown (<span class="lec" tabindex="0" data-t="Lecture 3, 00:10:28">"some sort of circularity"</span>).
- ChaCha is an **ARX** cipher: only addition, rotation and XOR. The best public cryptanalysis breaks 8 of the 20 rounds, which is <span class="lec" tabindex="0" data-t="Lecture 3, 00:31:22">the security margin</span>. ChaCha is typically faster than AES on hardware without AES acceleration, and ChaCha20-Poly1305 adds authentication.

The teacher describes the nonce as a <span class="lec" tabindex="0" data-t="Lecture 3, 00:03:30">"message variable extension of the key"</span>, an intuition only. Nonces are treated in the nonce-based lectures.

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
