---
title: Exam guide
description: "What the teacher said about the IA174 exam in all lectures and videos, and how to prepare: format, question types, how to write answers, topic by topic."
---

# Exam guide

<ExamFilter />

**TL;DR**

- Written exam. Exam problems will be "simpler" than the worksheets, but a few ask you to think and write something down. *(Lecture 12, 01:42:49)*
- The hardest task is a **security reduction** you have not necessarily seen; the answer fits on one slide. *(Lecture 2, 01:25:41)* See the [reductions cookbook](/exam/reductions).
- One question **replays the homeworks**: how you would solve them and the key aspects. *(Lecture 4, 01:39:47)* See [homeworks](/exam/homeworks).
- Not examined: zero-knowledge proofs, group theory as such. Post-quantum: unclear.
- An "exam manual" from last year is to be re-published, updated to this year's slides. It outranks this page. *(Lecture 12, 01:41:23)*

How to read this page: everything marked with a lecture and a time comes from the lecture recordings, and the time points into the transcript of that recording. "The teacher said" always means a statement in a recording. A sentence that starts with "this site suggests" or "the worksheets suggest" is an inference and not a statement of the teacher. Where a recording is garbled, the text says so.

## 1. The exam at a glance

| Item | What was said | Source |
|---|---|---|
| Form | There is a written exam at the end of the course. | Lecture 1, 00:01:07 |
| Date | The teacher said "january 8th 7th". The recording does not settle whether that means 7 or 8 January. Check the exam term in the university information system. | Lecture 12, 01:43:49 |
| Homework conditions | At least two non-zero points from at least two homeworks. The homeworks are "not really threshold for the exam"; the rule is meant to clear out students who dropped out of the study. | Lecture 1, 00:01:23 |
| Homeworks as preparation | They are "more for you to help you with exam preparation", by forcing students to learn concepts before the exam period. They are spaced evenly through the semester. | Lecture 1, 00:01:47 |
| Worksheets | No exercise sessions. A worksheet with assignments every two or three weeks, solutions two or three weeks later, for self-study. | Lecture 1, 00:15:08 |
| Pass rate | About 51% some years ago, about 65% last year (the 2025 course). The teacher hopes to pass 70% this year. | Lecture 1, 00:10:01 |
| Difficulty | The course is doable on the first try with effort, and "nearly 100%" doable on a second try with perseverance. | Lecture 1, 00:14:08 |
| Retakes | Not everyone passes on the first try; whoever comes once or twice "typically passes". The recording is partly garbled here (it also seems to say that most students had signed up for the first exam term). | Lecture 12, 01:43:03 |
| Exam manual | Last year there was an "exam manual" detailing what the teacher expects students to know from the slides. It will probably get an update to match the current slides, "otherwise I think it will stay the same". The teacher's word for the update, as transcribed, is "ai update". | Lecture 12, 01:41:23 |
| Difficulty of problems | Assignments have an idea behind them; "don't expect anything that much deep". Knowing everything covered in the lectures should make you "pretty safe", but from time to time the teacher asks students to think about something and write it down. Problems will be simpler than the worksheets. | Lecture 12, 01:42:13 to 01:42:59 |
| Format guarantee | The teacher gave no guarantee that the format is exactly the same as before. The recording is unclear in the rest of this sentence. | Lecture 2, 01:25:11 |

Where the exam manual is not available, this page and the "What the exam expects" box at the top of each [topic page](/topics/01-perfect-secrecy) are the best record of the teacher's remarks.

## 2. What the questions look like

The teacher described two question types. A third type is a suggestion of this site.

**A security reduction.** The teacher called it "the most difficult task" of the exam: a reduction like the one shown in lecture 2, possibly one not seen before, with an answer of about that size, "you could fit on a single slide". *(Lecture 2, 01:25:41 to 01:26:16)* To practise, the teacher pointed to the worksheets, which contain many more reductions, "if only in a passive" way, that is, even reading the solutions helps. *(Lecture 2, 01:26:23 to 01:26:40)* The [reductions cookbook](/exam/reductions) collects the recipe and worked cases.

**A replay of the homeworks.** "There will be some sort of replay of these homeworks": the question asks how you would address solving them and about "some key aspects of the solutions". *(Lecture 4, 01:39:47 to 01:40:10)* The teacher recommends doing the homeworks yourself, at least to come up with the idea, and using an LLM at most to get the code for your own idea. Generating the whole solution end to end teaches nothing. *(Lecture 4, 01:39:37 and 01:40:10)*

| Homework | Topic | Where the lectures say so |
|---|---|---|
| HW1 | Padding oracle attack on CBC padding | Lecture 4, 01:03:46 (the recording is garbled here and the course code is unreadable); lecture 9, 00:53:38 and 00:54:03 ("as we did in homework one", "some sort of padding oracle") |
| HW2 | Length extension, exploiting Merkle–Damgård; forging an $h(k \,\Vert \, m)$ tag | Lecture 5, 01:39:33; lecture 6, 00:01:42 and 00:53:29 |
| HW3 | ECDH on a wrongly chosen curve: small-subgroup attack, CRT is useful | Lecture 9, 00:30:25; lecture 10, 01:04:13 and 01:28:15 |

The assignment texts are not on this site, so the [homeworks page](/exam/homeworks) covers only the ideas the lectures give. The teacher did not say what form the replay question takes; the wording "how would you address solving" suggests an answer in words, not code. That reading is an inference.

**Worksheet-style problems (suggestion of this site).** The teacher said the exam problems are simpler than the worksheets, not unrelated to them. The worksheets are therefore the best available sample of what is asked. The [worksheet pages](/exam/worksheets/) hold the assignments with collapsible solutions. The teacher also stated that the worksheet solutions are published so that students "check yourself". *(Lecture 1, 00:15:33)*

## 3. How to write a good answer

### Reductions and proofs

An answer has three parts: how the reduction "box" looks, how it is used, and an analysis of its probabilities. *(Lecture 2, 01:26:09)* In the lecture's own example the box simulates the challenger for the cipher adversary, uses that adversary as a black box, and then decides "random" or "fake" for the PRG game. *(Lecture 2, 01:10:33 and 01:16:04; the description of the box paraphrases the lecture and is not a quote)*


- The reduction argument is "the workhorse" of modern theoretical reasoning about constructions: the security of a construction is reduced to the security of its components by contraposition. *(Lecture 2, 01:10:33)*
- The teacher used the repeating-seed PRG $G(s) = s \,\|\, s$ as a model of the probability analysis: condition on the secret bit, say what the adversary does in each case, and add up. This is the teacher's example, not a stated exam requirement. *(Lecture 2, 00:52:22)*
- The same pattern comes back for every primitive: attack game, advantage, "epsilon-secure", negligible. Understand it once and it carries over. "You will see the definitions of the same pile again and again." *(Lecture 2, 00:22:47)*
- Know what "negligible" means in both readings (never observed in practice, and the formal one). The exponent behaves against intuition, so be careful with values in between. *(Lecture 2, 00:26:50)*
- Proofs are "a vehicle for understanding", not an end in themselves. *(Lecture 1, 01:09:16)* For the group-theory part: "it's not that I really require them to produce some proofs", it is practice in reasoning. *(Lecture 8, 00:05:06)*
- Group computations: do not assume that number-arithmetic rules carry over. For example, $(xy)^k = x^k y^k$ holds only in abelian groups, and the course works with abelian groups. *(Lecture 8, 00:17:30)*

This site suggests: write each reduction as the same four lines. State the game you are given and the game you must win; draw the box and say what it sends to the adversary; say how it turns the adversary's answer into its own; compute the advantage, case by case with the law of total probability. The topic pages work this out in detail.

### Notation

- In a group write $x^{-1}$ (or $-x$ additively), "never fractions". The teacher said of fractions: "Please please don't do that." *(Groups video, 00:35:11 to 00:35:25)*
- Generic groups are written multiplicatively; additive notation is used for elliptic curves. *(Groups video, 00:38:19, from the notes of the recording)* In the elliptic-curve part "+" is overloaded (adding points versus adding field elements), so read the context. *(Lecture 10, 00:43:34)*
- "Hash function" always means the unkeyed kind. Keyed hash functions are what most people call MACs. Using the same convention in answers avoids confusion. *(Lecture 5, 00:03:08; the second sentence is this site's suggestion)*

### Mistakes the teacher warned about

- Confusing probabilistic and nonce-based encryption: they look alike but must not be mixed up. *(Lecture 4, 01:23:26)* Check whether a specification wants a random IV or only one that does not repeat. *(Lecture 4, 01:36:26)* An IV that is public must still be unpredictable. *(Lecture 4, 01:35:11)*
- Taking semantic security for a real chosen-plaintext attack. *(Lecture 4, 01:16:11)*
- Confusing MAC "signing" with digital signatures. *(Lecture 6, 00:43:21)*
- Using textbook RSA as an encryption scheme. It is deterministic and so cannot be CPA secure; a real cipher wraps the trapdoor function with randomization. *(Lecture 8, 01:07:27 and 01:08:08)*
- Combining encryption and MAC in an ad hoc way. *(Lecture 7, 00:57:30)*
- Designing your own cryptography, curve or generator. *(Lecture 1, 00:07:58 for the general rule; lecture 10, 01:27:45 for curves)*

## 4. Topic by topic

The columns follow the exam tags used on the topic pages. Cells contain only what the teacher said, with the place in the recording. An empty cell (a dash) means no remark was found, not that the topic is unimportant. Where a cell says "shown in detail", the teacher spent lecture time on it but did not say it will be examined; it is listed because that is the nearest signal there is.

| Topic | Know well <span class="exam-tag must">Must know</span> | Know the idea <span class="exam-tag idea">Know the idea</span> | Don't memorize <span class="exam-tag skip">Don't memorize</span> |
|---|---|---|---|
| [1. Perfect secrecy](/topics/01-perfect-secrecy) | The attack-game definition of perfect security is "the template" for every later security definition (lecture 1, 01:31:06). Shown in detail: the key-length theorem proved by contradiction (lecture 1, 01:23:49). | Proofs here are "a vehicle for understanding" (lecture 1, 01:09:16). The equivalence of Shannon's definition and the game is a worksheet 1 task (lecture 1, 01:36:29; the recording is garbled around it). | – |
| [2. Semantic security](/topics/02-semantic-security) | How the reduction adversary is built: simulate the challenger, use the black box, decide random or fake (lecture 2, 01:10:33). The meaning of "negligible" (lecture 2, 00:26:50). Two-time pad is insecure (lecture 2, 01:07:55). | No provably secure PRG is known; this is context for why reductions matter (lecture 2, 01:28:32). ChaCha: it is an ARX cipher, built from addition, rotation and XOR (lecture 3, 00:28:48). | ChaCha internals: "not to memorize anything here" (lecture 3, 00:13:08); the quarter round, "should not" be learned by rote (lecture 3, 00:27:34). |
| [3. Block ciphers](/topics/03-block-ciphers) | The PRP attack game: random permutation versus the cipher, adaptive queries (lecture 3, 01:10:05; the teacher says to digest the definition, the line is garbled). "Block cipher" is a misnomer: a building block, formally a PRP (lecture 3, 00:35:00). Shown in detail: why ECB fails the semantic-security game (lecture 3, 00:49:27), and why the one-time pad is a terrible PRP (lecture 3, 01:15:45). | Confusion and diffusion, called "keywords" (lecture 3, 01:28:41). The key schedule: round keys differ per round; "not much important to know how it behaves" (lecture 4, 00:03:11). No need to default to AES (lecture 3, 00:34:20). | ChaCha internals, as above. The formal definition of ECB is "read at home" (lecture 3, 00:46:29). |
| [4. Modes of operation](/topics/04-modes-of-operation) | PKCS#7: even a block-aligned message gets a full padding block (lecture 4, 01:05:56). No deterministic cipher is CPA secure, with the attack (lecture 4, 01:21:16). Public IVs must be unpredictable; the CBC attack was shown in detail (lecture 4, 01:35:11). Misused padding breaks security; HW1 is about it (lecture 4, 01:03:37). | ECB is secure if no block repeats, and this explains why CBC and CTR are secure (lecture 4, 00:46:30). The security bounds mean that keys have a limited lifetime (lecture 4, 01:10:39 and 01:37:40). Read the CTR security proof in worksheet 4: "I really encourage you to do so" (nonce video, 00:17:22). | Exact bound formulas: not stated as required (lecture 4, 01:37:40). |
| [5. Hash functions](/topics/05-hash-functions) | The three properties and how they relate (lecture 5, 00:07:48). Generic attack costs: collision about $2^{L/2}$, so the hash must be long enough (lecture 5, 00:22:25). The birthday theorem statement (lecture 5, 00:24:57). The three requirements for MD-compliant padding (lecture 5, 01:04:47). A collision for the MD hash gives one for the compression function (lecture 5, 01:08:59). Why a plain block cipher is not a collision-resistant compression function (lecture 5, 01:19:09). HW2 (lecture 5, 01:39:33). | Random oracle model (lecture 5, 00:30:34). Memoryless collision search: shown in detail (lecture 5, 00:36:21). Sponge: the rate versus capacity trade-off, and why zero capacity fails (lecture 6, 00:20:25 and 00:21:20). Merkle trees: "you should at least know this" (lecture 6, 00:37:26). | Round circuitry of MD5, SHA-1, SHA-2: "you don't really have to memorize this, you should have an intuition" (lecture 5, 01:34:33). The proof of the birthday theorem is skipped (lecture 5, 00:24:57). The Keccak permutation is shown only for its complexity (lecture 6, 00:26:43). |
| [6. MACs](/topics/06-macs) | The existential forgery game (lecture 6, 00:44:51). The secret-prefix MAC $h(k \,\Vert \, m)$ is insecure for MD hashes, and the details are part of HW2 (lecture 6, 00:52:05 and 00:53:29). Vanilla CBC-MAC forgery after one query, shown in class (lecture 6, 01:10:45). "Prefix-free adversary" is an important notion (lecture 6, 01:15:25). ECBC-MAC needs different keys and injective padding with a full extra block (lecture 6, 01:22:05 and 01:25:16). | Why HMAC defeats both attacks: "might want to work this by hand at home" (lecture 6, 01:03:17 and 00:59:20). The online birthday attack on CBC-MAC (lecture 6, 01:27:20). CMAC: "almost everything we really need to know" is the picture with the two subkeys (lecture 7, 00:18:11). | CMAC key derivation in the Galois field: "we don't have to learn this" (lecture 7, 00:19:07). The CMAC security proof is out of scope (lecture 7, 00:20:29). |
| [7. Authenticated encryption](/topics/07-authenticated-encryption) | The main message of the lecture: encryption and MAC "must not be combined in an ad hoc way" (lecture 7, 00:57:30). Which of the three compositions is bad was put to a class vote (lecture 7, 00:57:30). | The proof "AE implies CCA" was only an intuitive argument (lecture 7, 01:12:41). The pictures of encrypt-then-MAC and MAC-then-encrypt matter most (lecture 7, 01:16:26). The overview of practical AE modes: the main message is on slide 2 (lecture 7, 01:21:08). | The full formal definitions of the compositions: the recording is unclear whether they are left for reading at home (lecture 7, 01:16:36). |
| [8. Groups](/topics/08-groups) | In exponents, count modulo the group order; "the property we will be using" (lecture 8, 00:39:14). The order of an element exists only in finite groups (lecture 8, 00:34:35). The extended Euclidean algorithm gives inverses; know that it does (lecture 8, 00:45:29). | Group theory is compulsory self-study but not examined: "I'm not going to examine you from group theory" (lecture 7, 01:27:22). Facts such as $(xy)^k \ne x^k y^k$ in general groups (lecture 8, 00:17:30). | Proofs in this part (lecture 8, 00:05:06). The extended Euclidean algorithm itself: "you don't actually need to know the algorithm" (lecture 8, 00:45:29). |
| [9. RSA](/topics/09-rsa) | Encryption is a public-key operation, decryption a secret-key one (lecture 8, 01:02:37). Textbook RSA is not a secure cipher, and deterministic means not CPA secure (lecture 8, 01:07:27 and 01:08:08). $p, q$ must be generated truly randomly (lecture 9, 00:14:35). The public-key security reading (`pk_security_notes`, 3 to 4 pages): "please have a look" (lecture 9, 00:43:40). | Smooth numbers: the concept, not the exact definition (lecture 9, 00:07:23). CRT: a solution exists, is unique modulo the product and can be computed (lecture 9, 00:30:25). Bleichenbacher's attack is "the same as homework one, some sort of padding oracle" (lecture 9, 00:54:03). | The explicit CRT formula: "I don't want you to remember this" (lecture 9, 00:31:55). |
| [10. Discrete log and Diffie–Hellman](/topics/10-discrete-log) | The facts on generators (how many there are, how to test one): "it's important to remember the facts here" (lecture 9, 01:27:40). Plain Diffie–Hellman is secure only against passive adversaries (lecture 10, 00:07:03). The small-subgroup idea behind HW3 (lecture 10, 01:28:15). | Baby-step giant-step: only its cost and consequence for group size; the teacher had no time to describe it (lecture 9, 01:30:15). Group size must be large (lecture 9, 01:30:15). | – |
| [11. Elliptic curves](/topics/11-elliptic-curves) | The point at infinity is the neutral element: "the only really important thing" to remember from the formulae (lecture 10, 01:00:43). HW3 (lecture 10, 01:04:13). | An elliptic curve always forms a group; the geometric picture only (lecture 10, 00:43:18 and 00:48:07). The usual requirement carries over: the group order is large and not smooth (lecture 10, 01:15:33). | The addition formulae: "don't bother" (lecture 10, 01:00:43). Do not design your own curve (lecture 10, 01:27:45). |
| [12. Digital signatures](/topics/12-digital-signatures) | The ephemeral value in Schnorr must be random; a predictable nonce is not sufficient (lecture 11, 01:20:04). | DSA is shown only to spot the similarity to Schnorr (lecture 11, 01:21:01). Do not confuse signatures with MACs (lecture 6, 00:43:21). | DSA: "I really don't want you to learn DSA by heart" (lecture 11, 01:21:01). |
| [13. Zero-knowledge](/topics/13-zero-knowledge) | – | – | Not examined: "I don't want to be examining that topic" (lecture 11, 00:06:35); "will not be examined in the exam" (lecture 12, 01:41:16). |
| [14. Post-quantum](/topics/14-post-quantum) | – | The teacher "would be happy" if students remember the original toy linear-equations scheme and that the learning-with-errors conjecture repairs it (lecture 12, 01:36:08). | See section 5: the status is unclear. |

## 5. Not examined, and what is unclear

**Not examined**

- **Zero-knowledge proofs.** The optional lecture was skipped in 2026 "in the interest of this" and "will not be examined in the exam". *(Lecture 12, 01:41:16)* In lecture 11 the topic moved to self-study with the video and slides from the previous year. *(Lecture 11, 00:06:27 to 00:06:35)* The Schnorr signature, which is examined as a signature, comes from the same family. *(Lecture 11, 01:10:59)*
- **Group theory as such.** It is a compulsory self-study, "I'm not going to examine you from group theory". *(Lecture 7, 01:27:22)* The later public-key topics use it throughout, which is why it is required.

**Unclear: post-quantum cryptography.** Three recordings say different things, and none is decisive for 2026.

- 2025 recording of the last lecture: "no examination, of course, of post-quantum crypto in the exam". That was last year's course, in which post-quantum was not lectured. *(2025 lecture 13, 01:34:15)*
- Lecture 11 (2026): the old post-quantum video was "interesting stuff for self-study and not really putting this into exam", and then "for this year I will make an exchange": the last lecture would give the basics of post-quantum cryptography. *(Lecture 11, 00:05:59 to 00:06:18)* This remark is about the old video, so it does not exclude the new lecture.
- Lecture 12 (2026): the full post-quantum lecture. Only zero-knowledge is excluded explicitly. The one "remember" request is the toy scheme above. *(Lecture 12, 01:36:08 and 01:41:16)*

This site suggests learning the main ideas of post-quantum cryptography (what the quantum threat hits, the toy scheme, how learning with errors fixes it) and nothing more, until the exam manual says otherwise.

**Other things the teacher said to leave out** are listed in the "Don't memorize" column above: ChaCha internals, hash-function round circuits, CMAC key derivation, the CRT formula, elliptic-curve formulae, DSA. The teacher also said the textual formal definition of ECB is left for reading at home. *(Lecture 3, 00:46:29)*

## 6. Reading and preparation the teacher recommended

- **The CTR security proof in the worksheets** ([worksheet 4](/exam/worksheets/ws4)): "I really encourage you to do so". The teacher finds it notable that the proof of such a widely used primitive fits in a couple of pages. *(Nonce video, 00:17:16 to 00:17:42)* This recording is from 2025; the proof is in this year's worksheet 4 as well.
- **The public-key security reading** (`pk_security_notes.pdf` in the study materials, three or four pages on semantic, CPA and CCA security of public-key encryption): not covered in the lecture, since "encryption is not the main thing" public-key cryptography is used for, "but still" worth a look. *(Lecture 9, 00:43:33 to 00:44:03)* The text exists in the project resources.
- **The homeworks**, done yourself, at least the idea. *(Lecture 4, 01:40:10)*
- **The worksheets and their solutions**, including the many reductions. *(Lecture 2, 01:26:28)* The teacher announced worksheet exercises on Davies–Meyer variants, sponge capacity examples and generator tests. *(Lecture 5, 01:25:10; lecture 6, 00:24:16; lecture 9, 01:27:34)*
- **Group theory self-study** (the groups video and notes), required to follow the later lectures. *(Lecture 7, 01:27:22)*
- **The lattice text by Boaz Barak** is the source of the lecture's explanation of learning with errors and is referenced in the study materials. *(Lecture 12, 01:19:53)* The recording does not say the text is to be read for the exam.
- **The Merkle-tree slides** ("you can read this offline") and **the formal MAC-then-encrypt slides** are for reading on your own. *(Lecture 6, 00:37:18; lecture 7, 01:16:26)*

### A study plan (suggestion of this site)

The teacher gave no study plan. The following order uses only the remarks above.

1. Get the exam manual from the study materials as soon as it is published, and compare it with the topic table in section 4. Re-tag anything that differs.
2. Reductions first, since the teacher called them the hardest task. Work the [reductions cookbook](/exam/reductions), then redo the worksheet reductions (PRG to cipher, PRG to PRF, PRF to MAC, the signature reduction in worksheet 8) without looking at the solutions. Write each on one page: box, use, probabilities.
3. Homeworks next. For each of HW1 to HW3, write the attack in a few sentences from memory (the [homeworks page](/exam/homeworks) has the ideas), as an answer to "how would you solve this and what are the key points".
4. Then the definitions that the teacher called "the template": the attack game, advantage, negligible, and the games for PRP, CPA, MAC forgery and signature forgery. Be able to state each and to say what a trivial attack looks like (deterministic encryption, vanilla CBC-MAC, textbook RSA).
5. Then the attacks the teacher worked through: CBC with a predictable IV, secret-prefix MAC, CBC-MAC forgery, man in the middle on Diffie–Hellman, small subgroup, textbook RSA signature forgery, Schnorr with a reused or predictable nonce.
6. Read the three recommended texts: the CTR proof, the public-key security notes, and the ideas of the toy lattice scheme.
7. Leave the "Don't memorize" column alone. Spend the time there on the understanding of why a design choice exists.
8. A last pass over the [glossary](/exam/glossary) and the "What the exam expects" boxes of the topic pages.
