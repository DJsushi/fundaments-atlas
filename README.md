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
- Full-text search, light and dark themes, and a layout that works from phones up.

![A topic page with the green From the lecture box](.github/assets/topic.png)

## Read this first

This is an **unofficial** set of student notes. It is not written or endorsed by the teacher or by the faculty. The pages were written from the course slides, worksheets and lecture recordings, then checked against them, but mistakes are possible. Where the official materials or the teacher say otherwise, they win. The course materials themselves (slides, worksheets, recordings) belong to their authors and are not part of this repository.

## Running it locally

Requires Node.js 22.23 or newer (Astro 7).

```sh
npm ci
npm run dev        # http://localhost:4321
npm run build      # static site in dist/
node --test src/lib/*.test.ts
```

## How it is built

- [Astro](https://astro.build) with [Starlight](https://starlight.astro.build) for the docs layout, navigation and [Pagefind](https://pagefind.app) search.
- Math in MDX via `remark-math` and KaTeX, rendered at build time.
- Widgets are [Preact](https://preactjs.com) islands; their logic (toy ciphers, games, number theory) lives in `src/lib/` with unit tests.
- Typography: Source Serif 4, Inter and IBM Plex Mono.
- Deployed to GitHub Pages by `.github/workflows/deploy.yml` on every push to `master`.

```
src/
├── content/docs/
│   ├── index.mdx           landing page
│   ├── exam-guide.mdx      what the teacher said about the exam
│   ├── topics/             the 14 topic pages
│   └── exam/               reductions cookbook, homeworks, worksheets, glossary
├── components/             callout boxes, exam tags, landing hero
│   └── widgets/            game stepper, modes playground, public-key calculator
├── lib/                    widget logic and tests
└── styles/theme.css        colours, fonts, callouts
```
