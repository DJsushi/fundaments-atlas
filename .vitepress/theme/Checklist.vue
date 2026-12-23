<script setup lang="ts">
// Revision checklist: every tagged topic section with a tick box; ticks stay in localStorage.
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { data as topics } from './checklist.data'

const KEY = 'atlas:checklist'
const done = reactive(new Set<string>())
const withIdea = ref(false)
onMounted(() => {
  try { for (const id of JSON.parse(localStorage.getItem(KEY) || '[]')) done.add(id) } catch {}
  withIdea.value = localStorage.getItem(KEY + ':idea') === '1'
  watch(done, () => localStorage.setItem(KEY, JSON.stringify([...done])), { deep: true })
  watch(withIdea, v => localStorage.setItem(KEY + ':idea', v ? '1' : '0'))
})

const shown = computed(() => topics.map(t => ({ ...t, items: t.items.filter(i => withIdea.value || i.level === 'must') })).filter(t => t.items.length))
const all = computed(() => shown.value.flatMap(t => t.items))
const count = (items: { id: string }[]) => items.filter(i => done.has(i.id)).length
const toggle = (id: string) => (done.has(id) ? done.delete(id) : done.add(id))
function reset() { for (const i of all.value) done.delete(i.id) }
</script>

<template>
  <div class="atlas-check">
    <div class="atlas-check-bar">
      <span class="atlas-check-total" aria-live="polite"><strong>{{ count(all) }}</strong> of {{ all.length }} ticked</span>
      <label><input v-model="withIdea" type="checkbox" /> Include "Know the idea"</label>
      <button type="button" class="atlas-btn" :disabled="!count(all)" @click="reset">Clear ticks</button>
    </div>
    <section v-for="t in shown" :key="t.url">
      <h2 :id="t.url.split('/').pop()"><a :href="t.url">{{ t.title }}</a> <span class="atlas-check-n ignore-header">{{ count(t.items) }}/{{ t.items.length }}</span></h2>
      <ul>
        <li v-for="i in t.items" :key="i.id" :class="['atlas-check-item', i.depth === 3 && 'sub', done.has(i.id) && 'done']">
          <input :id="'c-' + i.id" type="checkbox" :checked="done.has(i.id)" @change="toggle(i.id)" />
          <label :for="'c-' + i.id" v-html="i.html" />
          <span v-if="i.level === 'idea'" class="exam-tag idea">Idea</span>
          <a class="atlas-check-go" :href="i.href" :aria-label="'Read: ' + i.html.replace(/<[^>]+>/g, '')">Read</a>
        </li>
      </ul>
    </section>
  </div>
</template>

<style>
.atlas-check-bar { position: sticky; top: calc(var(--vp-nav-height) + 0.5rem); z-index: 5; display: flex; flex-wrap: wrap; align-items: center; gap: 0.6rem 1.25rem; padding: 0.6rem 0.9rem; border: 1px solid var(--vp-c-divider); border-radius: var(--ga-radius-lg); background: var(--vp-c-bg); font: var(--ga-text-sm) var(--vp-font-family-base); }
.atlas-check-bar label { display: flex; align-items: center; gap: 0.4rem; }
.atlas-check-total { margin-right: auto; }
.vp-doc .atlas-check h2 a { color: inherit; text-decoration: none; }
.atlas-check-n { font: 500 var(--ga-text-sm) var(--vp-font-family-base); color: var(--vp-c-text-2); }
.vp-doc .atlas-check ul { padding: 0; list-style: none; }
.vp-doc .atlas-check-item { display: flex; align-items: baseline; gap: 0.6rem; margin: 0; padding: 0.35rem 0; border-top: 1px solid var(--vp-c-divider); }
.atlas-check-item.sub { padding-left: 1.6rem; }
.atlas-check-item input { flex: none; width: 1.05rem; height: 1.05rem; accent-color: var(--vp-c-brand-1); transform: translateY(0.12em); }
.atlas-check-item label { flex: 1; cursor: pointer; }
.atlas-check-item.done label { color: var(--vp-c-text-3); text-decoration: line-through; text-decoration-color: var(--vp-c-text-3); }
.atlas-check-item .exam-tag { flex: none; }
.vp-doc .atlas-check-go { flex: none; font: var(--ga-text-sm) var(--vp-font-family-base); }
@media print { .atlas-check-bar { position: static; } .atlas-check-go { display: none; } }
</style>
