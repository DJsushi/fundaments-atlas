---
title: Authenticated encryption
description: CCA security, encrypt-then-MAC, and GCM.
---

# Authenticated encryption

**TL;DR**

- Secrecy (CPA-secure encryption) and integrity (a secure MAC) are different properties. A CPA-secure cipher can be tampered with freely, so real systems need both.
- There are three ways to combine a cipher and a MAC: **encrypt-then-MAC**, **MAC-then-encrypt**, **encrypt-and-MAC**. Encrypt-then-MAC is always secure. The others depend on the concrete algorithms.
- An **AE cipher** may reject in decryption ($\bot$). **AE security** = CPA security + **ciphertext integrity** (CI): a new ciphertext that the adversary crafts must be rejected.
- AE security implies **CCA security**: $\mathrm{Adv}_{\mathrm{CCA}} \le \varepsilon + 2q\delta$.
- Practical AE modes (GCM, CCM, EAX, ChaCha20-Poly1305) bundle the two parts, and support **associated data** (AEAD).

::: exam

- The teacher gave no list of items to memorize for this topic and made no direct exam remark about it. The one point stressed as "probably the main message you should take from this lecture": **encryption and MAC must not be combined in an ad hoc way**. Use encrypt-then-MAC, or a single AE primitive. *(Lecture 7, 00:57:25)*
- Encrypt-then-MAC is the "foolproof" composition: a secure cipher plus a secure MAC always works. *(Lecture 7, 00:56:21)*
- The proof of "AE implies CCA" was given only as an intuition ("sweeping under the rug" the details, 01:11:24). Know the idea (union bound over the ciphertext queries, then fall back to CPA), not a formal proof.
- The slides for the practical modes are an overview ("the main message of these slides" is on slide 2, 01:21:08). Know the names and which composition each one uses, not their internals.
- General: the exam asks a security-reduction question you may not have seen, and its problems are simpler than the worksheets. *(Lecture 2, 01:25:41; Lecture 12, 01:42:54)* There is no worksheet for this topic.

:::

## Why CPA security is not enough
<span class="exam-tag idea">Know the idea</span>

CPA security says the adversary learns nothing about the plaintexts from ciphertexts. It says nothing about an adversary who **changes** a ciphertext in transit. The modes from the [modes of operation](/topics/04-modes-of-operation) page are CPA secure and still malleable:

- In CTR (and in any XOR-with-keystream cipher), flipping a bit of $c_i$ flips exactly that bit of the plaintext block $x_i$.
- In CBC, flipping a bit of $y_i$ garbles $x_i$ and flips the same bit of $x_{i+1}$.

The receiver decrypts whatever arrives and has no way to notice. A MAC from the [MACs](/topics/06-macs) page protects integrity but gives no secrecy. Authenticated encryption (AE) asks for both.

::: lecture Lecture 7, 01:13:26

A deliberately academic example of why tampering matters. A mail server decrypts incoming mail and delivers the payload to the inbox named in the header. The mail is encrypted with a stream cipher or one-time pad. An adversary who owns another inbox (call it Mel) intercepts an encrypted mail addressed to Bob and XORs the right bits into the encrypted header so that it names Mel. The server does the decryption itself and drops Bob's mail into Mel's inbox. The slides draw this: the adversary adds a pattern to "the first bytes" of the ciphertext, and the header changes from `to: Bob` to `to: Mel`.

:::

Try it: part 2 of the playground below, "Tamper", flips ciphertext bits in CBC and CTR and shows which plaintext blocks change. Nothing in the decryption refuses the modified ciphertext.

<ModesPlayground />

## Three ways to combine a cipher and a MAC
<span class="exam-tag must">Must know</span>

Take a cipher $E$ with key $k_E$ and a MAC with signing function $S$ and key $k_M$. The two keys are independent. The slides draw three compositions of a message $m$:

| Composition | What is sent | Tag protects |
|---|---|---|
| **Encrypt-then-MAC** (EtM) | $(c, t)$ with $c = E(k_E, m)$, $t = S(k_M, c)$ | the ciphertext |
| **MAC-then-encrypt** (MtE) | $c = E\bigl(k_E, (m, S(k_M, m))\bigr)$ | the plaintext; the tag is encrypted too |
| **Encrypt-and-MAC** (E&M) | $(c, t)$ with $c = E(k_E, m)$, $t = S(k_M, m)$ | the plaintext; the tag is sent in the clear |

Single-purpose building blocks being secure does not make every composition secure. The slides ask "several possible combinations, not all of them secure?", and AE aims to provide "a single primitive" with both guarantees, so that the user does not have to build the right combination by hand.

::: lecture Lecture 7, 00:53:06

The teacher asked which of the three can fail even with a secure cipher and a secure MAC, and took a vote. The answer is **encrypt-and-MAC** (00:54:32). The reason (00:54:43): the MAC definition (existential forgery) has no secrecy requirement. Take any secure MAC and append the message to its tag: it is still a secure MAC, since the verifier gets the message anyway. A MAC may therefore leak information about the message, and in this composition the tag travels in the clear. Whether the MACs used in practice actually leak is not the point: there is no guarantee. (A standard example, not from the lecture: a deterministic MAC gives equal tags for equal messages, which already breaks CPA security.)

Encrypt-then-MAC is "perfectly foolproof" (00:56:21): the ciphertext protects the plaintext, and the MAC detects any tampering with the ciphertext, the thing that is actually transmitted. MAC-then-encrypt "depends" (00:57:05): some concrete combinations have proofs, some are completely broken.

:::

## AE-enabled ciphers and AE security
<span class="exam-tag must">Must know</span>

**Definition (cipher for AE).** An AE-enabled cipher over $(\mathcal K, \mathcal M, \mathcal C)$ is a pair $\mathcal E = (E, D)$ with

- $E : \mathcal K \times \mathcal M \to \mathcal D(\mathcal C)$, a possibly probabilistic encryption;
- $D : \mathcal K \times \mathcal C \to \mathcal M \cup \{\bot\}$, a decryption that may **reject** by outputting $\bot$;
- correctness: $D(k, E(k, m)) = m$ for all $k, m$.

The only new thing compared with an ordinary cipher is $\bot$: decryption may decide that the ciphertext "is fishy" (Lecture 7, 00:58:24).

**Ciphertext integrity (CI) game.** The challenger samples $k \in \mathcal K$. The adversary announces a number of rounds $N$. In each round $i$ it sends a message $m_i$ and receives $c_i = E(k, m_i)$. After the last round it outputs a ciphertext $c \notin \{c_1, \dots, c_N\}$. It **wins** if $D(k, c) \ne \bot$. The CI advantage is $\mathrm{Adv}_{\mathrm{CI}}(\mathcal E, A) = \Pr[A \text{ wins}]$ (no $-\frac12$: there is no secret bit). $\mathcal E$ has **$\delta$-ciphertext integrity** if $\mathrm{Adv}_{\mathrm{CI}}(\mathcal E, A) \le \delta$ for every efficient $A$.

**Definition (AE security).** $\mathcal E$ is **$(\varepsilon, \delta)$-AE secure** if it is $\varepsilon$-CPA secure and has $\delta$-ciphertext integrity.

::: lecture Lecture 7, 01:00:02

The CI game is "really something like an existential forgery attack game, but written in the language of plaintext and ciphertext". Messages become plaintexts, tags become ciphertexts, and "valid tag" becomes "not rejected" (01:01:25). The requirement $c \notin \{c_1, \dots, c_N\}$ plays the role of "a true forgery, not one you have already seen" (Lecture 7, 01:01:07). Without it, replaying an old ciphertext would win trivially.

:::

## CCA security and why AE gives it
<span class="exam-tag idea">Know the idea</span>

In a **chosen ciphertext attack** (CCA) the adversary may, besides encryptions, ask the challenger to **decrypt** ciphertexts of its choice, and watch the answers.

**CCA attack game.** Stage 1: the challenger samples $k \in \mathcal K$ and $b \in \{0,1\}$; the adversary announces $q$. Stage 2: in each round $1 \le j \le q$ the adversary chooses one of two queries.

- **Plaintext query:** two messages $m_0^j, m_1^j$ of equal length. The answer is $c^j = E(k, m_b^j)$.
- **Ciphertext query:** a ciphertext $C^j \in \mathcal C$ that is **not** among the $c^\ell$ returned by earlier plaintext queries. The answer is $M^j = D(k, C^j)$, which may be $\bot$.

Stage 3: the adversary outputs $g \in \{0,1\}$ and wins if $g = b$. The advantage is $\mathrm{Adv}_{\mathrm{CCA}}(\mathcal E, A) = \bigl|\Pr[A \text{ wins}] - \tfrac12\bigr|$, and $\mathcal E$ is $\varepsilon$-CCA secure if every efficient adversary has advantage at most $\varepsilon$.

Without the ciphertext queries this is exactly the CPA game. The restriction on ciphertext queries blocks the obvious cheat: if the adversary could decrypt $c^j$ itself, it would compare the answer with $m_0^j$ and $m_1^j$ and win at once (Lecture 7, 01:05:54).

**Theorem 1 (AE implies CCA).** If $\mathcal E$ is $(\varepsilon, \delta)$-AE secure, then for every efficient adversary $A$ making at most $q$ queries
$$
\mathrm{Adv}_{\mathrm{CCA}}(\mathcal E, A) \le \varepsilon + 2q\delta .
$$

::: lecture Lecture 7, 01:08:07

The intuition behind the bound, as the teacher gave it.

1. $\delta$-CI means that a ciphertext the adversary crafts is accepted with probability at most $\delta$. With at most $q$ ciphertext queries, the chance that **any** of them is accepted is at most $q\delta$ (union bound).
2. If every ciphertext query is rejected, the answers carry no information beyond "this was a fake". Then the game is the same as one with no ciphertext queries, which is the plain CPA game, where the adversary can distinguish $b = 0$ from $b = 1$ with advantage at most $\varepsilon$ (01:11:24 onward).
3. Telling the world $b = 0$ from the world $b = 1$ goes through the CPA game, and each of the two real worlds differs from its CPA version by at most $q\delta$. Adding up the steps gives $\varepsilon + 2q\delta$ (01:12:18).

The teacher says plainly that details are swept under the rug, so this is the shape of the argument, not a complete proof.

:::

::: lecture Lecture 7, 01:15:43

CCA attacks are practical. POODLE (2014) is a padding-oracle chosen-ciphertext attack that completely broke SSL 3.0, which used MAC-then-encrypt with CBC encryption. The slides name it as the example. The teacher mentions that a padding oracle attack against CBC is a homework in applied crypto courses, not in this one (01:15:22).

:::

## Encrypt-then-MAC
<span class="exam-tag must">Must know</span>

**Definition (EtM).** Let $\mathcal E = (E, D)$ be a cipher over $(\mathcal M, \mathcal C, \mathcal K_E)$ and $(S, V)$ a MAC over $(\mathcal C, \mathcal H, \mathcal K_M)$. The EtM system is an AE-enabled cipher over $(\mathcal M, \mathcal C \times \mathcal H, \mathcal K_E \times \mathcal K_M)$:

$$
E_{\mathrm{EtM}}\bigl((k_E, k_M), m\bigr) = \bigl(c,\, S(k_M, c)\bigr) \text{ with } c \leftarrow E(k_E, m).
$$

Decryption $D_{\mathrm{EtM}}\bigl((k_E, k_M), (c, t)\bigr)$ first checks $V(k_M, c, t)$. If it is true, output $D(k_E, c)$; otherwise output $\bot$. A forged or modified ciphertext is therefore rejected **before** it is decrypted.

**Theorem 3 (EtM security).** If $\mathcal E$ is $\varepsilon$-CPA secure and the MAC is $\delta$-secure, the EtM system is $(\varepsilon, \delta)$-AE secure.

Nothing is lost: the CPA level of the cipher and the forgery level of the MAC carry over unchanged, and no further assumption is needed (Lecture 7, 01:20:00 and 01:20:25). Intuition: the ciphertext hides the plaintext, and a new valid $(c, t)$ would be a MAC forgery on $c$. This is the reason for the teacher's "bulletproof" label. The keys $k_E$ and $k_M$ must be independent.

## MAC-then-encrypt
<span class="exam-tag idea">Know the idea</span>

**Definition (MtE).** Let $(S, V)$ be a MAC over $(\mathcal M, \mathcal H, \mathcal K_M)$ and $\mathcal E = (E, D)$ a cipher over $(\mathcal M \times \mathcal H, \mathcal C, \mathcal K_E)$. Then
$$
E_{\mathrm{MtE}}\bigl((k_M, k_E), m\bigr) = E\bigl(k_E, (m, S(k_M, m))\bigr).
$$
Decryption computes $(m, t) = D(k_E, c)$, outputs $\bot$ if the result is not in $\mathcal M \times \mathcal H$, and otherwise checks $V(k_M, m, t)$, returning $m$ or $\bot$.

Here the receiver must decrypt first and only then learns whether the message was authentic. That gives an attacker something to probe: what the decryptor does with a tampered ciphertext can depend on what is inside it. This is the root of attacks like POODLE (a standard observation, the slides only state the failure).

**In general MtE is not AE secure.** The slides name POODLE as the failing example, but security can be recovered for particular ciphers:

**Theorem 2 (MtE with CTR).** Let $\mathcal E$ be an $\varepsilon$-CPA secure **randomized counter mode** of a block cipher over $\mathcal X$, and let the MAC be $\alpha$-one-time secure. For adversaries making at most $q$ queries, the MtE system is $(\varepsilon, \delta)$-AE secure for some negligible $\delta$. A similar theorem holds for randomized CBC if $m \,\|\, t$ is never padded (the message consists of full blocks, and the tag is one full block).

::: lecture Lecture 7, 01:17:49

Why a one-time MAC is enough here: the tags are **encrypted**, so the adversary never sees them. Even though the same MAC key signs many messages, it cannot exploit that. What is needed is an encryption that behaves almost like a one-time pad, which counter mode does. This is how some MtE constructions "used in practice, quite significantly" are justified (01:17:39).

:::

## Practical AE modes and AEAD
<span class="exam-tag idea">Know the idea</span>

AE modes are dedicated modes of a block cipher (or stream cipher) that process both parts in one pass over the data.

| Mode | Construction (slides) | Composition |
|---|---|---|
| **EAX** | nonce-based CTR, then CMAC | encrypt-then-MAC |
| **CCM** | CBC-MAC, then nonce-based CTR encryption (used for Wi-Fi) | MAC-then-encrypt |
| **GCM** | nonce-based CTR, then a Carter-Wegman-style MAC built on the one-time MAC **GHASH** | encrypt-then-MAC |
| **ChaCha20-Poly1305** | ChaCha20, then Poly1305 (Carter-Wegman-style, modular polynomial one-time MAC) | encrypt-then-MAC |

GHASH is the polynomial MAC from the [MACs](/topics/06-macs) page, evaluated over a suitable Galois field instead of $\mathbb Z_p$. GCM is the fastest of these, in particular with the hardware instruction PCLMULQDQ. Poly1305 is the same polynomial idea over modular arithmetic.

::: lecture Lecture 7, 01:21:45

CCM is the "potentially risky" case, since it is MAC-then-encrypt. The teacher first says it falls under the MtE theorem above (CBC-MAC is secure, hence one-time secure, and counter mode is the encryption), then corrects the statement: the theorem the teacher presented is about **randomized** counter mode, while CCM uses **nonce-based** counter mode. The teacher adds that a separate theorem covers nonce-based counter mode together with CBC-MAC (01:22:25). That theorem is not on the slides, so the slide's Theorem 2 does not cover CCM by itself. Today, particularly on accelerated hardware, the default is Galois counter mode (01:22:31).

:::

<!-- TODO(verify): the claim of a security theorem for CCM with nonce-based CTR is made in the lecture (01:22:25) but is not on the slides. Checked slides 07 (text and PDF): the theorem is not stated there, so the page attributes it to the teacher. -->

**AEAD.** All state-of-the-art AE modes support **authenticated encryption with associated data**. The input has two parts: the **message**, which is encrypted and authenticated, and the **associated data**, which is only authenticated. The associated data may be service information, for instance a packet header, where secrecy is not needed but integrity is. Leaving it unencrypted saves computation (Lecture 7, 01:23:51).

## Pitfalls
<span class="exam-tag must">Must know</span>

- **Ad hoc combinations.** Never glue an arbitrary cipher and MAC together by hand. Use encrypt-then-MAC or a dedicated AE mode. *(the teacher's main message)*
- **Using one key for both parts.** The three definitions above use independent $k_E$ and $k_M$. (Standard practice and the way the definitions are stated; the lecture does not discuss the shared-key case.)
- **Encrypt-and-MAC**: the MAC tag is sent in the clear and carries no secrecy guarantee.
- **MAC-then-encrypt with CBC** broke SSL 3.0 (POODLE). It is only safe for particular ciphers (randomized CTR, or CBC with no padding of $m \,\|\, t$) and with a suitable MAC.
- **Plain CPA-secure encryption** (CTR, CBC) offers no integrity: it is malleable, as the Mail-to-Mel example shows.
- **Replay** (standard textbook remark, not in the sources). The CI game excludes ciphertexts the adversary has already seen, so an AE cipher by itself does not reject a valid ciphertext that is delivered a second time. Protocols that need replay protection add it on top, for instance with sequence numbers or nonces inside the authenticated data.

## Self-check

<RevealAll />

<details>
<summary>1. Name the three compositions of a cipher and a MAC. Which one is always secure, and which one can fail even with secure components?</summary>

Encrypt-then-MAC, MAC-then-encrypt and encrypt-and-MAC. Encrypt-then-MAC is always secure (CPA cipher plus secure MAC gives $(\varepsilon,\delta)$-AE). Encrypt-and-MAC can fail, since a secure MAC need not hide the message and the tag is sent in the clear. MAC-then-encrypt depends on the concrete algorithms.

</details>

<details>
<summary>2. Define the ciphertext integrity game. Why must the final ciphertext be new?</summary>

The adversary asks for encryptions $c_i = E(k, m_i)$ of messages of its choice, then outputs $c \notin \{c_1, \dots, c_N\}$ and wins if $D(k, c) \ne \bot$. If $c$ could be one of the $c_i$, replaying it would always win.

</details>

<details>
<summary>3. What is an $(\varepsilon, \delta)$-AE secure cipher? What does $\bot$ do in the definition?</summary>

A cipher that is $\varepsilon$-CPA secure and has $\delta$-ciphertext integrity. Decryption may output $\bot$ (reject); CI says that a freshly crafted ciphertext gets $\bot$ except with probability $\delta$.

</details>

<details>
<summary>4. State the CCA game. What is the restriction on ciphertext queries, and what happens without it?</summary>

It is the CPA game where each round is either a plaintext query $(m_0^j, m_1^j)$ answered with $E(k, m_b^j)$, or a ciphertext query $C^j$ answered with $D(k, C^j)$. A ciphertext query must not be a ciphertext returned by an earlier plaintext query. Otherwise the adversary decrypts $c^j$, compares with $m_0^j$ and $m_1^j$ and wins every time.

</details>

<details>
<summary>5. (Think) Sketch why $(\varepsilon, \delta)$-AE security gives $\mathrm{Adv}_{\mathrm{CCA}} \le \varepsilon + 2q\delta$.</summary>

By CI, each of the at most $q$ ciphertext queries is accepted with probability at most $\delta$, so by the union bound some query is accepted with probability at most $q\delta$. If none is accepted, all answers are $\bot$ and reveal nothing, so the game equals the CPA game with the same $b$. Compare the worlds $b=0$ and $b=1$ through their CPA versions: two steps of at most $q\delta$ each, one step of at most $\varepsilon$.

</details>

<details>
<summary>6. (Think) A CPA-secure CTR-mode cipher and a secure MAC are given. Why is sending $(E(k_E, m),\ S(k_M, m))$ not recommended, and what do you do instead?</summary>

This is encrypt-and-MAC. A secure MAC gives no secrecy: appending the message to the tag still gives a secure MAC, and the tag is sent in the clear, so it may leak information about $m$. Use encrypt-then-MAC, $(c, S(k_M, c))$ with independent keys, or a dedicated AE mode such as GCM.

</details>

<details>
<summary>7. What does AEAD add, and why is the associated data not encrypted?</summary>

Besides the message, it takes associated data, which is authenticated but not encrypted. It is for data that needs integrity but not secrecy (for instance headers). Not encrypting it saves computation.

</details>

No worksheet covers this topic. For the reduction style needed for proofs about composed schemes, see the [reductions cookbook](/exam/reductions).

## Sources

- Slides: `07_auth_enc` (slides 2 to 18; the annotated copy has no handwriting beyond the red drawing on the "CC attack: simplified example" slide, the mail server example). Definitions 1 to 4 and Theorems 1 to 3 follow the slide numbering. Related pages: [modes of operation](/topics/04-modes-of-operation), [MACs](/topics/06-macs).
- Lecture 7 (after the MAC part): 00:49:53 to 00:57:55 (motivation, three compositions), 00:58:01 to 01:02:08 (AE cipher, CI game), 01:02:27 to 01:12:41 (CCA game, AE implies CCA), 01:13:26 to 01:15:43 (mail example, padding oracle, POODLE), 01:16:26 to 01:19:34 (MtE), 01:19:51 to 01:20:50 (EtM), 01:21:08 to 01:24:30 (practical modes, AEAD). Exam remarks: `transcripts/EXAM_NOTES.md`. The lecture continues with group theory (01:24:56), which is not examined.
