---
title: Homeworks
description: The key idea of each homework, because the exam asks about them.
---

# Homeworks

**TL;DR**

- One exam question "replays" the homeworks: how would you solve them, and what are the key points of the solutions. The answer is the idea, not code.
- Each homework is one attack, and each attack works because of one design mistake.
  - **Homework 1, padding oracle on CBC.** The receiver reveals whether the padding of a message was valid. That single yes or no, asked over and over, is enough to decrypt a message without the key.
  - **Homework 2, length extension.** A Merkle–Damgård hash output is also its internal state, so the attacker can keep hashing from it. This forges the tag of the MAC "hash of the key followed by the message".
  - **Homework 3, small-subgroup attack on ECDH.** A badly chosen curve lets the attacker learn the victim's secret in small pieces, then glue the pieces together with the Chinese remainder theorem (CRT).
- The assignment texts are **not** in this project. This page covers only what the lectures say, and says where the sources are silent.

::: exam

- The teacher said that <span class="lec" tabindex="0" data-t="Lecture 4, 01:39:47">"one of the questions will be asking something about [...] some sort of replay of these homeworks. How would you address solving the homeworks?"</span> It "will ask about some key aspects of the solutions".
- Do the homeworks yourself, <span class="lec" tabindex="0" data-t="Lecture 4, 01:40:10">"at least to come up with the idea"</span>, and use an LLM at most to get the code for your idea. Generating the whole solution <span class="lec" tabindex="0" data-t="Lecture 4, 01:39:37">"end-to-end"</span> teaches nothing.
- The exam answer is the **idea** and the key points, not code. The teacher also said that <span class="lec" tabindex="0" data-t="Lecture 12, 01:42:54">exam problems are simpler than the worksheets</span>.
- Course rule: at least two non-zero points from at least two homeworks. <span class="lec" tabindex="0" data-t="Lecture 1, 00:01:23">This is mostly meant to clear out students who dropped out</span>; it is not a threshold for the exam.

:::

## What the exam asks, and what this page can offer
<span class="exam-tag must">Must know</span>

The homeworks are lightweight and, in the teacher's words, <span class="lec" tabindex="0" data-t="Lecture 1, 00:01:47">"evenly spaced throughout the semester"</span>. They exist to make students "soak up some concepts before the actual exam period". They are fully automated: <span class="lec" tabindex="0" data-t="Lecture 4, 01:39:34">"a sort of service for you"</span>.

Three homeworks are mentioned in the lectures, one per attack. The table says where each was announced.

| # | Topic | Announced |
|---|---|---|
| 1 | Padding oracle on CBC padding | <span class="lec" tabindex="0" data-t="Lecture 9, 00:53:38">Lecture 9</span> (also <span class="lec" tabindex="0" data-t="Lecture 9, 00:54:03">here</span>); published after <span class="lec" tabindex="0" data-t="Lecture 4, 01:39:08">Lecture 4</span>, due the day after <span class="lec" tabindex="0" data-t="Lecture 5, 01:39:48">Lecture 5</span> |
| 2 | Length extension, exploiting Merkle–Damgård | <span class="lec" tabindex="0" data-t="Lecture 5, 01:39:38">Lecture 5</span> and <span class="lec" tabindex="0" data-t="Lecture 6, 00:01:35">Lecture 6</span>; published after Lecture 6, <span class="lec" tabindex="0" data-t="Lecture 6, 01:33:13">two weeks to finish</span> |
| 3 | ECDH over a wrongly chosen curve | <span class="lec" tabindex="0" data-t="Lecture 9, 00:30:17">Lecture 9</span>; <span class="lec" tabindex="0" data-t="Lecture 10, 01:04:13">Lecture 10</span> (also <span class="lec" tabindex="0" data-t="Lecture 10, 01:28:26">here</span>) |

The assignment texts are not in this project. They say what the oracle or server looks like, which language to use and what exactly is submitted. The sections below therefore give the **idea** behind each homework from the lectures and the slides, plus standard background. Anything beyond that is marked. The sources mention no homework 4 or later.

For each homework, a good exam answer has four parts:

1. **The setting:** what the attacker can see or do.
2. **The weakness:** what mistake is exploited.
3. **The steps:** what the attacker does, in order.
4. **The fix:** how to stop it.

Each section below follows this order, starting with the attack in plain words.

## Homework 1: padding oracle on CBC
<span class="exam-tag must">Must know</span>

**The attack in plain words.** A block cipher works on blocks of fixed size, so the last block of a message is filled up with extra bytes, called padding. After decrypting, the receiver checks that the padding looks right. If it does not, the receiver complains, perhaps with an error message, or just by answering a little slower.

An attacker who sees that complaint learns one bit: "the padding was valid" or "it was not". This is called a **padding oracle**. The attacker sends modified ciphertexts, watches the answers, and each answer narrows down the secret plaintext. Think of a lock that beeps when the last digit is right: you open it one digit at a time instead of guessing all digits at once. The key is never touched.

**What the lectures say.** Homework 1 is a **padding-oracle attack** on CBC padding. <span class="lec" tabindex="0" data-t="Lecture 9, 00:54:03">Lecture 9 settles it</span>. On Bleichenbacher's attack against RSA with PKCS #1 padding, the teacher says the "very obvious attack is the same as homework one, some sort of padding oracle", and mentions <span class="lec" tabindex="0" data-t="Lecture 9, 00:53:38">"rotating through these bytes as we did in homework one"</span>.

In the CTR discussion of Lecture 4 the teacher notes that CTR needs no padding, <span class="lec" tabindex="0" data-t="Lecture 4, 01:03:37">"and this is good because sometimes incorrect use of the padding can lead to some security [problems]"</span>. The teacher adds that some homework "is pointed at CBC padding". The transcript garbles a course code in that sentence, so Lecture 4 alone does not say which course the homework belongs to; Lecture 9 does. <span class="lec" tabindex="0" data-t="Lecture 7, 01:15:22">Lecture 7</span> also mentions a padding-oracle homework against CBC, but there it is in "applied crypto courses", a different course, so there is no conflict.

The lectures do not describe the interface of the assignment. The steps below are the standard attack, which matches the teacher's label.

**Background needed.** Two things from the [modes page](/topics/04-modes-of-operation): how CBC links blocks, and what the padding rule is.

::: definition CBC and PKCS #7 padding (recap)

The message is cut into blocks $x_1, x_2, \dots$ and the ciphertext blocks are $y_1, y_2, \dots$. Here $E(k, \cdot)$ and $D(k, \cdot)$ are block encryption and block decryption under key $k$, $\oplus$ is bitwise XOR, and $IV$ is the random starting value.

- CBC encrypts $y_i = E(k, y_{i-1} \oplus x_i)$ with $y_0 = IV$.
- CBC decrypts $x_i = D(k, y_i) \oplus y_{i-1}$.
- PKCS #7 padding: if $r$ bytes are missing from the last block, append $r$ bytes that each have the value $r$. If the message already fills the block, append a whole block of padding. The receiver reads the last byte $r$ and removes the last $r$ bytes.

:::

For example, a block of 8 bytes holding `A B C D E` needs 3 more bytes, so it is padded to `A B C D E 03 03 03`.

**Key idea (standard padding oracle).** Suppose the receiver reveals, even only through an error message or a timing difference, whether the padding of a decrypted message was valid. The attacker then has a decryption oracle for "is the padding right?" on ciphertexts it modified. Two facts do the work:

1. The attacker controls $y_{i-1}$, so it controls $x_i = D(k, y_i) \oplus y_{i-1}$ byte by byte. The unknown value $D(k, y_i)$ stays fixed.
2. Padding is valid only if the end of the plaintext looks like `01`, or `02 02`, and so on.

Take two ciphertext blocks $y_{i-1}, y_i$ and replace the last byte of $y_{i-1}$ by a guess $g$. Try all 256 values. When the oracle says "valid", the last byte of the modified plaintext is `01`. So the real plaintext byte is $x_i[\text{last}] = \texttt{01} \oplus g \oplus y_{i-1}[\text{last}]$.

A valid padding might also come from a longer pattern like `02 02`. Changing the second-to-last byte as well settles this.

**A one-byte example.** Let the unknown value $D(k, y_i)$ end in the byte `5C`, and let the original last byte of $y_{i-1}$ be `1F`. The real last plaintext byte is then $\texttt{5C} \oplus \texttt{1F} = \texttt{43}$, the letter C. The attacker knows neither `5C` nor `43`.

- With guess $g$, the receiver computes the modified last byte $\texttt{5C} \oplus g$. It is `01` only for $g = \texttt{5D}$, so only then does the oracle say "valid".
- The attacker sees "valid" at $g = \texttt{5D}$ and computes $\texttt{01} \oplus \texttt{5D} \oplus \texttt{1F} = \texttt{43}$. One byte recovered, at most 256 queries.

Then the attacker sets the last byte so that it decrypts to `02`. It now knows `5C`, so it uses $\texttt{5C} \oplus \texttt{02} = \texttt{5E}$. It then looks for the second-to-last byte the same way, and so on through the whole block, and then block by block. The whole message is recovered without the key, at a cost of at most 256 queries per byte.

::: pitfall

- The attack gets one bit per query ("valid or not"), not a byte. The bytes come from combining many such bits.
- Changing $y_{i-1}$ destroys the plaintext of block $i-1$. The attacker does not care, because it only wants block $i$.
- The attack needs no key and no break of the block cipher. The weakness is in how the receiver reacts, not in the cipher.

:::

**Be ready to explain.**

<details>
<summary>1. What does the attacker need, and what does it learn from one query?</summary>

It needs a decryption service that tells valid padding from invalid padding on ciphertexts of the attacker's choice (a chosen ciphertext setting). One query leaks one bit: valid or not. The key is never touched. This is why CPA security alone does not protect against it: the attack is a chosen-ciphertext attack (the teacher calls the padding-oracle attack against CBC a form of chosen-ciphertext attack, <span class="lec" tabindex="0" data-t="Lecture 7, 01:15:22">Lecture 7</span>).

</details>

<details>
<summary>2. Why can a modified $y_{i-1}$ steer the plaintext of block $i$?</summary>

Because $x_i = D(k, y_i) \oplus y_{i-1}$. Changing a byte of $y_{i-1}$ changes exactly the same byte of $x_i$ and leaves $D(k, y_i)$ as it is. Block $i-1$ is destroyed, but the attacker does not care.

</details>

<details>
<summary>3. How would you defend?</summary>

Do not tell the sender whether the padding was valid: no distinct error and no timing difference. The teacher describes the same remedy for RSA with PKCS #1 padding: the TLS 1.2 server must not disclose that the syntactic check failed, but <span class="lec" tabindex="0" data-t="Lecture 9, 00:55:18">continue the handshake as normal and fail later</span>. A stronger fix is to authenticate the ciphertext before decrypting, see [authenticated encryption](/topics/07-authenticated-encryption). Using CTR avoids padding altogether (<span class="lec" tabindex="0" data-t="Lecture 4, 01:03:17">Lecture 4</span>).

</details>

## Homework 2: length extension
<span class="exam-tag must">Must know</span>

**The attack in plain words.** A hash like SHA-2 reads the message block by block and keeps a running "state". The hash output is simply the last state. So someone who holds the output of $h(m)$ holds the state after $m$, and can keep feeding more blocks into it, as if they had hashed longer data from the start. They never need to know $m$.

Now suppose a server authenticates messages with the tag $h(k \,\|\, m)$: the hash of the secret key $k$ followed by the message $m$ (the symbol $\|$ means writing two strings one after the other). The attacker sees $m$ and the tag, picks anything to append, and continues the hash from the tag. The result is a valid tag for a longer message, and the key $k$ was never needed.

**What the lectures say.** At the end of the hash lecture the teacher says that Merkle–Damgård has weaknesses, <span class="lec" tabindex="0" data-t="Lecture 5, 01:39:27">"something that can be exploited if you are not careful and you might be able to exploit it in your second homework"</span>. The next lecture starts with this property and says that <span class="lec" tabindex="0" data-t="Lecture 6, 00:01:35">"what I mean by that you will learn in the second homework"</span>.

On the MAC $h(k \,\|\, m)$ the teacher gives the outline of the forgery and adds: <span class="lec" tabindex="0" data-t="Lecture 6, 00:53:29">"this is a part of exactly what we ask you to do in the second homework. So I think you should be able to fill in these additional details"</span>.

**Background needed.** The theorem and its proof are on the [hash functions page](/topics/05-hash-functions#length-extension). The statement is short.

::: definition Length extension (informal statement)

Let $h$ be a hash built by the Merkle–Damgård paradigm, with a padding that only appends a suffix to the message, and where this suffix depends only on the message length. Write $\mathrm{pad}(m)$ for $m$ followed by its padding. Then from $h(m)$ and $\mathrm{len}(m)$, anyone can compute $h(\mathrm{pad}(m) \,\|\, m')$ for any $m'$, without knowing $m$.

:::

The reason: the hash of $m$ is exactly the internal state of the chain after the blocks of $\mathrm{pad}(m)$. Start the chain from that state, feed in $m'$ and the final padding for the new total length.

**Key idea (the forgery).** Use it against the secret-prefix MAC $\mathrm{Tag}(k, m) = h(k \,\|\, m)$. The [MACs page](/topics/06-macs) has the game.

1. Query the tag $t = h(k \,\|\, m)$ of some message $m$ (the adversary's own choice).
2. Take $t$ as the starting state. The length of $k \,\|\, m$ is known, because the key length is <span class="lec" tabindex="0" data-t="Lecture 6, 00:52:18">"typically fixed to some known number"</span> and $m$ is the adversary's.
3. Compute the padding $p$ of $k \,\|\, m$ (it depends only on the length), choose $m'$, and run the chain on $m'$ plus the final padding for length $\mathrm{len}(k \,\|\, m \,\|\, p \,\|\, m')$.
4. Output the new message $m \,\|\, p \,\|\, m'$ with that tag. It is a valid tag for a message never queried, an existential forgery, and $k$ was never needed.

**A picture in words.** Say the key has 16 bytes and $m$ has 20, so $k \,\|\, m$ has 36 bytes; the attacker knows both numbers. The server's tag is the state after the blocks of $k \,\|\, m \,\|\, p$, where $p$ is the padding for length 36. The attacker restarts the chain at $t$ and feeds the blocks of $m'$ and a new final padding. The new state equals what the server would compute for $k \,\|\, m \,\|\, p \,\|\, m'$, so it is the correct tag for the message $m \,\|\, p \,\|\, m'$.

<!-- TODO(verify): how homework 2 hands over the hash (a library with settable initial state, a custom toy hash, a web service) and whether the key length is given or must be tried is not stated in the lectures. Checked: Lecture 6 (00:01:35, 00:53:29) and Lecture 5 (01:39:38) only say the task exists and that the attack outline is the one above. -->

::: pitfall

- The attacker does not forge the tag of $m$ itself or of a chosen unrelated message. The forged message always has the form $m \,\|\, p \,\|\, m'$, with the padding $p$ in the middle.
- The attack needs the **length** of $k \,\|\, m$, not $k$. Since the key length is fixed and known, this is easy.
- This is not a break of the hash. It breaks the *use* of the hash as a MAC (see question 3 below).

:::

**Be ready to explain.**

<details>
<summary>1. Why does the attack need $h(m)$ but not $m$?</summary>

With Merkle–Damgård the output is the last chain state, and the chain continues block by block from a state alone. Hashing $\mathrm{pad}(m) \,\|\, m'$ means: first process $\mathrm{pad}(m)$ (which ends in the state $h(m)$), then process $m'$ and its padding. The attacker restarts the chain at $h(m)$. It only needs the lengths, to build the right padding.

</details>

<details>
<summary>2. Which properties of the hash and of its padding are needed?</summary>

The hash is built by the MD paradigm. The padding appends a suffix to the message and the suffix depends only on the message length, as with the original Merkle padding (<span class="lec" tabindex="0" data-t="Lecture 6, 00:02:20">Lecture 6</span>). Without a length-only padding the attacker could not compute the middle padding blocks.

</details>

<details>
<summary>3. Does this break collision resistance? How would you fix the MAC?</summary>

No. The teacher says it is <span class="lec" tabindex="0" data-t="Lecture 6, 00:09:57">not known to help against collision resistance</span>, only a dangerous property for some uses. The weakness is in using $h(k \,\|\, m)$ as a MAC, even with SHA-2. A sponge hash such as SHA-3 resists the attack because the output shows only part of the state, so <span class="lec" tabindex="0" data-t="Lecture 6, 00:53:48">KMAC works</span>. For MD hashes use HMAC, $h(k_o \,\|\, h(k_i \,\|\, m))$, where $k_o$ and $k_i$ are the outer and inner keys.

</details>

## Homework 3: small-subgroup attack on ECDH
<span class="exam-tag must">Must know</span>

**The attack in plain words.** In ECDH (elliptic-curve Diffie–Hellman) the victim has a secret number $k$. The attacker sends the victim a point $P$ on the curve, and the victim answers with the point $k \cdot P$ (the point $P$ added to itself $k$ times). The attacker wants $k$, and normally this is the hard discrete logarithm problem.

If the curve or generator is chosen badly, the points live in a group whose size has small factors. Then the answer reveals $k$ only modulo a small number $r$, which the attacker finds by trying all $r$ possibilities. Doing this for several small factors gives several remainders of $k$. The CRT (Chinese remainder theorem) glues them into one number, and that number is already $k$. The attacker solves many tiny problems instead of one big one.

**What the lectures say.** The teacher introduced the Chinese remainder theorem because <span class="lec" tabindex="0" data-t="Lecture 9, 00:30:17">"it might be actually useful also for your third homework"</span>. The teacher does not want the CRT formula memorized, only the fact that <span class="lec" tabindex="0" data-t="Lecture 9, 00:31:55">the solution exists and can be computed</span>.

The homework attacks <span class="lec" tabindex="0" data-t="Lecture 10, 01:04:13">"some implementation of elliptic curve Diffie–Hellman over a wrongly chosen elliptic curve"</span>, and "what is wrongly chosen will become clear in the homework description". The students receive <span class="lec" tabindex="0" data-t="Lecture 10, 01:28:26">"a full description of the attack"</span> and must "read through it, understand what is going on, and then launch the attack".

::: lecture Lecture 10, 01:35:30

The teacher's decomposition into three steps: brute force $k$ modulo each small factor of the cofactor $n_2$, combine the results with the Chinese remainder theorem, and realize that the result is already the whole secret $k$ and not just a residue. "More complete description is in the homework assignment". The attack is not specific to elliptic curves; <span class="lec" tabindex="0" data-t="Lecture 10, 01:28:49">it works in groups of a certain shape</span>.

:::

**Background needed.** The full lecture account (group order $n_1 \cdot n_2$, small cofactor, why $k < n_1 < n_2$ makes the CRT result the real $k$, and the defense) is on the [discrete logarithm page](/topics/10-discrete-log#small-subgroup-attack). The curve and ECDH setup is on the [elliptic curves page](/topics/11-elliptic-curves).

The CRT is the only new tool, and it is short.

::: definition Chinese remainder theorem (CRT)

For pairwise coprime moduli $r_1, \dots, r_t$ (no two share a factor), the system $x \equiv a_j \pmod{r_j}$ for $j = 1, \dots, t$ has exactly one solution modulo $r_1 \cdots r_t$, and it can be computed by an algorithm.

:::

**Key idea.** In ECDH the victim computes $k \cdot P$ from the secret scalar $k$ and a point $P$ that the attacker sends. The result is used as the shared secret, so the attacker can see what it implies. If the group order has small factors, then $k \cdot P$ carries the information $k \bmod r$ for each small factor $r$, and $r$ guesses are enough to find it. Repeating for every small prime factor and gluing with the CRT gives $k$ modulo their product. When that product exceeds $k$, it is $k$.

The teacher's example: for $r = 5$ five guesses are enough, and <span class="lec" tabindex="0" data-t="Lecture 10, 01:32:39">"reduce the search space for k by 20%"</span> (learning $k \bmod 5$ narrows $k$ to one fifth of the possible values).

<!-- TODO(verify): the lecture does not explain why k·P reveals k mod r ("this is written in the attack description"). The standard reason is that a point of order r satisfies k·Q = (k mod r)·Q, so the answers for such a Q take only r values. Whether the homework sends such points is not stated. Checked: pages 10 and 11 give the same reason, and the transcript (Lecture 10, 01:32:49) defers to the attack description. -->

**A toy example.** Suppose the cofactor is $n_2 = 3 \cdot 5 \cdot 7 = 105$, and the brute-force step has found $k \equiv 1 \pmod 3$, $k \equiv 2 \pmod 5$ and $k \equiv 3 \pmod 7$. (Standard background, not from the lecture: this works because a point $Q$ of order $r$ satisfies $k \cdot Q = (k \bmod r) \cdot Q$, so only $r$ different answers are possible.)

- The first two congruences, $x \equiv 2 \pmod 5$ and $x \equiv 3 \pmod 7$, are solved by $x = 17$ modulo 35.
- The numbers $17, 52, 87$ are the candidates modulo 105 with the right residues mod 35. Only $52$ also satisfies $x \equiv 1 \pmod 3$, because $52 = 51 + 1$.
- So $k \equiv 52 \pmod{105}$. Since $k$ is smaller than 105 in this toy setup, $k = 52$.

::: pitfall

- Do not confuse this with the **invalid-curve attack**. In the small-subgroup attack the group order itself has small factors. In the invalid-curve attack the server is fed a point from a different, weak curve. The defenses differ: cofactor check versus point validation.
- The CRT gives $k$ only *modulo the product* of the moduli. The last step, "that is already $k$", needs the product to be larger than $k$. The teacher stresses it as the third step of the attack.
- The lectures do not say why $k \cdot P$ reveals $k \bmod r$. That explanation is in the homework description, so do not claim more than the teacher did.

:::

**Be ready to explain.**

<details>
<summary>1. What is "wrongly chosen" about the curve or generator?</summary>

The group order is $n_1 n_2$, the generator only generates a subgroup of order $n_1$, and the cofactor $n_2$ (a bit larger than $n_1$) is a product of small primes (<span class="lec" tabindex="0" data-t="Lecture 10, 01:29:04">Lecture 10</span>). A well chosen setup has the generator generate the whole group, or checks the cofactor. The homework text specifies the concrete flaw; the lectures do not.

</details>

<details>
<summary>2. Where does the CRT come in, and why is the result the full secret?</summary>

Each small factor gives one congruence $k \equiv a_j \pmod{r_j}$ found by brute force. The CRT glues them into $k$ modulo $r_1 \cdots r_t$. The teacher argues that this modulus is larger than the size of the group $k$ lives in ($k < n_1 < n_2$), so <span class="lec" tabindex="0" data-t="Lecture 10, 01:34:17">the residue equals $k$</span>.

</details>

<details>
<summary>3. Why is brute force enough here, when the discrete log is hard?</summary>

Each guess only has to run over the $r_j$ values of a small factor, never over the full group order. The attacker solves many tiny discrete logs instead of one big one. This is the same principle as the Pohlig–Hellman remark in the choice of group: a smooth group order is dangerous.

</details>

<details>
<summary>4. How do you prevent it?</summary>

Never design your own curve or generator, use standard libraries (<span class="lec" tabindex="0" data-t="Lecture 10, 01:27:45">Lecture 10</span>). <span class="lec" tabindex="0" data-t="Lecture 10, 01:36:02">Compute the order of the cyclic subgroup and check the cofactor</span>: it must not have small factors that allow this brute force. The slides name the mitigation "cofactor validation". The related **invalid-curve attack** needs point validation instead (slide 18 of lecture 10, and the elliptic curves page).

</details>

## What the sources do not say

- The assignment texts, grading, the languages or platform, and the exact interface of each task.
- Whether there are homeworks beyond the third. The 2025 recording mentions a deadline for "the third homework" on the last lecture day (lecture 13 of 2025, 01:34:50), and nothing in the 2026 lectures mentions a fourth.
- Whether the exam question asks for pseudocode or only the idea. The teacher said it asks "key aspects of the solutions"; one reasonable preparation is to be able to write the steps above for each homework in a few sentences.

See also the [exam guide](/exam-guide) and the [reductions cookbook](/exam/reductions) for the other exam task type.
