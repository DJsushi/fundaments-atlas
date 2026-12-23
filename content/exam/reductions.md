---
title: Reductions cookbook
description: How to build and analyze a security reduction, the hardest exam task.
---

# Reductions cookbook

**TL;DR**

- Nobody can prove that AES or ChaCha is secure. What can be proved is a conditional statement: **if the building block is secure, then the construction made from it is secure**. The proof technique is called a **security reduction**.
- The trick is to argue backwards. Suppose someone has an attack on the construction. Then wrap that attacker in a small program, and the wrapped program is an attack on the building block. The block is assumed unbreakable, so the attacker cannot exist.
- The attacker on the construction is called $B$. It is a **black box**: the proof only assumes it exists. The program that you build around it is called $A$.
- $A$ plays two roles at once. Towards its own challenger it is an attacker. Towards $B$ it is the challenger, so it has to fake a whole game for $B$.
- The analysis always has the same shape: check that the fake game is convincing, split into the two worlds of the game, add up the probabilities, compare with the assumed security, and note that $A$ is fast.
- The teacher: the hardest exam task is a reduction you have not seen, answered on about one slide. Practice with the reductions in the lectures and worksheets.

::: exam

- **The hardest exam task** is a security reduction that is not necessarily one from the lectures, "where the answer would be of this complexity", something that fits on a single slide: write how the box looks, how it is used, and analyze its probabilities. <span class="lec" tabindex="0" data-t="Lecture 2, 01:25:41">The teacher calls it "the most difficult task".</span>
- To practice, <span class="lec" tabindex="0" data-t="Lecture 2, 01:26:36">work through the reductions in the worksheets, even if only passively.</span>
- Reductions come back through the whole course, and <span class="lec" tabindex="0" data-t="Lecture 2, 00:22:56">the definitions always have the same structure</span>, so the pattern below carries over to new primitives.
- Read the counter-mode proof in worksheet 4; <span class="lec" tabindex="0" data-t="Nonce video, 00:17:22">the teacher recommends it</span>.
- One exam question also <span class="lec" tabindex="0" data-t="Lecture 4, 01:39:47">replays the homeworks</span> (how to solve them, key aspects). The homeworks are attacks, not reductions, see [homeworks](/exam/homeworks).
- <span class="lec" tabindex="0" data-t="Lecture 12, 01:42:54">Exam problems are simpler than the worksheets</span>, but some ask you to think.
- Nothing was said about memorizing particular constants. What counts is the construction of $A$ and a correct probability analysis, with the advantage you get at the end (for example $\delta/2$) stated honestly.

:::

## What a reduction proves
<span class="exam-tag must">Must know</span>

**The problem.** A construction (a cipher built from a PRG, a MAC built from a PRF) can be attacked in many ways nobody has thought of. A direct proof that no attack exists is out of reach. A reduction proves something smaller and still very useful.

**The idea in plain words.** Suppose you trust a lock $X$ and you build a safe $Y$ around it. You cannot list every way to open the safe. But you can show: anyone who opens the safe can use the same method to pick the lock. If nobody can pick the lock, nobody can open the safe.

In the course the statement has the form

> if the building block $X$ is secure, then the construction $Y$ built from $X$ is secure.

The teacher calls it <span class="lec" tabindex="0" data-t="Lecture 2, 01:10:33">"the workhorse"</span> of modern theoretical reasoning about constructions: the security of the construction is reduced to the security of its components.

### Contraposition

The statement "if $P$ then $Q$" says the same as "if not $Q$ then not $P$". This switch is called **contraposition**. Here it gives:

- Assume $Y$ is insecure, that is, some efficient attacker $B$ breaks $Y$.
- Conclude that $X$ is insecure, that is, some efficient attacker $A$ breaks $X$.

The attacker $B$ is the starting point. The attacker $A$ is what you must build.

::: lecture Lecture 2, 01:13:57

The teacher draws the argument as a box. The left-hand side of the implication (the construction is broken) gives something that can be used: an adversary $B$ against the construction exists. It is "a black box that we don't know how it works, we just know it exists", like an "incomprehensible library function". The adversary being built, $A$, uses it as a subroutine. <span class="lec" tabindex="0" data-t="Lecture 2, 01:17:37">$A$ does not attack the component by its own means</span>, only through $B$, and <span class="lec" tabindex="0" data-t="Lecture 2, 01:15:30">it is the **challenger** towards $B$</span>.

:::

### The statement in numbers

Recall that the **advantage** of an adversary is how much better than blind guessing it does (the page on [semantic security](/topics/02-semantic-security) defines it). Let $\delta$ be the advantage of $B$ against $Y$. A reduction builds $A$ so that two things hold: $A$ has an advantage against $X$ that is a known function $f(\delta)$ of $B$'s advantage, and $A$ is about as fast as $B$.

::: definition Shape of a reduction theorem

Let $X$ be a building block and $Y$ a construction built from it. For every efficient adversary $B$ with advantage $\delta$ against $Y$, a reduction gives an efficient adversary $A$ with

$$
\begin{aligned}
&\mathrm{Adv}_X(A) \;\ge\; f(\delta) \quad\text{and}\\
&\text{running time of } A \approx \text{running time of } B .
\end{aligned}
$$

If $X$ is $\varepsilon$-secure, then $f(\delta) \le \varepsilon$. Solving this for $\delta$ gives the theorem: "$Y$ is $\delta$-secure for $\delta = \dots$".

:::

Typical shapes of $f$: $\delta$ (no loss), $\delta/2$ (a factor 2 lost), $\delta/2$ minus a small collision term.

A small example with $f(\delta) = \delta/2$. Say $B$ has advantage $\delta = 0.2$. Then $A$ has advantage $0.1$. If $X$ is $0.1$-secure, no efficient adversary exceeds $0.1$, so $\delta/2 \le 0.1$, that is $\delta \le 0.2$. In words: $Y$ is $0.2$-secure, twice the number of the assumption.

::: pitfall

- **$B$ attacks $Y$, $A$ attacks $X$.** The adversary that is given as a black box attacks the new thing. The adversary that is constructed attacks the old thing, the assumption. Mixing them up is the most common error.
- A reduction proves one implication. The converse needs its own reduction (example 2 below runs in the opposite direction and has a different box).

:::

## The recipe
<span class="exam-tag must">Must know</span>

**The problem.** In the exam the reduction is new, so there is no formula to recall. What helps is a fixed list of steps. Each step below should appear in an exam answer.

**The idea in plain words.** $A$ is a translator standing between two parties that do not know about each other. On one side is $A$'s own challenger, who plays the game for the component $X$. On the other side is $B$, who expects to play the game for the construction $Y$. $A$ converts messages in both directions, so that $B$ feels as if it were in a real game.

Seven steps:

1. **Name the assumption and the target.** Write: "Assume $X$ is $\varepsilon$-secure. Claim: $Y$ is $\delta$-secure, with $\delta = \dots$. By contraposition, let $B$ be an efficient adversary with advantage $\delta$ against $Y$. I construct an efficient adversary $A$ against $X$ that uses $B$ as a black box." (The page on [semantic security](/topics/02-semantic-security) shows this as a table.)
2. **Fix the two games.** Write down what $A$'s challenger does (its game for $X$) and what $B$ expects from its challenger (the game for $Y$). Know which messages are secret and who samples what. The simulation must give $B$ exactly what a real challenger of $Y$ gives it.
3. **Build $A$ from $B$: simulate $B$'s challenger.** Make a list of all that the challenger of $Y$ does: sample keys, a secret bit, encrypt, sign. For each item, decide whether $A$ does it itself or obtains it from its own challenger. The usual trade: $A$ cannot create the secret of its own game, for instance a key (it would not know whether the world is real or random), so it lets its challenger compute the part that needs the secret, and uses the answers.
4. **Translate $B$'s output into $A$'s output.** For a bit-guessing game: "if $B$ guesses right, say *fake*". For a forging game: turn $B$'s forgery into a forgery or a test for $A$. Check that the forbidden outputs stay forbidden (a forgery must be on a new message, for example).
5. **Analyze the probabilities.** In a distinguishing game, split by the secret bit of $A$'s challenger, both worlds having probability $\tfrac12$:
   $$\Pr[A \text{ wins}] = \tfrac12\Pr[A \text{ wins} \mid \mathit{fake}] + \tfrac12\Pr[A \text{ wins} \mid \mathit{rand}].$$
   In the *fake* world the simulation should be exact, so $B$ has its assumed advantage. In the *rand* world argue why $B$ gets nothing (a one-time pad, a fresh random value) or how little (a collision bound). In a forging game, argue that the simulation is exact and that $B$'s success implies $A$'s success, plus guessing terms where a random value appears.
6. **Compute $A$'s advantage and conclude.** Subtract $\tfrac12$ where the game has a secret bit (not in forging games, where the advantage is the winning probability). Compare with the assumed $\varepsilon$ and solve for $\delta$.
7. **Check efficiency.** One sentence: $A$ runs $B$ once, and adds a few cheap operations (sampling a bit, an XOR, a comparison, a group inversion).

### Why the analysis splits into two worlds

In a distinguishing game the challenger of $A$ secretly flips a coin: *fake* (the real component) or *rand* (a truly random object). $A$ must say which. $A$ has no idea how $B$ works, so it can only judge by how $B$ behaves.

- In the *fake* world, $B$ is in exactly the game it was built to win, so it wins with its advantage. This is the only place where $A$ profits.
- In the *rand* world, $B$ is in a game that does not match its assumptions. A good reduction makes sure that $B$ then knows (almost) nothing, so $B$ is reduced to guessing.

The rule "say *fake* when $B$ wins" turns this difference into an advantage for $A$. Splitting by the coin is also what allows computing each probability separately: the law of total probability then adds them with weight $\tfrac12$ each.

### What the full answer looks like

The teacher described what a full answer has: <span class="lec" tabindex="0" data-t="Lecture 2, 01:26:09">"how the box looks, how it is used, and analyze the probabilities of it"</span>. In practice: a small picture of three boxes (the challenger of $X$, the reduction $A$, and $B$ nested inside $A$) as in the widgets below; the five or six lines of what $A$ does; and the probability analysis with a conclusion. The widgets follow exactly this layout: the box of $A$ contains the adversary $B$, and the analysis is shown after the last step.

## Worked examples
<span class="exam-tag must">Must know</span>

Each example is a game with the reduction box drawn: the challenger of the component on the left, $A$ in the middle, $B$ nested inside $A$. Step through to the end to see the probability analysis. Examples 1 and 3 are written out in prose on other pages and are here only as steps and analysis; links lead to the full text.

Each example follows the same order. First what is proved and why the box works, then a tiny run with small numbers, then the widget, then the probabilities step by step.

### Example 1: PRG to stream cipher (lecture 2, Theorem 1)
<span class="exam-tag must">Must know</span>

*Source: slides `02_security_theory`, proof of Theorem 1; lecture 2, the board proof. Prose version: [semantic security](/topics/02-semantic-security).* This is the reduction the teacher did on the board, and the model for every distinguishing game below.

::: definition Theorem 1

Let $G$ be an $\varepsilon$-secure PRG. Then the stream cipher $\mathcal E_G$ is $2\varepsilon$-semantically secure.

:::

**Why the box works.** A PRG is secure if its output cannot be told apart from random. The cipher $\mathcal E_G$ is a one-time pad whose pad is $G(k)$. So a cipher breaker $B$ has to rely on the pad *not* being random. The reduction hands $B$ a ciphertext made from $A$'s input $r$ as the pad. If $r$ is a PRG output, $B$ sees the real cipher. If $r$ is truly random, $B$ sees a one-time pad and can only guess.

**A tiny run.** Let the messages have $j = 3$ bits. $A$ receives $r = 101$. $B$ sends $m_0 = 011$ and $m_1 = 110$. $A$ flips its own coin and gets $b = 1$. It computes $c = r \oplus m_1 = 101 \oplus 110 = 011$ and gives $c$ to $B$. If $B$ answers $g = 1$, it was right, so $A$ outputs *fake*. If $B$ answers $g = 0$, $A$ outputs *rand*. ($A$ uses only the first $j$ bits of $r$; here $r$ has exactly $j$ bits.)

<GameStepper game="red-prg-ss" />

**The probabilities, step by step.** Let $\delta$ be the advantage of $B$, so $B$ wins its own game with probability $\tfrac12 + \delta$.

- *Fake world* (probability $\tfrac12$). $c = m_b \oplus G(s)[..j]$ is a genuine ciphertext of the stream cipher, so $B$ plays its real game and is right with probability $\tfrac12 + \delta$. $A$ says *fake* exactly when $B$ is right, so $A$ is right in the same cases: $\tfrac12 + \delta$.
- *Rand world* (probability $\tfrac12$). $r[..j]$ is a uniform pad, so $c$ is a one-time pad ciphertext. The one-time pad is perfectly secure, so $B$ is right with probability exactly $\tfrac12$. $A$ says *rand* exactly when $B$ is wrong, so $A$ is right with probability $\tfrac12$ again.
- *Total.* $\tfrac12 \cdot (\tfrac12 + \delta) + \tfrac12 \cdot \tfrac12 = \tfrac12 + \tfrac{\delta}{2}$. So $A$ has advantage $\delta/2$.

With numbers: $\delta = 0.2$ gives $0.7$ in the fake world and $0.5$ in the rand world, total $\tfrac12 \cdot 0.7 + \tfrac12 \cdot 0.5 = 0.6$, an advantage of $0.1 = \delta/2$. If $G$ is $\varepsilon$-secure, then $\delta/2 \le \varepsilon$, so $\delta \le 2\varepsilon$. This is the theorem. $A$ is efficient: one coin flip, one XOR and one comparison on top of $B$.

The ideas worth remembering: $A$ has no key, so it uses its input $r$ as the keystream; the answer rule "$B$ right means fake" fits because in the fake world $B$'s game is the real one; in the rand world $B$ faces a one-time pad and wins with probability exactly $\tfrac12$. The factor 2 comes from the rand world: there $A$ wins half the time no matter what $B$ can do.

::: lecture Lecture 2, 01:24:31

The board calculation is <span class="lec" tabindex="0" data-t="Lecture 2, 01:24:18">$\tfrac12\cdot\tfrac12 + \tfrac12\bigl(\tfrac12 + \varepsilon\bigr) = \tfrac12 + \tfrac{\varepsilon}{2}$</span>, so the adversary built has advantage $\varepsilon/2$ (the board writes $\varepsilon$ for what this page calls $\delta$); earlier the teacher announced <span class="lec" tabindex="0" data-t="Lecture 2, 01:11:31">"just half the advantage"</span>. The slide text states the constants the other way round ($B$ has $\varepsilon$ and $A$ gets $2\varepsilon$). The board version is the one that gives the theorem's $2\varepsilon$, since $\delta/2 \le \varepsilon$ means $\delta \le 2\varepsilon$.

:::

### Example 2: the converse, stream cipher to PRG (worksheet 2, assignment 4)
<span class="exam-tag idea">Know the idea</span>

*Source: `ws2_semantic_security_prg_solution`, assignment 4, with assignment 3. See also [worksheet 2](/exam/worksheets/ws2).* Now the given black box $B$ is a **PRG** adversary and the constructed $A$ is a **cipher** adversary. The roles swap, so does the box.

::: definition Claim of worksheet 2, assignment 4

If the stream cipher $\mathcal E_G$ is $\varepsilon$-semantically secure, then the PRG $G$ is $\varepsilon$-secure.

:::

**Why the box works.** $A$ must produce two messages and then guess which one was encrypted. It chooses them so that the ciphertext shows either the keystream itself or pure noise, which is exactly the choice a PRG adversary faces.

- $m_0 = 0^L$ (all zeros): the ciphertext is $G(k) \oplus 0^L = G(k)$, the bare keystream, a PRG output.
- $m_1$ uniformly random: the ciphertext is $G(k) \oplus m_1$, a uniform string (assignment 3 of the same worksheet: XOR of a uniform string with anything independent is uniform).

**A tiny run.** Let $L = 4$ and $G(k) = 1010$. $A$ sends $m_0 = 0000$ and, say, $m_1 = 0110$. If the challenger's bit is $b = 0$, then $c = 1010 \oplus 0000 = 1010$, a PRG output. If $b = 1$, then $c = 1010 \oplus 0110 = 1100$. For a fixed $G(k)$, the 16 possible values of $m_1$ give 16 different values of $c$, each equally likely, so $c$ is uniform. $A$ passes $c$ to $B$.

<GameStepper game="red-ss-prg" />

**The probabilities, step by step.** The bit $b$ of the cipher game takes the role of the bit of the PRG game: $b = 0$ means *fake*, $b = 1$ means *rand*.

- $b = 0$: $c = G(k)$, a genuine PRG output from a uniform seed. $B$ is in the fake world of its own game.
- $b = 1$: $c$ is uniform. $B$ is in the rand world of its own game. (The two messages could coincide, $m_1 = 0^L$, with probability $2^{-L}$, which is negligible.)
- $A$ answers $0$ if $B$ says *fake* and $1$ if $B$ says *rand*. So $A$ wins exactly when $B$ wins.

There is no case split of the final probability, because the simulation is exact in both worlds and $A$ wins exactly when $B$ wins. So $\Pr[A \text{ wins}] = \Pr[B \text{ wins}] \ge \tfrac12 + \varepsilon$: no loss of advantage. $A$ is efficient: one random string and one comparison on top of $B$.

### Example 3: PRF to MAC (worksheet 6, assignment 1)
<span class="exam-tag must">Must know</span>

*Source: `ws6_macs_solution`, assignment 1. Prose version: [MACs](/topics/06-macs).* A forging adversary $B$ is turned into a distinguisher for the PRF $F$. This is the standard bridge from a forging game to a distinguishing game.

::: definition Claim of worksheet 6, assignment 1

Let $F : \mathcal K \times \mathcal M \to H$ be an $\varepsilon$-secure PRF, and let the MAC be $S(k,m) = F(k,m)$, verified by checking $F(k,m) = t$. Then the MAC is $\delta$-secure for $\delta = 2\varepsilon + \frac{1}{|H|}$.

:::

Here $H$ is the set of possible tags and $|H|$ its size. A **PRF** is a keyed function that no efficient adversary can tell from a truly random function. In the **forging game**, the forger $B$ announces a number $N$ of rounds, asks for the tags of $N$ messages of its choice, and must then output a pair $(m, t)$ with a new message $m$ and a valid tag $t$. Its advantage $\delta$ is its probability of success, with no $-\tfrac12$ here, because there is no secret bit to guess.

**Why the box works.** Under a real PRF, tags are the function values $F(k,m)$, so a forger can succeed. Under a truly random function, the value on a new message is uniform and unpredictable, so guessing it succeeds only with probability $\frac{1}{|H|}$. $A$ exploits this gap. It asks its own challenger for the value on the forged message and checks whether the forged tag $t$ matches. A match is evidence for the real function.

**A tiny run.** $B$ announces $N = 2$. $A$ announces $N + 1 = 3$ to its challenger. $B$ asks for the tags of $m_1$ and $m_2$. $A$ relays both queries and returns the answers $y_1, y_2$ as the tags. Then $B$ outputs a forgery $(m, t)$. $A$ spends its third round asking for the value $y$ at $m$, and outputs *fake* if $y = t$, otherwise *rand*.

<GameStepper game="red-prf-mac" />

**The probabilities, step by step.**

- *Fake world* (probability $\tfrac12$). $A$ simulates the real forging game, so $B$ forges with probability at least $\delta$. A correct forgery means $t = F(k,m) = y$, so $A$ says *fake* and is right: $\Pr[A \text{ wins} \mid \mathit{fake}] \ge \delta$.
- *Rand world* (probability $\tfrac12$). For a new $m$, the value $y$ is uniform on $H$ and independent of everything $B$ saw. $A$ is wrong only if $y = t$, which has probability $\frac{1}{|H|}$ whatever $B$ outputs. So $\Pr[A \text{ wins} \mid \mathit{rand}] \ge 1 - \frac{1}{|H|}$.
- *Total.* $\Pr[A \text{ wins}] \ge \tfrac12\delta + \tfrac12\bigl(1 - \tfrac{1}{|H|}\bigr)$, so $\mathrm{Adv}_{\mathrm{PRF}}(F, A) \ge \tfrac{\delta}{2} - \tfrac{1}{2|H|}$.
- *Conclusion.* If $F$ is $\varepsilon$-secure, then $\tfrac{\delta}{2} - \tfrac{1}{2|H|} \le \varepsilon$, so $\delta \le 2\varepsilon + \tfrac{1}{|H|}$.

With toy numbers: let $|H| = 10$ and $\delta = 0.2$. Then $\tfrac12 \cdot 0.2 + \tfrac12 \cdot 0.9 = 0.55$, an advantage of $0.05 = 0.1 - 0.05$. If $F$ is $0.05$-secure, then $\delta \le 2 \cdot 0.05 + 0.1 = 0.2$. (A real tag space is huge, so $\frac{1}{|H|}$ is negligible; $10$ is only for the arithmetic.)

Three points to remember: $A$ relays $B$'s queries to its own challenger, so it never needs the key; it makes one more query than $B$ to test the forgery; and in the rand world the test value $y$ is fresh, so its only way to coincide with $B$'s $t$ is luck, probability $\frac{1}{|H|}$. This explains the additive term in $\delta = 2\varepsilon + \frac{1}{|H|}$: a MAC can always be guessed.

::: pitfall

The slide's forgery game only demands a new pair $(m,t)$, the worksheet a new message. For this deterministic MAC a valid forgery has a new message anyway. In the rand world $B$ is not in its real game and may output an old message, but then $y$ equals the old tag, which differs from $t$, so $A$ is right.

:::

### Example 4: block cipher to counter mode (worksheet 4, assignment 2)
<span class="exam-tag idea">Know the idea</span>

*Source: `ws4-ctr_solution`, assignment 2, Theorem 1 (semantic security of CTR). Context: [modes of operation](/topics/04-modes-of-operation) and [worksheet 4](/exam/worksheets/ws4).* The same distinguishing pattern as in example 1, but the rand world is not a perfect one-time pad, because a random **permutation** does not give independent blocks. The worksheet repairs this with a **cheating game**.

::: definition Theorem 1 of worksheet 4 (semantic security of CTR)

Let $E$ be an $\varepsilon$-secure block cipher over $(\mathcal K, X)$, and let counter mode use a fixed $IV$. Then counter mode is $\delta$-semantically secure for $\delta = 2\varepsilon + \frac{n^2}{2|X|}$, where $X$ is the set of blocks and $n$ is the maximal number of blocks per message.

:::

**Why the box works.** In counter mode the keystream blocks are $E(k, 0), E(k, 1), E(k, 2), \dots$ (the counter values, written as blocks). The reduction is the same as in example 1: $A$ asks its challenger for these $n$ values, XORs them with the message and gives the result to $B$. The fake world is the real cipher. The new difficulty is the rand world: the challenger there uses a random permutation, whose outputs are all different. A one-time pad would use independent random blocks, which sometimes repeat. So the rand world is *almost* a one-time pad, and the proof must pay for the difference.

<GameStepper game="red-prp-ctr" />

**The cheating game.** This is the one new technique in this example. Imagine the challenger cheats in the rand world: it ignores the permutation and answers each query with a fresh uniform block. This is the cheating game. Two facts about it:

- The keystream is now a one-time pad, where $B$ provably has advantage $0$: $\Pr_{\mathrm{ch}}[B \text{ wins} \mid \mathit{rand}] = \tfrac12$.
- The real rand game and the cheating game are the same game, unless two blocks collide (two answers equal). A permutation never repeats a value, independent blocks can.

Therefore:

$$
\Pr[B \text{ wins} \mid \mathit{rand}] \le \frac{\Pr_{\mathrm{ch}}[B \text{ wins} \mid \mathit{rand}]}{\Pr_{\mathrm{ch}}[\neg\mathit{col} \mid \mathit{rand}]} ,
$$

where $\mathit{col}$ is the event "two blocks collide" and $\neg\mathit{col}$ means "no collision". In words: the real rand game is the cheating game conditioned on no collision, and conditioning divides by the probability of the condition.

**Bounding the collisions.** Use the union bound: the probability of "some pair collides" is at most the sum over all pairs of the probability that this pair collides. Two independent uniform blocks are equal with probability $\frac{1}{|X|}$, and there are $\binom{n}{2}$ pairs, so $\Pr_{\mathrm{ch}}[\mathit{col} \mid \mathit{rand}] \le \binom{n}{2}\frac{1}{|X|} \le \frac{n^2}{2|X|}$.

Toy check: let $|X| = 8$ and $n = 3$. There are $\binom{3}{2} = 3$ pairs, so the union bound gives $\tfrac38$. The exact probability that three independent blocks are not all different is $1 - \tfrac78 \cdot \tfrac68 = 1 - \tfrac{42}{64} = \tfrac{22}{64} \approx 0.34$, below $\tfrac38 = \tfrac{24}{64}$. So the bound is valid, only slightly too large.

**The probabilities, step by step.** With $B_w$, $B_l$ the events that $B$ wins or loses its simulated game, and $M_f$, $M_r$ the events that the PRP challenger chose fake or rand:

- *Fake world.* $c$ is a real CTR encryption, so $\Pr[B_w \mid M_f] = \tfrac12 + \delta$.
- *Rand world.* $A$ wins when $B$ loses. $\Pr[B_l \mid M_r] \ge \tfrac12 - \Pr_{\mathrm{ch}}[\mathit{col} \mid M_r] \ge \tfrac12 - \tfrac{n^2}{2|X|}$.
- *Total.* $\Pr[A \text{ wins}] = \tfrac12\Pr[B_w \mid M_f] + \tfrac12\Pr[B_l \mid M_r] \ge \tfrac12 + \tfrac{\delta}{2} - \tfrac{n^2}{4|X|}$.
- *Conclusion.* $A$ has advantage at least $\tfrac{\delta}{2} - \tfrac{n^2}{4|X|}$, which is at most $\varepsilon$ for an $\varepsilon$-secure $E$. So $\delta \le 2\varepsilon + \tfrac{n^2}{2|X|}$, the bound of the theorem.

**The CPA version.** For CTR with a random $IV$ per message and $q$ rounds, the worksheet only sketches the changes: two kinds of collisions, inside one message ($\le \frac{q n^2}{2|X|}$) and between the counter ranges of two messages ($\le \frac{n q^2}{|X|}$), so that the bound of the theorem becomes $\delta = 2\varepsilon + \frac{q^2 n}{|X|} + \frac{q n^2}{|X|}$.

::: lecture Nonce video, 00:17:30

The teacher recommends reading this proof and says it shows that CTR "more or less behaves like a one-time pad", up to a tiny exception. The exception is exactly the collision event of the cheating game: an overlap of keystreams, which for random IVs is unlikely. (Details: [modes of operation](/topics/04-modes-of-operation).)

:::

### Example 5: a modified signature scheme (worksheet 8, assignment 3)
<span class="exam-tag idea">Know the idea</span>

*Source: `ws8_pk_solution`, assignment 3. See also [worksheet 8](/exam/worksheets/ws8) and [digital signatures](/topics/12-digital-signatures).* This is a *forging* game against a *forging* game, so the template is different: no bit, no case split.

::: definition Claim of worksheet 8, assignment 3

Let $Ds = (\mathrm{Gen}, S, V)$ be a signature scheme whose keys, messages and signatures are elements of a group with operation $\cdot$. Define $Ds'$ by: $\mathrm{Gen}'$ runs $\mathrm{Gen}$ twice, giving $(k_p, k_s)$ and $(\tilde k_p, \tilde k_s)$; the public key is $(k_p, \tilde k_p)$. Signing is $S'((k_s, \tilde k_s), m) = (S(k_s,m)\cdot S(\tilde k_s,m),\; S(\tilde k_s,m))$. Verification $V'((k_p, \tilde k_p), m, (\sigma_1, \sigma_2))$ accepts if and only if $V(\tilde k_p, m, \sigma_2)$ and $V(k_p, m, \sigma_1 \cdot \sigma_2^{-1})$ both accept.

If $Ds$ is $\varepsilon$-secure, then so is $Ds'$.

:::

**Why the box works.** Take the second signature part away from the first and what remains is exactly a signature of the original scheme. With toy numbers in the group $(\mathbb Z_7, +)$, where "product" is addition and "inverse" is negation: if $S(k_s, m) = 3$ and $S(\tilde k_s, m) = 5$, then $Ds'$ outputs $(3 + 5,\, 5) = (1, 5)$, since $8 \equiv 1 \pmod 7$. Verification computes $\sigma_1 \cdot \sigma_2^{-1} = 1 - 5 = -4 \equiv 3$, which is the original signature. So any forgery of $Ds'$ contains a forgery of $Ds$, and $A$ only has to extract it.

**The trick: embedding the challenge.** The public key $k_p$ that $A$ receives from its challenger is placed into the public key that $B$ sees. $A$ generates the second key pair itself. Then it knows $\tilde k_s$, so it can finish the signatures that $B$ asks for: it relays the message to its challenger for the part that needs $k_s$, and computes the part with $\tilde k_s$ locally.

<GameStepper game="red-sig-double" />

**The analysis, step by step.**

- *Simulation.* $A$ answers every query of $B$ with a correctly distributed $Ds'$ signature under a correctly distributed public key. So $B$ sees the real forging game against $Ds'$ and forges with probability $\varepsilon$.
- *Translation.* Whenever $B$ forges, $V'$ accepts, so $\sigma^* = \sigma_1 \cdot \sigma_2^{-1}$ is valid under $k_p$. $A$ needs an efficient inversion in the group for this. $B$ never queried $m^*$ and every query of $B$ is forwarded with the same message, so $A$ did not query $m^*$ either: the forgery is on a new message.
- *Total.* $\Pr[A \text{ wins}] \ge \Pr[B \text{ wins}] = \varepsilon$. No coin flip, no case split, no loss. Efficiency: one extra $\mathrm{Gen}$, one extra signature per query and one inversion.

### What the five examples share

The table lines up the five reductions, so that you can see which parts repeat. Read it row by row.

| | Game type | $A$'s challenger holds | Simulation of $B$'s game | Output of $A$ | Loss |
|---|---|---|---|---|---|
| 1 | distinguishing | $r$ (PRG output or random) | $r$ serves as keystream | *fake* iff $B$ right | factor 2 |
| 2 | cipher game | the key and the bit | $c$ passed on as a PRG sample | the answer of $B$, renamed | none |
| 3 | distinguishing | function $f$ | queries relayed, tags returned | *fake* iff the forged tag matches | factor 2 and $\frac{1}{2\lvert H\rvert}$ |
| 4 | distinguishing | permutation $f$ | counter blocks queried, keystream built | *fake* iff $B$ right | factor 2 and collision term |
| 5 | forging | $k_s$ (signs for $A$) | own second key, relayed queries | $B$'s forgery, translated | none |

## Common mistakes
<span class="exam-tag must">Must know</span>

Grouped by the stage of the proof where they happen.

### Mistakes when building A

::: pitfall

- **Wrong direction.** Building $B$ out of $A$. $B$ is given and attacks the construction; $A$ is built and attacks the assumption. Example 2 shows the situation with the roles swapped; read the statement twice to see which object is the construction.
- **Treating $B$ as a known algorithm.** The proof must work for any $B$. No step may depend on how $B$ finds its answer; $A$ may only look at $B$'s inputs and outputs. A good sign: $B$ appears as an unlabeled box.
- **An imperfect simulation.** In the world where $A$'s input is genuine, $B$ must see exactly the distribution of its real game, with the right key distribution, right message lengths and no extra information. If $A$ could not do something (it has no key), say where the value comes from instead.
- **A wrong answer rule.** The rule "$B$ right means fake" is not a law. It fits when $B$'s success is the symptom of the real world. Check the other world: the rule must make $A$ win when $B$ has no information.

:::

### Mistakes in the probabilities

::: pitfall

- **Skipping the rand world.** "$B$ has advantage $\delta$" is a statement about the real game only. In the rand world, argue what $B$ sees (a one-time pad, a fresh uniform value) and cite why this is useless to it. Without the argument the proof is incomplete.
- **Mixing the advantage definitions.** Games with a secret bit (semantic security, CPA, PRG, PRF, PRP) have advantage $\Pr[\text{win}] - \tfrac12$. The forgery games for MACs and signatures have advantage $\Pr[\text{win}]$ with no $-\tfrac12$ (slides `06_macs` and `11_dig_sigs`). Subtracting $\tfrac12$ in the wrong place changes the constants.
- **Forgetting the world probabilities.** The two worlds of the challenger have probability $\tfrac12$ each. Weights that are missing or added up to more than 1 are a visible sign of an error.
- **Ignoring collisions.** When a random permutation is replaced by random values (cheating game), the difference is exactly the collision probability. Bound it, say that it is negligible for typical sizes, and put it into the bound.
- **A forged output that is not new.** In forging games, check that $A$'s output obeys the rules of its own game: its message must not be one it has queried. In example 3, $A$ queries the forged message only at the end, which is allowed for a PRF challenger.

:::

### Mistakes at the end

::: pitfall

- **No conclusion.** The last line must say what has been proved: "so $Y$ is $\delta$-secure for $\delta = \dots$". Also check the constants against the definition. The proof text on the Theorem 1 slide has them the wrong way round (B with $\varepsilon$ gives A $2\varepsilon$). The board arithmetic is the correct one: B with $\delta$ gives A $\delta/2$, hence the $2\varepsilon$ in the theorem.
- **Forgetting efficiency.** One sentence, but required: $A$ has the cost of $B$ plus a small overhead.

:::

## Beyond the five: hybrid arguments
<span class="exam-tag idea">Know the idea</span>

**The problem.** In public-key encryption the adversary may ask for several challenge ciphertexts, not one. The semantic security game has a single challenge. How does a bound for one challenge give a bound for many?

The public-key security notes (`pk_security_notes`, Theorem 1) show that for public-key encryption, semantic security implies CPA security with a loss of a factor $N$, the number of queries: an $\varepsilon$-semantically secure scheme is $(\varepsilon \cdot N)$-CPA secure. The notes explain the intuition: the adversary can encrypt everything itself, because it knows $k_p$, so the only extra value of the rounds is the additional challenge ciphertexts, and each of them is handled separately by a hybrid argument. The notes do not spell out the reduction, so a full answer in this style is for the reader to construct; the idea to keep is that the loss is a factor per challenge.

**A standard sketch** of the hybrid argument (textbook material, not from the notes). Let $H_j$ be the CPA game in which the first $j$ challenge answers encrypt $m_1^{(\cdot)}$ and the rest encrypt $m_0^{(\cdot)}$, so $H_0$ is the game with $b = 0$ and $H_N$ the game with $b = 1$. Walking from $H_0$ to $H_N$ changes one challenge at a time.

The semantic adversary $A$ picks $j^*$ uniformly from $1..N$ and runs $B$:

- it encrypts the queries before $j^*$ itself under $m_1$ and the queries after $j^*$ under $m_0$ (it knows $k_p$);
- it sends the pair of query $j^*$ to its own challenger, passing the challenge on.

Its secret bit $b = 0$ gives $H_{j^*-1}$, $b = 1$ gives $H_{j^*}$. The $N$ steps between $H_0$ and $H_N$ add up to $B$'s advantage, and $A$ sees one random step, so $\mathrm{Adv}(A) = \mathrm{Adv}(B)/N$ and $\mathrm{Adv}(B) \le N\varepsilon$.

Toy numbers: for $N = 3$ there are the games $H_0, H_1, H_2, H_3$ and three steps. If $B$ has advantage $0.3$ between $H_0$ and $H_3$, the three steps together are worth $0.3$, so a random step is worth $0.3/3 = 0.1$ on average. Conversely, if one step is worth at most $\varepsilon$, then $B$ has at most $3\varepsilon$.

Worksheet 8's solution mentions that this proof was planned as an assignment but not included.

## Practice list
<span class="exam-tag must">Must know</span>

In the suggested order, easy to hard. Try to write the box and the analysis before opening the solution.

1. [Worksheet 2](/exam/worksheets/ws2), assignment 4: the converse of Theorem 1 (example 2). The shortest complete reduction.
2. [Worksheet 3](/exam/worksheets/ws3), assignment 1: a PRG gives a PRF, $E(k,x)$ is the $x$-th block of $G(k)$. Pure relaying: $A$ reads the block of its input $r$ that $B$ queries. Both worlds are exact, so the answer is "same advantage".
3. [Worksheet 6](/exam/worksheets/ws6), assignment 1: PRF gives a MAC (example 3).
4. [Worksheet 8](/exam/worksheets/ws8), assignment 3: the doubled signature scheme (example 5).
5. [Worksheet 4](/exam/worksheets/ws4), assignment 2: counter mode (example 4). The longest, because of the cheating game.
6. Lecture 2, Theorem 1 itself, from a blank page (example 1).
7. Not reductions, but the same skill of writing an adversary and computing its winning probability by cases: [worksheet 1](/exam/worksheets/ws1) assignment 2, [worksheet 2](/exam/worksheets/ws2) assignment 2 (insecure PRGs), [worksheet 3](/exam/worksheets/ws3) assignment 2 (insecure PRPs), [worksheet 6](/exam/worksheets/ws6) assignments 2 and 3. The probability analysis in these is the same; there is no $B$.

Another exercise for the exam: take each example above and change one thing (a different construction around the same component, or a different game), then ask which of the seven steps changes.

## Sources

- Slides: `02_security_theory` (PRG attack game, stream cipher, Theorem 1 and its proof, slides 9–16), annotated copy for the board pictures; `06_macs` and `11_dig_sigs` (definition of EF advantage); `pk_security_notes` (public-key games, Theorem 1 on semantic to CPA).
- Worksheet solutions: `ws2_semantic_security_prg_solution` (assignments 3, 4), `ws3_block_ciphers_solution` (assignment 1), `ws4-ctr_solution` (assignment 2), `ws6_macs_solution` (assignment 1), `ws8_pk_solution` (assignment 3).
- Lecture 2: 00:22:56 (same structure for all definitions), 01:10:33 (reduction as workhorse), 01:11:31–01:24:53 (reduction proof, probabilities), 01:25:41–01:26:40 (exam remark). Nonce video: 00:17:22–00:17:30 (CTR proof). Lecture 4: 01:39:47 (homeworks). Lecture 12: 01:42:54 (exam problems are simpler than the worksheets). Exam remarks: `transcripts/EXAM_NOTES.md`.
