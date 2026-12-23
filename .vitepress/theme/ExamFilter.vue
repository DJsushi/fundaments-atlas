<script setup lang="ts">
// "Must-know first": collapses the sections tagged "Don't memorize" (a heading followed by an exam-tag
// skip line), each with a button to open it again. Placed after the page title by the Markdown.
import { onBeforeUnmount, onMounted, ref } from 'vue'

type Section = { name: string; els: Element[]; open: boolean; btn: HTMLButtonElement }
const KEY = 'atlas:filter'
const root = ref<HTMLElement>()
const mode = ref<'all' | 'must'>('all')
const count = ref(0)
let sections: Section[] = []

const level = (e: Element) => (/^H([1-6])$/.exec(e.tagName) ? +e.tagName[1] : 9)

function paint() {
  for (const s of sections) {
    const hide = mode.value === 'must' && !s.open
    s.els.forEach(e => e.toggleAttribute('data-atlas-collapsed', hide))
    s.btn.hidden = mode.value !== 'must'
    s.btn.textContent = s.open ? 'Hide section' : 'Show section'
    s.btn.setAttribute('aria-expanded', String(s.open))
    s.btn.setAttribute('aria-label', `${s.open ? 'Hide' : 'Show'} section: ${s.name}`)
  }
}
function set(m: 'all' | 'must') {
  mode.value = m
  sections.forEach(s => (s.open = false))
  try { localStorage.setItem(KEY, m) } catch { /* not kept */ }
  paint()
}

onMounted(() => {
  const doc = root.value?.closest('.vp-doc > div') ?? root.value?.parentElement
  if (!doc) return
  for (const tag of doc.querySelectorAll(':scope > p > .exam-tag.skip:only-child')) {
    const line = tag.parentElement!, heading = line.previousElementSibling
    if (!heading || level(heading) > 6) continue
    const els: Element[] = []
    for (let e = line.nextElementSibling; e && level(e) > level(heading); e = e.nextElementSibling) els.push(e)
    if (!els.length) continue
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = 'atlas-btn atlas-show'
    const s: Section = { name: heading.textContent?.replace(/\s*​?$/, '') ?? '', els, open: false, btn }
    btn.addEventListener('click', () => { s.open = !s.open; paint() })
    line.after(btn)
    sections.push(s)
  }
  count.value = sections.length
  try { if (localStorage.getItem(KEY) === 'must') mode.value = 'must' } catch { /* default */ }
  paint()
})
onBeforeUnmount(() => { sections.forEach(s => s.btn.remove()); sections = [] })
</script>

<template>
  <div ref="root" class="atlas-filter" role="group" aria-label="Which sections to show" :hidden="!count">
    <span>Show:</span>
    <button type="button" class="atlas-btn" :aria-pressed="mode === 'all'" @click="set('all')">Everything</button>
    <button type="button" class="atlas-btn" :aria-pressed="mode === 'must'" @click="set('must')">Must-know first</button>
    <span v-if="mode === 'must'" class="atlas-filter-note">{{ count }} {{ count === 1 ? 'section' : 'sections' }} collapsed</span>
  </div>
</template>

<style>
.atlas-filter { display: flex; flex-wrap: wrap; align-items: center; gap: 0.4rem; margin: 0.75rem 0 1.5rem; font: var(--ga-text-sm) var(--vp-font-family-base); color: var(--vp-c-text-2); }
.atlas-filter[hidden] { display: none; }
.atlas-filter-note { margin-left: 0.3rem; }
.vp-doc .atlas-show { display: block; margin: -0.4rem 0 1rem; }
</style>
