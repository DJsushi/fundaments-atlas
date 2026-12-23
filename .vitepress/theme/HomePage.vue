<script setup lang="ts">
// Landing page, laid out like Graph Atlas: the title over a live one-time pad, then the topics in lecture order
// and the exam-prep pages. Topic titles come from the sidebar (config.mts).
import { computed, onMounted, ref } from 'vue'
import { useData } from 'vitepress'
import PadField from './PadField.vue'
import { lastPage, loadStudied, studied } from './studied'

const { theme } = useData()
const group = (name: string) => (theme.value.sidebar['/'] as any[]).find(g => g.text === name)?.items ?? []
const topics = computed(() => group('Topics') as { text: string; link: string }[])
const done = computed(() => topics.value.filter(t => studied.has(t.link)).length)
const resume = ref<{ path: string; title: string }>()
onMounted(() => { loadStudied(); resume.value = lastPage() })

const NOT_EXAMINED = new Set(['/topics/13-zero-knowledge'])
const prep = [
  { href: '/exam-guide', title: 'Exam guide', text: 'Format, what is asked, and what the teacher said not to memorize.' },
  { href: '/exam/checklist', title: 'Must-know checklist', text: 'Every must-know section in one list, to tick off while revising.' },
  { href: '/exam/practice', title: 'Practice cards', text: 'The self-check questions of all topics as flashcards, shuffled.' },
  { href: '/exam/reductions', title: 'Reductions cookbook', text: 'The hardest exam task, step by step, with the standard proofs.' },
  { href: '/exam/homeworks', title: 'Homeworks', text: 'The idea of each one. One exam question replays them.' },
  { href: '/exam/worksheets/', title: 'Worksheets', text: 'All eight, with hints and full solutions you can reveal.' },
  { href: '/exam/glossary', title: 'Glossary', text: 'Every defined term, linked to the page that defines it.' },
]
</script>

<template>
  <main class="home atlas-home">
    <section class="hero">
      <PadField />
      <div class="hero-inner">
        <h1 class="hero-title">IA174 <em>Atlas</em></h1>
        <p class="hero-lead">
          A study atlas for Fundamentals of Cryptography, autumn 2026. Every topic of the course, what the exam expects
          from it, and what the teacher explained in the lectures beyond the slides.
        </p>
        <div class="hero-actions">
          <a class="ga-btn ga-btn-primary ga-btn-lg" href="/topics/01-perfect-secrecy">Start with topic 1</a>
          <a class="ga-btn ga-btn-lg" href="/exam/reductions">Reductions cookbook</a>
        </div>
        <p class="hero-quiet">
          <a v-if="resume" :href="resume.path">Continue: {{ resume.title }}</a>
          <a href="/exam-guide">What did the teacher say about the exam?</a>
        </p>
      </div>
      <p class="hero-note" aria-hidden="true">Behind this text: a one-time pad. Move the pointer to apply the key and read the plaintext.</p>
    </section>

    <section class="contents">
      <div class="col">
        <h2 class="col-title">Topics</h2>
        <p class="col-blurb">Fourteen pages in lecture order, from the one-time pad to post-quantum schemes. Each opens with what the exam expects and marks every section by how well you need to know it.</p>
        <p class="progress" :hidden="!done">
          Studied {{ done }} of {{ topics.length }}
          <span class="bar" role="progressbar" aria-label="Topics studied" aria-valuemin="0" :aria-valuemax="topics.length" :aria-valuenow="done"><span :style="{ width: `${(100 * done) / topics.length}%` }" /></span>
        </p>
        <ol class="lectures">
          <li v-for="(t, i) in topics" :key="t.link">
            <a :href="t.link" :class="{ done: studied.has(t.link) }">
              <span class="num">{{ i + 1 }}</span>
              <span class="name">{{ t.text }}<span v-if="studied.has(t.link)" class="sr-only"> (studied)</span></span>
              <span v-if="NOT_EXAMINED.has(t.link)" class="count">not examined</span>
              <span v-else-if="studied.has(t.link)" class="count tick" aria-hidden="true">✓</span>
            </a>
          </li>
        </ol>
      </div>
      <div class="col">
        <h2 class="col-title">Exam prep</h2>
        <p class="col-blurb">What the teacher said about the exam, the task type that decides it, and every worksheet with a solution you can reveal.</p>
        <dl class="prep">
          <div v-for="m in prep" :key="m.href" class="prep-item">
            <dt><a :href="m.href">{{ m.title }}</a></dt>
            <dd>{{ m.text }}</dd>
          </div>
        </dl>
      </div>
    </section>
  </main>
</template>

<style scoped>
.home { --col: 68rem; padding-bottom: 6rem; }
.hero, .contents { padding-inline: max(24px, calc((100% - var(--col)) / 2)); }
.hero { position: relative; overflow: hidden; isolation: isolate; min-height: min(72vh, 680px); display: flex; flex-direction: column; justify-content: center; padding-block: 5rem 4.5rem; }
.hero-inner { position: relative; max-width: 40rem; }
.hero-title { margin: 0; font-family: var(--ga-font-text); font-weight: 600; font-size: clamp(3.25rem, 2rem + 5vw, 6rem); line-height: 0.98; letter-spacing: -0.03em; color: var(--vp-c-text-1); }
.hero-title em { font-style: italic; font-weight: 400; letter-spacing: -0.02em; }
.hero-lead { margin: 1.75rem 0 0; max-width: 33rem; font: 400 1.3125rem/1.55 var(--ga-font-text); color: var(--vp-c-text-2); text-wrap: pretty; }
.hero-actions { display: flex; flex-wrap: wrap; gap: 0.75rem; margin-top: 2.25rem; }
.hero-actions .ga-btn { text-decoration: none; }
.hero-actions .ga-btn:not(.ga-btn-primary) { background: var(--vp-c-bg); }
.hero-quiet { display: flex; flex-wrap: wrap; gap: 0.4rem 1.5rem; margin: 1.25rem 0 0; font-size: 0.9375rem; }
.hero-quiet a, .prep dt a, .lectures a { text-decoration: none; }
.hero-quiet a { color: var(--vp-c-text-2); border-bottom: 1px solid var(--vp-c-divider); transition: color 150ms ease-out, border-color 150ms ease-out; }
.hero-quiet a:hover { color: var(--vp-c-brand-1); border-color: currentColor; }
.hero-note { position: absolute; right: max(24px, calc((100% - var(--col)) / 2)); bottom: 1.5rem; margin: 0; max-width: 22rem; text-align: right; font-size: 0.8125rem; line-height: 1.45; color: var(--vp-c-text-3); }
@media (hover: none), (max-width: 760px), (prefers-reduced-motion: reduce) { .hero-note { display: none; } }

.contents { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 3rem 4.5rem; padding-top: 1rem; }
.col { border-top: 1px solid var(--vp-c-text-1); padding-top: 1.5rem; }
.col-title { margin: 0; font: 600 2rem/1.15 var(--ga-font-text); letter-spacing: -0.015em; color: var(--vp-c-text-1); }
.col-blurb { margin: 0.6rem 0 1.5rem; font: 400 1.0625rem/1.55 var(--ga-font-text); color: var(--vp-c-text-2); max-width: 30rem; }
.progress { display: flex; align-items: center; gap: 0.75rem; margin: -0.5rem 0 1.25rem; font-size: 0.875rem; color: var(--vp-c-text-2); font-variant-numeric: tabular-nums; }
.progress[hidden] { display: none; }
.bar { flex: 1; max-width: 12rem; height: 3px; border-radius: 2px; background: var(--vp-c-divider); overflow: hidden; }
.bar span { display: block; height: 100%; background: var(--ga-ok); }
.lectures { list-style: none; margin: 0; padding: 0; }
.lectures li { border-top: 1px solid var(--vp-c-divider); }
.lectures li:last-child { border-bottom: 1px solid var(--vp-c-divider); }
.lectures a { display: grid; grid-template-columns: 2.25rem 1fr auto; align-items: baseline; gap: 0.75rem; padding: 0.8rem 0; color: var(--vp-c-text-1); }
.num { font: 400 1.125rem/1 var(--ga-font-text); font-variant-numeric: oldstyle-nums; color: var(--vp-c-text-3); }
.name { font: 400 1.125rem/1.4 var(--ga-font-text); transition: color 150ms ease-out; }
.lectures a:hover .name { color: var(--vp-c-brand-1); }
.lectures a.done .num, .tick { color: var(--ga-ok); }
.count { font-size: 0.8125rem; color: var(--vp-c-text-2); }
.prep { margin: 0; }
.prep-item { border-top: 1px solid var(--vp-c-divider); padding: 1rem 0; }
.prep-item:last-child { border-bottom: 1px solid var(--vp-c-divider); }
.prep dt { font: 600 1.1875rem/1.3 var(--ga-font-text); }
.prep dt a { color: var(--vp-c-text-1); transition: color 150ms ease-out; }
.prep dt a:hover { color: var(--vp-c-brand-1); }
.prep dd { margin: 0.35rem 0 0; font-size: 0.9375rem; line-height: 1.55; color: var(--vp-c-text-2); }
.home a:focus-visible { outline: 2px solid var(--vp-c-brand-1); outline-offset: 2px; border-radius: 2px; }
@media (max-width: 760px) {
  .hero { min-height: 0; padding-block: 3.5rem 3rem; }
  .hero-lead { font-size: 1.1875rem; }
  .contents { grid-template-columns: 1fr; }
}
</style>
