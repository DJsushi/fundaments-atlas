---
title: Post-quantum cryptography
description: "What quantum computers break (Shor, Grover), what they do not, and the replacements: lattices, LWE, ML-KEM, ML-DSA, hash-based signatures."
---

# Post-quantum cryptography

**TL;DR**

- A **quantum computer** is a new kind of machine. It is not a faster laptop, but for a few special problems it is far faster than any classical computer.
- One of those problems is **factoring**, and a close cousin is the **discrete logarithm**. **Shor's algorithm** solves both, so a large quantum computer breaks everything built on them: RSA, (EC)DH, DSA, ECDSA, EdDSA, Schnorr.
- **Symmetric** crypto survives. **Grover's algorithm** only takes a square root of a brute-force key search, so doubling the key size (AES-256) is the fix.
- Shor has one quantum step, **finding a period**. Everything else is classical number theory: a non-trivial square root of 1 mod $N$ gives a factor through a gcd.
- **Harvest now, decrypt later**: an attacker can record encrypted traffic today and open it in the future. That is why migration starts before the quantum computers exist. It is usually done as a **hybrid** of a classical and a post-quantum algorithm.
- NIST standards (2024): **ML-KEM** (key exchange) and **ML-DSA** (signatures), both lattice-based, and **SLH-DSA** (hash-based signatures).
- Lattice schemes rest on **learning with errors (LWE)**: linear equations with a little secret noise. Without noise, Gaussian elimination breaks the scheme. The noise repairs it.

::: exam

- **Whether post-quantum is examined is unclear from the sources.** What the teacher said, in order:
  - <span class="lec" tabindex="0" data-t="Lecture 11, 00:05:59">Lecture 11 (2026)</span>: the old COVID-era post-quantum video was "interesting stuff for self-study and not really putting this into exam", but "for this year I will make an exchange": the next lecture presents "a pretty bit updated lecture on post-quantum cryptography so that we get at least basics". Zero-knowledge proofs go to self-study, "I don't want to be examining that topic".
  - <span class="lec" tabindex="0" data-t="2025 lecture 13, 01:34:15">The 2025 recording</span>: "There will be no examination, of course, of post-quantum crypto in the exam", with past recordings posted for the worried. That was the 2025 course, before the 2026 exchange.
  - <span class="lec" tabindex="0" data-t="Lecture 12, 01:41:16">Lecture 12 (2026)</span>, the full post-quantum lecture: only zero-knowledge is explicitly excluded ("will not be examined in the exam"). Post-quantum is neither included nor excluded.
  - General remarks at the end of that lecture: <span class="lec" tabindex="0" data-t="Lecture 12, 01:42:22">"if you had a crystal ball telling you everything that we actually covered during the lecture you should be pretty safe for the exam"</span>, and <span class="lec" tabindex="0" data-t="Lecture 12, 01:42:54">the exam problems will be simpler than the worksheets</span>. The teacher also said <span class="lec" tabindex="0" data-t="Lecture 12, 01:41:23">the exam manual</span>, last year a detailed list of what to know from the slides, will be updated only to match the current slides ([exam guide](/exam-guide)).
- There is no worksheet or homework on this topic. No remark says what to memorize from it.
- Safe approach until the exam manual says otherwise: understand the **ideas**. Why Shor hits public-key crypto but only Grover hits symmetric crypto. Harvest now, decrypt later. The toy lattice scheme and how LWE repairs it. All sections below are tagged `idea` for that reason. Do not memorize hardware numbers, standard numbers or dates.

:::

## Quantum bits in five minutes
<span class="exam-tag idea">Know the idea</span>

The slides subtitle themselves "with many innocent pedagogical lies", and so does this section. It gives just enough physics to see why a quantum computer is a different kind of machine, and no more.

### A qubit

A classical bit is 0 or 1. A **qubit** (quantum bit) is richer: it can be "a mixture" of 0 and 1. The mixture is described by two numbers that say how much of each is present.

::: definition Qubit

A qubit is a pair of complex numbers $(\alpha, \beta)$ with $|\alpha|^2 + |\beta|^2 = 1$, written $\alpha|0\rangle + \beta|1\rangle$.

The pairs $(1,0)$ and $(0,1)$ are the classical bits 0 and 1. Anything else is a **superposition**.

:::

Example: $(\tfrac35, \tfrac45)$ is a valid qubit, because $\tfrac9{25} + \tfrac{16}{25} = 1$. Measuring it gives 0 with probability $\tfrac9{25} = 0.36$ and 1 with probability $\tfrac{16}{25} = 0.64$. The slides call the reading "behaves as 0 with probability $|\alpha|^2$ and as 1 with probability $|\beta|^2$" pedagogically wrong, but it is the right picture for what a **measurement** returns.

### Many qubits

A register of $n$ qubits is one physical system, so it is described by a superposition of all $2^n$ classical bit strings. That takes $2^n$ complex numbers $\alpha_1, \dots, \alpha_{2^n}$ with $\sum |\alpha_i|^2 = 1$, not $2n$. For $n = 3$ that is 8 numbers. For $n = 50$ it is $2^{50} \approx 10^{15}$ numbers.

### Measurement

You cannot read $\alpha$ and $\beta$ directly. A measurement returns one classical bit, and the qubit **collapses** into that bit.

Take the gadget `if q then print("One!")` and feed it $\tfrac{1}{\sqrt2}|0\rangle + \tfrac{1}{\sqrt2}|1\rangle$. It prints "One!" with probability $\tfrac12$. If the qubit is passed through again, it prints "One!" again with probability 1, because the first pass collapsed it.

### Entanglement

Two qubits can be tied together so that they are no longer two separate things. The Bell state $\tfrac{1}{\sqrt2}|00\rangle + \tfrac{1}{\sqrt2}|11\rangle$ is the standard example.

Why it is not two separate qubits $(a|0\rangle + b|1\rangle)$ and $(c|0\rangle + d|1\rangle)$: their product is $ac|00\rangle + ad|01\rangle + bc|10\rangle + bd|11\rangle$. To match the Bell state we would need $ad = bc = 0$ and $ac = bd = \tfrac{1}{\sqrt2}$. But $ad = 0$ forces $a = 0$ (then $ac = 0$) or $d = 0$ (then $bd = 0$). Both contradict the requirement, so no such $a, b, c, d$ exist.

::: lecture Lecture 12, 00:14:35

A qubit is "some sort of mixture" of the classical bits, and the measurement is a random experiment that returns only 0 or 1. <span class="lec" tabindex="0" data-t="Lecture 12, 00:21:51">Decoherence</span>: any interaction with the outside world collapses the mixture, which is why practical quantum computers are hard.

Algorithms have the shape "classical computation plus a well-insulated quantum black box". <span class="lec" tabindex="0" data-t="Lecture 12, 00:24:26">After a measurement the qubits can be reused, but the computation has to be restarted.</span>

<span class="lec" tabindex="0" data-t="Lecture 12, 00:31:29">Entanglement</span>: if Alice and Bob each hold one particle of a Bell pair, Bob sees the result correlated with Alice's, but she cannot steer her outcome, so no information is sent. A quantum key exchange based on this is a thought experiment, since keeping the particles uncollapsed is hard.

:::

## What quantum computers can and cannot do
<span class="exam-tag idea">Know the idea</span>

A common picture says a quantum computer "tries all answers at once". That picture is wrong, and it makes the rest of this page harder to understand. The register above holds many amplitudes, but a measurement shows only one outcome.

- A quantum computer does **not** run exponentially many classical computations at once: a measurement reveals only one outcome. It is not always exponentially faster than a classical computer.
- It is not known whether quantum computers solve NP-complete problems in polynomial time; it is generally assumed they cannot.
- For some well-defined problems the speed-up is exponential. **BQP** (bounded-error quantum polynomial time) is the class of problems a quantum computer solves efficiently. It contains P, and it is suspected that it contains problems outside NP. Many problems essential for public-key cryptography lie in BQP, and this is the motivation for post-quantum cryptography.

::: pitfall

"Superposition means massive parallelism" is the classic wrong summary. Algorithms like Grover and Shor work because the amplitudes are arranged so that the measurement is likely to return a useful answer. That takes a clever algorithm for each problem.

:::

::: lecture Lecture 12, 00:35:09

"This is not how quantum computing works": superposition does not give general exponential parallelism. The intended application area of quantum computers is the simulation of physical and chemical processes (materials, drug design), not the algorithms of a typical computer-science course (<span class="lec" tabindex="0" data-t="Lecture 12, 00:35:52">00:35:52</span>). <span class="lec" tabindex="0" data-t="Lecture 12, 00:37:51">The teacher drew BQP as containing P and "incomparable" to NP.</span> This page keeps the slide's weaker statement above.

:::

## Grover: the effect on symmetric crypto
<span class="exam-tag idea">Know the idea</span>

**The problem.** A symmetric key can be found by brute force: try every key until one works. A quantum computer should speed up such a search. How much?

**The idea.** Grover's algorithm starts with a superposition of all inputs. It then repeatedly increases the weight of the input where the answer is "yes" and decreases the weights of all the others. After about $\sqrt N$ rounds a measurement returns the right input with high probability.

**Example.** Search among $N = 1\,000\,000$ inputs. A classical computer needs about a million calls in the worst case. Grover needs about $\sqrt{10^6} = 1\,000$.

::: definition Grover's task

Given $f : \{0, \dots, N-1\} \to \{0,1\}$ with exactly one $x$ such that $f(x) = 1$, find $x$.

Classically the best is brute force, $O(N)$ calls to $f$. If $f$ can be evaluated on a quantum computer, **Grover's algorithm** finds $x$ with high probability with $O(\sqrt N)$ evaluations.

:::

**What it means for crypto.** For a $k$-bit key the number of candidates is $N = 2^k$, so Grover needs $2^{k/2}$ quantum steps. A $2^{128}$ key search becomes about $2^{64}$ steps, and $2^{256}$ becomes about $2^{128}$. The answer is to **double the key size**: AES-256 instead of AES-128.

The slides add that this is conservative, because Grover consists of complex arithmetic and parallelizes badly. **Simon's algorithm** breaks CBC-MAC and GCM, but only if the attacker can query the keyed function *in superposition*, which is an unrealistic model. Conclusion of the slides: symmetric cryptography is considered robust against the known quantum methods.

::: lecture Lecture 12, 00:40:05

No classical heuristic helps in an unstructured search: for any heuristic, the adversary can place the single true input last. So the classical best is linear in the size of the domain. With the idea of Grover: start with a superposition of all $\log N$-bit inputs, and then increase the weight of the input where $f = 1$ and decrease the weights of all others, which takes about $\sqrt N$ steps.

<span class="lec" tabindex="0" data-t="Lecture 12, 00:44:15">Nobody tells you to stop using AES-128</span>, and the teacher says, with a hedge ("I think ... NSA requires AES-192"), that the NSA requires AES-192 for top secret.

:::

## Shor: factoring in quantum polynomial time
<span class="exam-tag idea">Know the idea</span>

**The problem.** RSA is safe only if nobody can factor $N = pq$ quickly. Classically nobody can. Shor's algorithm shows that a quantum computer can.

**The idea.** Shor's algorithm has a classical reduction and one quantum subroutine. The classical part is plain number theory, and the teacher proved it in the lecture. It turns "find a factor" into "find the period of a sequence", and only the period step needs a quantum computer.

Two classical ideas are needed. First, a *non-trivial square root of 1* hands you a factor. Second, such a root comes out of the period of a power sequence.

### Step 1: a square root of 1 gives a factor

Modulo a number $N$ the number 1 always has the square roots $1$ and $-1$ (the "trivial" ones). Modulo $N = 15$ there are two more. Check: $4^2 = 16 \equiv 1$, and $11^2 = 121 = 8 \cdot 15 + 1 \equiv 1$. So the square roots of 1 modulo 15 are $1, 4, 11, 14$, and $4$ and $11$ are the non-trivial ones.

A non-trivial root $b$ gives a factor. For $b = 4$: $\gcd(4 - 1, 15) = \gcd(3, 15) = 3$, and $\gcd(4 + 1, 15) = \gcd(5, 15) = 5$.

::: definition Theorem 1

Let $b$ be a *non-trivial square root of 1* modulo $N$: $b^2 \equiv 1 \pmod N$ and $b \not\equiv \pm 1$. Then $\gcd(b-1, N)$ is a non-trivial factor of $N$.

:::

*Proof idea.* Let $x = \gcd(b-1, N)$. It divides $N$, so only $x = N$ and $x = 1$ must be ruled out.

- If $x = N$, then $N \mid b - 1$, so $b \equiv 1$. That contradicts $b \not\equiv 1$.
- If $x = 1$, Bezout gives $k(b-1) + lN = 1$ for some integers $k, l$. Multiply by $b + 1$: $k(b^2 - 1) + l(b+1)N = b + 1$. Modulo $N$ the left side is $0$ (since $b^2 \equiv 1$), so $b \equiv -1$. That contradicts $b \not\equiv -1$.

Using $b + 1$ in place of $b - 1$ works the same way.

### Step 2: a period gives a square root of 1

Take any number $a$ coprime to $N$ and look at its powers $a, a^2, a^3, \dots \bmod N$. They eventually repeat. The length of the repeat is the **period**.

Example with $N = 15$ and $a = 2$: the powers are $2, 4, 8, 1, 2, 4, 8, 1, \dots$ So $2^4 \equiv 1$ and the period is $r = 4$. Half the period gives $2^{r/2} = 2^2 = 4$, which is a non-trivial square root of 1. By Step 1, $\gcd(4-1, 15) = 3$ is a factor.

::: definition Periods and Theorem 2

A sequence $x_1, x_2, \dots$ is *periodic* with period $r$ (the smallest such $r$) if $x_{n+r} = x_n$ for all $n$.

**Theorem 2.** For $a \in \mathbb Z_N^\times$ the sequence $x_i = a^i \bmod N$ is periodic, with period $r$. If $r$ is even and $a^{r/2} \not\equiv -1$, then $a^{r/2}$ is a non-trivial square root of 1, and $\gcd(a^{r/2} - 1, N)$ is a non-trivial factor of $N$.

:::

Why: $(a^{r/2})^2 = a^r \equiv 1$. It is not $1$, since otherwise $r/2$ would be a shorter period. The excluded case $-1$ is the only way it can be a trivial root.

::: pitfall

A random $a$ does not always work. For $N = 15$ and $a = 14 \equiv -1$ the powers are $14, 1, 14, 1, \dots$ The period is $r = 2$, and $a^{r/2} = 14 \equiv -1$ is exactly the excluded case. The algorithm then simply tries another $a$.

:::

### Step 3: the algorithm

::: definition Algorithm 1 (Shor)

Repeat:

1. Pick a random $1 < a < N$. If $\gcd(a, N) \ne 1$, return it (it is already a factor).
2. Otherwise compute the period $r$ of $(a^i \bmod N)_i$ with the **quantum subroutine**.
3. Stop when $r$ is even and $a^{r/2} \not\equiv -1$.

Return $\gcd(a^{r/2} - 1, N)$.

:::

For odd $N$ that is not a prime power (true for RSA moduli) a random $a$ passes the test with probability at least $\tfrac12$ according to the slides, so the expected number of iterations is at most 2.

::: lecture Lecture 12, 00:58:20

The teacher said the success probability of a random $a$ is "at least one quarter" ("I think"), the slide says $\ge \tfrac12$. Either way it is a constant, which is all the argument needs.

**Why period finding suits a quantum computer** (<span class="lec" tabindex="0" data-t="Lecture 12, 00:59:02">local versus global</span>): being a divisor of $N$ is a *local* property of each candidate. Learning that 5 is not a factor says nothing about 7 or 11, so one can only search, and Grover gives just a square-root speed-up (a 3000-bit $N$ becomes 1500-bit work, still infeasible).

<span class="lec" tabindex="0" data-t="Lecture 12, 01:00:19">The period is a *global* property of the whole sequence</span>: $a$, $a^2$ or $a^3$ alone does not reveal it, but the information is spread over all elements. A quantum computation can distill it into a single value that a measurement then returns. The keyword for the mechanism is the <span class="lec" tabindex="0" data-t="Lecture 12, 01:02:31">quantum Fourier transform</span>, which the slides and the teacher do not explain.

:::

### Reach

Shor adapts to discrete logarithms in any abelian group whose operations a quantum computer can implement, in particular $\mathbb Z_p^\times$ and elliptic-curve groups. A large enough quantum computer therefore breaks RSA, (EC)DH, DSA, ECDSA, EdDSA, Schnorr signatures and "essentially all public-key cryptography deployed until recently". See [RSA](/topics/09-rsa), [discrete logarithm](/topics/10-discrete-log), [elliptic curves](/topics/11-elliptic-curves) and [digital signatures](/topics/12-digital-signatures) for what exactly falls.

## How real is the threat? Why migrate now
<span class="exam-tag idea">Know the idea</span>

**The problem.** If large quantum computers do not exist yet, why worry? There are two answers: the machines are improving, and the attack can be done *later* on data stolen *now*.

### Where the hardware stands

**Hardware (slide table, as of late 2026).** Machines have about 50 to 1 200 qubits (Sycamore 2019: 53; Condor 2023: 1 121; Willow 2024: 105; Helios 2025: 98). No claim of quantum advantage is universally accepted, and none is cryptographically relevant yet.

The bottleneck is **decoherence** and the errors of every operation. **Quantum error correction** encodes one reliable logical qubit in many noisy physical ones.

Upper resource estimates for Shor: RSA-2048 with fewer than 1 million noisy physical qubits in under a week (Gidney, 2025); 256-bit ECC with fewer than 500 000 physical qubits in minutes (Google Quantum AI, 2026). The largest "break" on real quantum hardware is a toy 15-bit elliptic-curve key (April 2026), which brute force does classically in no time.

::: lecture Lecture 12, 01:06:12

Error-correcting codes go back to Shannon, and one logical qubit may need thousands of hardware qubits; so for factoring "you might need up to million actual hardware qubits", and <span class="lec" tabindex="0" data-t="Lecture 12, 01:07:25">"we are still pretty far from that"</span>. No accepted proof of quantum supremacy exists, so current hardware is <span class="lec" tabindex="0" data-t="Lecture 12, 01:08:01">"not cryptography very relevant"</span>. The 15-bit elliptic-curve break could easily be done classically by brute force, but one should <span class="lec" tabindex="0" data-t="Lecture 12, 01:08:26">"still be vigilant"</span>.

:::

### Why still act now

**Harvest now, decrypt later.** An attacker records encrypted traffic today and stores it. Once a large quantum computer exists, the attacker breaks the key exchange and decrypts everything stored. A key exchange done with quantum-vulnerable public-key crypto exposes everything it protected.

A small rule of thumb says when this is a problem.

::: definition Mosca's inequality

If data must stay secret for $x$ years, migration takes $y$ years and a quantum computer arrives in $z$ years, then $x + y > z$ means trouble.

:::

Example: data secret for $x = 10$ years, migration $y = 3$ years, quantum computer in $z = 15$ years. Then $x + y = 13 \le 15$, so we are fine. If the quantum computer arrives in $z = 12$ years, then $13 > 12$ and the last years of the data are exposed. Standardization and migration take a decade or more, so $y$ is not small.

**Timelines (slides).** NIST IR 8547: quantum-vulnerable public-key algorithms deprecated after 2030 and disallowed after 2035. NSA CNSA 2.0: post-quantum crypto required for new acquisitions of national security systems from 2027. A December 2026 NSA advisory, citing discoveries by AI labs, urged accelerating the migration and flagged all elliptic curves except P-384 and P-521 as non-approved.

::: lecture Lecture 12, 01:09:06

Harvest now, decrypt later is a point the NSA mentions in multiple recommendations, and sensitive data may need to stay secret far longer than "days or months or a year". The teacher also says quantum computing might arrive sooner than expected, <span class="lec" tabindex="0" data-t="Lecture 12, 01:08:59">especially with science accelerated by AI</span>, and that the standardization process <span class="lec" tabindex="0" data-t="Lecture 12, 01:10:41">"might take at least a decade"</span>. The deployment status of services (<span class="lec" tabindex="0" data-t="Lecture 12, 01:12:34">01:12:34</span>) is a personal check of bank and university sites, not course content.

:::

### Hybrid deployment

Post-quantum algorithms are new, so they run next to a classical one, like two locks on one door: the connection is secure if at most one of the two fails. If the new algorithm has a flaw, the classical one still protects against today's attackers. If a quantum computer appears, the new one protects against it.

Examples from the slides: TLS 1.3 key exchange X25519MLKEM768 (default in Chrome, Firefox, Cloudflare), OpenSSH `mlkem768x25519-sha256` (default since version 10), Signal (PQXDH), iMessage (PQ3).

## NIST standardization and the families
<span class="exam-tag idea">Know the idea</span>

**The problem.** Replacing RSA and Diffie-Hellman needs new schemes that everybody agrees on. NIST ran an open competition: researchers submitted schemes, and everyone else tried to break them.

NIST opened a call in 2016 (69 complete submissions) and selected candidates in 2022. Two candidates were broken **classically** along the way, with no quantum computer needed:

- **Rainbow** (multivariate signatures): key recovery in a weekend on a laptop.
- **SIKE** (isogeny-based KEM): key recovery in hours.

Lesson: new designs are tricky even against classical attacks.

::: lecture Lecture 12, 01:15:06

The teacher uses Rainbow and SIKE to show "how tricky it is to devise a new type of cryptography", and gives this as <span class="lec" tabindex="0" data-t="Lecture 12, 01:16:04">a reason for the push to standardize schemes from more than one family</span>.

:::

### What was standardized

Two words help with the table. A **KEM** (key encapsulation mechanism) is the post-quantum replacement for key exchange: two parties use a public key to agree on a shared secret key. A **signature** scheme is as on the [digital signatures](/topics/12-digital-signatures) page.

First standards (August 2024):

| Standard | Origin | Kind | Based on |
|---|---|---|---|
| FIPS 203 **ML-KEM** | CRYSTALS-Kyber | key encapsulation | lattices (Module-LWE) |
| FIPS 204 **ML-DSA** | CRYSTALS-Dilithium | signatures | lattices (Module-LWE) |
| FIPS 205 **SLH-DSA** | SPHINCS+ | signatures | hash functions |

In preparation: FIPS 206 FN-DSA (from Falcon, lattice signatures) and HQC (code-based KEM, selected in 2025 as a backup to ML-KEM based on different mathematics).

### The five families

Each family is a different "hard problem" that is believed to resist quantum computers.

| Family | Hard problem | Representatives |
|---|---|---|
| Lattice | short or close vectors in lattices; LWE | ML-KEM, ML-DSA, FN-DSA, FrodoKEM |
| Code-based | decoding random linear error-correcting codes (McEliece, 1978) | HQC, Classic McEliece |
| Hash-based | inverting hash functions (signatures only) | SLH-DSA (stateless); XMSS, LMS (stateful) |
| Isogeny-based | finding isogenies between supersingular elliptic curves | no standard; SIKE broken |
| Multivariate | solving systems of multivariate quadratic equations | no standard; Rainbow broken |

Of the five, the page below works out only the lattice family. The others are listed so that the names are familiar.

::: lecture Lecture 12, 01:16:46

Hash-based and code-based cryptography go back to the late 1970s. Hash-based signatures rest on one-wayness of hash functions. <span class="lec" tabindex="0" data-t="Lecture 12, 01:17:31">Isogenies</span> are structure-preserving maps between curves over a finite field, and the space of them is complex and hard to navigate. <span class="lec" tabindex="0" data-t="Lecture 12, 01:18:41">For the isogeny and multivariate families there is no standardized key exchange</span>, only some signatures on the way.

:::

## Lattice crypto: a toy scheme and LWE
<span class="exam-tag idea">Know the idea</span>

**The problem.** We want a public-key scheme whose security does not rest on factoring or discrete logarithms. Lattices give one, and this section builds it in two steps: a toy version that is too weak, and a repair.

This is the one construction the teacher worked through in detail (<span class="lec" tabindex="0" data-t="Lecture 12, 01:36:18">"I would be happy if you remember this original toy scheme and the fact that there is this learning with error conjecture"</span>). The explanation follows Boaz Barak's lecture notes.

### The toy scheme (too weak)

**The idea.** Imagine a world where nobody can solve systems of linear equations. Then the map $\vec x \mapsto A\vec x$ is one-way. Give out the system as the public key. Keep its solution as the secret key.

- Secret key: $\vec x \in (\mathbb Z_p)^n$. Public key: $(A, \vec y)$ with $A$ an $m \times n$ matrix over $\mathbb Z_p$ and $\vec y = A\vec x$. Each row of $(A \mid \vec y)$ is one equation that $\vec x$ solves.
- Encrypt a bit $m$: sample a random subset of the rows of $(A \mid \vec y)$ and add them into one row $(\vec a, b)$. A sum of valid equations is a valid equation, so $\vec a \cdot \vec x = b$. For $m = 0$ output $(\vec a, b)$; for $m = 1$ output $(\vec a, b + z)$ for a random non-zero $z$.
- Decrypt $(\vec a, c)$: output $0$ if $\vec a \cdot \vec x = c$, else $1$.

**Example over $\mathbb Z_{11}$** with secret $\vec x = (1, 2, 3)$. Say the sum of two public rows is $6x + 2y + 5z = 14 \equiv 3 \pmod{11}$. Check that the secret solves it: $6 \cdot 1 + 2 \cdot 2 + 5 \cdot 3 = 6 + 4 + 15 = 25 = 2 \cdot 11 + 3 \equiv 3$. Good.

- Encrypting 0: send $(6, 2, 5 \mid 3)$.
- Encrypting 1: send the same left side with a different right side, say $3 + 3 = 6$, so $(6, 2, 5 \mid 6)$.
- Bob computes $6 + 4 + 15 \equiv 3$. If that equals the right side, the bit is 0, otherwise 1.

Anyone can encrypt, since only the public system is used. Only Bob, who has $\vec x$, can tell whether the equation holds.

::: lecture Lecture 12, 01:23:20

The worked example over $\mathbb Z_{11}$ with secret $\vec x = (1, 2, 3)$: <span class="lec" tabindex="0" data-t="Lecture 12, 01:24:40">summing two rows of the public system gives $6x + 2y + 5z = 14 \equiv 3$</span>, and $6 + 4 + 15 = 25 \equiv 3$ confirms that $(1,2,3)$ solves it. <span class="lec" tabindex="0" data-t="Lecture 12, 01:25:51">Encrypting 0 sends this equation, encrypting 1 sends the same left side with the right side changed to 6.</span> The teacher's point: if a world without Gaussian elimination existed, the secret key would stay secure even when the whole system is public.

:::

::: pitfall

We live in a world with **Gaussian elimination**, which works over $\mathbb Z_p$ too. Given the public system anyone solves for $\vec x$, so the toy scheme is completely broken.

:::

### Learning with errors

**The idea.** Gaussian elimination is very sensitive to perturbations: a small change of the right-hand side changes the solution a lot, and rounding to a nearby integer solution does not work. So hide the secret behind a small amount of noise.

::: definition Learning with errors (LWE) conjecture

Let $A$ be a uniformly random $m \times n$ matrix over $\mathbb Z_p$, $\vec x$ a random vector in $(\mathbb Z_p)^n$ and $\vec e \in \mathbb Z_p^m$ a noise vector with small entries. Given only $A$ and $\vec y = A\vec x + \vec e$, computing $\vec x$ is believed to be hard, even for quantum computers.

:::

If the noise $\vec e$ were known, the problem would be easy: subtract $\vec e$ from $\vec y$ and run Gaussian elimination. The conjecture says that hiding even a very small $\vec e$ is enough to make the problem hard.

Why "lattice": the vectors $A\vec x \bmod p$ (with shifts by multiples of $p$) form a lattice, a discrete grid of points closed under addition. Finding $\vec x$ means finding the lattice point closest to $\vec y$.

### The repaired scheme

- Public key $(A, \vec y)$ with $\vec y = A\vec x + \vec e$; the noise $\vec e$ stays secret.
- Encryption is as before, but to encode a 1 add $z = \lfloor p/2 \rfloor$ to the right-hand side. This shift is large, so that it dwarfs the noise.
- Decryption (deterministic): Bob does not know which rows were summed, so he cannot subtract the noise exactly. He checks whether $|\vec a \cdot \vec x - c| < \tfrac{p}{10}$ (mod $p$, representatives in $(-\tfrac p2, \tfrac p2]$): if yes output 0, else 1.

**Example with $p = 101$** (a bigger prime, to have room for noise). Then $z = 50$ and $\tfrac p{10} = 10.1$. Suppose the rows Alice summed carry a total noise of $+2$, so the ciphertext right side is $c = \vec a \cdot \vec x + 2$ for a 0, and $c = \vec a \cdot \vec x + 2 + 50$ for a 1.

- Bit 0: $\vec a \cdot \vec x - c = -2$, and $|-2| < 10.1$, so Bob outputs 0.
- Bit 1: $\vec a \cdot \vec x - c = -52 \equiv 49 \pmod{101}$, and $|49| \ge 10.1$, so Bob outputs 1.

Bob never needed to know that the noise was exactly 2, only that it is small compared to $\tfrac p{10}$.

Decryption is correct as long as the accumulated noise stays below $\tfrac p{10}$. In real schemes a failure has negligible probability.

::: pitfall

Do not confuse the two kinds of noise. The noise $\vec e$ in the public key protects the secret and is fixed once. The large shift $\lfloor p/2 \rfloor$ is added only when a 1 is encrypted, and it is large on purpose: Bob must be able to tell "small noise" (bit 0) from "huge shift" (bit 1).

:::

::: lecture Lecture 12, 01:31:59

The public key is the system without $\vec e$; the secret key is $\vec x$ together with $\vec e$, but <span class="lec" tabindex="0" data-t="Lecture 12, 01:32:25">$\vec e$ is not used in decryption</span>. The perturbation for a 1 is deliberately large, <span class="lec" tabindex="0" data-t="Lecture 12, 01:33:15">half the range of the numbers</span>, so it hides the small noise that protects the secret. The teacher admits that <span class="lec" tabindex="0" data-t="Lecture 12, 01:35:31">Bob could decrypt the wrong bit for purely statistical reasons</span>, but with negligible probability.

:::

## ML-KEM, ML-DSA and the price of structure
<span class="exam-tag idea">Know the idea</span>

**The problem.** Plain LWE works but has big keys: the public key contains a whole random matrix $A$. Real standards need smaller keys and faster computation.

**The idea.** ML-KEM and ML-DSA are not based on plain LWE but on **Module-LWE**: the entries of $A$ are polynomials from the ring $\mathbb Z_q[X]/(X^{256}+1)$. That is, each entry is a polynomial with 256 coefficients, and the matrix then has a lot of extra algebraic structure.

- **Gain:** much smaller keys and faster computation (the ML-KEM-768 public key has 1 184 bytes).
- **Price:** an attacker may exploit the structure.

The slides report that in November 2026 Anthropic published an AI-assisted quantum attack on exactly this structure. It is **galactic**: asymptotically fast (sub-exponential), but for ML-KEM parameters it needs far more than $2^{1000}$ operations. ML-KEM remains practically secure, confidence in structured lattices has decreased, and plain LWE is not affected.

::: pitfall

"Galactic" does not mean "harmless forever". A result can be asymptotically fast and still useless today. It does, however, show that the structure that makes ML-KEM small is also a place where attacks may appear.

:::

**FrodoKEM** is the unstructured alternative ("Frodo: Take off the ring!"): plain LWE with a random matrix, at the price of about 10 times larger keys and ciphertexts (about 10 to 21 kB). NIST did not select it, but ISO standardized it (ISO/IEC 18033-2 amendment, 2026) and the German BSI and the French ANSSI recommend it as a conservative choice.

::: lecture Lecture 12, 01:38:15

The teacher still recommends adopting ML-KEM, <span class="lec" tabindex="0" data-t="Lecture 12, 01:39:24">"because it's simply the only widely acceptable and standardized post-quantum primitive"</span>. On FrodoKEM: the keys are very large for cryptography and everything is slower, but <span class="lec" tabindex="0" data-t="Lecture 12, 01:40:44">cryptography is about trade-offs</span> (transcribed as "traders"). The teacher called the attack "quasi-polynomial" in passing, and the exponent of the constant is unclear in the transcript, so this page uses the slide's figure.

:::

<!-- TODO(verify): the Anthropic attack, the December 2026 NSA advisory and the 2026 hardware items are reported as the slides state them; they could not be checked against any other source. Reviewed: wording matches slides 19, 20 and 27; the lecture only confirms the attack (01:38:15) and the push for faster adoption (01:11:33). -->

## Self-check

<RevealAll />

<details>
<summary>1. Which part of Shor's algorithm is quantum, and what does the classical part do with its output?</summary>

Only the computation of the period $r$ of $a^i \bmod N$. Classically: if $r$ is even and $a^{r/2} \not\equiv -1$, then $a^{r/2}$ is a non-trivial square root of 1 and $\gcd(a^{r/2} - 1, N)$ is a non-trivial factor.

</details>

<details>
<summary>2. Show that $\gcd(b-1, N)$ is a non-trivial factor when $b^2 \equiv 1$ and $b \not\equiv \pm1 \pmod N$.</summary>

Let $x$ be the gcd. If $x = N$, then $b \equiv 1$. If $x = 1$, then Bezout $k(b-1) + lN = 1$ times $(b+1)$ gives $b + 1 \equiv 0$, so $b \equiv -1$. Both contradict the assumption. Example: $N = 15$, $b = 4$ gives $\gcd(3, 15) = 3$.

</details>

<details>
<summary>3. Why does Grover not break AES-256, and why does Shor break RSA and not AES?</summary>

Grover gives only $\sqrt N$, which turns $2^{256}$ into about $2^{128}$ steps. Shor exploits the global period structure of the algebraic problems behind RSA, DH and elliptic curves (factoring, discrete logarithms). A block cipher has no such structure, and the best known attack on an unstructured search is Grover.

</details>

<details>
<summary>4. (Think) A company's data must stay secret for 15 years, migration takes 5 years, and a quantum computer is expected in 12 years. Is there a problem, and which attack scenario is it?</summary>

Mosca's inequality: $x + y = 20 > z = 12$, so yes. The scenario is harvest now, decrypt later: traffic recorded today with a quantum-vulnerable key exchange can be decrypted once the quantum computer exists, long before the data expires.

</details>

<details>
<summary>5. In the toy lattice scheme, how are 0 and 1 encrypted, and why does Gaussian elimination break it? What does LWE change?</summary>

Pick a random subset of rows of the public system $(A \mid \vec y)$ and add them. Output the sum (bit 0) or the sum with the right-hand side changed (bit 1). Bob checks whether his $\vec x$ solves it. Gaussian elimination solves the public system for $\vec x$. In LWE the public right-hand side is $\vec y = A\vec x + \vec e$ with small secret noise, which makes solving hard; a 1 is encoded by adding about $p/2$, and Bob decides by whether $|\vec a \cdot \vec x - c|$ is below $p/10$.

</details>

<details>
<summary>6. Why is a post-quantum algorithm deployed in hybrid mode, and what is the trade-off of Module-LWE against plain LWE?</summary>

Hybrid: classical and post-quantum key exchange are combined, so the result is secure if at most one fails. This matters because new schemes may be broken (Rainbow, SIKE were broken classically). Module-LWE has much smaller keys and faster operations, but the ring structure may be exploitable; plain LWE (FrodoKEM) avoids this at about 10 times larger keys.

</details>

No worksheet covers this topic.

## Sources

- Slides: `13_post_quant_2026` (the annotated PDF adds no handwritten content).
- Lecture 12 (2026): 00:00:26 to 00:25:21 (qubits, measurement, decoherence), 00:25:51 to 00:34:09 (entanglement), 00:34:09 to 00:38:38 (limits, BQP), 00:38:38 to 00:46:34 (Grover, Simon), 00:46:34 to 01:04:44 (Shor), 01:04:44 to 01:13:57 (hardware, harvest now decrypt later, timelines), 01:13:57 to 01:19:07 (hybrid mode, NIST, families), 01:19:07 to 01:36:33 (lattices, LWE), 01:36:33 to 01:41:05 (Module-LWE, ML-KEM, FrodoKEM), 01:41:16 to 01:43:49 (exam remarks).
- Exam status: Lecture 11 00:05:59 to 00:06:42, 2025 lecture 13 at 01:34:15, `transcripts/EXAM_NOTES.md`.
