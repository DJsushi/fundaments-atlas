---
title: Homeworks
description: The key idea of each homework, because the exam asks about them.
---

# Homeworks

**TL;DR**

- One exam question "replays" the homeworks: how would you solve them, and what are the key aspects of the solutions.
- Homework 1: a padding-oracle attack on CBC padding. Homework 2: length extension against Merkle–Damgård, used to forge a $h(k \,\|\, m)$ tag. Homework 3: a small-subgroup attack on ECDH over a badly chosen curve, where the CRT helps.
- The assignment texts are **not** in this project. This page covers only what the lectures say, and says where the sources are silent.

::: exam

- The teacher: "one of the questions will be asking something about [...] some sort of replay of these homeworks. How would you address solving the homeworks?" It "will ask about some key aspects of the solutions". *(Lecture 4, 01:39:47 to 01:40:10)*
- Do the homeworks yourself, "at least to come up with the idea", and use an LLM at most to get the code for your idea. Generating the whole solution "end-to-end" teaches nothing. *(Lecture 4, 01:39:37 and 01:40:10)*
- The exam answer is the **idea** and the key points, not code. The teacher also said the exam problems are simpler than the worksheets. *(Lecture 12, 01:42:49 to 01:42:59)*
- Course rule: at least two non-zero points from at least two homeworks. This is mostly meant to clear out students who dropped out; it is not a threshold for the exam. *(Lecture 1, 00:01:23)*

:::

## What the exam asks, and what this page can offer

The homeworks are lightweight, "evenly spaced throughout the semester", and exist to make students "soak up some concepts before the actual exam period" (Lecture 1, 00:01:47). They are fully automated: "a sort of service for you" (Lecture 4, 01:39:22). Three of them are mentioned in the lectures, one per attack:

| # | Topic | Announced |
|---|---|---|
| 1 | Padding oracle on CBC padding | Lecture 9, 00:53:38 and 00:54:03; published after Lecture 4 (01:39:08), due the day after Lecture 5 (01:39:48) |
| 2 | Length extension, exploiting Merkle–Damgård | Lecture 5, 01:39:38; Lecture 6, 00:01:35; published after Lecture 6, two weeks to finish (01:33:13) |
| 3 | ECDH over a wrongly chosen curve | Lecture 9, 00:30:17; Lecture 10, 01:04:13 and 01:28:26 |

The assignment texts (what the oracle or server looks like, which language, what exactly is submitted) are not in this project. The sections below therefore give the **idea** behind each homework from the lectures and the slides, plus standard background. Anything beyond that is marked. The sources mention no homework 4 or later.

For each homework, the useful exam answer has four parts: the setting (what the attacker can see or do), the weakness that is exploited, the steps of the attack, and the fix.

## Homework 1: padding oracle on CBC
<span class="exam-tag must">Must know</span>

**What the lectures say.** Homework 1 is a **padding-oracle attack** on CBC padding. Lecture 9 settles it: on Bleichenbacher's attack against RSA with PKCS #1 padding, the teacher says the "very obvious attack is the same as homework one, some sort of padding oracle", and mentions "rotating through these bytes as we did in homework one" (Lecture 9, 00:53:38 and 00:54:03). In the CTR discussion in Lecture 4 the teacher notes that CTR needs no padding, "and this is good because sometimes incorrect use of the padding can lead to some security [problems]", and that some homework "is pointed at CBC padding" (01:03:37 to 01:03:46). The transcript garbles a course code in that sentence, so Lecture 4 alone does not say which course the homework belongs to; Lecture 9 does. Lecture 7 (01:15:22) also mentions a padding-oracle homework against CBC, but there it is in "applied crypto courses", a different course, so there is no conflict.

The lectures do not describe the interface of the assignment. The steps below are the standard attack, which matches the teacher's label.

**Background needed.** Notation from the [modes page](/topics/04-modes-of-operation): CBC encrypts $y_i = E(k, y_{i-1} \oplus x_i)$ with $y_0 = IV$ and decrypts $x_i = D(k, y_i) \oplus y_{i-1}$. PKCS #7 appends $r$ bytes of value $r$ when $r$ bytes are missing, and a whole block of padding when the message is aligned. The receiver reads the last byte $r$ and removes the last $r$ bytes.

**Key idea (standard padding oracle).** Suppose the receiver reveals, even only through an error message or a timing difference, whether the padding of a decrypted message was valid. The attacker gets a decryption oracle for "is the padding right?" on ciphertexts it modified. Two facts do the work:

1. The attacker controls $y_{i-1}$ and so controls $x_i = D(k, y_i) \oplus y_{i-1}$ byte by byte. The unknown $D(k, y_i)$ stays fixed.
2. Padding is valid only if the end of the plaintext looks like `01`, or `02 02`, and so on.

Take two ciphertext blocks $y_{i-1}, y_i$ and replace the last byte of $y_{i-1}$ by a guess $g$, trying all 256 values. When the oracle says "valid", the last byte of the modified plaintext is `01`, so the real plaintext byte is $x_i[\text{last}] = \texttt{01} \oplus g \oplus y_{i-1}[\text{last}]$. (A valid padding might also come from a longer pattern like `02 02`; changing the second-to-last byte as well settles this.) Then set the last byte so that it decrypts to `02`, look for the second-to-last byte the same way, and so on through the whole block, then block by block. This costs at most 256 queries per byte, and the whole message is recovered without the key.

**Be ready to explain.**

<details>
<summary>1. What does the attacker need, and what does it learn from one query?</summary>

It needs a decryption service that tells valid padding from invalid padding on ciphertexts of the attacker's choice (a chosen ciphertext setting). One query leaks one bit: valid or not. The key is never touched. This is why CPA security alone does not protect against it: the attack is a chosen-ciphertext attack (the teacher calls the padding-oracle attack against CBC a form of chosen-ciphertext attack, Lecture 7, 01:15:22).

</details>

<details>
<summary>2. Why can a modified $y_{i-1}$ steer the plaintext of block $i$?</summary>

Because $x_i = D(k, y_i) \oplus y_{i-1}$. Changing a byte of $y_{i-1}$ changes exactly the same byte of $x_i$ and leaves $D(k, y_i)$ as it is. Block $i-1$ is destroyed, but the attacker does not care.

</details>

<details>
<summary>3. How would you defend?</summary>

Do not tell the sender whether the padding was valid: no distinct error and no timing difference. The teacher describes the same remedy for RSA with PKCS #1 padding: the TLS 1.2 server must not disclose that the syntactic check failed, but continue the handshake as normal and fail later (Lecture 9, 00:55:18 to 00:55:48). A stronger fix is to authenticate the ciphertext before decrypting, see [authenticated encryption](/topics/07-authenticated-encryption). Using CTR avoids padding altogether (Lecture 4, 01:03:17).

</details>

## Homework 2: length extension
<span class="exam-tag must">Must know</span>

**What the lectures say.** At the end of the hash lecture the teacher says that Merkle–Damgård has weaknesses, "something that can be exploited if you are not careful and you might be able to exploit it in your second homework" (Lecture 5, 01:39:27 to 01:39:48). The next lecture starts with this property and says that "what I mean by that you will learn in the second homework" (Lecture 6, 00:01:35 to 00:01:54). On the MAC $h(k \,\|\, m)$ the teacher gives the outline of the forgery and adds: "this is a part of exactly what we ask you to do in the second homework. So I think you should be able to fill in these additional details" (Lecture 6, 00:53:29 to 00:53:40).

**Background needed.** The theorem and its proof are on the [hash functions page](/topics/05-hash-functions#length-extension). In short: for an MD hash whose padding only depends on the message length, from $h(m)$ and $\mathrm{len}(m)$ anyone can compute $h(\mathrm{pad}(m) \,\|\, m')$ for any $m'$, without knowing $m$. The reason: the hash of $m$ is exactly the internal state of the chain after the blocks of $\mathrm{pad}(m)$. Start the chain from that state, feed $m'$ and the final padding for the new total length.

**Key idea (the forgery).** Use it against the secret-prefix MAC $\mathrm{Tag}(k, m) = h(k \,\|\, m)$ (the [MACs page](/topics/06-macs) has the game):

1. Query the tag $t = h(k \,\|\, m)$ of some message $m$ (the adversary's own choice).
2. Take $t$ as the starting state. The length of $k \,\|\, m$ is known because the key length is "typically fixed to some known number" (Lecture 6, 00:52:18) and $m$ is the adversary's.
3. Compute the padding $p$ of $k \,\|\, m$ (it depends only on the length), choose $m'$, and run the chain on $m'$ plus the final padding for length $\mathrm{len}(k \,\|\, m \,\|\, p \,\|\, m')$.
4. Output the new message $m \,\|\, p \,\|\, m'$ with that tag. It is a valid tag for a message never queried, an existential forgery, and $k$ was never needed.

<!-- TODO(verify): how homework 2 hands over the hash (a library with settable initial state, a custom toy hash, a web service) and whether the key length is given or must be tried is not stated in the lectures. Checked: Lecture 6 (00:01:35, 00:53:29) and Lecture 5 (01:39:38) only say the task exists and that the attack outline is the one above. -->

**Be ready to explain.**

<details>
<summary>1. Why does the attack need $h(m)$ but not $m$?</summary>

With Merkle–Damgård the output is the last chain state, and the chain continues block by block from a state alone. Hashing $\mathrm{pad}(m) \,\|\, m'$ means: first process $\mathrm{pad}(m)$ (which ends in the state $h(m)$), then process $m'$ and its padding. The attacker restarts the chain at $h(m)$. It only needs the lengths, to build the right padding.

</details>

<details>
<summary>2. Which properties of the hash and of its padding are needed?</summary>

The hash is built by the MD paradigm. The padding appends a suffix to the message and the suffix depends only on the message length, as with the original Merkle padding (Lecture 6, 00:02:20 to 00:03:09). Without a length-only padding the attacker could not compute the middle padding blocks.

</details>

<details>
<summary>3. Does this break collision resistance? How would you fix the MAC?</summary>

No. The teacher says it is not known to help against collision resistance, only a dangerous property for some uses (Lecture 6, 00:09:57 to 00:10:38). The weakness is in using $h(k \,\|\, m)$ as a MAC, even with SHA-2. A sponge hash such as SHA-3 resists the attack because the output shows only part of the state, so KMAC works (Lecture 6, 00:53:48 to 00:54:09). For MD hashes use HMAC, $h(k_o \,\|\, h(k_i \,\|\, m))$.

</details>

## Homework 3: small-subgroup attack on ECDH
<span class="exam-tag must">Must know</span>

**What the lectures say.** The teacher introduced the Chinese remainder theorem because "it might be actually useful also for your third homework" (Lecture 9, 00:30:17); the teacher does not want the CRT formula memorized, only the fact that the solution exists and can be computed (Lecture 9, 00:31:55). The homework attacks "some implementation of elliptic curve Diffie–Hellman over a wrongly chosen elliptic curve", and "what is wrongly chosen will become clear in the homework description" (Lecture 10, 01:04:13 to 01:04:35). The students receive "a full description of the attack" and must "read through it, understand what is going on, and then launch the attack" (Lecture 10, 01:28:26 to 01:28:42).

::: lecture Lecture 10, 01:35:30

The teacher's decomposition into three steps: brute force $k$ modulo each small factor of the cofactor $n_2$, combine the results with the Chinese remainder theorem, and realize that the result is already the whole secret $k$ and not just a residue. "More complete description is in the homework assignment" (01:35:51). The attack is not specific to elliptic curves; it works in groups of a certain shape (01:28:49).

:::

**Background needed.** The full lecture account (group order $n_1 \cdot n_2$, small cofactor, why $k < n_1 < n_2$ makes the CRT result the real $k$, and the defense) is on the [discrete logarithm page](/topics/10-discrete-log#small-subgroup-attack); the curve and ECDH setup is on the [elliptic curves page](/topics/11-elliptic-curves). The CRT: for pairwise coprime moduli $r_1, \dots, r_t$ the system $x \equiv a_j \pmod{r_j}$ has one solution modulo $r_1 \cdots r_t$, and it can be computed by an algorithm.

**Key idea.** In ECDH the victim computes $k \cdot P$ from the secret scalar $k$ and a point $P$ that the attacker sends, and the result is used as the shared secret, so the attacker can see what it implies. If the group order has small factors, then $k \cdot P$ carries the information $k \bmod r$ for each small factor $r$, and $r$ guesses are enough to find it (the teacher's example: $r = 5$, five guesses, "reduce the search space for $k$ by 20%", Lecture 10, 01:32:06 to 01:33:03). Repeating for every small prime factor and gluing with the CRT gives $k$ modulo their product. When that product exceeds $k$, it is $k$.

<!-- TODO(verify): the lecture does not explain why k·P reveals k mod r ("this is written in the attack description"). The standard reason is that a point of order r satisfies k·Q = (k mod r)·Q, so the answers for such a Q take only r values. Whether the homework sends such points is not stated. Checked: pages 10 and 11 give the same reason, and the transcript (Lecture 10, 01:32:49) defers to the attack description. -->

**Be ready to explain.**

<details>
<summary>1. What is "wrongly chosen" about the curve or generator?</summary>

The group order is $n_1 n_2$, the generator only generates a subgroup of order $n_1$, and the cofactor $n_2$ (a bit larger than $n_1$) is a product of small primes (Lecture 10, 01:29:04 to 01:30:44). A well chosen setup has the generator generate the whole group, or checks the cofactor. The homework text specifies the concrete flaw; the lectures do not.

</details>

<details>
<summary>2. Where does the CRT come in, and why is the result the full secret?</summary>

Each small factor gives one congruence $k \equiv a_j \pmod{r_j}$ found by brute force. The CRT glues them into $k$ modulo $r_1 \cdots r_t$. The teacher argues that this modulus is larger than the size of the group $k$ lives in ($k < n_1 < n_2$), so the residue equals $k$ (Lecture 10, 01:34:17 to 01:35:28).

</details>

<details>
<summary>3. Why is brute force enough here, when the discrete log is hard?</summary>

Each guess only has to run over the $r_j$ values of a small factor, never over the full group order. The attacker solves many tiny discrete logs instead of one big one. This is the same principle as the Pohlig–Hellman remark in the choice of group: a smooth group order is dangerous.

</details>

<details>
<summary>4. How do you prevent it?</summary>

Never design your own curve or generator, use standard libraries (Lecture 10, 01:27:45). Compute the order of the cyclic subgroup and check the cofactor: it must not have small factors that allow this brute force (01:36:02). The slides name the mitigation "cofactor validation". The related **invalid-curve attack** needs point validation instead (slide 18 of lecture 10, and the elliptic curves page).

</details>

## What the sources do not say

- The assignment texts, grading, the languages or platform, and the exact interface of each task.
- Whether there are homeworks beyond the third. The 2025 recording mentions a deadline for "the third homework" on the last lecture day (lecture 13 of 2025, 01:34:50), and nothing in the 2026 lectures mentions a fourth.
- Whether the exam question asks for pseudocode or only the idea. The teacher said it asks "key aspects of the solutions"; one reasonable preparation is to be able to write the steps above for each homework in a few sentences.

See also the [exam guide](/exam-guide) and the [reductions cookbook](/exam/reductions) for the other exam task type.
