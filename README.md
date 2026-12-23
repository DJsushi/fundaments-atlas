<div align="center">

# IA174 *Atlas*

**A study atlas for IA174 Fundamentals of Cryptography (FI MUNI, autumn 2026).**

Every topic of the course, what the exam expects from it, and what the teacher explained in the lectures beyond the slides.

[**applied.gaens.dev**](https://applied.gaens.dev)

![Landing page: the title over a field of one-time-pad ciphertext that decrypts under the pointer](.github/assets/home.png)

</div>

## What's inside

- **14 topic pages in lecture order**, from perfect secrecy to post-quantum cryptography. Each page opens with a TL;DR and a *What the exam expects* box, and every section is tagged *Must know*, *Know the idea* or *Skip* by how well you need it for the exam.
- **From the lecture** boxes with explanations the teacher gave out loud but are not on the slides, each with the lecture and timestamp it comes from.
- **Exam guide**: everything the teacher said about the exam across all 15 recordings, with timestamps: format, what the questions look like, what not to memorize, and what is still unclear.
- **Reductions cookbook**: the hardest exam task (a security reduction you have not seen before), broken into steps with worked examples.
- **All eight worksheets** with hints and full solutions behind a click, plus the idea of each homework.
- **Glossary** of about a hundred terms, each linked to the page that defines it.
- **Interactive widgets**:
  - *Game stepper*: walk through the attack games (semantic security, CPA, existential forgery and more) one message at a time.
  - *Modes playground*: encrypt with ECB, CBC and CTR on a toy block cipher, flip bits and watch how errors spread, and see why reusing a nonce leaks $c \oplus c' = m \oplus m'$.
  - *Public-key calculator*: toy RSA, Diffie–Hellman and elliptic-curve arithmetic with every step shown.
  - *One-time pad lab*: exact ciphertext distributions under good and bad keys, and a two-time pad you break by dragging a guessed word.
  - *Advantage lab*: play the PRG game thousands of times and watch the win rate settle on the advantage.
  - *Feistel viewer*: a toy Feistel cipher round by round, encryption and decryption, and a flipped bit spreading.
  - *Birthday bound* and *length extension*: collision odds for real hash sizes, and the attack on `h(k‖m)` on a toy Merkle–Damgård hash.
  - *Power wheel* and *curve explorer*: orders and generators in ℤₙ*, and point addition on elliptic curves over the reals and over 𝔽ₚ.
- *Mark as studied* with ticks in the sidebar and progress on the landing page, a *Must-know first* filter that folds the sections you need not memorize, reveal-all for self-checks, a *Must-know checklist* of every tagged section to tick off while revising, *Practice cards* that turn the 110 self-check questions into shuffled flashcards, previews of linked sections when you hover a link, a *Continue* link on the landing page to the page you last read, `[` `]` keys for the previous and next page, and `?` for the list of keys.
- Pages switch without reloading, full-text search, light and dark themes, and a layout that works from phones up.

![A topic page with the green From the lecture box](.github/assets/topic.png)

## Read this first

This is an **unofficial** set of student notes. It is not written or endorsed by the teacher or by the faculty. The pages were written from the course slides, worksheets and lecture recordings, then checked against them, but mistakes are possible. Where the official materials or the teacher say otherwise, they win. The course materials themselves (slides, worksheets, recordings) belong to their authors and are not part of this repository.

## Running it locally
## Read this first

This is an **unofficial** set of student notes. It is not written or endorsed by the teacher or by the faculty. The pages were written from the course slides, worksheets and lecture recordings, then checked against them, but mistakes are possible. Where the official materials or the teacher say otherwise, they win. The course materials themselves (slides, worksheets, recordings) belong to their authors and are not part of this repository.

## Running it locally

Requires Node.js 22 or newer.

```sh
npm ci
npm run dev        # http://localhost:5173
npm run build      # static site in .vitepress/dist/
npm test
```

## How it is built

Built the same way as [Graph Atlas](https://graphs.gaens.dev):

- [VitePress](https://vitepress.dev) and Vue 3. Pages switch without reloading, and search runs locally in the browser.
- Math is rendered with KaTeX at build time (`.vitepress/markdown.ts`). Simple inline fractions are written with a slash, a formula only breaks after a relation, and the punctuation after it stays on its line.
- The widgets are Vue components. Their logic (toy ciphers, games, number theory) lives in `packages/core/src/` with unit tests.
- Study progress (*Mark as studied*, the *Must-know first* filter, the last page read) is kept in your browser's `localStorage` and never leaves it.
- Typography: Source Serif 4, Inter and IBM Plex Mono, self-hosted.
- Deployed to GitHub Pages by `.github/workflows/deploy.yml` on every push to `master`.

```
content/
├── index.md                landing page
├── exam-guide.md           what the teacher said about the exam
├── topics/                 the 14 topic pages
└── exam/                   reductions cookbook, homeworks, worksheets, glossary
.vitepress/
├── config.mts              site, sidebar, search
├── markdown.ts             math, "From the lecture" and "What the exam expects" boxes
└── theme/                  layout, reading aids, landing page, styles
    └── widgets/            the interactive widgets
packages/core/src/          widget logic and tests
```
