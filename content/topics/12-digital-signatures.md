---
title: Digital signatures
description: Signature security, hash-then-sign, RSA signatures, Schnorr, DSA and ECDSA.
---

# Digital signatures

<ExamFilter />

**TL;DR**

- A **signature** is like a MAC that anyone can check. You sign with a secret key, and anyone verifies with the matching public key. The extra property is **non-repudiation**: the signer cannot later say "this was someone else".
- A scheme has three algorithms, $\mathcal{D}s = (\mathrm{Gen}, S, V)$: make keys, sign, verify. Security means that an attacker who has seen signatures on messages of its choice still cannot produce a signature on a new message (**existential forgery**).
- **Full domain hash (FDH)** builds a signature from a trapdoor function such as RSA: hash the message, then "undo" the function with the secret key. The hash is essential for RSA. Without it, anyone can turn $(M, \sigma)$ into the forgery $(M^2, \sigma^2)$.
- **Schnorr** signatures come from discrete logarithms. Each signature uses a fresh random number $r$ that hides the secret key. If $r$ is reused or predictable, the secret key leaks.
- DSA and ECDSA are variants of Schnorr with different arithmetic and the same weakness. The PlayStation 3 was broken this way.

::: exam

- **Do not learn DSA by heart.** The teacher showed it only as pseudocode, to point out the similarities with Schnorr: <span class="lec" tabindex="0" data-t="Lecture 11, 01:21:01">"I really don't want you to learn DSA by heart"</span>.
- <span class="lec" tabindex="0" data-t="Lecture 2, 01:25:41">The hardest exam task is a security reduction.</span> [Worksheet 8](/exam/worksheets/ws8), assignment 3 is a signature reduction (a doubled signature scheme, see the end of this page), so know the **existential forgery game** in the slides' notation. The hash-then-sign and FDH ideas rest on collision resistance.
- The lecture spent time on three attacks, so they are good candidates for questions: forging textbook RSA signatures, the Schnorr ablations (why $r$, why $b^r$ in the hash), and nonce reuse. The teacher gave no explicit list for the exam.
- Zero-knowledge authentication protocols, to which Schnorr signatures are related, are <span class="lec" tabindex="0" data-t="Lecture 11, 00:06:35">**not examined**</span>.
- <span class="lec" tabindex="0" data-t="Lecture 12, 01:42:54">Exam problems are simpler than the worksheets</span>, but some ask you to think.

:::

## What a signature should do
<span class="exam-tag must">Must know</span>

Think of a signature on a paper contract. It tells the reader that a particular person produced the document or agrees to be bound by it. The signer cannot easily deny it later.

A MAC (see [MACs](/topics/06-macs)) already tells a receiver that a message is authentic. But the receiver can only check it because the receiver *holds the same secret key* as the sender. That is a problem for contracts, as the next example shows.

A digital signature must give a stronger guarantee: it convinces the recipient *and any other third party, at any time after the signature was produced*. This extra property is **non-repudiation**: the signer cannot deny having signed.

Example. Alice sends Bob a signed order, protected by a MAC with a key $K$ they share. Later Alice refuses to pay and Bob goes to court. Alice says: "Bob has the key $K$, so Bob could have made that tag himself." The judge cannot tell who is right. With a signature, only Alice knows the secret signing key, and everybody can check with her public key. So Bob's claim stands.

::: lecture Lecture 11, 00:09:05

With a MAC, the recipient holds the same key. If the signer later breaks the contract and the recipient goes to court, the signer can say <span class="lec" tabindex="0" data-t="Lecture 11, 00:10:00">"this was someone else, I never saw that secret key"</span>. So verification must rely only on public information tied to the signer, the public key. That is why signatures need public-key technology.

Besides key exchange, signatures are the second major use of public-key cryptography, and the two are often bundled: <span class="lec" tabindex="0" data-t="Lecture 11, 00:06:49">authenticated key exchange uses signatures against man-in-the-middle attacks</span>.

:::

## Definition
<span class="exam-tag must">Must know</span>

A signature scheme is a toolbox of three algorithms. One makes a key pair. One signs with the secret key. One verifies with the public key, and its answer is only "valid" or "not valid".

::: definition Digital signature scheme

A scheme over $(\mathcal K_p, \mathcal K_s, \mathcal M, \mathrm{Sg})$ is a triple $\mathcal{D}s = (\mathrm{Gen}, S, V)$. The sets are the public keys $\mathcal K_p$, the secret keys $\mathcal K_s$, the messages $\mathcal M$ and the signatures $\mathrm{Sg}$.

- $\mathrm{Gen}$ is an input-less randomized algorithm that outputs a key pair $(k_p, k_s) \in \mathcal K_p \times \mathcal K_s$. The possible outputs are the **valid keys**, written $V(\mathrm{Gen})$ in the slides.
- $S : \mathcal K_s \times \mathcal M \to \mathrm{Sg}$ is the signing algorithm, possibly randomized.
- $V : \mathcal K_p \times \mathcal M \times \mathrm{Sg} \to \{\mathrm{true}, \mathrm{false}\}$ is the deterministic verification algorithm.

Correctness: $V(k_p, m, S(k_s, m)) = \mathrm{true}$ with probability 1 for every message and every valid key pair.

:::

Signing is a secret-key operation, verification a public-key operation. The names $S$ and $V$ match those of MACs, but the keys differ. For a MAC both algorithms use one shared key. For a signature, $S$ uses $k_s$ and $V$ uses $k_p$.

## The existential forgery game
<span class="exam-tag must">Must know</span>

The problem: what does "the signature scheme is secure" mean? The attacker should not be able to sign things in the signer's name, even after seeing many honest signatures.

The idea is the MAC forgery game with one change. The attacker may ask the signer to sign any messages it likes, one after another. Then it must produce a valid signature on a message that was not among them. The only difference from the MAC game: the challenger generates the key pair and **reveals $k_p$** to the adversary, keeping $k_s$ secret. The adversary needs $k_p$ anyway, since anyone can verify.

::: definition Existential forgery attack game

Game against $\mathcal{D}s$. The challenger runs $\mathrm{Gen}$ and sends $k_p$ to the adversary. The adversary picks the number of rounds $N$.

1. In round $i$ the adversary crafts a message $m_i \in \mathcal M$ and receives $\sigma_i = S(k_s, m_i)$.
2. After the last round it outputs $(m, \sigma) \in \mathcal M \times \mathrm{Sg}$ with $m \notin \{m_1, \dots, m_N\}$.

It **wins** if $V(k_p, m, \sigma) = \mathrm{true}$.

:::

<GameStepper game="sig" />

::: definition Advantage and security

$\mathrm{Adv}_{\mathrm{Sig}}(\mathcal{D}s, A) = \Pr[A \text{ wins the e.f. game}]$.

The scheme $\mathcal{D}s$ is **$\varepsilon$-secure** if every efficient adversary has advantage at most $\varepsilon$.

:::

Unlike the earlier games, there is no "$-\tfrac12$" here, because blind guessing a valid signature almost never works. The advantage is the winning probability itself.

"Existential" means that the forged message may be meaningless. The adversary only needs *some* new message. A new signature on an old message does not count, since the rule is $m \notin \{m_1, \dots, m_N\}$.

::: lecture Lecture 11, 00:15:16

The teacher presents the game as <span class="lec" tabindex="0" data-t="Lecture 11, 00:16:56">"basically the MAC game in a public-key setting"</span>: the only changes are the key pair and the public key given to the adversary.

The adversary is adaptive: each message may depend on earlier signatures. The forgery is a signature for a message that did not appear in the information-gathering phase. Compare the [MAC page](/topics/06-macs).

:::

## Hashing before signing
<span class="exam-tag must">Must know</span>

Real documents are long, and signature schemes usually work on short numbers. The fix: sign a short fingerprint of the message instead of the message itself. The fingerprint is a **hash** $h(m)$ from a collision-resistant hash function $h$ (see [hash functions](/topics/05-hash-functions)).

There are two reasons.

- **Efficiency.** Public-key operations (modular arithmetic, elliptic curves) are much more expensive than symmetric ones. Signing the hash of a PDF of several megabytes costs the same as signing a short string.
- **Security.** Some schemes are insecure without the hash. RSA is the example below.

The slides state a theorem in words. Suppose $\mathcal{D}s$ is secure over a general message space $\mathcal M$. Let $\mathcal{D}s_h$ be the scheme that applies a collision-resistant $h$ before signing and before verifying. Then $\mathcal{D}s_h$ is also secure.

Why: a forger who signs a *new* document but reuses a signature on the hash of an old one would need two documents with the same hash. That is a collision.

::: lecture Lecture 11, 00:17:52

Because hashing is so natural, some textbooks drop it from the algorithms and only assume that $\mathcal M$ is the hash space. The teacher's pseudocode always writes the hash explicitly. <span class="lec" tabindex="0" data-t="Lecture 11, 00:20:55">With a collision-resistant hash, hashing first loses nothing.</span>

:::

## Full domain hash
<span class="exam-tag must">Must know</span>

The problem: build a signature scheme from something we already have. The idea comes from public-key encryption. With RSA, anyone can *lock* with the public key, and only the secret-key holder can *unlock*. For signatures the roles flip: only the secret-key holder can "unlock" (sign), and everybody can "lock" again (verify) to see whether the result matches.

The tool is a trapdoor function.

::: definition Trapdoor function

A **trapdoor function** $f : \mathcal K_p \times \mathcal X \to \mathcal Y$ comes with two efficient algorithms.

- $\mathrm{Fwd}(k_p, m)$ computes $f(k_p, m)$.
- $\mathrm{Inv}(k_s, c)$ computes a preimage, so $\mathrm{Inv}(k_s, f(k_p, m)) = m$ for all valid key pairs.

Without $k_s$, finding a preimage of a given $c$ is hard.

:::

The RSA function is the only candidate seen in the course (see [RSA](/topics/09-rsa)). There, $\mathrm{Fwd}$ is raising to the power $e$ and $\mathrm{Inv}$ is raising to the power $d$.

::: definition Full domain hash (FDH)

Key generation is the same as for the corresponding encryption scheme. The roles of the two operations are swapped:

- **Sign:** return $\sigma = \mathrm{Inv}(k_s, h(m))$.
- **Verify:** return true iff $\mathrm{Fwd}(k_p, \sigma) = h(m)$.

:::

::: definition Theorem 1 (informal)

If $f$ is a trapdoor function and $h$ a collision-resistant hash function, the full domain hash derived from them is secure.

:::

Why a forger should struggle: it must find $\sigma$ with $\mathrm{Fwd}(k_p, \sigma) = h(m)$ for a fresh $m$. That means inverting the trapdoor function on a target it cannot choose.

::: lecture Lecture 11, 00:43:18

The name "full domain" says that the hash must cover the whole domain of the trapdoor function. <span class="lec" tabindex="0" data-t="Lecture 11, 00:43:18">The unspoken assumption</span> of the theorem is that the codomain of $h$ is the full message space of the trapdoor function. The security theorem rests on that. See also the short-hash problem below.

:::

## RSA signatures
<span class="exam-tag must">Must know</span>

The **RSA signature scheme** is FDH with RSA as the trapdoor function. It was the first widely adopted signature scheme.

::: definition RSA signature

With $\mathrm{Fwd}(k_p, m) = m^e \bmod N$ and $\mathrm{Inv}(k_s, c) = c^d \bmod N$:

$$
\sigma = h(m)^d \bmod N, \qquad \text{accept iff } \sigma^e \equiv h(m) \pmod N .
$$

:::

A valid signature verifies because $(h(m)^d)^e = h(m)^{ed} = h(m)$ modulo $N$.

#### A toy example

Take $N = 33 = 3 \cdot 11$, so $\varphi(N) = 20$. Choose $e = 3$ and $d = 7$, since $3 \cdot 7 = 21 \equiv 1 \pmod{20}$. Pretend that the hash of some message $m$ is $h(m) = 5$.

- Sign: $\sigma = 5^7 \bmod 33$. We get $5^2 = 25$, $5^4 = 625 \equiv 31$, and $5^7 = 5^4 \cdot 5^2 \cdot 5 \equiv 31 \cdot 25 \cdot 5 \equiv 14 \pmod{33}$. So $\sigma = 14$.
- Verify: $14^3 = 2744 = 33 \cdot 83 + 5$, so $\sigma^e \equiv 5 = h(m)$. Accept.

These numbers are far too small to be secure. They only show the mechanics.

### Why the hash is essential

Remove the hash ("bastardized RSA", in the teacher's words): $\sigma = M^d$, accept iff $\sigma^e \equiv M$. This is called textbook RSA signing. Play the forgery game:

1. Ask for the signature $\sigma = M^d$ on any message $M$. One round is enough.
2. Output the pair $(M^2,\, \sigma^2)$. The message $M^2$ is new, and $\sigma^2$ is easy to compute.
3. It verifies: $(\sigma^2)^e = M^{2de} = (M^{ed})^2 = M^2$.

<GameStepper game="sig-textbook-rsa" />

With the toy keys: ask for the signature on $M = 2$. It is $\sigma = 2^7 = 128 \equiv 29 \pmod{33}$. Check: $29^3 \equiv (-4)^3 = -64 \equiv 2$. Now output $(M^2, \sigma^2) = (4, 29^2 \bmod 33) = (4, 16)$. Verification: $16^3 = 4096 = 33 \cdot 124 + 4 \equiv 4$. It accepts, and the message $4$ was never signed by the signer.

The attack exploits the multiplicative structure of RSA: signatures can be produced from other signatures by arithmetic alone. The same trick combines any signed messages, since $\sigma(M_1)\,\sigma(M_2)$ is a valid signature on $M_1 M_2$. In the toy case, $\sigma(2) = 29$ and $\sigma(3) = 3^7 \equiv 9$, and $29 \cdot 9 = 261 \equiv 30 \equiv 6^7$ is the signature on $2 \cdot 3 = 6$.

With the hash, the forgery would have to be $h(M^2)^d$, but the adversary only holds $h(M)^{2d}$, and in general $h(M^2) \ne h(M)^2$. The hash acts like a randomizer that destroys the algebraic structure.

::: pitfall

Do not argue "forging means computing an $e$-th root, which is hard, so textbook RSA signing is safe". The target is a message the forger can pick, and the arithmetic route above exists even without the hash. The hardness of roots alone does not explain security. The hash does.

:::

::: lecture Lecture 11, 00:30:21

The teacher runs this attack live with the class, with the sentence <span class="lec" tabindex="0" data-t="Lecture 11, 00:30:50">"the use of hash function is essential for security here"</span> (also on the slide). Note that the argument "forging means computing an $e$-th root of the target" holds even without the hash, so the root-hardness argument alone does not explain security: the direct arithmetic route above exists.

:::

### Short hashes and padding

The hash must be long enough. Suppose the adversary finds three messages with $h(M_1) = h(M_2)\,h(M_3)$. It asks for signatures on $M_2$ and $M_3$ and multiplies them. The product is a valid signature on $M_1$. In the toy example, hash values $2$, $3$ and $6$ play this role: $29 \cdot 9 \equiv 30$ is the signature on the message whose hash is $6$.

If the hash has only a few hundred bits, such triples are <span class="lec" tabindex="0" data-t="Lecture 11, 00:37:40">"not that difficult to find"</span>. The teacher considers <span class="lec" tabindex="0" data-t="Lecture 11, 00:39:05">256-bit hashes, the usual SHA-256 output, borderline for RSA</span>. An RSA modulus has about 3000 bits at least (the NSA advice quoted at the start of the lecture is 3072 bits), so the hash must span the full domain.

There are two workarounds. Use a hash with long output, such as Keccak or another sponge construction. Or **pad** a normal hash up to the modulus length.

The slides name two paddings.

- **PKCS #1 (v1.5)** is deterministic: the bytes `00 01`, then `FF FF … FF`, then `00`, then a `DigestInfo` field identifying $h$, then $h(m)$, for a total length equal to the bit length of $N$. If implemented badly it is susceptible to a variant of **Bleichenbacher's attack**. The teacher says it is <span class="lec" tabindex="0" data-t="Lecture 11, 00:40:21">still the form most RSA signatures take in practice</span>, a claim the teacher took from a quick query, not a measured fact.
- **RSA-PSS** (PKCS #1 v2.1) pads with a **random salt**. The verifier can cancel the randomness and still verify against the original message. The teacher skipped the details. Newer standards require it: it is <span class="lec" tabindex="0" data-t="Lecture 11, 00:42:43">mandatory for RSA handshake signatures in TLS 1.3</span> (slide 11).

The teacher described PKCS #1 only loosely, as the hash extended with "more or less fixed bits", and skipped the byte layout and the PSS details, so the idea is what counts.

## Schnorr signatures
<span class="exam-tag must">Must know</span>

Schnorr signatures are based on discrete logarithms and derived from Schnorr's authentication protocol via the Fiat–Shamir trick (zero-knowledge is not examined, see [zero-knowledge](/topics/13-zero-knowledge)). They are efficient and have strong security guarantees. Because of a patent at the time, they were not widely adopted.

::: lecture Lecture 11, 00:44:27

Schnorr is older than DSA and simpler. The patent blocked standardization; DSA was designed to be <span class="lec" tabindex="0" data-t="Lecture 11, 00:45:10">similar in strength yet different enough to avoid the patent</span>, which, according to the teacher, explains its more complicated form. The restriction was lifted around 2009. Since then Schnorr signatures appear in modern elliptic-curve libraries and <span class="lec" tabindex="0" data-t="Lecture 11, 00:46:37">in the Bitcoin protocol</span>.

:::

### The idea in plain words

The signer wants to prove "I know the secret number $k$" without handing it over. The recipe has three moves.

1. Pick a fresh random number $r$ and publish $b^r$. This is a **commitment**: it pins down $r$ without revealing it, because discrete logarithms are hard.
2. Compute a number $z$ that mixes the secret $k$, the random $r$ and a hash of the message together with the commitment.
3. The verifier checks the equation "in the exponent", using only public data.

### Setup and algorithms

The public key is $\kappa = b^k$, the group element for the secret exponent $k$.

::: definition Schnorr signature scheme

**Setup.** Work in a group $G$ and fix a generator $b$ of a cyclic subgroup of prime order $q$. The secret key is $k_s = (G, b, q, k)$ with $k \in \{0, \dots, q-1\}$. The public key is $k_p = (G, b, q, \kappa)$ with $\kappa = b^k$. The hash $h$ maps into $\mathbb Z_q^\times$ (group elements are encoded as bit strings before hashing).

**Signing** of $m$:

$$
r \xleftarrow{R} \mathbb Z_q^\times, \qquad z = k \cdot h(m \,\|\, b^r) + r \pmod q, \qquad \text{output } (b^r,\, z).
$$

**Verification** of $(\rho, z)$: compute $v = b^z \cdot \kappa^{-h(m \| \rho)}$ and accept iff $v = \rho$.

:::

Here $\xleftarrow{R}$ means "chosen uniformly at random" and $\|$ means "written after". The signature has two parts: $\rho = b^r$, the commitment, and $z$.

The slide says "$G$ of order $p$"; that $p$ is only $|G|$ and is never used again. Exponents live modulo the subgroup order $q$, not modulo $|G|$. Do not confuse it with the prime $p$ of DSA below.

**Correctness.** For a valid signature $\rho = b^r$, so

$$
b^z \kappa^{-h(m\|\rho)} = b^{\,k\,h(m\|b^r) + r - k\,h(m\|b^r)} = b^r = \rho .
$$

The terms with $k$ cancel; all exponents are taken modulo $q$.

#### A toy example

Work in $\mathbb Z_{23}^\times$ with $b = 2$. Since $2^{11} = 2048 = 23 \cdot 89 + 1$, the element $2$ has order $q = 11$, so exponents live mod $11$. Take the secret key $k = 4$. Then $\kappa = 2^4 = 16$. Pretend the hash gives $h(m \| \rho) = 3$.

- Sign: choose $r = 5$. Then $\rho = 2^5 = 32 \equiv 9 \pmod{23}$, and $z = 4 \cdot 3 + 5 = 17 \equiv 6 \pmod{11}$. The signature is $(9, 6)$.
- Verify: $b^z = 2^6 = 64 \equiv 18 \pmod{23}$. Next, $\kappa^3 = 16^3 = 4096 = 23 \cdot 178 + 2$, so $\kappa^{-3} \equiv 2^{-1} \equiv 12$ (since $2 \cdot 12 = 24 \equiv 1$). Then $v = 18 \cdot 12 = 216 = 23 \cdot 9 + 9 \equiv 9 = \rho$. Accept.

::: lecture Lecture 11, 00:47:21

The per-signature random value $r$ is called the **ephemeral key**. Some literature calls it a nonce, some a salt; <span class="lec" tabindex="0" data-t="Lecture 11, 00:47:21">the teacher says "salt" may be a misnomer</span>. The verifier can compute everything in the check: $b$, $\kappa$, $m$, $h$ and $z$ are known, and $\rho$ comes with the signature. The value $\rho = b^r$ carries information about $r$ without revealing it, <span class="lec" tabindex="0" data-t="Lecture 11, 00:56:00">thanks to the hardness of the discrete logarithm</span>.

:::

### Why each part is there: ablations

The teacher's way to understand the scheme is to remove one component at a time and see what breaks. This is called an **ablation**. Keep the toy numbers: $q = 11$, $k = 4$, $h = 3$.

**1. Remove $r$.** Then $z = k \cdot h(m)$, and anyone computes $k = z \cdot h(m)^{-1}$: the secret key leaks. In the toy case, $z = 4 \cdot 3 = 12 \equiv 1$, and $3^{-1} \equiv 4 \pmod{11}$ (since $3 \cdot 4 = 12$), so $k = 1 \cdot 4 = 4$. The key is out.

The ephemeral key masks $k$ like a clock dial <span class="lec" tabindex="0" data-t="Lecture 11, 01:03:35">moved by a random amount</span>: modulo $q$, $z$ looks uniformly random to anyone who does not know $r$.

**2. Remove $b^r$ from the hash.** The verifier then checks $\rho = b^z \kappa^{-h(m)}$. The forger controls both $z$ and $\rho$, so it picks any $z$ and sets $\rho := b^z \kappa^{-h(m)}$, a value it can compute from public data. The forgery verifies for any message.

Toy case, with $h(m) = 3$ as before: the forger picks $z = 7$. Then $\rho = 2^7 \cdot 16^{-3} = 128 \cdot 12$. We have $128 \equiv 13$ and $13 \cdot 12 = 156 \equiv 18 \pmod{23}$. The pair $(18, 7)$ passes the check without any knowledge of $k$.

The trick reverses the correct order of choices. Honestly one picks $r$, then computes $\rho = b^r$ and then $z$. The forger <span class="lec" tabindex="0" data-t="Lecture 11, 01:08:18">fixed $z$ first and computed $\rho$ afterwards</span>. With $\rho$ inside the hash it would have to solve an equation in which $\rho$ appears both as a group element and inside an exponent, which is hard.

**3. Reuse $r$.** See the next section.

::: lecture Lecture 11, 01:10:59

The value $b^r$ is a **commitment**, the same idea as in Schnorr's zero-knowledge identification protocol. There the verifier supplies the randomness; in a signature nobody interacts, so hashing $b^r$ together with the message proves that the commitment was fixed before $z$ was computed. Zero-knowledge proofs are not examined.

:::

## Nonce reuse
<span class="exam-tag must">Must know</span>

The problem: the ephemeral key $r$ is secret, but is that enough? No. It must also be **fresh** for every signature.

Suppose a broken signer uses the same $r$ for two messages $M_1 \ne M_2$. The signatures are $(b^r, z_1)$ and $(b^r, z_2)$ with

$$
z_i = k \cdot h(M_i \,\|\, b^r) + r .
$$

The forger computes both hash values from public data and subtracts: $r$ cancels,

$$
z_1 - z_2 = k \cdot \bigl(h(M_1 \| b^r) - h(M_2 \| b^r)\bigr) \pmod q,
$$

and inverting the bracket gives the secret key $k$. (The bracket is nonzero except with negligible probability.) Then the forger can sign anything.

<GameStepper game="sig-schnorr-reuse" />

Toy case: $q = 11$, $k = 4$, $r = 5$ used twice, with hash values $h_1 = 3$ and $h_2 = 5$. Then $z_1 = 4 \cdot 3 + 5 = 17 \equiv 6$ and $z_2 = 4 \cdot 5 + 5 = 25 \equiv 3$. The forger subtracts: $z_1 - z_2 = 3$, and $h_1 - h_2 = -2 \equiv 9$. Since $9 \cdot 5 = 45 \equiv 1$, we have $9^{-1} = 5$, so $k = 3 \cdot 5 = 15 \equiv 4$. The secret key is recovered. It also gives $r = z_1 - k h_1 = 6 - 12 \equiv 5$.

::: pitfall

**Predictable is not enough either.** Suppose $r$ is a counter, so $r_i = r_0 + i$. The signatures $z_i = k \cdot h_i + r_0 + i$ are linear equations in the two unknowns $k$ and $r_0$ with known coefficients. A few signatures solve them. The ephemeral key must be **random**, not just unique.

:::

::: lecture Lecture 11, 01:13:55

The two signatures form a system of two linear equations in two unknowns, $k$ and $r$; the subtraction is just the quickest way to solve it. This shows that a **predictable** $r$ is also not enough: <span class="lec" tabindex="0" data-t="Lecture 11, 01:18:46">if $r$ is a counter</span>, the equations read $k \cdot c_i + r + i = z_i$ with known constants, which is still a linear system with a solution. The teacher stresses that a random value is required: <span class="lec" tabindex="0" data-t="Lecture 11, 01:20:04">"having just a nonce, something that is predictable, is not sufficient here"</span>.

:::

## DSA and ECDSA
<span class="exam-tag skip">Don't memorize</span>

The **Digital Signature Standard (DSS)** was adopted by NIST as a US federal standard in 1994 (latest revision 2013 on the slides). It specifies the **Digital Signature Algorithm (DSA)**, based on discrete logarithms in $\mathbb Z_p^\times$. Only the shape matters, because of the teacher's remark above: DSA is Schnorr with different arithmetic.

::: definition DSA (for reading only)

**Key generation.** Choose a prime $q$ of $L$ bits (recommended 256) and a prime $p$ of $M$ bits (recommended 3072) with $q \mid p - 1$. Take a generator $g$ of $\mathbb Z_p^\times$ and put $b = g^{(p-1)/q}$, which generates the subgroup of order $q$. Pick $k \in \{1, \dots, q-1\}$ and set $\kappa = b^k \bmod p$. The public key is $(p, q, b, \kappa)$, the secret key $(p, q, b, k)$.

**Signing.** Sample $r \in \{1, \dots, q-1\}$, then $\rho = (b^r \bmod p) \bmod q$ and $z = r^{-1}\bigl(h(m) + k\rho\bigr) \bmod q$. Output $(\rho, z)$. The hash is SHA-256, truncated to its leftmost $L$ bits if it is longer than $L$.

**Verification.** Compute $\mu = b^{h(m)}$ and $v = \bigl(\mu^{z^{-1}} \cdot \kappa^{\rho z^{-1}} \bmod p\bigr) \bmod q$. Accept iff $\rho = v$.

:::

It works because the exponent of $b$ is $(h(m) + k\rho) z^{-1} = r$, so $v = (b^r \bmod p) \bmod q = \rho$.

::: lecture Lecture 11, 01:22:43

Compare with Schnorr: both sample an ephemeral key, compute a commitment $b^r$, and mix the message hash, the commitment and the secret key $k$ into $z$, so that $r$ masks $k$. DSA only combines them with different arithmetic ($k$ is multiplied by the commitment, the hash is added). The double reduction exists because $b^r \bmod p$ is an element of $\mathbb Z_p^\times$ but $\rho$ must be a valid exponent, so it is <span class="lec" tabindex="0" data-t="Lecture 11, 01:22:43">reduced modulo $q$</span>.

:::

**ECDSA** is DSA over an elliptic curve group, also standardized by NIST: operations modulo $p$ are replaced by the group operations of the curve (see [elliptic curves](/topics/11-elliptic-curves)). The only difference: $b^r$ is now a point $(x_1, x_2)$, so the exponent is <span class="lec" tabindex="0" data-t="Lecture 11, 01:28:15">$\rho = x_1 \bmod |G|$</span>. If $\rho = 0$ by coincidence, sample a new point.

::: pitfall

DSA, ECDSA and Schnorr all require $r$ to be random, unpredictable and never reused, otherwise the scheme is "completely insecure". The well-known example is the <span class="lec" tabindex="0" data-t="Lecture 11, 01:30:18">**PlayStation 3 exploit**</span>: Sony used an essentially constant ephemeral key, which allowed people to recover the signing key and sign their own software. This is exactly the nonce-reuse attack above.

:::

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
