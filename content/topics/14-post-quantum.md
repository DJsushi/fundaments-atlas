---
title: Post-quantum cryptography
description: "What quantum computers break (Shor, Grover), what they do not, and the replacements: lattices, LWE, ML-KEM, ML-DSA, hash-based signatures."
---

# Post-quantum cryptography

**TL;DR**

- A quantum computer breaks **public-key** crypto based on factoring and discrete logarithms (RSA, (EC)DH, DSA, ECDSA, EdDSA, Schnorr) through **Shor's algorithm**. **Symmetric** crypto only loses a square root of its key search (**Grover**), so doubling the key size (AES-256) is the answer.
- The quantum part of Shor is **period finding**. Everything else is classical number theory: a non-trivial square root of 1 mod $N$ gives a factor through a gcd.
- **Harvest now, decrypt later** is the reason to migrate before large quantum computers exist. Deployment is under way, usually as a **hybrid** of a classical and a post-quantum algorithm.
- NIST standards (2024): **ML-KEM** (key encapsulation) and **ML-DSA** (signatures), both lattice-based, and **SLH-DSA** (hash-based signatures).
- Lattice schemes rest on **learning with errors (LWE)**: linear equations with small secret noise. A toy scheme without noise is broken by Gaussian elimination, and the noise repairs it.

::: exam

- **Whether post-quantum is examined is unclear from the sources.** What the teacher said:
  - Lecture 11 (2026): the old COVID-era post-quantum video was "interesting stuff for self-study and not really putting this into exam", but "for this year I will make an exchange": the next lecture presents "a pretty bit updated lecture on post-quantum cryptography so that we get at least basics". Zero-knowledge proofs go to self-study, "I don't want to be examining that topic". *(Lecture 11, 00:05:59 to 00:06:42)*
  - 2025 recording: "There will be no examination, of course, of post-quantum crypto in the exam", with past recordings posted for the worried. That was the 2025 course, before the 2026 exchange. *(2025 lecture 13, 01:34:15)*
  - Lecture 12 (2026), the full post-quantum lecture: only zero-knowledge is explicitly excluded ("will not be examined in the exam"). Post-quantum is neither included nor excluded. *(Lecture 12, 01:41:16)*
  - General remarks at the end of that lecture: "if you had a crystal ball telling you everything that we actually covered during the lecture you should be pretty safe for the exam", and the exam problems will be simpler than the worksheets. *(Lecture 12, 01:42:22 and 01:42:54)* The teacher also said the exam manual, last year a detailed list of what to know from the slides, will be updated only to match the current slides (01:41:23, [exam guide](/exam-guide)).
- There is no worksheet or homework on this topic. No remark says what to memorize from it.
- Safe approach until the exam manual says otherwise: understand the **ideas** (why Shor hits public key but only Grover hits symmetric, harvest now decrypt later, the toy lattice scheme and how LWE repairs it). All sections below are tagged `idea` for that reason. Do not memorize hardware numbers, standard numbers or dates.

:::

## Quantum bits in five minutes
<span class="exam-tag idea">Know the idea</span>

The slides subtitle themselves "with many innocent pedagogical lies", and so does this section.

A classical bit is 0 or 1. A **qubit** is a pair of complex numbers $(\alpha, \beta)$ with $|\alpha|^2 + |\beta|^2 = 1$, written $\alpha|0\rangle + \beta|1\rangle$. The pairs $(1,0)$ and $(0,1)$ are the classical bits 0 and 1; anything else is a **superposition**. The slides call the reading "behaves as 0 with probability $|\alpha|^2$ and as 1 with probability $|\beta|^2$" pedagogically wrong, but it is the right picture for what a **measurement** returns.

**Registers.** A register of $n$ qubits is one physical system, so it is described by a superposition of all $2^n$ classical bit strings: $2^n$ complex numbers $\alpha_1, \dots, \alpha_{2^n}$ with $\sum |\alpha_i|^2 = 1$, not $2n$. For $n = 3$ that is 8 numbers.

**Measurement.** You cannot read $\alpha$ and $\beta$. A measurement returns one classical bit, and the wave function **collapses** into that bit. Passing $\tfrac{1}{\sqrt2}|0\rangle + \tfrac{1}{\sqrt2}|1\rangle$ through the gadget `if q then print("One!")` prints "One!" with probability $\tfrac12$, and a second pass prints it again with probability 1.

**Entanglement.** Two qubits in the Bell state $\tfrac{1}{\sqrt2}|00\rangle + \tfrac{1}{\sqrt2}|11\rangle$ cannot be described as two separate qubits $(a|0\rangle + b|1\rangle)$ and $(c|0\rangle + d|1\rangle)$: the product $ac|00\rangle + ad|01\rangle + bc|10\rangle + bd|11\rangle$ would need $ad = bc = 0$ and $ac = bd = \tfrac{1}{\sqrt2}$, which is impossible.

::: lecture Lecture 12, 00:14:35

A qubit is "some sort of mixture" of the classical bits, and the measurement is a random experiment that returns only 0 or 1. Decoherence (00:21:51): any interaction with the outside world collapses the mixture, which is why practical quantum computers are hard. Algorithms have the shape "classical computation plus a well-insulated quantum black box", and after a measurement the qubits can be reused, but the computation has to be restarted (00:24:26). Entanglement (00:31:29 to 00:33:25): if Alice and Bob each hold one particle of a Bell pair, Bob sees the result correlated with Alice's, but she cannot steer her outcome, so no information is sent. A quantum key exchange based on this is a thought experiment, since keeping the particles uncollapsed is hard.

:::

## What quantum computers can and cannot do
<span class="exam-tag idea">Know the idea</span>

- A quantum computer does **not** run exponentially many classical computations at once: a measurement reveals only one outcome. It is not always exponentially faster than a classical computer.
- It is not known whether quantum computers solve NP-complete problems in polynomial time; it is generally assumed they cannot.
- For some well-defined problems the speed-up is exponential. **BQP** (bounded-error quantum polynomial time) contains P, and it is suspected that it contains problems outside NP. Many problems essential for public-key cryptography lie in BQP, and this is the motivation for post-quantum cryptography.

::: lecture Lecture 12, 00:35:09

"This is not how quantum computing works": superposition does not give general exponential parallelism. The intended application area of quantum computers is the simulation of physical and chemical processes (materials, drug design), not the algorithms of a typical computer-science course (00:35:52). The teacher drew BQP as containing P and "incomparable" to NP (00:37:51). This page keeps the slide's weaker statement above.

:::

## Grover: the effect on symmetric crypto
<span class="exam-tag idea">Know the idea</span>

**Task.** Given $f : \{0, \dots, N-1\} \to \{0,1\}$ with exactly one $x$ such that $f(x) = 1$, find $x$. Classically the best is brute force, $O(N)$ calls to $f$. If $f$ can be evaluated on a quantum computer, **Grover's algorithm** finds $x$ with high probability with $O(\sqrt N)$ evaluations.

For a $k$-bit key this means $2^{k/2}$ quantum steps: a $2^{128}$ key search becomes about $2^{64}$ steps. The answer is to **double the key size** (AES-256 instead of AES-128).

The slides add that this is conservative, because Grover consists of complex arithmetic and parallelizes badly. **Simon's algorithm** breaks CBC-MAC and GCM, but only if the attacker can query the keyed function *in superposition*, an unrealistic model. Conclusion of the slides: symmetric cryptography is considered robust against the known quantum methods.

::: lecture Lecture 12, 00:40:05

No classical heuristic helps in an unstructured search: for any heuristic, the adversary can place the single true input last. So the classical best is linear in the size of the domain. With the idea of Grover: start with a superposition of all $\log N$-bit inputs, and then increase the weight of the input where $f = 1$ and decrease the weights of all others, which takes about $\sqrt N$ steps. Nobody tells you to stop using AES-128 (00:44:15), and the teacher says, with a hedge ("I think ... NSA requires AES-192"), that the NSA requires AES-192 for top secret.

:::

## Shor: factoring in quantum polynomial time
<span class="exam-tag idea">Know the idea</span>

Shor's algorithm has a classical reduction and one quantum subroutine. The classical part is plain number theory, and the teacher proved it in the lecture.

**Theorem 1.** Let $b$ be a *non-trivial square root of 1* modulo $N$: $b^2 \equiv 1 \pmod N$ and $b \not\equiv \pm 1$. Then $\gcd(b-1, N)$ is a non-trivial factor of $N$.

Example: modulo 15, $b = 4$ has $4^2 = 16 \equiv 1$. $\gcd(3, 15) = 3$ and $\gcd(5, 15) = 5$ (using $b+1$ works the same way).

*Proof idea.* Let $x = \gcd(b-1, N)$; it divides $N$, so only $x = N$ and $x = 1$ must be ruled out. If $x = N$, then $N \mid b - 1$, so $b \equiv 1$: contradiction. If $x = 1$, Bezout gives $k(b-1) + lN = 1$. Multiply by $b + 1$: $k(b^2 - 1) + l(b+1)N = b + 1$. Modulo $N$ the left side is $0$, so $b \equiv -1$: contradiction.

**Periods.** A sequence $x_1, x_2, \dots$ is *periodic* with period $r$ (the smallest such $r$) if $x_{n+r} = x_n$ for all $n$.

**Theorem 2.** For $a \in \mathbb Z_N^\times$ the sequence $x_i = a^i \bmod N$ is periodic, with period $r$. If $r$ is even and $a^{r/2} \not\equiv -1$, then $a^{r/2}$ is a non-trivial square root of 1, and $\gcd(a^{r/2} - 1, N)$ is a non-trivial factor of $N$.

Why: $(a^{r/2})^2 = a^r \equiv 1$. It is not $1$, since otherwise $r/2$ would be a shorter period. The excluded case $-1$ is the only way it can be a trivial root.

**Algorithm 1 (Shor).** Repeat: pick a random $1 < a < N$; if $\gcd(a, N) \ne 1$, return it; otherwise compute the period $r$ of $(a^i \bmod N)_i$ with the **quantum subroutine**; stop when $r$ is even and $a^{r/2} \not\equiv -1$. Return $\gcd(a^{r/2} - 1, N)$. For odd $N$ that is not a prime power (true for RSA moduli) a random $a$ passes the test with probability at least $\tfrac12$ according to the slides, so the expected number of iterations is at most 2.

::: lecture Lecture 12, 00:58:20

The teacher said the success probability of a random $a$ is "at least one quarter" ("I think"), the slide says $\ge \tfrac12$. Either way it is a constant, which is all the argument needs.

**Why period finding suits a quantum computer** (00:59:02 and 01:00:19): being a divisor of $N$ is a *local* property of each candidate. Learning that 5 is not a factor says nothing about 7 or 11, so one can only search, and Grover gives just a square-root speed-up (a 3000-bit $N$ becomes 1500-bit work, still infeasible). The period is a *global* property of the whole sequence: $a$, $a^2$ or $a^3$ alone does not reveal it, but the information is spread over all elements. A quantum computation can distill it into a single value that a measurement then returns. The keyword for the mechanism is the **quantum Fourier transform** (01:02:31), which the slides and the teacher do not explain.

:::

**Reach.** Shor adapts to discrete logarithms in any abelian group whose operations a quantum computer can implement, in particular $\mathbb Z_p^\times$ and elliptic-curve groups. A large enough quantum computer therefore breaks RSA, (EC)DH, DSA, ECDSA, EdDSA, Schnorr signatures and "essentially all public-key cryptography deployed until recently". See [RSA](/topics/09-rsa), [discrete logarithm](/topics/10-discrete-log), [elliptic curves](/topics/11-elliptic-curves) and [digital signatures](/topics/12-digital-signatures) for what exactly falls.

## How real is the threat? Why migrate now
<span class="exam-tag idea">Know the idea</span>

**Hardware (slide table, as of late 2026).** Machines have about 50 to 1 200 qubits (Sycamore 2019: 53; Condor 2023: 1 121; Willow 2024: 105; Helios 2025: 98). No claim of quantum advantage is universally accepted, and none is cryptographically relevant yet. The bottleneck is **decoherence** and the errors of every operation. **Quantum error correction** encodes one reliable logical qubit in many noisy physical ones. Upper resource estimates for Shor: RSA-2048 with fewer than 1 million noisy physical qubits in under a week (Gidney, 2025); 256-bit ECC with fewer than 500 000 physical qubits in minutes (Google Quantum AI, 2026). The largest "break" on real quantum hardware is a toy 15-bit elliptic-curve key (April 2026), which brute force does classically in no time.

::: lecture Lecture 12, 01:06:12

Error-correcting codes go back to Shannon, and one logical qubit may need thousands of hardware qubits; so for factoring "you might need up to million actual hardware qubits", and "we are still pretty far from that" (01:07:25). No accepted proof of quantum supremacy exists, so current hardware is "not cryptography very relevant" (01:08:01). The 15-bit elliptic-curve break could easily be done classically by brute force, but one should "still be vigilant" (01:08:26 to 01:08:59).

:::

**Why still act now.**

- **Harvest now, decrypt later**: traffic recorded today can be decrypted once a large quantum computer exists. A key exchange done with quantum-vulnerable public-key crypto exposes everything it protected.
- **Mosca's inequality**: if data must stay secret for $x$ years, migration takes $y$ years and a quantum computer arrives in $z$ years, then $x + y > z$ means trouble.
- Standardization and migration take a decade or more.

**Timelines (slides).** NIST IR 8547: quantum-vulnerable public-key algorithms deprecated after 2030 and disallowed after 2035. NSA CNSA 2.0: post-quantum crypto required for new acquisitions of national security systems from 2027. A December 2026 NSA advisory, citing discoveries by AI labs, urged accelerating the migration and flagged all elliptic curves except P-384 and P-521 as non-approved.

::: lecture Lecture 12, 01:09:06

Harvest now, decrypt later is a point the NSA mentions in multiple recommendations, and sensitive data may need to stay secret far longer than "days or months or a year". The teacher also says quantum computing might arrive sooner than expected, especially with science accelerated by AI (01:08:59) and that the standardization process "might take at least a decade" (01:10:41). The deployment status of services (01:12:34 to 01:13:38) is a personal check of bank and university sites, not course content.

:::

**Hybrid deployment.** Post-quantum algorithms are new, so they run next to a classical one: the connection is secure if at most one of the two fails. Examples from the slides: TLS 1.3 key exchange X25519MLKEM768 (default in Chrome, Firefox, Cloudflare), OpenSSH `mlkem768x25519-sha256` (default since version 10), Signal (PQXDH), iMessage (PQ3).

## NIST standardization and the families
<span class="exam-tag idea">Know the idea</span>

NIST opened a call in 2016 (69 complete submissions) and selected candidates in 2022. Two candidates were broken **classically** along the way: **Rainbow** (multivariate signatures, key recovery in a weekend on a laptop) and **SIKE** (isogeny-based KEM, key recovery in hours). Lesson: new designs are tricky even against classical attacks.

::: lecture Lecture 12, 01:15:06

The teacher uses Rainbow and SIKE to show "how tricky it is to devise a new type of cryptography", and gives this as a reason for the push to standardize schemes from more than one family (01:16:04).

:::

First standards (August 2024):

| Standard | Origin | Kind | Based on |
|---|---|---|---|
| FIPS 203 **ML-KEM** | CRYSTALS-Kyber | key encapsulation | lattices (Module-LWE) |
| FIPS 204 **ML-DSA** | CRYSTALS-Dilithium | signatures | lattices (Module-LWE) |
| FIPS 205 **SLH-DSA** | SPHINCS+ | signatures | hash functions |

In preparation: FIPS 206 FN-DSA (from Falcon, lattice signatures) and HQC (code-based KEM, selected in 2025 as a backup to ML-KEM based on different mathematics).

| Family | Hard problem | Representatives |
|---|---|---|
| Lattice | short or close vectors in lattices; LWE | ML-KEM, ML-DSA, FN-DSA, FrodoKEM |
| Code-based | decoding random linear error-correcting codes (McEliece, 1978) | HQC, Classic McEliece |
| Hash-based | inverting hash functions (signatures only) | SLH-DSA (stateless); XMSS, LMS (stateful) |
| Isogeny-based | finding isogenies between supersingular elliptic curves | no standard; SIKE broken |
| Multivariate | solving systems of multivariate quadratic equations | no standard; Rainbow broken |

::: lecture Lecture 12, 01:16:46

Hash-based and code-based cryptography go back to the late 1970s. Hash-based signatures rest on one-wayness of hash functions. Isogenies (01:17:31) are structure-preserving maps between curves over a finite field, and the space of them is complex and hard to navigate. For the isogeny and multivariate families there is no standardized key exchange, only some signatures on the way (01:18:41).

:::

## Lattice crypto: a toy scheme and LWE
<span class="exam-tag idea">Know the idea</span>

This is the one construction the teacher worked through in detail ("I would be happy if you remember this original toy scheme and the fact that there is this learning with error conjecture", 01:36:18). The explanation follows Boaz Barak's lecture notes.

**Toy scheme.** Imagine a world where linear equations cannot be solved efficiently, so $\vec x \mapsto A\vec x$ is one-way.

- Secret key: $\vec x \in (\mathbb Z_p)^n$. Public key: $(A, \vec y)$ with $A$ an $m \times n$ matrix over $\mathbb Z_p$ and $\vec y = A\vec x$.
- Encrypt a bit $m$: sample a random subset of the rows of $(A \mid \vec y)$ and add them into one row $(\vec a, b)$. A sum of valid equations is a valid equation, so $\vec a \cdot \vec x = b$. For $m = 0$ output $(\vec a, b)$; for $m = 1$ output $(\vec a, b + z)$ for a random non-zero $z$.
- Decrypt $(\vec a, c)$: output $0$ if $\vec a \cdot \vec x = c$, else $1$.

::: lecture Lecture 12, 01:23:20

Worked example over $\mathbb Z_{11}$ with secret $\vec x = (1, 2, 3)$: summing two rows of the public system gives $6x + 2y + 5z = 14 \equiv 3$, and $6 + 4 + 15 = 25 \equiv 3$ confirms that $(1,2,3)$ solves it (01:24:40 to 01:25:20). Encrypting 0 sends this equation, encrypting 1 sends the same left side with the right side changed to 6 (01:25:51). Anyone can encrypt, since only the public system is used. Only Bob, who has $\vec x$, can tell whether the equation holds.

:::

**Why it fails.** We live in a world with **Gaussian elimination**, which works over $\mathbb Z_p$ too. Given the public system anyone solves for $\vec x$.

**Learning with errors (LWE) conjecture.** Let $A$ be a uniformly random $m \times n$ matrix over $\mathbb Z_p$, $\vec x$ a random vector in $(\mathbb Z_p)^n$ and $\vec e \in \mathbb Z_p^m$ a noise vector with small entries. Given only $A$ and $\vec y = A\vec x + \vec e$, computing $\vec x$ is believed to be hard, even for quantum computers. Gaussian elimination is very sensitive to perturbations: a small change of the right-hand side changes the solution a lot, and rounding to a nearby integer solution does not work.

Why "lattice": the vectors $A\vec x \bmod p$ (with shifts by multiples of $p$) form a lattice, a discrete grid of points closed under addition.

**Repaired scheme.**

- Public key $(A, \vec y)$ with $\vec y = A\vec x + \vec e$; the noise $\vec e$ stays secret.
- Encryption is as before, but to encode a 1 add $z = \lfloor p/2 \rfloor$ to the right-hand side, so that it dwarfs the noise.
- Decryption (deterministic): Bob does not know which rows were summed, so he cannot subtract the noise exactly. He checks whether $|\vec a \cdot \vec x - c| < \tfrac{p}{10}$ (mod $p$, representatives in $(-\tfrac p2, \tfrac p2]$): if yes output 0, else 1.

Decryption is correct as long as the accumulated noise stays below $\tfrac p{10}$. In real schemes a failure has negligible probability.

::: lecture Lecture 12, 01:31:59

The public key is the system without $\vec e$; the secret key is $\vec x$ together with $\vec e$, but $\vec e$ is not used in decryption (01:32:25). The perturbation for a 1 is deliberately large, half the range of the numbers, so it hides the small noise that protects the secret (01:33:15). The teacher admits that Bob could decrypt the wrong bit for purely statistical reasons, but with negligible probability (01:35:31).

:::

## ML-KEM, ML-DSA and the price of structure
<span class="exam-tag idea">Know the idea</span>

ML-KEM and ML-DSA are not based on plain LWE but on **Module-LWE**: the entries of $A$ are polynomials from the ring $\mathbb Z_q[X]/(X^{256}+1)$. The matrix then has a lot of extra algebraic structure.

- **Gain:** much smaller keys and faster computation (the ML-KEM-768 public key has 1 184 bytes).
- **Price:** an attacker may exploit the structure.

The slides report that in November 2026 Anthropic published an AI-assisted quantum attack on exactly this structure. It is **galactic**: asymptotically fast (sub-exponential), but for ML-KEM parameters it needs far more than $2^{1000}$ operations. ML-KEM remains practically secure, confidence in structured lattices has decreased, and plain LWE is not affected.

**FrodoKEM** is the unstructured alternative ("Frodo: Take off the ring!"): plain LWE with a random matrix, at the price of about 10 times larger keys and ciphertexts (about 10 to 21 kB). NIST did not select it, but ISO standardized it (ISO/IEC 18033-2 amendment, 2026) and the German BSI and the French ANSSI recommend it as a conservative choice.

::: lecture Lecture 12, 01:38:15

The teacher still recommends adopting ML-KEM, "because it's simply the only widely acceptable and standardized post-quantum primitive" (01:39:24). On FrodoKEM: the keys are very large for cryptography and everything is slower, but cryptography is about trade-offs (01:40:44; transcribed as "traders"). The teacher called the attack "quasi-polynomial" in passing, and the exponent of the constant is unclear in the transcript, so this page uses the slide's figure.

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
