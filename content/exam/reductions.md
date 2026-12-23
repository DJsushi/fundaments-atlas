---
title: Reductions cookbook
description: How to build and analyze a security reduction, the hardest exam task.
---

# Reductions cookbook

**TL;DR**

- A **security reduction** proves "if the component is secure, the construction is secure" by contraposition: from any adversary $B$ that breaks the construction, build an adversary $A$ that breaks the component. $B$ is a black box that is only assumed to exist.
- $A$ plays two roles at once: an attacker against its own challenger, and the **challenger** for $B$. It feeds $B$ a simulated game, reads $B$'s answer, and translates it into its own answer.
- The analysis has a fixed shape: show that the simulation is correct in one world, bound what happens in the other, add up with the law of total probability, then compare with the assumed security of the component. Efficiency is a one-line check at the end.
- Two families: **distinguishing** games (PRG, PRF, PRP, secret bit $b$) need a case split into two worlds and a rule for the answer; **forging** games (MAC, signatures) usually relay queries and translate the forgery.
- The teacher: the hardest exam task is a reduction you have not seen, answered on about one slide. Practice with the reductions in the lectures and worksheets.

::: exam

- **The hardest exam task** is a security reduction that is not necessarily one from the lectures, "where the answer would be of this complexity", something that fits on a single slide: write how the box looks, how it is used, and analyze its probabilities. The teacher calls it "the most difficult task". *(Lecture 2, 01:25:41–01:26:23)*
- To practice, work through the reductions in the worksheets, even if only passively. *(Lecture 2, 01:26:28–01:26:40)*
- Reductions come back through the whole course, and the definitions always have the same structure, so the pattern below carries over to new primitives. *(Lecture 2, 01:26:28; 00:22:56)*
- Read the counter-mode proof in worksheet 4; the teacher recommends it. *(Nonce video, 00:17:22)*
- One exam question also replays the homeworks (how to solve them, key aspects). The homeworks are attacks, not reductions, see [homeworks](/exam/homeworks). *(Lecture 4, 01:39:47)*
- Nothing was said about memorizing particular constants. What counts is the construction of $A$ and a correct probability analysis, with the advantage you get at the end (for example $\delta/2$) stated honestly.

:::

## What a reduction proves
<span class="exam-tag must">Must know</span>

Cryptographers cannot prove that AES or ChaCha is secure. What they prove are statements of the form

> if the building block $X$ is secure, then the construction $Y$ built from $X$ is secure.

The teacher calls it "the workhorse" of modern theoretical reasoning about constructions: the security of the construction is reduced to the security of its components. *(Lecture 2, 01:10:33)* It is shown by **contraposition**: assume $Y$ is insecure and conclude that $X$ is insecure.

::: lecture Lecture 2, 01:13:57

The teacher draws the argument as a box. The left-hand side of the implication (the construction is broken) gives something that can be used: an adversary $B$ against the construction exists. It is "a black box that we don't know how it works, we just know it exists", like an "incomprehensible library function". The adversary being built, $A$, uses it as a subroutine. $A$ does not attack the component by its own means, only through $B$ (01:17:37), and it is the **challenger** towards $B$ (01:15:30).

:::

The statement has a quantitative shape. Let $\delta$ be the advantage of $B$ against $Y$. A reduction builds $A$ with

$$
\mathrm{Adv}_X(A) \;\ge\; f(\delta) \quad\text{and}\quad \text{running time of } A \approx \text{running time of } B .
$$

If $X$ is $\varepsilon$-secure then $f(\delta) \le \varepsilon$, which is solved for $\delta$: this gives the security bound of the theorem ("$Y$ is $\delta$-secure for $\delta = \dots$"). Typical shapes of $f$: $\delta$ (no loss), $\delta/2$ (a factor 2 lost), $\delta/2$ minus a small collision term.

Two warnings about direction:

- **$B$ attacks $Y$, $A$ attacks $X$.** The adversary that is given as black box attacks the new thing. The adversary that is constructed attacks the old thing, the assumption.
- A reduction proves one implication. The converse needs its own reduction (example 2 below runs in the opposite direction and has a different box).

## The recipe
<span class="exam-tag must">Must know</span>

Seven steps. Each one should appear in an exam answer.

1. **Name the assumption and the target.** Write: "Assume $X$ is $\varepsilon$-secure. Claim: $Y$ is $\delta$-secure, with $\delta = \dots$. By contraposition, let $B$ be an efficient adversary with advantage $\delta$ against $Y$. I construct an efficient adversary $A$ against $X$ that uses $B$ as a black box." (The page on [semantic security](/topics/02-semantic-security) shows this as a table.)
2. **Fix the two games.** Write down what $A$'s challenger does (its game for $X$) and what $B$ expects from its challenger (the game for $Y$). Know which messages are secret and who samples what. The simulation must give $B$ exactly what a real challenger of $Y$ gives it.
3. **Build $A$ from $B$: simulate $B$'s challenger.** Make a list of all that the challenger of $Y$ does: sample keys, a secret bit, encrypt, sign. For each item, decide whether $A$ does it itself or obtains it from its own challenger. The usual trade: $A$ cannot create the secret of its own game, for instance a key (it would not know whether the world is real or random), so it lets its challenger compute the part that needs the secret, and uses the answers.
4. **Translate $B$'s output into $A$'s output.** For a bit-guessing game: "if $B$ guesses right, say *fake*". For a forging game: turn $B$'s forgery into a forgery or a test for $A$. Check that the forbidden outputs stay forbidden (a forgery must be on a new message, for example).
5. **Analyze the probabilities.** In a distinguishing game, split by the secret bit of $A$'s challenger, both worlds having probability $\tfrac12$:
   $$\Pr[A \text{ wins}] = \tfrac12\Pr[A \text{ wins} \mid \mathit{fake}] + \tfrac12\Pr[A \text{ wins} \mid \mathit{rand}].$$
   In the *fake* world the simulation should be exact, so $B$ has its assumed advantage. In the *rand* world argue why $B$ gets nothing (a one-time pad, a fresh random value) or how little (a collision bound). In a forging game, argue that the simulation is exact and that $B$'s success implies $A$'s success, plus guessing terms where a random value appears.
6. **Compute $A$'s advantage and conclude.** Subtract $\tfrac12$ where the game has a secret bit (not in forging games, where the advantage is the winning probability). Compare with the assumed $\varepsilon$ and solve for $\delta$.
7. **Check efficiency.** One sentence: $A$ runs $B$ once, and adds a few cheap operations (sampling a bit, an XOR, a comparison, a group inversion).

**One-slide answer.** The teacher described what a full answer has: "how the box looks, how it is used, and analyze the probabilities of it" (01:26:09). In practice: a small picture of three boxes (the challenger of $X$, the reduction $A$, and $B$ nested inside $A$) as in the widgets below; the five or six lines of what $A$ does; and the probability analysis with a conclusion. The widgets follow exactly this layout: the box of $A$ contains the adversary $B$, and the analysis is shown after the last step.

## Worked examples
<span class="exam-tag must">Must know</span>

Each example is a game with the reduction box drawn: the challenger of the component on the left, $A$ in the middle, $B$ nested inside $A$. Step through to the end to see the probability analysis. Examples 1 and 3 are written out in prose on other pages and are here only as steps and analysis; links lead to the full text.

### Example 1: PRG to stream cipher (lecture 2, Theorem 1)
<span class="exam-tag must">Must know</span>

*Source: slides `02_security_theory`, proof of Theorem 1; lecture 2 at 01:11:31–01:24:53. Prose version: [semantic security](/topics/02-semantic-security).* A secure PRG $G$ gives a stream cipher $\mathcal E_G$ that is $2\varepsilon$-semantically secure. This is the reduction the teacher did on the board, and the model for every distinguishing game below.

<GameStepper game="red-prg-ss" />

The ideas worth remembering: $A$ has no key, so it uses its input $r$ as the keystream; the answer rule "$B$ right means fake" fits because in the fake world $B$'s game is the real one; in the rand world $B$ faces a one-time pad and wins with probability exactly $\tfrac12$. The factor 2 comes from the rand world: there $A$ wins half the time no matter what $B$ can do.

::: lecture Lecture 2, 01:24:31

The board calculation is $\tfrac12\cdot\tfrac12 + \tfrac12\bigl(\tfrac12 + \varepsilon\bigr) = \tfrac12 + \tfrac{\varepsilon}{2}$, so the adversary built has advantage $\varepsilon/2$ (01:24:18–01:24:53); earlier the teacher announced "just half the advantage" (01:11:31). The slide text states the constants the other way round ($B$ has $\varepsilon$ and $A$ gets $2\varepsilon$). The board version is the one that gives the theorem's $2\varepsilon$, since $\delta/2 \le \varepsilon$ means $\delta \le 2\varepsilon$.

:::

### Example 2: the converse, stream cipher to PRG (worksheet 2, assignment 4)
<span class="exam-tag idea">Know the idea</span>

*Source: `ws2_semantic_security_prg_solution`, assignment 4, with assignment 3. See also [worksheet 2](/exam/worksheets/ws2).* The task: if $\mathcal E_G$ is $\varepsilon$-semantically secure, then $G$ is $\varepsilon$-secure. Now the given black box $B$ is a **PRG** adversary and the constructed $A$ is a **cipher** adversary. The roles swap, so does the box.

<GameStepper game="red-ss-prg" />

The trick is the choice of messages: with $m_0 = 0^L$ the ciphertext is the bare keystream, and a random $m_1$ makes the ciphertext uniform (assignment 3 of the same worksheet: XOR of a uniform string with anything independent is uniform). The bit $b$ of the cipher game takes the role of the bit of the PRG game. There is no case split of the final probability, because the simulation is exact in both worlds and $A$ wins exactly when $B$ wins.

### Example 3: PRF to MAC (worksheet 6, assignment 1)
<span class="exam-tag must">Must know</span>

*Source: `ws6_macs_solution`, assignment 1. Prose version: [MACs](/topics/06-macs).* A forging adversary $B$ (the target is the MAC $S(k,m) = F(k,m)$) is turned into a distinguisher for the PRF $F$. This is the standard bridge from a forging game to a distinguishing game.

<GameStepper game="red-prf-mac" />

Three points: $A$ relays $B$'s queries to its own challenger, so it never needs the key; it makes one more query than $B$ to test the forgery; and in the rand world the test value $y$ is fresh, so its only way to coincide with $B$'s $t$ is luck, probability $\frac{1}{|H|}$. (The slide's forgery game only demands a new pair $(m,t)$, the worksheet a new message. For this deterministic MAC a valid forgery has a new message anyway. In the rand world $B$ is not in its real game and may output an old message, but then $y$ equals the old tag, which differs from $t$, so $A$ is right.) This explains the additive term in $\delta = 2\varepsilon + \frac{1}{|H|}$: a MAC can always be guessed.

### Example 4: block cipher to counter mode (worksheet 4, assignment 2)
<span class="exam-tag idea">Know the idea</span>

*Source: `ws4-ctr_solution`, assignment 2, Theorem 1 (semantic security of CTR). Context: [modes of operation](/topics/04-modes-of-operation) and [worksheet 4](/exam/worksheets/ws4).* The same distinguishing pattern as in example 1, but the rand world is not a perfect one-time pad, because a random **permutation** does not give independent blocks. The worksheet repairs this with a **cheating game**.

<GameStepper game="red-prp-ctr" />

The cheating game is the one new technique in this example. The permutation of the rand world is replaced by independent uniform blocks, where $B$ provably has advantage $0$ (it is a one-time pad). The real rand game and the cheating game are the same game, unless two blocks collide. Therefore:

$$
\Pr[B \text{ wins} \mid \mathit{rand}] \le \frac{\Pr_{\mathrm{ch}}[B \text{ wins} \mid \mathit{rand}]}{\Pr_{\mathrm{ch}}[\neg\mathit{col} \mid \mathit{rand}]} ,
$$

and $\Pr_{\mathrm{ch}}[\mathit{col} \mid \mathit{rand}]$ is bounded by the union bound over pairs. For the CPA version (CTR with a random $IV$ per message, $q$ rounds), the worksheet only sketches the changes: two kinds of collisions, inside one message ($\le \frac{q n^2}{2|X|}$) and between the counter ranges of two messages ($\le \frac{n q^2}{|X|}$), so that the bound of the theorem becomes $\delta = 2\varepsilon + \frac{q^2 n}{|X|} + \frac{q n^2}{|X|}$.

::: lecture Nonce video, 00:17:30

The teacher recommends reading this proof and says it shows that CTR "more or less behaves like a one-time pad", up to a tiny exception. The exception is exactly the collision event of the cheating game: an overlap of keystreams, which for random IVs is unlikely. (Details: [modes of operation](/topics/04-modes-of-operation).)

:::

### Example 5: a modified signature scheme (worksheet 8, assignment 3)
<span class="exam-tag idea">Know the idea</span>

*Source: `ws8_pk_solution`, assignment 3. See also [worksheet 8](/exam/worksheets/ws8) and [digital signatures](/topics/12-digital-signatures).* A scheme $Ds'$ runs the key generation of $Ds$ twice and signs with both keys, $S'((k_s, \tilde k_s), m) = (S(k_s,m)\cdot S(\tilde k_s,m),\; S(\tilde k_s,m))$. The claim: if $Ds$ is $\varepsilon$-secure then so is $Ds'$. This is a *forging* game against a *forging* game, so the template is different: no bit, no case split.

<GameStepper game="red-sig-double" />

The central idea is **embedding the challenge**: the public key that $A$ receives from its challenger is placed into the public key that $B$ sees, and $A$ generates the second key pair itself, so it can finish the signatures that $B$ asks for. Then the forgery is translated back. The new-message condition carries over: $B$ never queried $m^*$ and every query of $B$ is forwarded with the same message, so $A$ did not query it either.

### What the five examples share

| | Game type | $A$'s challenger holds | Simulation of $B$'s game | Output of $A$ | Loss |
|---|---|---|---|---|---|
| 1 | distinguishing | $r$ (PRG output or random) | $r$ serves as keystream | *fake* iff $B$ right | factor 2 |
| 2 | cipher game | the key and the bit | $c$ passed on as a PRG sample | the answer of $B$, renamed | none |
| 3 | distinguishing | function $f$ | queries relayed, tags returned | *fake* iff the forged tag matches | factor 2 and $\frac{1}{2\lvert H\rvert}$ |
| 4 | distinguishing | permutation $f$ | counter blocks queried, keystream built | *fake* iff $B$ right | factor 2 and collision term |
| 5 | forging | $k_s$ (signs for $A$) | own second key, relayed queries | $B$'s forgery, translated | none |

## Common mistakes
<span class="exam-tag must">Must know</span>

- **Wrong direction.** Building $B$ out of $A$. $B$ is given and attacks the construction; $A$ is built and attacks the assumption. Example 2 shows the situation with the roles swapped; read the statement twice to see which object is the construction.
- **Treating $B$ as a known algorithm.** The proof must work for any $B$. No step may depend on how $B$ finds its answer; $A$ may only look at $B$'s inputs and outputs. A good sign: $B$ appears as an unlabeled box.
- **An imperfect simulation.** In the world where $A$'s input is genuine, $B$ must see exactly the distribution of its real game, with the right key distribution, right message lengths and no extra information. If $A$ could not do something (it has no key), say where the value comes from instead.
- **A wrong answer rule.** The rule "$B$ right means fake" is not a law. It fits when $B$'s success is the symptom of the real world. Check the other world: the rule must make $A$ win when $B$ has no information.
- **Skipping the rand world.** "$B$ has advantage $\delta$" is a statement about the real game only. In the rand world, argue what $B$ sees (a one-time pad, a fresh uniform value) and cite why this is useless to it. Without the argument the proof is incomplete.
- **Mixing the advantage definitions.** Games with a secret bit (semantic security, CPA, PRG, PRF, PRP) have advantage $\Pr[\text{win}] - \tfrac12$. The forgery games for MACs and signatures have advantage $\Pr[\text{win}]$ with no $-\tfrac12$ (slides `06_macs` and `11_dig_sigs`). Subtracting $\tfrac12$ in the wrong place changes the constants.
- **Forgetting the world probabilities.** The two worlds of the challenger have probability $\tfrac12$ each. Weights that are missing or added up to more than 1 are a visible sign of an error.
- **Ignoring collisions.** When a random permutation is replaced by random values (cheating game), the difference is exactly the collision probability. Bound it, say that it is negligible for typical sizes, and put it into the bound.
- **A forged output that is not new.** In forging games, check that $A$'s output obeys the rules of its own game: its message must not be one it has queried. In example 3, $A$ queries the forged message only at the end, which is allowed for a PRF challenger.
- **No conclusion.** The last line must say what has been proved: "so $Y$ is $\delta$-secure for $\delta = \dots$". Also check the constants against the definition. The proof text on the Theorem 1 slide has them the wrong way round (B with $\varepsilon$ gives A $2\varepsilon$). The board arithmetic is the correct one: B with $\delta$ gives A $\delta/2$, hence the $2\varepsilon$ in the theorem.
- **Forgetting efficiency.** One sentence, but required: $A$ has the cost of $B$ plus a small overhead.

## Beyond the five: hybrid arguments
<span class="exam-tag idea">Know the idea</span>

The public-key security notes (`pk_security_notes`, Theorem 1) show that for public-key encryption, semantic security implies CPA security with a loss of a factor $N$, the number of queries: an $\varepsilon$-semantically secure scheme is $(\varepsilon \cdot N)$-CPA secure. The notes explain the intuition: the adversary can encrypt everything itself, because it knows $k_p$, so the only extra value of the rounds is the additional challenge ciphertexts, and each of them is handled separately by a hybrid argument. The notes do not spell out the reduction, so a full answer in this style is for the reader to construct; the idea to keep is that the loss is a factor per challenge.

A standard sketch of the hybrid argument (textbook material, not from the notes): let $H_j$ be the CPA game in which the first $j$ challenge answers encrypt $m_1^{(\cdot)}$ and the rest encrypt $m_0^{(\cdot)}$, so $H_0$ is the game with $b = 0$ and $H_N$ the game with $b = 1$. The semantic adversary $A$ picks $j^*$ uniformly from $1..N$ and runs $B$: it encrypts the queries before $j^*$ itself under $m_1$ and the queries after $j^*$ under $m_0$ (it knows $k_p$), and sends the pair of query $j^*$ to its own challenger, passing the challenge on. Its secret bit $b = 0$ gives $H_{j^*-1}$, $b = 1$ gives $H_{j^*}$. The $N$ steps between $H_0$ and $H_N$ add up to $B$'s advantage, and $A$ sees one random step, so $\mathrm{Adv}(A) = \mathrm{Adv}(B)/N$ and $\mathrm{Adv}(B) \le N\varepsilon$.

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
- Lecture 2: 00:22:56 (same structure for all definitions), 01:10:33 (reduction as workhorse), 01:11:31–01:24:53 (reduction proof, probabilities), 01:25:41–01:26:40 (exam remark). Nonce video: 00:17:22–00:17:30 (CTR proof). Lecture 4: 01:39:47 (homeworks). Exam remarks: `transcripts/EXAM_NOTES.md`.
