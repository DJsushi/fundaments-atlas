---
title: Digital signatures
description: Signature security, hash-then-sign, RSA signatures, Schnorr, DSA and ECDSA.
---

# Digital signatures

<ExamFilter />

**TL;DR**

- A **signature** is a MAC with a public verification key. The extra property is **non-repudiation**: any third party can verify the signature at any time, and the signer cannot claim "this was someone else".
- A scheme is $\mathcal{D}s = (\mathrm{Gen}, S, V)$. Signing uses the secret key and may be randomized. Verification uses the public key and is deterministic. Security means resistance to **existential forgery** under chosen messages.
- **Full domain hash (FDH)** turns a trapdoor function into a signature: sign with $\mathrm{Inv}(k_s, h(m))$, verify with $\mathrm{Fwd}(k_p, \sigma) = h(m)$. For RSA, the hash is essential: without it, $(M^2, \sigma^2)$ is a forgery.
- **Schnorr** signatures $(b^r, z)$ with $z = k\,h(m \,\|\, b^r) + r$ come from discrete logarithms. The ephemeral key $r$ must be fresh and **random**, not just unique.
- DSA and ECDSA are Schnorr variants with different arithmetic and the same weakness: a reused $r$ leaks the secret key (the PlayStation 3 exploit).

::: exam

- **Do not learn DSA by heart.** The teacher showed it only as pseudocode, to spot the similarities with Schnorr: "I really don't want you to learn DSA by heart". *(Lecture 11, 01:21:01)*
- The hardest exam task is a security reduction. [Worksheet 8](/exam/worksheets/ws8), assignment 3 is a signature reduction (a doubled signature scheme, see the end of this page), so know the **existential forgery game** in the slides' notation. The hash-then-sign and FDH ideas rest on collision resistance. *(Lecture 2, 01:25:41)*
- The lecture spent time on three attacks, so they are good candidates for questions: forging textbook RSA signatures, the Schnorr ablations (why $r$, why $b^r$ in the hash), and nonce reuse. The teacher gave no explicit list for the exam.
- Zero-knowledge authentication protocols, to which Schnorr signatures are related, are **not examined**. *(Lecture 11, 00:06:35)*
- Exam problems are simpler than the worksheets, but some ask you to think. *(Lecture 12, 01:42:13)*

:::

## What a signature should do
<span class="exam-tag must">Must know</span>

In daily life a signature certifies to the recipient of a document that a concrete entity produced it or agrees to be bound by it. A MAC already gives authenticity, but only to a party who shares the secret key. A **digital signature** must do more: it certifies this to the recipient *and any other third party, at any time after the signature was produced*. This extra property is **non-repudiation**: the signer cannot deny having signed.

::: lecture Lecture 11, 00:09:05

With a MAC, the recipient holds the same key. If the signer later breaks the contract and the recipient goes to court, the signer can say "this was someone else, I never saw that secret key" (00:10:00). So verification must rely only on public information tied to the signer, the public key (00:10:31). That is why signatures need public-key technology. Besides key exchange, signatures are the second major use of public-key cryptography, and the two are often bundled: authenticated key exchange uses signatures against man-in-the-middle attacks (00:06:49, 00:07:13).

:::

## Definition
<span class="exam-tag must">Must know</span>

**Definition (digital signature scheme).** A scheme over $(\mathcal K_p, \mathcal K_s, \mathcal M, \mathrm{Sg})$ is a triple $\mathcal{D}s = (\mathrm{Gen}, S, V)$:

- $\mathrm{Gen}$ is an input-less randomized algorithm that outputs a key pair $(k_p, k_s) \in \mathcal K_p \times \mathcal K_s$. The possible outputs are the **valid keys**, written $V(\mathrm{Gen})$ in the slides.
- $S : \mathcal K_s \times \mathcal M \to \mathrm{Sg}$ is the signing algorithm, possibly randomized.
- $V : \mathcal K_p \times \mathcal M \times \mathrm{Sg} \to \{\mathrm{true}, \mathrm{false}\}$ is the deterministic verification algorithm, with $V(k_p, m, S(k_s, m)) = \mathrm{true}$ with probability 1 for every message and every valid key pair.

Signing is a secret-key operation, verification a public-key operation. The names $S$ and $V$ match those of MACs, but the keys differ.

## The existential forgery game
<span class="exam-tag must">Must know</span>

The attack game is the MAC forgery game with one change: the challenger generates $(k_p, k_s)$ and **reveals $k_p$** to the adversary, keeping $k_s$ secret.

**Existential forgery attack game** against $\mathcal{D}s$. After receiving $k_p$ the adversary picks the number of rounds $N$. In round $i$ it crafts a message $m_i \in \mathcal M$ and receives $\sigma_i = S(k_s, m_i)$. After the last round the adversary outputs $(m, \sigma) \in \mathcal M \times \mathrm{Sg}$ with $m \notin \{m_1, \dots, m_N\}$. It wins if $V(k_p, m, \sigma) = \mathrm{true}$.

<GameStepper game="sig" />

**Definition (advantage and security).** $\mathrm{Adv}_{\mathrm{Sig}}(\mathcal{D}s, A) = \Pr[A \text{ wins the e.f. game}]$. The scheme $\mathcal{D}s$ is $\varepsilon$-secure if every efficient adversary has advantage at most $\varepsilon$.

"Existential" means that the forged message may be meaningless; the adversary only needs some new message. A new signature on an old message does not count, since the rule is $m \notin \{m_1, \dots, m_N\}$.

::: lecture Lecture 11, 00:15:16

The teacher presents the game as "basically the MAC game in a public-key setting": the only changes are the key pair and the public key given to the adversary. The adversary is adaptive: each message may depend on earlier signatures. The forgery is a signature for a message that did not appear in the information-gathering phase. Compare the [MAC page](/topics/06-macs).

:::

## Hashing before signing
<span class="exam-tag must">Must know</span>

Practical schemes sign a **hash** of the message, computed by a collision-resistant hash function $h$, not the message itself. There are two reasons.

- **Efficiency.** Public-key operations (modular arithmetic, elliptic curves) are much more expensive than symmetric ones. Signing the hash of a PDF of several megabytes costs the same as signing a short string.
- **Security.** Some schemes are insecure without the hash. RSA is the example below.

The slides state that if $\mathcal{D}s$ is secure over a general message space $\mathcal M$, the scheme $\mathcal{D}s_h$ that applies a collision-resistant $h$ before signing and verifying is also secure. Intuition: a forger of a signed hash would need a different document with the same hash value, which is a collision. See [hash functions](/topics/05-hash-functions).

::: lecture Lecture 11, 00:17:52

Because hashing is so natural, some textbooks drop it from the algorithms and only assume that $\mathcal M$ is the hash space. The teacher's pseudocode always writes the hash explicitly. With a collision-resistant hash, hashing first loses nothing (00:20:55).

:::

## Full domain hash
<span class="exam-tag must">Must know</span>

A **trapdoor function** $f : \mathcal K_p \times \mathcal X \to \mathcal Y$ comes with two efficient algorithms. $\mathrm{Fwd}(k_p, m)$ computes $f(k_p, m)$. $\mathrm{Inv}(k_s, c)$ computes a preimage, so $\mathrm{Inv}(k_s, f(k_p, m)) = m$ for all valid key pairs. Without $k_s$, finding a preimage of a given $c$ is hard. The RSA function is the only candidate seen in the course (see [RSA](/topics/09-rsa)).

**Full domain hash.** Key generation is the same as for the corresponding encryption scheme. The roles of the two operations are swapped:

- **Sign:** return $\mathrm{Inv}(k_s, h(m))$.
- **Verify:** return true iff $\mathrm{Fwd}(k_p, \sigma) = h(m)$.

**Theorem 1 (informal).** If $f$ is a trapdoor function and $h$ a collision-resistant hash function, the full domain hash derived from them is secure.

Why a forger should struggle: it must find $\sigma$ with $\mathrm{Fwd}(k_p, \sigma) = h(m)$ for a fresh $m$, which means inverting the trapdoor function on a target it cannot choose.

::: lecture Lecture 11, 00:43:18

The name "full domain" says that the hash must cover the whole domain of the trapdoor function. The unspoken assumption of the theorem is that the codomain of $h$ is the full message space of the trapdoor function. The security theorem rests on that. See also the short-hash problem below.

:::

## RSA signatures
<span class="exam-tag must">Must know</span>

The **RSA signature scheme** instantiates FDH with $\mathrm{Fwd}(k_p, m) = m^e \bmod N$ and $\mathrm{Inv}(k_s, c) = c^d \bmod N$. So

$$
\sigma = h(m)^d \bmod N, \qquad \text{accept iff } \sigma^e \equiv h(m) \pmod N .
$$

A valid signature verifies because $(h(m)^d)^e = h(m)^{ed} = h(m)$ modulo $N$. It was the first widely adopted signature scheme.

### Why the hash is essential

Remove the hash ("bastardized RSA", in the teacher's words): $\sigma = M^d$, accept iff $\sigma^e \equiv M$. Play the forgery game:

1. Ask for the signature $\sigma = M^d$ on any message $M$. One round is enough.
2. Output the pair $(M^2,\, \sigma^2)$. The message $M^2$ is new, and $\sigma^2$ is easy to compute.
3. It verifies: $(\sigma^2)^e = M^{2de} = (M^{ed})^2 = M^2$.

<GameStepper game="sig-textbook-rsa" />

The attack exploits the multiplicative structure of RSA: signatures can be produced from other signatures by arithmetic alone. The same trick combines any signed messages, since $\sigma(M_1)\,\sigma(M_2)$ is a valid signature on $M_1 M_2$. With the hash, the forgery would have to be $h(M^2)^d$, but the adversary only holds $h(M)^{2d}$, and in general $h(M^2) \ne h(M)^2$. The hash acts like a randomizer that destroys the algebraic structure.

::: lecture Lecture 11, 00:30:21

The teacher runs this attack live with the class, with the sentence "the use of hash function is essential for security here" (also on the slide). Note that the argument "forging means computing an $e$-th root of the target" holds even without the hash, so the root-hardness argument alone does not explain security: the direct arithmetic route above exists (00:28:49 and 00:30:21).

:::

### Short hashes and padding

::: lecture Lecture 11, 00:37:40

The same attack works as soon as the adversary finds three messages with $h(M_1) = h(M_2)\,h(M_3)$: request signatures on $M_2, M_3$, multiply, and the product is a signature on $M_1$. If the hash has only a few hundred bits, such triples are "not that difficult to find". The teacher considers 256-bit hashes, the usual SHA-256 output, borderline for RSA (00:39:05). An RSA modulus has about 3000 bits at least (the NSA advice quoted at the start of the lecture is 3072 bits, 00:02:50), so the hash must span the full domain.

Two workarounds (00:40:00): use a hash with long output, such as Keccak or another sponge construction, or **pad** a normal hash to the modulus length.

:::

The slides name two paddings:

- **PKCS #1 (v1.5)** is deterministic: the bytes `00 01`, then `FF FF … FF`, then `00`, then a `DigestInfo` field identifying $h$, then $h(m)$, for a total length equal to the bit length of $N$. If implemented badly it is susceptible to a variant of **Bleichenbacher's attack**. The teacher says it is still the form most RSA signatures take in practice (00:40:21), a claim the teacher took from a quick query, not a measured fact.
- **RSA-PSS** (PKCS #1 v2.1) pads with a **random salt**. The verifier can cancel the randomness and still verify against the original message. The teacher skipped the details. Newer standards require it: it is mandatory for RSA handshake signatures in TLS 1.3 (slide 11; 00:41:43 and 00:42:43).

The teacher described PKCS #1 only loosely, as the hash extended with "more or less fixed bits" (00:40:44), and skipped the byte layout and the PSS details, so the idea is what counts.

## Schnorr signatures
<span class="exam-tag must">Must know</span>

Schnorr signatures are based on discrete logarithms and derived from Schnorr's authentication protocol via the Fiat–Shamir trick (zero-knowledge is not examined, see [zero-knowledge](/topics/13-zero-knowledge)). They are efficient and have strong security guarantees. Because of a patent at the time, they were not widely adopted.

::: lecture Lecture 11, 00:44:27

Schnorr is older than DSA and simpler. The patent blocked standardization; DSA was designed to be similar in strength yet different enough to avoid the patent, which, according to the teacher, explains its more complicated form (00:45:10, 00:45:48). The restriction was lifted around 2009. Since then Schnorr signatures appear in modern elliptic-curve libraries and in the Bitcoin protocol (00:46:37).

:::

**Setup.** Work in a group $G$ and fix a generator $b$ of a cyclic subgroup of prime order $q$. (The slide says "$G$ of order $p$"; that $p$ is only $|G|$ and is never used again. Exponents live modulo the subgroup order $q$, not modulo $|G|$. Do not confuse it with the prime $p$ of DSA below.) The secret key is $k_s = (G, b, q, k)$ with $k \in \{0, \dots, q-1\}$. The public key is $k_p = (G, b, q, \kappa)$ with $\kappa = b^k$. The hash $h$ maps into $\mathbb Z_q^\times$ (group elements are encoded as bit strings before hashing).

**Signing** of $m$:

$$
r \xleftarrow{R} \mathbb Z_q^\times, \qquad z = k \cdot h(m \,\|\, b^r) + r \pmod q, \qquad \text{output } (b^r,\, z).
$$

**Verification** of $(\rho, z)$: compute $v = b^z \cdot \kappa^{-h(m \| \rho)}$ and accept iff $v = \rho$.

**Correctness.** For a valid signature $\rho = b^r$, so

$$
b^z \kappa^{-h(m\|\rho)} = b^{\,k\,h(m\|b^r) + r - k\,h(m\|b^r)} = b^r = \rho .
$$

The terms with $k$ cancel; all exponents are taken modulo $q$.

::: lecture Lecture 11, 00:47:21

The per-signature random value $r$ is called the **ephemeral key**. Some literature calls it a nonce, some a salt; the teacher says "salt" may be a misnomer. The verifier can compute everything in the check: $b$, $\kappa$, $m$, $h$ and $z$ are known, and $\rho$ comes with the signature (00:57:30). The value $\rho = b^r$ carries information about $r$ without revealing it, thanks to the hardness of the discrete logarithm (00:56:00).

:::

### Why each part is there: ablations

The teacher's way to understand the scheme is to remove one component at a time and see what breaks.

**1. Remove $r$.** Then $z = k \cdot h(m)$, and anyone computes $k = z \cdot h(m)^{-1}$: the secret key leaks. The ephemeral key masks $k$ like a clock dial moved by a random amount: modulo $q$, $z$ looks uniformly random to anyone who does not know $r$ (01:01:09, 01:03:35).

**2. Remove $b^r$ from the hash.** The verifier then checks $\rho = b^z \kappa^{-h(m)}$. The forger controls both $z$ and $\rho$, so it picks any $z$ and sets $\rho := b^z \kappa^{-h(m)}$, a value it can compute from public data. The forgery verifies for any message. The trick reverses the correct order of choices: honestly one picks $r$, then computes $\rho = b^r$ and then $z$. The forger fixed $z$ first and computed $\rho$ afterwards (01:08:21, 01:09:43). With $\rho$ inside the hash it would have to solve an equation in which $\rho$ appears both as a group element and inside an exponent, which is hard (01:12:47).

**3. Reuse $r$.** See the next section.

::: lecture Lecture 11, 01:10:59

The value $b^r$ is a **commitment**, the same idea as in Schnorr's zero-knowledge identification protocol. There the verifier supplies the randomness; in a signature nobody interacts, so hashing $b^r$ together with the message proves that the commitment was fixed before $z$ was computed. Zero-knowledge proofs are not examined.

:::

## Nonce reuse
<span class="exam-tag must">Must know</span>

It is not enough that $r$ is secret. It must be **fresh** for every signature. Suppose a broken signer uses the same $r$ for two messages $M_1 \ne M_2$. The signatures are $(b^r, z_1)$ and $(b^r, z_2)$ with

$$
z_i = k \cdot h(M_i \,\|\, b^r) + r .
$$

The forger computes both hash values from public data and subtracts: $r$ cancels,

$$
z_1 - z_2 = k \cdot \bigl(h(M_1 \| b^r) - h(M_2 \| b^r)\bigr) \pmod q,
$$

and inverting the bracket gives the secret key $k$. (The bracket is nonzero except with negligible probability.) Then the forger can sign anything.

<GameStepper game="sig-schnorr-reuse" />

::: lecture Lecture 11, 01:13:55

The two signatures form a system of two linear equations in two unknowns, $k$ and $r$; the subtraction is just the quickest way to solve it. This shows that a **predictable** $r$ is also not enough: if $r$ is a counter, the equations read $k \cdot c_i + r + i = z_i$ with known constants, which is still a linear system with a solution (01:18:46). The teacher stresses that a random value is required: "having just a nonce, something that is predictable, is not sufficient here" (01:20:04).

:::

## DSA and ECDSA
<span class="exam-tag skip">Don't memorize</span>

The **Digital Signature Standard (DSS)** was adopted by NIST as a US federal standard in 1994 (latest revision 2013 on the slides). It specifies the **Digital Signature Algorithm (DSA)**, based on discrete logarithms in $\mathbb Z_p^\times$. Only the shape matters, because of the teacher's remark above.

**Key generation.** Choose a prime $q$ of $L$ bits (recommended 256) and a prime $p$ of $M$ bits (recommended 3072) with $q \mid p - 1$. Take a generator $g$ of $\mathbb Z_p^\times$ and put $b = g^{(p-1)/q}$, which generates the subgroup of order $q$. Pick $k \in \{1, \dots, q-1\}$ and set $\kappa = b^k \bmod p$. The public key is $(p, q, b, \kappa)$, the secret key $(p, q, b, k)$.

**Signing.** Sample $r \in \{1, \dots, q-1\}$, then $\rho = (b^r \bmod p) \bmod q$ and $z = r^{-1}\bigl(h(m) + k\rho\bigr) \bmod q$. Output $(\rho, z)$. The hash is SHA-256, truncated to its leftmost $L$ bits if it is longer than $L$.

**Verification.** Compute $\mu = b^{h(m)}$ and $v = \bigl(\mu^{z^{-1}} \cdot \kappa^{\rho z^{-1}} \bmod p\bigr) \bmod q$. Accept iff $\rho = v$. It works because the exponent of $b$ is $(h(m) + k\rho) z^{-1} = r$, so $v = (b^r \bmod p) \bmod q = \rho$.

::: lecture Lecture 11, 01:22:43

Compare with Schnorr: both sample an ephemeral key, compute a commitment $b^r$, and mix the message hash, the commitment and the secret key $k$ into $z$, so that $r$ masks $k$. DSA only combines them with different arithmetic ($k$ is multiplied by the commitment, the hash is added). The double reduction exists because $b^r \bmod p$ is an element of $\mathbb Z_p^\times$ but $\rho$ must be a valid exponent, so it is reduced modulo $q$ (01:23:15).

:::

**ECDSA** is DSA over an elliptic curve group, also standardized by NIST: operations modulo $p$ are replaced by the group operations of the curve (see [elliptic curves](/topics/11-elliptic-curves)). The only difference: $b^r$ is now a point $(x_1, x_2)$, so the exponent is $\rho = x_1 \bmod |G|$. If $\rho = 0$ by coincidence, sample a new point (01:28:14, 01:29:42).

**Weakness.** DSA, ECDSA and Schnorr all require $r$ to be random, unpredictable and never reused, otherwise the scheme is "completely insecure". The well-known example is the **PlayStation 3 exploit**: Sony used an essentially constant ephemeral key, which allowed people to recover the signing key and sign their own software (01:30:18).

## Pitfalls
<span class="exam-tag must">Must know</span>

- **Textbook RSA signatures** (no hash) are forgeable by multiplying messages and signatures.
- **A hash that is too short** for the RSA modulus allows the triple attack $h(M_1) = h(M_2)h(M_3)$. Use padding (PKCS #1, better RSA-PSS) or a hash that spans the domain.
- **Hash that is not collision resistant**: the signature on one document is then valid for another.
- **Reused or predictable ephemeral key** in Schnorr, DSA and ECDSA leaks the secret key. Uniqueness is not enough, $r$ must be random.
- **A commitment left out of the hash** in Schnorr allows forgeries by choosing $z$ first.
- A signature is **not a MAC**: anyone with $k_p$ can verify, so it gives non-repudiation, which a shared-key MAC cannot.

## Self-check

<RevealAll />

<details>
<summary>1. Why is a MAC not enough as a signature? Name the extra property.</summary>

A MAC is verified with the shared secret key. Only the key holders can check it, and either of them could have produced it, so the signer can deny. A signature must also convince third parties at any later time: **non-repudiation**, which needs verification with a public key only.

</details>

<details>
<summary>2. State the existential forgery game. What does the adversary receive, and what counts as a win?</summary>

The challenger runs $\mathrm{Gen}$ and sends $k_p$. The adversary picks $N$, then in $N$ rounds sends messages $m_i$ and receives $\sigma_i = S(k_s, m_i)$. Finally it outputs $(m, \sigma)$ with $m \notin \{m_1, \dots, m_N\}$. It wins if $V(k_p, m, \sigma) = \mathrm{true}$. Advantage is the winning probability.

</details>

<details>
<summary>3. Describe the full domain hash signature with RSA, and show that textbook RSA signatures are forgeable.</summary>

FDH: $\sigma = h(m)^d \bmod N$, accept iff $\sigma^e \equiv h(m)$. Without $h$: ask for $\sigma = M^d$, output $(M^2, \sigma^2)$; $(\sigma^2)^e = M^{2ed} = M^2$, so it verifies for a new message. With $h$ the forger would need $h(M^2)^d$, but it has $h(M)^{2d}$.

</details>

<details>
<summary>4. (Think) Why is hashing with a 256-bit hash a risk for RSA, even though the hash is collision resistant?</summary>

The issue is not collisions but the algebraic relation $h(M_1) = h(M_2)\,h(M_3)$, found for short hashes. Then $\sigma(M_2)\sigma(M_3)$ is a valid signature on $M_1$. The hash should span the full domain of the modulus (about 3000 bits), through a long-output hash or padding.

</details>

<details>
<summary>5. Write Schnorr signing and verification. Show that honest signatures verify.</summary>

Sign: $r \xleftarrow{R} \mathbb Z_q^\times$, $z = k\,h(m \| b^r) + r$, output $(b^r, z)$. Verify: $b^z \kappa^{-h(m\|\rho)} = \rho$. For $\rho = b^r$ the exponent is $k\,h + r - k\,h = r$.

</details>

<details>
<summary>6. (Think) In Schnorr, what happens if (a) $r$ is dropped, (b) $b^r$ is not hashed, (c) $r$ is reused?</summary>

(a) $z = k\,h(m)$, so $k = z/h(m)$ leaks. (b) The forger picks $z$ and sets $\rho := b^z \kappa^{-h(m)}$, a valid-looking signature on any message. (c) Two signatures give $z_1 - z_2 = k\,(h(M_1\|\rho) - h(M_2\|\rho))$, so $k$ follows.

</details>

<details>
<summary>7. (Think) A signer uses a counter as the ephemeral key in Schnorr. Is that safe?</summary>

No. The unknown $r$ is replaced by $r_0 + i$, so each signature gives a linear equation in $k$ and $r_0$ with known coefficients, and a few signatures solve for $k$. The ephemeral key must be random, not just a nonce.

</details>

<details>
<summary>8. What is the main difference between DSA and ECDSA, and what did the teacher ask you to know about DSA?</summary>

Only the group and the conversion of $b^r$ into an exponent: DSA reduces the number modulo $q$, ECDSA takes the first coordinate of the point modulo the group order. The teacher did not want DSA learned by heart; know that it works like Schnorr and has the same nonce weakness.

</details>

Worksheet: [worksheet 8](/exam/worksheets/ws8), assignment 3 is a reduction between two forgery games. $Ds'$ runs $\mathrm{Gen}$ twice and signs with both keys, $S'((k_s,\tilde k_s),m) = (S(k_s,m)\cdot S(\tilde k_s,m),\, S(\tilde k_s,m))$. A forger $B$ against $Ds'$ gives a forger $A$ against $Ds$: $A$ puts its challenger's $k_p$ into the first slot of the public key, generates the second key pair itself, relays each query to its own challenger, finishes the signature with $S(\tilde k_s,m)$, and turns the forgery $(\sigma_1,\sigma_2)$ into $(m, \sigma_1\cdot\sigma_2^{-1})$. The advantage is the same. Full solution: [reductions cookbook](/exam/reductions), example 5. Exam notes: [exam guide](/exam-guide).

## Sources

- Slides: `11_dig_sigs` (17 slides; the annotated version adds only handwritten board work: the textbook RSA forgery on slide 9 and the Schnorr verification and nonce-reuse sketches on slide 13). Worksheet: `ws8_pk` and its solution, assignment 3.
- Lecture 11 (`ia174_lecture_11_26`): 00:06:42–00:21:42 (motivation, definition, game, hashing), 00:21:42–00:43:45 (FDH, RSA signatures, textbook RSA forgery, short hashes, padding), 00:43:45–01:20:09 (Schnorr, ablations, nonce reuse), 01:20:09–01:30:18 (DSA, ECDSA, PlayStation 3). Exam remark: 01:21:01. Admin: 00:06:35. Opening remarks on P-256 and RSA with 3072 bits, 00:00:51–00:03:16, were used only for the key-size context.
- Exam remarks: `transcripts/EXAM_NOTES.md`.
