<script setup lang="ts">
// Flashcards from the self-checks: one question at a time, reveal, then "Got it" (kept in localStorage) or "Again".
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { data as cards, type Card } from './practice.data'

const KEY = 'atlas:practice'
const known = reactive(new Set<string>())
const topic = ref('')
const deck = ref<Card[]>([])
const shown = ref(false)
const ready = ref(false)
const topics = [...new Set(cards.map(c => c.topic))]

const pool = computed(() => cards.filter(c => !topic.value || c.topic === topic.value))
const knownInPool = computed(() => pool.value.filter(c => known.has(c.id)).length)
const card = computed(() => deck.value[0])

function shuffle() {
  const d = pool.value.filter(c => !known.has(c.id))
  for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [d[i], d[j]] = [d[j], d[i]] }
  deck.value = d
  shown.value = false
}
function next(gotIt: boolean) {
  const [c, ...rest] = deck.value
  if (gotIt) known.add(c.id)
  deck.value = gotIt ? rest : [...rest, c]
  shown.value = false
}
function forget() { for (const c of pool.value) known.delete(c.id); shuffle() }

function onKey(e: KeyboardEvent) {
  if (!card.value || e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest('input, select, textarea, button')) return
  if (!shown.value && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); shown.value = true }
  else if (shown.value && (e.key === 'g' || e.key === 'ArrowRight')) next(true)
  else if (shown.value && (e.key === 'a' || e.key === 'ArrowLeft')) next(false)
}

onMounted(() => {
  try { for (const id of JSON.parse(localStorage.getItem(KEY) || '[]')) known.add(id) } catch {}
  watch(known, () => localStorage.setItem(KEY, JSON.stringify([...known])), { deep: true })
  watch(topic, shuffle)
  shuffle()
  ready.value = true
  addEventListener('keydown', onKey)
})
onBeforeUnmount(() => removeEventListener('keydown', onKey))
</script>

<template>
  <div class="atlas-practice">
    <div class="atlas-practice-bar">
      <label>Topic
        <select v-model="topic">
          <option value="">All topics</option>
          <option v-for="t in topics" :key="t" :value="t">{{ t }}</option>
        </select>
      </label>
      <span aria-live="polite"><strong>{{ knownInPool }}</strong> of {{ pool.length }} known</span>
      <button type="button" class="atlas-btn" @click="shuffle">Shuffle</button>
    </div>

    <p v-if="!ready" class="atlas-practice-note">Loading the cards…</p>
    <div v-else-if="card" class="atlas-practice-card">
      <p class="atlas-practice-src">
        <a :href="card.url + '#self-check'">{{ card.topic }}</a> · {{ deck.length }} left
      </p>
      <div class="atlas-practice-q" v-html="card.q" />
      <div v-if="shown" class="atlas-practice-a" v-html="card.a" />
      <div class="atlas-practice-actions">
        <button v-if="!shown" type="button" class="atlas-btn atlas-btn-primary" @click="shown = true">Show answer</button>
        <template v-else>
          <button type="button" class="atlas-btn atlas-btn-primary" @click="next(true)">Got it</button>
          <button type="button" class="atlas-btn" @click="next(false)">Again</button>
        </template>
        <span class="atlas-practice-keys">
          <template v-if="!shown"><kbd>Space</kbd> shows the answer</template>
          <template v-else><kbd>→</kbd> got it, <kbd>←</kbd> again</template>
        </span>
      </div>
    </div>
    <div v-else class="atlas-practice-card atlas-practice-done">
      <p>Every card here is marked as known.</p>
      <button type="button" class="atlas-btn" @click="forget">Start these cards again</button>
    </div>
  </div>
</template>

<style>
.atlas-practice-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 0.6rem 1.25rem; margin: 1.5rem 0 1rem; font: var(--ga-text-sm) var(--vp-font-family-base); }
.atlas-practice-bar label { display: flex; align-items: center; gap: 0.5rem; }
.atlas-practice-bar select { max-width: 16rem; padding: 0.3rem 0.5rem; border: 1px solid var(--vp-c-divider); border-radius: var(--ga-radius-sm); background: var(--vp-c-bg); color: var(--vp-c-text-1); }
.atlas-practice-bar > span { margin-right: auto; }
.atlas-practice-card { padding: 1.25rem 1.5rem; border: 1px solid var(--vp-c-divider); border-radius: var(--ga-radius-lg); background: var(--atlas-panel, var(--vp-c-bg-soft)); }
.vp-doc .atlas-practice-src { margin: 0 0 0.75rem; font: var(--ga-text-sm) var(--vp-font-family-base); color: var(--vp-c-text-2); }
.atlas-practice-q { font-size: 1.15rem; font-weight: 600; line-height: 1.5; }
.atlas-practice-a { margin-top: 1rem; padding-top: 1rem; border-top: 1px solid var(--vp-c-divider); }
.vp-doc .atlas-practice-a > :first-child { margin-top: 0; }
.atlas-practice-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 0.6rem; margin-top: 1.25rem; }
.atlas-practice-keys { margin-left: auto; font: var(--ga-text-sm) var(--vp-font-family-base); color: var(--vp-c-text-2); }
.atlas-practice-keys kbd { padding: 0 0.35em; border: 1px solid var(--vp-c-divider); border-radius: 4px; font: 0.85em var(--vp-font-family-mono); }
@media (hover: none) { .atlas-practice-keys { display: none; } }
.atlas-practice-done p { margin-top: 0; }
</style>
