---
title: Glossary
description: Terms and notation used in the course.
---

# Glossary

Each entry gives a short definition and links to the topic page where the term is defined. Entries are sorted alphabetically; $\varphi$ is listed under P.

## 2

- **2nd preimage resistance**: given $m$, finding $m' \ne m$ with $h(m') = h(m)$ is hard. Defined in [page 5](/topics/05-hash-functions).

## A

- **Advantage**: the winning probability minus $\tfrac12$ in a guessing game. A scheme is $\varepsilon$-secure if every efficient adversary has advantage at most $\varepsilon$. Defined in [page 2](/topics/02-semantic-security).
- **AE (authenticated encryption)**: CPA security plus ciphertext integrity. An AE cipher may reject a ciphertext by returning $\bot$. Defined in [page 7](/topics/07-authenticated-encryption).
- **AEAD**: authenticated encryption with associated data. The message is encrypted and authenticated, the associated data is only authenticated. Defined in [page 7](/topics/07-authenticated-encryption).
- **AES**: a 128-bit block cipher with 128, 192 or 256-bit keys and 10, 12 or 14 rounds. Defined in [page 3](/topics/03-block-ciphers).
- **Attack game**: a game in which the challenger hides a bit $b$ and the adversary must guess it; winning with probability $\tfrac12$ means no advantage. Defined in [page 1](/topics/01-perfect-secrecy).

## B

- **Birthday attack**: finds a hash collision with about $2^{\ell/2}$ evaluations instead of $2^{\ell}$. Defined in [page 5](/topics/05-hash-functions).
- **Block cipher**: a keyed family $E(k,\cdot)$ of bijections on a block space $\mathcal X$, viewed as a pseudorandom permutation. Defined in [page 3](/topics/03-block-ciphers).
- **Bleichenbacher's attack**: a chosen-ciphertext padding-oracle attack on PKCS#1 v1.5, which works when the server reports parse errors. Defined in [page 9](/topics/09-rsa).

## C

- **Capacity**: the part $c$ of a sponge state that is never output directly. Defined in [page 5](/topics/05-hash-functions).
- **Carter-Wegman MAC**: masks the one-time tag with a block cipher output on a fresh random $r$, giving a many-time MAC. Defined in [page 6](/topics/06-macs).
- **CBC (cipher block chaining)**: each plaintext block is combined with the previous ciphertext block, starting from the IV $y_0$. Defined in [page 4](/topics/04-modes-of-operation).
- **CBC-MAC (vanilla)**: runs CBC with $IV = 0$ and outputs the last block. It is secure only against prefix-free adversaries. Defined in [page 6](/topics/06-macs).
- **CCA security**: security against adversaries that may also ask for decryptions of ciphertexts of their choice. Defined in [page 7](/topics/07-authenticated-encryption).
- **CCM**: CBC-MAC followed by nonce-based CTR encryption, using MAC-then-encrypt. Defined in [page 7](/topics/07-authenticated-encryption).
- **Chinese remainder theorem (CRT)**: for pairwise coprime moduli, the congruences have a unique solution modulo their product. Defined in [page 9](/topics/09-rsa).
- **Cipher**: a pair $(E, D)$ with $D(k, E(k,m)) = m$. Correctness is the only requirement in the definition. Defined in [page 1](/topics/01-perfect-secrecy).
- **Ciphertext integrity (CI)**: a new ciphertext crafted by the adversary must be rejected. Defined in [page 7](/topics/07-authenticated-encryption).
- **CMAC**: a CBC-MAC variant that masks the last block with a subkey derived from the key, so it needs one key only. Defined in [page 6](/topics/06-macs).
- **Cofactor**: the part $n_2$ of a group order that a careless generator does not cover. Defined in [page 10](/topics/10-discrete-log).
- **Collision resistance**: finding $m \ne m'$ with $h(m) = h(m')$ is hard. This is the strictest hash property. Defined in [page 5](/topics/05-hash-functions).
- **Completeness**: honest runs of an interactive proof are always accepted. Defined in [page 13](/topics/13-zero-knowledge).
- **Compression function**: the function $f$ that an MD hash applies to each state and message block. Defined in [page 5](/topics/05-hash-functions).
- **CPA security**: security when the adversary may request encryptions of chosen messages under one key. Defined in [page 4](/topics/04-modes-of-operation).
- **CTR (counter mode)**: uses the block cipher forward only, as a PRG that produces a keystream from a counter. Defined in [page 4](/topics/04-modes-of-operation).
- **Cyclic group**: a group that some single element generates. Defined in [page 10](/topics/10-discrete-log).

## D

- **Davies–Meyer**: a compression function $f(s,b) = E(b,s) \oplus s$ built from a block cipher. Defined in [page 5](/topics/05-hash-functions).
- **DES**: a block cipher with a 56-bit key and 64-bit block, broken by its short key. Defined in [page 3](/topics/03-block-ciphers).
- **Diffie–Hellman (DH)**: gives two parties a shared key $b^{\alpha\beta}$ from $b^\alpha$ and $b^\beta$. It is secure only against passive eavesdroppers. Defined in [page 10](/topics/10-discrete-log).
- **Digital signature**: a MAC with a public verification key, which provides non-repudiation. Defined in [page 12](/topics/12-digital-signatures).
- **Discrete logarithm**: for $y = b^k$, the exponent $k$ with respect to the base $b$. Defined in [page 10](/topics/10-discrete-log).
- **DSA (Digital Signature Algorithm)**: the NIST signature algorithm, a Schnorr variant over $\mathbb Z_p^\times$ standardized in DSS. Defined in [page 12](/topics/12-digital-signatures).

## E

- **EAX**: nonce-based CTR followed by CMAC, using encrypt-then-MAC. Defined in [page 7](/topics/07-authenticated-encryption).
- **ECB (electronic codebook)**: encrypts each block independently, so equal plaintext blocks give equal ciphertext blocks. Defined in [page 4](/topics/04-modes-of-operation).
- **ECBC-MAC**: runs a CBC chain under $k_1$ and re-encrypts the last block under $k_2$. It needs injective padding. Defined in [page 6](/topics/06-macs).
- **ECDH**: Diffie–Hellman where scalar multiplication replaces exponentiation. Defined in [page 11](/topics/11-elliptic-curves).
- **ECDLP**: given $G$ and $P = k \cdot G$, find $k$. Defined in [page 11](/topics/11-elliptic-curves).
- **ECDSA**: DSA over an elliptic curve group. Defined in [page 12](/topics/12-digital-signatures).
- **Elliptic curve**: the points of $y^2 = x^3 + ax + b$ plus a point at infinity $\mathcal O$, forming a finite abelian group. Defined in [page 11](/topics/11-elliptic-curves).
- **Encrypt-and-MAC**: sends the ciphertext together with a tag computed on the plaintext. Its security depends on the concrete algorithms. Defined in [page 7](/topics/07-authenticated-encryption).
- **Encrypt-then-MAC (EtM)**: computes the tag over the ciphertext. It is AE secure when the cipher is CPA secure and the MAC is secure. Defined in [page 7](/topics/07-authenticated-encryption).
- **Existential forgery (EF)**: after seeing tags on messages of its choice, the adversary must output a new valid message and tag pair. Defined in [page 6](/topics/06-macs).

## F

- **Fiat–Shamir trick**: replaces the verifier's challenge with a hash of the commitment and the message, making the proof non-interactive. Defined in [page 13](/topics/13-zero-knowledge).
- **Full domain hash (FDH)**: signs $m$ as $\mathrm{Inv}(k_s, h(m))$ with a trapdoor function. Defined in [page 12](/topics/12-digital-signatures).

## G

- **GCM (Galois/Counter mode)**: nonce-based CTR followed by a Carter-Wegman style MAC built on GHASH, using encrypt-then-MAC. Defined in [page 7](/topics/07-authenticated-encryption).
- **Generator**: an element $b$ with $G = \{b^n\}$ in a cyclic group $G$. Defined in [page 10](/topics/10-discrete-log).
- **Group**: a pair $(M, \odot)$ with an associative operation, a neutral element and inverses. Defined in [page 8](/topics/08-groups).
- **Grover's algorithm**: finds the unique $x$ with $f(x) = 1$ in $O(\sqrt N)$ evaluations. Defined in [page 14](/topics/14-post-quantum).

## H

- **Hash function**: a map $h : \{0,1\}^{\le L} \to \{0,1\}^{\ell}$ that compresses long strings to short ones. Defined in [page 5](/topics/05-hash-functions).
- **Hasse–Weil bound**: the group order $|E|$ lies within $2\sqrt p$ of $p+1$. Defined in [page 11](/topics/11-elliptic-curves).
- **HMAC**: the MAC $h(k_o \| h(k_i \| m))$, which nests two keys around the hash. Defined in [page 6](/topics/06-macs).
- **Hybrid argument**: replaces the real challenge ciphertexts one at a time, losing $\varepsilon$ per query. Defined in [page 9](/topics/09-rsa).
- **Hybrid encryption**: sends a random seed through a trapdoor function, derives a symmetric key from it by hashing, and encrypts the data with an AE cipher. Defined in [page 9](/topics/09-rsa).

## I

- **IV (initialization vector)**: the value $y_0$ that starts CBC. It must be unpredictable. Defined in [page 4](/topics/04-modes-of-operation).
- **Interactive proof system**: a prover convinces a verifier, judged by completeness and soundness. Defined in [page 13](/topics/13-zero-knowledge).

## L

- **Length extension**: from $h(m)$ and $\mathrm{len}(m)$, anyone can compute $h(\mathrm{pad}(m) \| m')$ without knowing $m$. Defined in [page 5](/topics/05-hash-functions).
- **LWE (learning with errors)**: given $A$ and $\vec y = A\vec x + \vec e$ with small noise $\vec e$, computing $\vec x$ is believed hard. Defined in [page 14](/topics/14-post-quantum).

## M

- **MAC (message authentication code)**: a pair $(S, V)$ that detects tampering for parties who share a key. It gives integrity, not secrecy. Defined in [page 6](/topics/06-macs).
- **MAC-then-encrypt (MtE)**: computes the tag on the plaintext, then encrypts both. It is not generally AE secure. Defined in [page 7](/topics/07-authenticated-encryption).
- **Man in the middle**: an active attacker who breaks unauthenticated Diffie–Hellman. Defined in [page 10](/topics/10-discrete-log).
- **MD-compliant padding**: a padding whose outputs are multiples of the block length and that makes the MD hash collision-resistant when $f$ is. Defined in [page 5](/topics/05-hash-functions).
- **Merkle–Damgård (MD)**: chains a compression function over padded message blocks. Defined in [page 5](/topics/05-hash-functions).
- **Merkle tree**: a tree of hashes whose root gives short membership proofs. Defined in [page 5](/topics/05-hash-functions).
- **ML-KEM and ML-DSA**: NIST's lattice-based key encapsulation and signature standards. Defined in [page 14](/topics/14-post-quantum).
- **Mode of operation**: a method that turns a block cipher into a cipher for long messages. Defined in [page 4](/topics/04-modes-of-operation).

## N

- **Negligible**: a function that is smaller than every inverse polynomial. A scheme is secure if its advantage is negligible. Defined in [page 2](/topics/02-semantic-security).
- **Nonce**: a value used at most once under one key. It may be random or predictable. Defined in [page 4](/topics/04-modes-of-operation).
- **Non-repudiation**: any third party can verify a signature at any time, so the signer cannot deny it. Defined in [page 12](/topics/12-digital-signatures).

## O

- **OAEP (Optimal Asymmetric Encryption Padding)**: randomizes the message with two hashes and a random $r$ before RSA encryption. Defined in [page 9](/topics/09-rsa).
- **One-time MAC**: a MAC that is secure for one query only. Defined in [page 6](/topics/06-macs).
- **One-time pad (OTP)**: $E(k,m) = m \oplus k$ with a uniform key of the same length as $m$. It is perfectly secure. Defined in [page 1](/topics/01-perfect-secrecy).
- **One-way (1st preimage resistance)**: given $h(m)$, finding any $m'$ with $h(m') = h(m)$ is hard. Defined in [page 5](/topics/05-hash-functions).
- **Order of a group**: the number $|G|$ of its elements. Defined in [page 8](/topics/08-groups).
- **Order of an element**: $\mathrm{ord}(x)$, the smallest $n \ge 1$ with $x^n = 1$. Defined in [page 8](/topics/08-groups).

## P

- **Padding oracle**: a server that reveals whether a ciphertext's padding is valid. Bleichenbacher's attack on PKCS#1 v1.5 uses one. Defined in [page 9](/topics/09-rsa).
- **Perfect security (Shannon)**: for a uniform key, every message encrypts to a given ciphertext with the same probability. Defined in [page 1](/topics/01-perfect-secrecy).
- **$\varphi$ (Euler's totient)**: the size $\varphi(n)$ of $\mathbb Z_n^\times$, and $\varphi(N) = (p-1)(q-1)$ for $N = pq$ with distinct primes $p, q$. Defined in [page 8](/topics/08-groups) and [page 9](/topics/09-rsa).
- **PKCS#1 v1.5**: an RSA padding with a random salt that is exposed to Bleichenbacher's attack. Defined in [page 9](/topics/09-rsa).
- **Prefix-free**: an adversary is prefix-free if no message it queries, including its final forgery, is a proper prefix of another. Defined in [page 6](/topics/06-macs).
- **PRF (pseudorandom function)**: a keyed function $E : \mathcal K \times \mathcal X \to \mathcal Y$ that is indistinguishable from a random function. Defined in [page 3](/topics/03-block-ciphers).
- **PRG (pseudorandom generator)**: a deterministic map $G : S \to R$ that stretches a short seed into a keystream indistinguishable from random. Defined in [page 2](/topics/02-semantic-security).
- **PRP (pseudorandom permutation)**: a block cipher that no efficient adversary can tell from a random permutation. Defined in [page 3](/topics/03-block-ciphers).
- **Public-key cipher**: a triple $(\mathrm{Gen}, E, D)$ in which encryption uses the public key $k_p$. Defined in [page 9](/topics/09-rsa).

## R

- **Random oracle**: a black box that returns a fixed value for a repeated query and a fresh uniform value for a new one. Defined in [page 5](/topics/05-hash-functions).
- **Reduction**: a proof that turns an adversary against one scheme into an adversary against another problem, using the first as a black box. Defined in [page 2](/topics/02-semantic-security).
- **RSA**: a public-key cipher built on the trapdoor $m \mapsto m^e \bmod N$, with $ed \equiv 1 \pmod{\varphi(N)}$. Defined in [page 9](/topics/09-rsa).

## S

- **Schnorr signature**: a signature $(b^r, z)$ with $z = k\,h(m \| b^r) + r$, based on discrete logarithms. Defined in [page 12](/topics/12-digital-signatures).
- **Semantic security**: the attack game restricted to efficient adversaries, with advantage at most a negligible $\varepsilon$. Defined in [page 2](/topics/02-semantic-security).
- **Shannon's theorem**: a perfectly secure cipher needs $|\mathcal K| \ge |\mathcal M|$. Defined in [page 1](/topics/01-perfect-secrecy).
- **Shor's algorithm**: factors $N$ and solves discrete logarithms on a quantum computer through period finding. Defined in [page 14](/topics/14-post-quantum).
- **Sigma protocol ($\Sigma$-protocol)**: a three-move protocol of commitment, challenge and response. Defined in [page 13](/topics/13-zero-knowledge).
- **Simulator**: an algorithm that produces transcripts without the secret, which shows zero knowledge. Defined in [page 13](/topics/13-zero-knowledge).
- **Small-subgroup attack**: when the group order has small factors, recovers the secret exponent modulo each factor and combines the pieces with the CRT. Defined in [page 10](/topics/10-discrete-log).
- **Soundness**: a cheating prover is rejected with high probability. Defined in [page 13](/topics/13-zero-knowledge).
- **Sponge**: a construction with state $r + c$ that absorbs input and squeezes output; SHA-3 (Keccak) uses it. Defined in [page 5](/topics/05-hash-functions).
- **Stream cipher**: XORs the message with the first $\mathrm{len}(m)$ bits of $G(k)$. Defined in [page 2](/topics/02-semantic-security).

## T

- **Trapdoor function**: a function that is easy to compute with the public key and easy to invert only with the secret key. Defined in [page 9](/topics/09-rsa).

## Z

- **Zero knowledge**: the transcript reveals nothing that the verifier could not compute from the public key alone. Defined in [page 13](/topics/13-zero-knowledge).
