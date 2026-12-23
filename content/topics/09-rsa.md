---
title: RSA and public-key security
description: RSA, public-key security games, padding and attacks.
---

# RSA and public-key security

**TL;DR**

- A **public-key cipher** is a triple $(\mathrm{Gen}, E, D)$: encryption uses the public key $k_p$, decryption the secret key $k_s$. **RSA** builds it on a trapdoor function: $m \mapsto m^e \bmod N$ is easy to compute, and easy to invert only with $d$, where $ed \equiv 1 \pmod{\varphi(N)}$.
- The trapdoor is $\varphi(N) = (p-1)(q-1)$. Computing $\varphi(N)$ and factoring $N$ are equally hard, so RSA's security rests (without proof) on the hardness of factoring.
- **Vanilla RSA is deterministic, hence not secure**: an adversary holding $k_p$ can encrypt for itself. Small-message and CRT broadcast attacks make the failure concrete.
- The fixes randomize first: **PKCS#1 v1.5** (salt, but exposed to Bleichenbacher's padding-oracle attack), **OAEP** (hash-based, CCA secure under stronger assumptions), and **hybrid encryption** (ISO-RSA: wrap a symmetric key, encrypt the data with an AE cipher).
- **Security notions** for public-key encryption are the symmetric games with the public key handed to the adversary. Semantic security then implies CPA security, with a loss factor equal to the number of queries.

::: exam

- The teacher gave **no memorize-list for RSA**. Explicit remarks: do **not** learn the explicit CRT formula for solving a system of congruences by heart ("I don't want you to remember this"): it is enough to know that the solution exists, is unique below the product of the moduli, and can be computed algorithmically. *(Lecture 9, 00:31:55)* Decrypting with the CRT is not mentioned in the slides or lectures. While proving a group-theory lemma the teacher said proofs are not really required from students, the point being the reasoning. *(Lecture 8, 00:05:06; the RSA derivations on this page have no remark of their own.)*
- The teacher stressed these points: encryption is a public-key operation and decryption a secret-key operation; a deterministic cipher can never be CPA secure, so randomization is needed; vanilla RSA is not a secure cipher; the generation of $p, q$ must be truly random; $d$ must not be small. *(Lecture 8, 01:02:37, 01:07:27, 01:08:08; Lecture 9, 00:14:15, 00:25:01, 00:28:43)*
- Homework 3 (the ECDH attack on a wrongly chosen curve) uses the CRT, which is why the CRT is introduced with the RSA broadcast attack. *(Lecture 9, 00:30:17; [homeworks](/exam/homeworks))*
- Public-key security definitions were not covered in the lecture. The teacher prepared a 3–4 page reading (`pk_security_notes`) and said it is not that essential, since encryption is not the main use of public-key cryptography, yet asked students to have a look. *(Lecture 9, 00:43:40)* The slides call it "required reading". Treat the definitions and the two facts in the last sections as fair game.
- Bleichenbacher's attack is a padding oracle: the teacher calls the obvious version of the attack "the same as homework one" and mentions rotating through the bytes "as we did in homework one" (homework 1 is the CBC padding oracle, see [homeworks](/exam/homeworks)). *(Lecture 9, 00:53:38, 00:54:03)*
- Exam problems are simpler than the worksheets, but some ask you to think. *(Lecture 12, 01:42:13)*

:::

## Public-key encryption and trapdoor functions
<span class="exam-tag must">Must know</span>

**Definition (public-key encryption system).** A tuple $\mathcal E = (\mathrm{Gen}, E, D)$ over $(\mathcal K_p, \mathcal K_s, \mathcal M, \mathcal C)$, where $\mathrm{Gen}$ is an input-less randomized algorithm that outputs a key pair $(k_p, k_s)$, $E : \mathcal K_p \times \mathcal M \to \mathcal C$ and $D : \mathcal K_s \times \mathcal C \to \mathcal M$, such that $D(k_s, E(k_p, m)) = m$ for all messages and all valid key pairs.

::: lecture Lecture 8, 01:02:37

The teacher asks you to keep one sentence in mind: *encryption is a public-key operation, decryption is a secret-key operation.* The scheme has three algorithms, not two, because key generation is part of it. The teacher adds that the slides omit one point: in public-key cryptography the encryption algorithm is typically randomized too, not only $\mathrm{Gen}$ (01:03:21).

:::

A **trapdoor function** $f : \mathcal K_p \times \mathcal M \to \mathcal C$ has two efficient algorithms, $\mathrm{Fwd}$ (computes $f(k_p, m)$) and $\mathrm{Inv}$ (given $k_s$, inverts it), and without $k_s$ it is intractable to find any $m$ with $f(k_p, m) = c$. RSA works over $\mathcal M = \mathcal C = \mathbb Z_N^\times$ with $k_p = (N, e)$ and $k_s = (N, d)$.

::: lecture Lecture 8, 01:07:27

A trapdoor function is only the mathematical ingredient that supplies the hardness. The cipher is a wrapper around it that takes care of randomization and similar things. The trapdoor function is deterministic, and "no deterministic cipher can provide CPA security", exactly as in the symmetric case (01:07:27). The teacher draws the line between the two on purpose (01:07:45), because textbook RSA is the trapdoor function alone, "not yet a secure encryption method" (01:08:08).

:::

## RSA: key generation and why decryption works
<span class="exam-tag must">Must know</span>

**Key generation.** Sample two random primes $p, q$ of roughly the same bit length (plus conditions, see below) and set $N = pq$. Pick $e$ coprime to $\varphi(N) = (p-1)(q-1)$ and compute its inverse $d$ in $\mathbb Z_{\varphi(N)}^\times$, so $ed \equiv 1 \pmod{\varphi(N)}$ (extended Euclidean algorithm). Output $k_p = (N, e)$, $k_s = (N, d)$.

**Vanilla RSA.** $\mathrm{Fwd}((N,e), m) = m^e \bmod N$ ("encryption") and $\mathrm{Inv}(d, c) = c^d \bmod N$ ("decryption").

**Why it decrypts.** $\varphi(N) = |\mathbb Z_N^\times|$, and exponents in a group are counted modulo the group order (page [groups](/topics/08-groups): $x^{|G|} = 1$ by Lagrange). For $m \in \mathbb Z_N^\times$ we need $(m^e)^d = m^{ed} = m$, i.e. $m^{ed-1} = 1$, which holds exactly when $\varphi(N) \mid ed - 1$. That is $ed \equiv 1 \pmod{\varphi(N)}$, so $d = e^{-1} \bmod \varphi(N)$, and $e$ must be coprime to $\varphi(N)$ for the inverse to exist.

**Worked example** (the classic textbook numbers, not from the slides). $p = 61$, $q = 53$: $N = 3233$, $\varphi(N) = 60 \cdot 52 = 3120$. Take $e = 17$, then $d = 2753$ since $17 \cdot 2753 = 46801 = 15 \cdot 3120 + 1$. Encrypt $m = 65$: $c = 65^{17} \bmod 3233 = 2790$. Decrypt: $2790^{2753} \bmod 3233 = 65$.

::: lecture Lecture 8, 01:20:53

First the teacher derives the construction for a **prime** modulus $p$: the group has order $p - 1$, so $d = e^{-1} \bmod (p-1)$. It is totally insecure: $p - 1$ is public, so the adversary computes $d$ with the same extended Euclidean algorithm. Hence a composite $N$ is used, where the group order $\varphi(N)$ is hard to compute (01:22:36).

:::

**Computing $\varphi(N)$.** For $N = p_1^{n_1} \cdots p_k^{n_k}$ the product formula gives $\varphi(N) = \prod p_i^{n_i - 1}(p_i - 1)$, which for $N = pq$ is $(p-1)(q-1)$ and for a prime is $p - 1$. This needs the factorization (unique, by the prime factorization theorem). The slides' claim: the most straightforward way to get $\varphi(N)$ is to factor $N$.

**Fast exponentiation.** Computing $m^e \bmod N$ uses repeated squaring, so the cost is about the bit length of the exponent, not its size.

::: lecture Lecture 9, 00:25:55

The teacher's example: $m^{21}$ naively is 21 multiplications. Instead compute $m, m^2, m^4, m^8, m^{16}$ by squaring and then $m^{21} = m^{16} \cdot m^4 \cdot m$.

:::

### Decrypting faster with the CRT
<span class="exam-tag idea">Know the idea</span>

Decryption can use the factorization of $N$ (which the key owner knows). Instead of one exponentiation modulo $N$, compute two small ones, $m_p = c^{d \bmod (p-1)} \bmod p$ and $m_q = c^{d \bmod (q-1)} \bmod q$, and glue them: the unique $x \in \{0, \dots, N-1\}$ with $x \equiv m_p \pmod p$ and $x \equiv m_q \pmod q$ is $m$. In the example, $d_p = 2753 \bmod 60 = 53$, $d_q = 2753 \bmod 52 = 49$, so $m_p = 4$, $m_q = 12$, and $x = 65$.

<!-- Checked against slides 08_rsa and lectures 8 and 9: CRT decryption is not covered anywhere, the CRT appears only for the broadcast attack. The teacher's "do not remember" remark (Lecture 9, 00:31:55) is about the explicit solution formula on the CRT slide. -->
This speed-up is standard textbook material and is **not covered by the slides or lectures** (they use the CRT only for the broadcast attack below), so treat it as an optional extra.

The CRT itself (below) only needs to be known as a fact: for pairwise coprime moduli, a system of congruences has exactly one solution below the product, and an algorithm computes it. The explicit formula is on the slide, and the teacher said not to learn it (Lecture 9, 00:31:55).

Try all of this with small numbers: the calculator shows $\varphi(N)$, $d$ by extended Euclid, encryption, direct decryption and CRT decryption.

<PkCalculator mode="rsa" />

## Is RSA hard? Factoring and $\varphi(N)$
<span class="exam-tag must">Must know</span>

Breaking RSA means: given $N$, $e$ and $m^e \bmod N$, compute $m$, i.e. take an $e$-th root modulo $N$. The best known way is to factor $N$. Facts from the slides:

- Integer factoring is believed intractable on classical computers, and is not known to be NP-hard (it is "not so hard" on quantum computers, which do not exist at scale yet; *Lecture 8, 01:30:10*).
- **If $\varphi(N)$ can be computed fast, $N$ can be factored fast.** So there is no cheaper way to get $\varphi(N)$ than factoring.
- The slides also state the same for the decryption exponent: if $d$ can be computed fast, $N$ can be factored fast.
- **Open question:** if one can recover $m$ from $m^e \bmod N$ fast, can one factor $N$ fast? Unknown; partial results suggest the answer may be no. So RSA is a trapdoor function only given our current state of knowledge: "we have no guarantee that [security] hinges on the hardness of factoring" (*Lecture 8, 01:40:14*).

**Factoring from $\varphi(N)$** (the teacher derived this in lecture 8, for $N = pq$). Since $\varphi(N) = (p-1)(q-1) = N - (p+q) + 1$, we get $p + q = N + 1 - \varphi(N)$. Then $(p-q)^2 = (p+q)^2 - 4N$, and an integer square root (no modular arithmetic, so fast, e.g. by bisection) gives $p - q$. Add and halve: $p = \tfrac12\bigl((p+q) + (p-q)\bigr)$.

In the example: $p + q = 3233 + 1 - 3120 = 114$ and $(p-q)^2 = 114^2 - 4 \cdot 3233 = 64$, so $p - q = 8$, $p = 61$, $q = 53$.

::: lecture Lecture 8, 01:31:38

The teacher works the derivation out on the board (until about 01:39:23), after saying that the most efficient way to compute $\varphi(N)$ is to factor $N$. The integer square root is found by a search that halves the interval each step (01:36:07). The message: computing $\varphi(N)$ fast gives a fast factoring algorithm. The teacher said proofs are not really required (00:05:06, about group theory), but this one is short and shows why $\varphi(N)$ is as good a secret as the factors.

:::

## Choosing parameters
<span class="exam-tag idea">Know the idea</span>

The **prime objective is a modulus that is difficult to factor** (*Lecture 9, 00:03:24*). Rules from the slides:

- **$N$ large**: typical sizes 2048, 3072, 4096 bits.
- **$p$ and $q$ of similar bit length.** Some factoring algorithms (Pollard's $\rho$, Lenstra's elliptic curve method) are exponential in the bit size of the smallest prime factor.
- **But $p - q$ not small.** Otherwise $p, q \approx \sqrt N$ and a search around $\sqrt N$ finds them (*Lecture 9, 00:06:12*).
- **$p-1$ or $p+1$ not smooth.** A number is *smooth* if all its prime factors are below some bound. If $p-1$ (Pollard's $p-1$ algorithm) or $p+1$ (Williams's $p+1$ algorithm) is smooth, $N$ can be factored efficiently.
- **Random primes.** The slides' recipe: pick random $n$-bit numbers until one passes a primality test (e.g. Miller–Rabin). By the prime number theorem $\pi(x) \approx x/\ln x$, a random $n$-bit number is prime with probability about $1/(n \ln 2)$, so about $0.69\,n$ attempts are expected: roughly 1065 for 1536-bit primes (a 3072-bit $N$), about half that sampling only odd numbers. Primality testing is efficient, factoring is not (*Lecture 9, 00:10:35*).
- **Choose $e$ small, $d$ large.** Typical $e$ are $3$ and $2^{16}+1$: fast encryption, no known attack from small $e$ alone. $e = 2$ is impossible because $\varphi(N)$ is even, so $e$ would not be invertible. But $d$ must not be small: Wiener's attack recovers $d$ from $N, e$ if $d < N^{1/4}$ (*Lecture 9, 00:25:01*; the slide prints the bound as a fourth root of $N$).

::: lecture Lecture 9, 00:14:15

"An important takeaway": the prime generation needs to be really random. A PRNG helps only if its seed has high entropy. The risk is embedded and IoT devices that boot with little entropy.

:::

**Shared prime failure.** If a flawed generator samples $p$ early (with low entropy) and $q$ late, two devices can end up with $N_1 = pq_1$ and $N_2 = pq_2$, $q_1 \ne q_2$. Then $\gcd(N_1, N_2) = p$ factors both. An attack published in 2012 factored about 0.3% of the public keys collected from the Internet this way (*Lecture 9, 00:15:58, 00:20:08*).

## Textbook RSA is broken
<span class="exam-tag must">Must know</span>

Vanilla RSA has no randomness, so it is not CPA secure: the adversary knows $k_p$ and can compute $E(k_p, m)$ on its own. Concrete attacks show how bad it is.

**Small message and small exponent.** If $m^e < N$ the reduction mod $N$ never happens, so $c = m^e$ as plain integers and $m = \sqrt[e]{c}$, a standard (non-modular) root, which is easy. With small $e$ the message must be large enough that $m^e$ wraps around $N$ (the slide: "care must be taken that $m^e > N$"). *(Lecture 9, 00:23:34, 00:29:29.)* Wrapping is necessary but not sufficient: the broadcast attack below still works when $m^3$ wraps around each single $N_i$. **Slide error:** slide 18 (first bullet) says computing $m$ from $m^e$ is hard for $e = 3$ "assuming that $m^3 < N$". That is a typo for $m^3 > N$: if $m^3 < N$, an ordinary integer cube root recovers $m$, as the slide itself says on the next slides, and the teacher requires $m^e > N$ (Lecture 9, 00:23:34).

**CRT broadcast attack ($e = 3$).** Alice sends the same $m$ to three recipients with pairwise coprime moduli $N_1, N_2, N_3$ and ciphertexts $c_i = m^3 \bmod N_i$.

1. Each $m < N_i$, so $m^3 < N_1 N_2 N_3$.
2. The adversary intercepts $c_1, c_2, c_3$ and uses the CRT to find $x < N_1 N_2 N_3$ with $x \equiv c_i \pmod{N_i}$ for all $i$.
3. The integer $m^3$ is also below $N_1N_2N_3$ and satisfies the same congruences. The CRT solution is unique in that range, so $x = m^3$ exactly, and $m = \sqrt[3]{x}$ as an ordinary integer root.

This generalizes to the **Håstad** and **Coppersmith** attacks, where the messages are only algebraically related (*Lecture 9, 00:38:03*).

::: lecture Lecture 9, 00:30:17

The teacher introduces the CRT here on purpose: it comes back in homework 3, "it might be actually useful". The CRT says: for pairwise coprime moduli, the system $x \equiv a_i \pmod{n_i}$ has exactly one solution in $\{0, \dots, N-1\}$. "I don't want you to remember" the explicit formula (00:31:55). The step to keep is that the equality $x = m^3$ holds over the integers, not just modulo something (00:36:57).

:::

**Malleability.** Vanilla RSA is also malleable: given $c = m^e$, the adversary sends $c \cdot x^e \bmod N$ for any $x$, and the recipient decrypts $x \cdot m \bmod N$, without the adversary knowing $m$ (*Lecture 9, 00:48:15*). This is the tool behind Bleichenbacher's attack below.

## Padding: PKCS#1 v1.5 and Bleichenbacher's attack
<span class="exam-tag idea">Know the idea</span>

The typical defence is a **randomized padding** ("salting"). The widely used PKCS#1 v1.5 formats a message $m$ as a byte string

$$
\texttt{00}\;\|\;\texttt{02}\;\|\;\underbrace{r}_{\text{non-zero random bytes}}\;\|\;\texttt{00}\;\|\;m,
$$

and encrypts it with RSA. The total length equals the byte length $t$ of $N$ and the message must be at most $t - 11$ bytes (the slide's pseudocode rejects $\ge t-11$, an off-by-one against the standard bound); the padding is at least 8 random bytes. Decryption computes $c^d \bmod N$ and rejects with a parse error if the second byte is not `02`.

::: lecture Lecture 9, 00:39:15

The leading bytes force the padded value to be large, so $\tilde m^e$ certainly wraps around the modulus. The random bytes also destroy the algebraic relation between the messages sent to different recipients, which defeats the broadcast attack. The teacher still calls the scheme not ideal: "there are some weaknesses in this" (00:42:38), and describes it as widely used "in the past" (00:39:15).

:::

**Bleichenbacher's attack (chosen ciphertext).** The padding is fine, the implementation is the problem (*Lecture 9, 00:45:03*). If a server reports a parse error to whoever sent the ciphertext, the sender learns whether the second byte of the plaintext of its ciphertext is `02`. The adversary intercepts $c$, picks $x$, and sends $x^e c \bmod N$, which decrypts to $x \cdot \mathrm{PKCS}(m)$ by malleability. Each accept or reject tells whether the second byte of that product is `02`. By trying suitable $x$, the adversary simulates shifts of the message and finally uncovers it all. In practice this needs about a million queries (the slide says "millions"); it broke SSL's RSA key exchange. Like the CBC padding oracle of homework 1, the attack needs only a one-bit "format OK / not OK" answer on ciphertexts the adversary modified.

**Slide wording.** The slide text says the oracle tests the "second-to-last byte". The picture, the pseudocode on slide 22 and the teacher (00:46:16: "this second byte, the most significant byte") all check the **second byte from the front**, right after the leading `00`. Read "second-to-last" as a slip. The teacher's own wording wobbles at 00:47:19 and 00:53:01, but the example there is the same check.

::: lecture Lecture 9, 00:47:34

The teacher explains the idea with an unrealistic power-of-two modulus (00:47:34). Multiplying the ciphertext by $x^e$ with $x = 2^z$ shifts the plaintext so that its last byte lands in the checked position (00:51:35 to 00:52:45). A reject then says that byte is not `02`: not much information, but a leak (00:53:01). With more arithmetic, rotating through the bytes "as we did in homework one", the byte can be learned completely, and repeating this for the other bytes decrypts the whole message (00:53:32). The teacher calls this obvious version the same as homework one, some sort of padding oracle (00:54:03). The real attack for a proper modulus uses more complicated arithmetic to position the byte (00:54:23) and is also called the million-message attack, because it broke SSL's RSA key exchange (00:54:47).

:::

**Defence in TLS 1.2.** The server must not generate an alert if the decryption fails. It continues the handshake with a random pre-master secret instead. Leaking the failure through timing or logs defeats this (*Lecture 9, 00:55:40*). TLS 1.3 dropped RSA key exchange altogether.

## OAEP and hybrid encryption
<span class="exam-tag idea">Know the idea</span>

**OAEP** (Optimal Asymmetric Encryption Padding, 1994) uses two hash functions $h_1, h_2$ (in practice SHA-256) and a random $r$. The payload is $m$ followed by zero bits; $X = \text{payload} \oplus h_1(r)$ and $Y = r \oplus h_2(X)$; the string $X \| Y$ is encrypted with RSA. Bob undoes the two XORs in reverse order: first $r = Y \oplus h_2(X)$, then the payload $= X \oplus h_1(r)$. The hashes behave like randomizers, so a modification of the ciphertext has an unpredictable effect on the padded string and the multiplicative tricks of Bleichenbacher no longer work (*Lecture 9, 00:56:55, 00:59:05*). RSA-OAEP comes with a CCA-security theorem, which however assumes more than "RSA is a trapdoor function".

**Hybrid encryption (ISO-RSA).** This is the standard method, and it works for **any** trapdoor function, not only RSA. Ingredients: an AE-secure symmetric cipher $\mathcal E_S = (E_S, D_S)$ over $(\mathcal K, \mathcal M, \mathcal C)$ and a hash $h$ with output space $\mathcal K$.

- *Encrypt*$((N,e), m)$: sample $x \in \mathbb Z_N^\times$ at random, $y = x^e \bmod N$, $k = h(x)$. Output $(y, E_S(k, m))$.
- *Decrypt*$((N,d), (y,c))$: $x = y^d \bmod N$, $k = h(x)$, $m = D_S(k, c)$. If $m = \bot$, reject.

The scheme has a security theorem (CCA security, as stated on the slide). It is also the method of choice for long messages, since the symmetric cipher handles the length (*Lecture 9, 01:00:27*).

::: lecture Lecture 9, 01:00:27

In the teacher's words: you use the public-key cipher only to send a random seed, derive a symmetric key from the seed by hashing, and encrypt the long message with a symmetric cipher such as AES. Sending a message longer than about 3000 bits to someone who has set up a public key works exactly this way. The AE requirement is the topic of [authenticated encryption](/topics/07-authenticated-encryption); the hash is from [hash functions](/topics/05-hash-functions).

:::

## Security notions for public-key encryption
<span class="exam-tag must">Must know</span>

From the reading (`pk_security_notes`): the attack games are the symmetric ones with one change. **The challenger generates a key pair $(k_p, k_s) \leftarrow \mathrm{Gen}()$ and sends $k_p$ to the adversary.**

<GameStepper game="pk-semantic" />

**Semantic security game.** The challenger samples $b$ and the keys and sends $k_p$. The adversary sends two messages $m_0, m_1$ of the same length, gets $c \leftarrow E(k_p, m_b)$ and outputs $g$. It wins if $g = b$, and $\mathrm{Adv}_{\mathrm{Sem}}(\mathcal E, A) = \Pr[A \text{ wins}] - \tfrac12$. The scheme is $\varepsilon$-semantically secure if every efficient adversary has advantage at most $\varepsilon$, and semantically secure if $\varepsilon$ is negligible.

**CPA game.** The challenger sends $k_p$. In each round $j$ the adversary sends $m_0^j, m_1^j$ of equal length and receives $c^j \leftarrow E(k_p, m_b^j)$. Same $b$ in all rounds.

**CCA game.** In each round the adversary chooses between a plaintext query (as in the CPA game) and a **ciphertext query**: it sends a ciphertext $C^j$ that it did not obtain as an answer to an earlier plaintext query, and receives $M^j = D(k_s, C^j)$. Advantages $\mathrm{Adv}_{\text{PK-CPA}}$, $\mathrm{Adv}_{\text{PK-CCA}}$ are defined as before. (The page [modes of operation](/topics/04-modes-of-operation) has the symmetric CPA game; CCA is the subject of [authenticated encryption](/topics/07-authenticated-encryption).)

### No deterministic public-key cipher is secure

The adversary against any deterministic scheme, e.g. vanilla RSA: choose any $m_0 \ne m_1$ of equal length, receive $c$, compute $c_0 = E(k_p, m_0)$ yourself and output $g = 0$ if $c = c_0$, else $g = 1$. It always wins, so the advantage is $\tfrac12$. Contrast with the symmetric case: a deterministic symmetric cipher such as the one-time pad can be semantically secure, since the adversary has no key and cannot encrypt on its own. Here the public key hands it "an encryption oracle for free".

<GameStepper game="pk-deterministic" />

### Semantic security implies CPA security (public-key only)

In the symmetric setting semantic security is strictly weaker than CPA (a stream cipher reusing its key is semantically secure and still broken after two messages). In the public-key setting the notions essentially coincide.

**Theorem 1 (from the notes).** If $\mathcal E$ is $\varepsilon$-semantically secure, then it is $(\varepsilon \cdot N)$-CPA secure against efficient adversaries making at most $N$ queries.

The intuition: the extra rounds of the CPA game give the adversary encryptions under the key, but with $k_p$ it could compute all of those itself. The rounds add only more "real challenge" ciphertexts, each handled separately by a **hybrid argument**, losing a factor $\varepsilon$ per query. The notes state a similar result for CCA (**Theorem 2**): $\varepsilon$-CCA security against adversaries making at most one plaintext query implies $(\varepsilon \cdot N_p)$-CCA security against adversaries making at most $N_p$ plaintext queries. The worksheet only mentions the plan to prove the CPA statement; it was dropped (`ws8_pk`).

Whether RSA-based schemes reach these notions is the content of the padding sections: vanilla RSA reaches neither, RSA-OAEP and ISO-RSA come with CCA theorems.

## Pitfalls

<span class="exam-tag must">Must know</span>

- **Using vanilla RSA directly.** Deterministic, malleable, small-message and broadcast attacks. Always randomize.
- **Small $e$ without a large enough message.** If $m^e < N$ no modular reduction happens.
- **Small $d$** (Wiener), **close or smooth $p, q$** (Fermat-style search, Pollard $p \pm 1$), **weak randomness** (shared primes, gcd).
- **Distinguishing the trapdoor function from the cipher.** The hardness assumption is about the function; security of the cipher also needs the wrapper (OAEP, hybrid encryption).
- **Padding errors visible to the sender.** The scheme may be fine while the implementation is not (Bleichenbacher).
- **Mixing up the keys**: encrypt with $(N, e)$, decrypt with $(N, d)$. (Digital signatures reverse the roles, see [digital signatures](/topics/12-digital-signatures).)

## Self-check

<RevealAll />

<details>
<summary>1. Write down RSA key generation, encryption and decryption. Why does $(m^e)^d = m$ hold?</summary>

$N = pq$, $e$ coprime to $\varphi(N) = (p-1)(q-1)$, $d = e^{-1} \bmod \varphi(N)$; $k_p = (N,e)$, $k_s = (N,d)$; $c = m^e \bmod N$, $m = c^d \bmod N$. The group $\mathbb Z_N^\times$ has order $\varphi(N)$ and exponents count modulo the group order, so $m^{ed} = m^{ed \bmod \varphi(N)} = m^1$.

</details>

<details>
<summary>2. With $p = 11$, $q = 13$, $e = 7$: find $N$, $\varphi(N)$ and $d$.</summary>

$N = 143$, $\varphi(N) = 10 \cdot 12 = 120$. $d = 7^{-1} \bmod 120$: $7 \cdot 103 = 721 = 6 \cdot 120 + 1$, so $d = 103$. (Extended Euclid, or try the widget.)

</details>

<details>
<summary>3. Why is RSA with a prime modulus insecure? Why can an adversary who learns $\varphi(N)$ factor $N$?</summary>

For prime $N = p$, $\varphi(p) = p - 1$ is public, so the adversary computes $d = e^{-1} \bmod (p-1)$ itself. For $N = pq$: $p + q = N + 1 - \varphi(N)$, $(p-q)^2 = (p+q)^2 - 4N$, take the integer square root, then $p = \frac12((p+q) + (p-q))$.

</details>

<details>
<summary>4. Why is vanilla RSA not semantically secure? Give the adversary.</summary>

Encryption is deterministic and $k_p$ is public. Send $m_0 \ne m_1$, receive $c$, compute $c_0 = m_0^e \bmod N$, output $0$ if $c = c_0$ and $1$ otherwise. Advantage $\tfrac12$.

</details>

<details>
<summary>5. (Think) Three recipients have $e = 3$ and moduli $N_1, N_2, N_3$. The same $m$ is sent to all three. How does the adversary get $m$?</summary>

CRT gives $x \equiv c_i \pmod{N_i}$ with $x < N_1N_2N_3$. Since $m^3 < N_1N_2N_3$ and satisfies the same congruences, $x = m^3$ as integers, and $m$ is the ordinary cube root. Does not need the factorization of any $N_i$. Fix: randomized padding, so the recipients get different, unrelated payloads.

</details>

<details>
<summary>6. (Think) What does a server's parse error leak in PKCS#1 v1.5, and why can the adversary use it?</summary>

Whether the second byte of the decrypted padded plaintext is `02`. RSA is malleable ($x^e c$ decrypts to $x \cdot M$), so the adversary can ask this question about many multiples of the target and narrows down $M$, after about a million queries. Defence: never reveal the failure (continue with a random secret), or use OAEP or hybrid encryption.

</details>

<details>
<summary>7. Describe ISO-RSA. Which property of the symmetric cipher is needed, and which part of RSA is used?</summary>

Pick random $x \in \mathbb Z_N^\times$, send $y = x^e \bmod N$ and $E_S(h(x), m)$. The receiver recovers $x = y^d$, derives $k = h(x)$ and decrypts, rejecting on $\bot$. $E_S$ must be an AE cipher. Only the trapdoor function is used, so the construction works for any trapdoor function.

</details>

<details>
<summary>8. How does the public-key semantic security game differ from the symmetric one, and what are the two consequences?</summary>

The challenger sends the public key $k_p$ instead of keeping a secret key. Consequences: no deterministic public-key cipher is secure, and semantic security implies CPA security with a loss factor of the number of queries (Theorem 1).

</details>

Related worksheet: [worksheet 8](/exam/worksheets/ws8) is titled "Various Things Public-Key", but its tasks are about generators of cyclic groups (see [discrete log](/topics/10-discrete-log)) and a signature reduction (see [digital signatures](/topics/12-digital-signatures)). It has no RSA task. Practice for this page: the textbook-RSA calculations above, and the [reductions cookbook](/exam/reductions) for the style of the hybrid argument.

## Sources

- Slides: `08_rsa` (28 slides, annotated version identical in text apart from minor wording) and the reading `pk_security_notes` (Theorems 1 and 2, the three games). Worksheet: `ws8_pk` and its solution.
- Lecture 8: 01:01:08–01:09:00 (public-key encryption, trapdoor functions, textbook RSA), 01:13:37–01:22:36 ($\varphi$, why $d = e^{-1}$, prime modulus), 01:27:06–01:41:02 (factoring and $\varphi$, open question).
- Lecture 9: 00:02:45–00:25:55 (choice of $N$, primes, shared primes, exponents), 00:28:43–00:42:47 (determinism, small message, CRT broadcast, PKCS#1), 00:43:40 (the reading), 00:45:03–00:55:40 (Bleichenbacher, TLS defence), 00:56:55–01:03:21 (OAEP, hybrid encryption). Exam remarks: `transcripts/EXAM_NOTES.md`. The discrete-log part of lecture 9 is on [page 10](/topics/10-discrete-log).
- Not in the sources: the numeric example ($p = 61$, $q = 53$) and the CRT decryption speed-up are standard textbook material.
