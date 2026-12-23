---
title: Authenticated encryption
description: CCA security, encrypt-then-MAC, and GCM.
---

# Authenticated encryption

**TL;DR**

- Encryption hides a message. A MAC proves that nobody changed it. These are two different jobs, and real systems need both.
- A cipher that is secure against eavesdroppers (CPA secure) can still be tampered with: an attacker can change the ciphertext, and the receiver decrypts the change without noticing.
- You can glue a cipher and a MAC together in three ways: **encrypt-then-MAC**, **MAC-then-encrypt**, **encrypt-and-MAC**. Encrypt-then-MAC always works. For the other two it depends on the concrete algorithms.
- An **AE cipher** is allowed to refuse a ciphertext when it decrypts ($\bot$ means "rejected"). **AE security** means CPA security plus **ciphertext integrity** (CI): a ciphertext the attacker makes up must be rejected.
- AE security also gives **CCA security**, which protects against an attacker who can ask for decryptions. The loss is small: $\mathrm{Adv}_{\mathrm{CCA}} \le \varepsilon + 2q\delta$.
- Real systems use ready-made AE modes (GCM, CCM, EAX, ChaCha20-Poly1305). They can also protect data that stays readable but must not be changed, such as a packet header (**associated data**, AEAD).

::: exam

- The teacher gave no list of items to memorize for this topic and made no direct exam remark about it. One point was stressed as <span class="lec" tabindex="0" data-t="Lecture 7, 00:57:25">"probably the main message you should take from this lecture"</span>: **encryption and MAC must not be combined in an ad hoc way**. Use encrypt-then-MAC, or a single AE primitive.
- Encrypt-then-MAC is <span class="lec" tabindex="0" data-t="Lecture 7, 00:56:21">the "foolproof" composition</span>: a secure cipher plus a secure MAC always works.
- The proof of "AE implies CCA" was given only as an intuition, <span class="lec" tabindex="0" data-t="Lecture 7, 01:11:24">"sweeping under the rug" the details</span>. Know the idea (union bound over the ciphertext queries, then fall back to CPA), not a formal proof.
- The slides for the practical modes are an overview: <span class="lec" tabindex="0" data-t="Lecture 7, 01:21:08">"the main message of these slides" is on slide 2</span>. Know the names and which composition each one uses, not their internals.
- General: the exam asks a security-reduction question you may not have seen, and <span class="lec" tabindex="0" data-t="Lecture 12, 01:42:54">its problems are simpler than the worksheets</span>. <span class="lec" tabindex="0" data-t="Lecture 2, 01:25:41">Practice on the reductions in the lectures and worksheets.</span> There is no worksheet for this topic.

:::

## Why CPA security is not enough
<span class="exam-tag idea">Know the idea</span>

Until now, the page on [modes of operation](/topics/04-modes-of-operation) made ciphers that keep messages **secret**. The page on [MACs](/topics/06-macs) made tags that detect **changes**. Real communication needs both guarantees at once, so this page is about combining them.

### Encryption alone does not stop tampering

CPA security says an eavesdropper learns nothing about the plaintexts from the ciphertexts. It says nothing about an attacker who **changes** a ciphertext on its way to the receiver. The modes from the earlier page are CPA secure and still easy to modify (the technical word is *malleable*).

- In CTR (and in any cipher that XORs a keystream onto the message), flipping a bit of the ciphertext flips exactly the same bit of the plaintext.
- In CBC, flipping a bit of ciphertext block $y_i$ scrambles plaintext block $x_i$ completely. It also flips the same bit of the next block $x_{i+1}$.

A small example with a one-time pad (the same idea as CTR). Take the message $m = 0110$ and the keystream $1010$. The ciphertext is $c = 0110 \oplus 1010 = 1100$. An attacker who does not know the key changes the first bit of $c$ and sends $0100$. The receiver decrypts $0100 \oplus 1010 = 1110$, which is $m$ with its first bit flipped. Nothing in the decryption can tell that the ciphertext was changed.

A MAC protects integrity but gives no secrecy. **Authenticated encryption (AE)** asks for both in one tool.

### Why a changed ciphertext is dangerous

The teacher gave an example that is deliberately academic. Imagine a mail server that decrypts incoming mail and delivers the payload to the inbox named in the header. The mails are encrypted with a stream cipher or a one-time pad.

An attacker owns a second inbox, call it Mel. The attacker intercepts an encrypted mail addressed to Bob. The header says `to: Bob`, and the attacker XORs the right bits into the encrypted header so that it says `to: Mel`.

Here is how that works byte by byte. In ASCII, `B` is $\mathtt{0x42}$ and `M` is $\mathtt{0x4D}$, so $\mathtt{0x42} \oplus \mathtt{0x4D} = \mathtt{0x0F}$. In the same way `o` against `e` gives $\mathtt{0x0A}$, and `b` against `l` gives $\mathtt{0x0E}$. XORing the three bytes $\mathtt{0F\ 0A\ 0E}$ onto the ciphertext of `Bob` makes it decrypt to `Mel`. The attacker never needs the key, only the position of the name.

The server does the decryption itself, so it drops Bob's mail into Mel's inbox. The slides draw this: the adversary adds a pattern to "the first bytes" of the ciphertext.

::: lecture Lecture 7, 01:13:26

The teacher calls the mail example "very academic". Its purpose is to show why attacks on ciphertexts matter even when nobody can read them.

A more practical case: <span class="lec" tabindex="0" data-t="Lecture 7, 01:15:22">a padding oracle attack on CBC is a homework in applied crypto courses</span>, not in this course. It is a form of chosen ciphertext attack (see the CCA section below).

:::

### Try it

Part 2 of the playground below, "Tamper", flips ciphertext bits in CBC and CTR and shows which plaintext blocks change. Nothing in the decryption refuses the modified ciphertext.

<ModesPlayground />

## Three ways to combine a cipher and a MAC
<span class="exam-tag must">Must know</span>

**The problem.** We have a cipher for secrecy and a MAC for integrity. The obvious plan is to use both. But there is more than one way to do it, and the order matters.

**The idea.** Use the cipher $E$ with key $k_E$ and the MAC's signing function $S$ with key $k_M$. The two keys are independent. Then take the message $m$ and combine the two tools in one of three orders.

- **Encrypt-then-MAC (EtM):** first encrypt, then compute the tag *of the ciphertext*.
- **MAC-then-encrypt (MtE):** first compute the tag *of the plaintext*, then encrypt message and tag together.
- **Encrypt-and-MAC (E&M):** encrypt the message, and separately compute a tag of the plaintext. Send both.

| Composition | What is sent | Tag protects |
|---|---|---|
| **Encrypt-then-MAC** (EtM) | $(c, t)$ with $c = E(k_E, m)$, $t = S(k_M, c)$ | the ciphertext |
| **MAC-then-encrypt** (MtE) | $c = E\bigl(k_E, (m, S(k_M, m))\bigr)$ | the plaintext; the tag is encrypted too |
| **Encrypt-and-MAC** (E&M) | $(c, t)$ with $c = E(k_E, m)$, $t = S(k_M, m)$ | the plaintext; the tag is sent in the clear |

The slides draw each of these as a picture. Learn the pictures: they show at a glance what is encrypted and what the tag covers.

The slides ask: "several possible combinations, not all of them secure?" A secure cipher and a secure MAC do not automatically make a secure combination. AE therefore aims to give "a single primitive" with both guarantees, so that the user does not have to build the right combination by hand.

### Which one can fail

The teacher asked the class which of the three can fail even with a secure cipher and a secure MAC, and took a vote. <span class="lec" tabindex="0" data-t="Lecture 7, 00:54:32">The vote picked **encrypt-and-MAC**.</span>

- **Encrypt-and-MAC can fail.** The definition of a MAC (existential forgery) says nothing about secrecy. <span class="lec" tabindex="0" data-t="Lecture 7, 00:55:21">Take any secure MAC and append the message to the tag</span>: it is still a secure MAC, because the verifier receives the message anyway. So a secure MAC is allowed to leak the message, and in this composition the tag travels in the clear. Whether real MACs leak is not the point: there is no guarantee.
- **Encrypt-then-MAC is "perfectly foolproof".** The ciphertext protects the plaintext. The MAC detects any change to the ciphertext, which is the thing that is actually transmitted.
- **MAC-then-encrypt "depends".** Some concrete combinations come with proofs, and some are <span class="lec" tabindex="0" data-t="Lecture 7, 00:57:05">completely broken</span>.

A simple example of a leaking tag (a standard example, not from the lecture). Suppose the MAC is deterministic, so equal messages always give equal tags. Then in encrypt-and-MAC an eavesdropper who sees two equal tags knows that the two messages are equal. That alone breaks CPA security, even though the cipher hides the messages.

::: lecture Lecture 7, 00:53:06

The teacher presented the three constructions and asked for the bad one before explaining. The point of the vote was that <span class="lec" tabindex="0" data-t="Lecture 7, 00:51:05">not every combination of a cipher and an authentication mechanism gives the properties you expect</span>.

The conclusion the teacher wants you to remember: <span class="lec" tabindex="0" data-t="Lecture 7, 00:57:25">encryption and MAC must not be combined in an ad hoc way</span>. That is why cryptographers aim for a single primitive that provides both properties at once.

:::

## AE-enabled ciphers and AE security
<span class="exam-tag must">Must know</span>

**The problem.** We want to say precisely what it means for a cipher to protect both secrecy and integrity. A normal cipher always returns a plaintext when it decrypts, even for garbage. We need decryption to be able to say "this is fishy".

**The idea.** Allow decryption to **reject**. The symbol for "rejected" is $\bot$. Then measure integrity with a game that is a copy of the forgery game for MACs, but with messages and ciphertexts instead of messages and tags.

### The cipher

::: definition Cipher for AE (Definition 1)

An **AE-enabled cipher** over $(\mathcal K, \mathcal M, \mathcal C)$ is a pair $\mathcal E = (E, D)$. Here $\mathcal K$ is the set of keys, $\mathcal M$ the set of messages and $\mathcal C$ the set of ciphertexts.

- $E : \mathcal K \times \mathcal M \to \mathcal D(\mathcal C)$ is a possibly probabilistic encryption.
- $D : \mathcal K \times \mathcal C \to \mathcal M \cup \{\bot\}$ is a decryption that may **reject** by outputting $\bot$.
- Correctness: $D(k, E(k, m)) = m$ for all $k, m$.

:::

The only new thing compared with an ordinary cipher is $\bot$. The teacher's reading: <span class="lec" tabindex="0" data-t="Lecture 7, 00:58:24">decryption may decide that the ciphertext "is fishy"</span> and refuse it.

### The ciphertext integrity game

Picture the game as a forgery contest. The attacker may buy encryptions of any messages it likes. Then it must produce one new ciphertext that the receiver accepts. If it succeeds, an outsider can inject messages, which is exactly what integrity forbids.

::: definition Ciphertext integrity (CI) game

1. The challenger samples a key $k \in \mathcal K$.
2. The adversary announces a number of rounds $N$. In each round $i$ it sends a message $m_i$ and receives $c_i = E(k, m_i)$.
3. After the last round, the adversary outputs a ciphertext $c \notin \{c_1, \dots, c_N\}$.

The adversary **wins** if $D(k, c) \ne \bot$.

The CI advantage is $\mathrm{Adv}_{\mathrm{CI}}(\mathcal E, A) = \Pr[A \text{ wins}]$. There is no "$-\frac12$" here, because there is no secret bit to guess. $\mathcal E$ has **$\delta$-ciphertext integrity** if $\mathrm{Adv}_{\mathrm{CI}}(\mathcal E, A) \le \delta$ for every efficient adversary $A$.

:::

Why must $c$ be new? Without that rule the adversary could just return one of the $c_i$. It was produced by the real encryption, so decryption accepts it, and the adversary would win every time.

::: lecture Lecture 7, 01:00:02

The CI game is <span class="lec" tabindex="0" data-t="Lecture 7, 01:00:02">"really something like an existential forgery attack game, but written in the language of plain text and ciphertext"</span>. Messages become plaintexts, tags become ciphertexts, and "valid tag" becomes <span class="lec" tabindex="0" data-t="Lecture 7, 01:01:25">"not rejected"</span>.

The condition $c \notin \{c_1, \dots, c_N\}$ plays the role of <span class="lec" tabindex="0" data-t="Lecture 7, 01:01:07">"a true forgery"</span>, one you have not already seen.

:::

### AE security

::: definition AE security (Definition 2)

A cipher $\mathcal E$ is **$(\varepsilon, \delta)$-AE secure** if it is $\varepsilon$-CPA secure and has $\delta$-ciphertext integrity.

:::

Two numbers, two jobs. $\varepsilon$ measures how well the cipher hides the plaintext. $\delta$ measures how hard it is to forge a ciphertext. A good AE cipher has both small.

## CCA security and why AE gives it
<span class="exam-tag idea">Know the idea</span>

**The problem.** In the CPA game the attacker can ask for encryptions only. A real attacker may also be able to send ciphertexts to a receiver and watch what happens, for instance whether the receiver accepts or complains. Is the cipher still safe then?

**The idea.** Give the attacker a decryption service as well. This is a **chosen ciphertext attack (CCA)**: the adversary may, besides encryptions, ask the challenger to **decrypt** ciphertexts of its choice, and sees the answers. The answer may be $\bot$.

### The CCA game

::: definition CCA attack game

**Stage 1.** The challenger samples a key $k \in \mathcal K$ and a bit $b \in \{0,1\}$, both uniformly at random. The adversary announces the number of rounds $q$.

**Stage 2.** In each round $1 \le j \le q$ the adversary chooses one of two kinds of query.

- **Plaintext query:** two messages $m_0^j, m_1^j$ of equal length. The answer is $c^j = E(k, m_b^j)$.
- **Ciphertext query:** a ciphertext $C^j \in \mathcal C$ that is **not** one of the $c^\ell$ returned by earlier plaintext queries. The answer is $M^j = D(k, C^j)$, which may be $\bot$.

**Stage 3.** The adversary outputs a guess $g \in \{0,1\}$. It wins if $g = b$.

:::

::: definition CCA advantage and CCA security

The advantage is $\mathrm{Adv}_{\mathrm{CCA}}(\mathcal E, A) = \bigl|\Pr[A \text{ wins}] - \tfrac12\bigr|$. A cipher $\mathcal E$ is **$\varepsilon$-CCA secure** if every efficient adversary has advantage at most $\varepsilon$.

:::

Without the ciphertext queries, this is exactly the CPA game. The extra power is the decryption service.

::: pitfall

Why may the ciphertext query not repeat an earlier answer? Otherwise the adversary wins at once. It would take the ciphertext $c^j$ for the messages $m_0^j, m_1^j$, ask for its decryption, and compare the answer with $m_0^j$ and $m_1^j$. The restriction blocks that cheat.

:::

### Why AE gives CCA security

If a cipher is AE secure, the decryption service is useless to the attacker. Forged ciphertexts are rejected, and a rejection reveals nothing new.

::: definition Theorem 1 (AE implies CCA)

If $\mathcal E$ is $(\varepsilon, \delta)$-AE secure, then for every efficient adversary $A$ making at most $q$ queries
$$
\mathrm{Adv}_{\mathrm{CCA}}(\mathcal E, A) \le \varepsilon + 2q\delta .
$$

:::

A feeling for the numbers. Suppose the adversary makes $q = 2^{20}$ queries (about a million) and $\delta = 2^{-60}$. Then $2q\delta = 2^{21} \cdot 2^{-60} = 2^{-39}$. So CCA security is worse than CPA security by only $2^{-39}$, which is tiny.

::: lecture Lecture 7, 01:08:07

The teacher gave an intuition for the bound, in three steps.

1. $\delta$-CI means that a ciphertext the adversary crafts is accepted with probability at most $\delta$. With at most $q$ ciphertext queries, the chance that **any** of them is accepted is at most $q\delta$. This is the <span class="lec" tabindex="0" data-t="Lecture 7, 01:10:30">union bound</span>.
2. If every ciphertext query is rejected, the answers carry no information beyond "this was a fake". Then the game is the same as one with no ciphertext queries, which is the plain CPA game. In the CPA game the adversary can tell $b = 0$ from $b = 1$ with advantage at most $\varepsilon$.
3. Telling the world $b = 0$ from the world $b = 1$ goes through the CPA game, in a chain of three steps: real world with $b=0$, then its CPA version (differs by at most $q\delta$), then the CPA version with $b=1$ (differs by at most $\varepsilon$), then the real world with $b=1$ (differs by at most $q\delta$). Adding up the steps gives <span class="lec" tabindex="0" data-t="Lecture 7, 01:12:18">$\varepsilon + 2q\delta$</span>.

The teacher says plainly that <span class="lec" tabindex="0" data-t="Lecture 7, 01:11:24">details are swept under the rug</span>, so this is the shape of the argument, not a complete proof.

:::

### CCA attacks are real

::: lecture Lecture 7, 01:15:43

<span class="lec" tabindex="0" data-t="Lecture 7, 01:15:43">POODLE (2014)</span> is a padding-oracle chosen-ciphertext attack that completely broke SSL 3.0, which used MAC-then-encrypt with CBC encryption. The slides name it as the example.

:::

## Encrypt-then-MAC
<span class="exam-tag must">Must know</span>

**The problem.** We want a composition that is secure for any secure cipher and any secure MAC, with no special conditions.

**The idea.** Encrypt first. Then compute the tag of the ciphertext. The receiver checks the tag **before** doing anything with the ciphertext. A changed ciphertext fails the check and is thrown away without being decrypted.

A tiny walk-through with the stream cipher from the start of this page. Encrypt $m = 0110$ with keystream $1010$ to get $c = 1100$, and attach the tag $t = S(k_M, c)$. The receiver checks $V(k_M, 1100, t)$ and decrypts. Now the attacker flips the first bit of $c$ and sends $(0100, t)$. The receiver checks $V(k_M, 0100, t)$, the check fails, and the answer is $\bot$. The attacker would need a valid tag for $0100$, which is a MAC forgery.

::: definition Encrypt-then-MAC (Definition 4)

Let $\mathcal E = (E, D)$ be a cipher over $(\mathcal M, \mathcal C, \mathcal K_E)$ and $(S, V)$ a MAC over $(\mathcal C, \mathcal H, \mathcal K_M)$. The EtM system is an AE-enabled cipher over $(\mathcal M, \mathcal C \times \mathcal H, \mathcal K_E \times \mathcal K_M)$:

$$
E_{\mathrm{EtM}}\bigl((k_E, k_M), m\bigr) = \bigl(c,\, S(k_M, c)\bigr) \text{ with } c \leftarrow E(k_E, m).
$$

Decryption $D_{\mathrm{EtM}}\bigl((k_E, k_M), (c, t)\bigr)$ first checks $V(k_M, c, t)$. If it is true, output $D(k_E, c)$. Otherwise output $\bot$.

:::

A forged or modified ciphertext is therefore rejected **before** it is decrypted.

::: definition Theorem 3 (EtM security)

If $\mathcal E$ is $\varepsilon$-CPA secure and the MAC is $\delta$-secure, the EtM system is $(\varepsilon, \delta)$-AE secure.

:::

Nothing is lost. <span class="lec" tabindex="0" data-t="Lecture 7, 01:20:25">The CPA level of the cipher and the forgery level of the MAC carry over unchanged</span>, and no further assumption is needed. Intuition: the ciphertext hides the plaintext, and a new valid $(c, t)$ would be a MAC forgery on $c$. This is the reason for the teacher's <span class="lec" tabindex="0" data-t="Lecture 7, 01:20:33">"bulletproof"</span> label.

::: pitfall

The keys $k_E$ and $k_M$ must be independent.

:::

## MAC-then-encrypt
<span class="exam-tag idea">Know the idea</span>

**The problem.** Some real systems compute the tag of the plaintext first and encrypt everything afterwards. Is that safe?

**The idea.** Compute the tag $S(k_M, m)$ of the plaintext, glue it to the message and encrypt the pair. The tag is hidden inside the ciphertext. This is the layout of the second picture in the composition table.

::: definition MAC-then-encrypt (Definition 3)

Let $(S, V)$ be a MAC over $(\mathcal M, \mathcal H, \mathcal K_M)$ and $\mathcal E = (E, D)$ a cipher over $(\mathcal M \times \mathcal H, \mathcal C, \mathcal K_E)$. Then
$$
E_{\mathrm{MtE}}\bigl((k_M, k_E), m\bigr) = E\bigl(k_E, (m, S(k_M, m))\bigr).
$$
Decryption computes $(m, t) = D(k_E, c)$ and outputs $\bot$ if the result is not in $\mathcal M \times \mathcal H$. Otherwise it checks $V(k_M, m, t)$ and returns $m$ or $\bot$.

:::

The weak spot is the order of steps. The receiver must decrypt first and only then learns whether the message was authentic. That gives an attacker something to probe: what the decryptor does with a tampered ciphertext can depend on what is inside it. This is the root of attacks like POODLE (a standard observation, the slides only state the failure).

::: pitfall

**In general MtE is not AE secure.** The slides name POODLE against SSL 3.0 as the failing example. Security can be recovered only for particular ciphers, as in the next theorem.

:::

::: definition Theorem 2 (MtE with CTR)

Let $\mathcal E$ be an $\varepsilon$-CPA secure **randomized counter mode** of a block cipher over $\mathcal X$, and let the MAC be $\alpha$-one-time secure. For adversaries making at most $q$ queries, the MtE system is $(\varepsilon, \delta)$-AE secure for some negligible $\delta$.

A similar theorem holds for randomized CBC if $m \,\|\, t$ is never padded (the message consists of full blocks, and the tag is one full block).

:::

A **one-time MAC** is one that stays secure when a key signs only one message. That is a weaker demand than an ordinary MAC, so the theorem asks little of the MAC.

::: lecture Lecture 7, 01:17:49

Why a one-time MAC is enough here: <span class="lec" tabindex="0" data-t="Lecture 7, 01:18:52">the tags are **encrypted**, so the adversary never sees them</span>. Even though the same MAC key signs many messages, the adversary cannot exploit that. What is needed is an encryption that behaves almost like a one-time pad, which counter mode does.

This is how some MtE constructions <span class="lec" tabindex="0" data-t="Lecture 7, 01:17:39">"used in practice, quite significantly"</span> are justified.

:::

## Practical AE modes and AEAD
<span class="exam-tag idea">Know the idea</span>

**The problem.** Building EtM by hand takes two keys, two passes over the data and care to get it right. In practice, people want one ready-made primitive.

**The idea.** AE modes are dedicated modes of a block cipher (or stream cipher) that process both parts in one pass over the data.

| Mode | Construction (slides) | Composition |
|---|---|---|
| **EAX** | nonce-based CTR, then CMAC | encrypt-then-MAC |
| **CCM** | CBC-MAC, then nonce-based CTR encryption (used for Wi-Fi) | MAC-then-encrypt |
| **GCM** | nonce-based CTR, then a Carter-Wegman-style MAC built on the one-time MAC **GHASH** | encrypt-then-MAC |
| **ChaCha20-Poly1305** | ChaCha20, then Poly1305 (Carter-Wegman-style, modular polynomial one-time MAC) | encrypt-then-MAC |

GHASH is the polynomial MAC from the [MACs](/topics/06-macs) page, evaluated over a suitable Galois field instead of $\mathbb Z_p$. GCM is the fastest of these, in particular with the hardware instruction PCLMULQDQ. Poly1305 is the same polynomial idea over modular arithmetic.

<span class="lec" tabindex="0" data-t="Lecture 7, 01:22:31">Today, particularly on accelerated hardware, the default is Galois counter mode (GCM).</span>

::: lecture Lecture 7, 01:21:45

CCM is the <span class="lec" tabindex="0" data-t="Lecture 7, 01:21:55">"potentially risky"</span> case, since it is MAC-then-encrypt. The teacher first says it falls under the MtE theorem above (CBC-MAC is secure, hence one-time secure, and counter mode is the encryption).

Then the teacher corrects the statement: the theorem presented is about **randomized** counter mode, while CCM uses **nonce-based** counter mode. The teacher adds that <span class="lec" tabindex="0" data-t="Lecture 7, 01:22:25">a separate theorem covers nonce-based counter mode together with CBC-MAC</span>. That theorem is not on the slides, so the slide's Theorem 2 does not cover CCM by itself.

:::

<!-- TODO(verify): the claim of a security theorem for CCM with nonce-based CTR is made in the lecture (01:22:25) but is not on the slides. Checked slides 07 (text and PDF): the theorem is not stated there, so the page attributes it to the teacher. -->

### Associated data (AEAD)

Sometimes part of the data must stay readable but must still be protected from changes. A packet header is a good example: routers need to read it, but nobody should be able to alter it.

::: definition AEAD

All state-of-the-art AE modes support **authenticated encryption with associated data**. The input has two parts.

- The **message** is encrypted and authenticated.
- The **associated data** is only authenticated.

:::

The associated data may be service information, for instance a packet header, where secrecy is not needed but integrity is. <span class="lec" tabindex="0" data-t="Lecture 7, 01:23:51">Leaving it unencrypted saves computation.</span>

## Pitfalls
<span class="exam-tag must">Must know</span>

::: pitfall

- **Ad hoc combinations.** Never glue an arbitrary cipher and MAC together by hand. Use encrypt-then-MAC or a dedicated AE mode. *(the teacher's main message)*
- **Using one key for both parts.** The definitions above use independent $k_E$ and $k_M$. (Standard practice and the way the definitions are stated; the lecture does not discuss the shared-key case.)
- **Encrypt-and-MAC**: the MAC tag is sent in the clear and carries no secrecy guarantee.
- **MAC-then-encrypt with CBC** broke SSL 3.0 (POODLE). It is only safe for particular ciphers (randomized CTR, or CBC with no padding of $m \,\|\, t$) and with a suitable MAC.
- **Plain CPA-secure encryption** (CTR, CBC) offers no integrity: it is malleable, as the Mail-to-Mel example shows.
- **Replay** (standard textbook remark, not in the sources). The CI game excludes ciphertexts the adversary has already seen, so an AE cipher by itself does not reject a valid ciphertext that is delivered a second time. Protocols that need replay protection add it on top, for instance with sequence numbers or nonces inside the authenticated data.

:::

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
