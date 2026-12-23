<script setup lang="ts">
// Reading progress bar, back-to-top button, keys (`[` `]` previous / next page, `?` key list), the last
// page read (for "Continue" on the home page), and every <details> opened for printing.
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useData, useRoute } from 'vitepress'
import { pagePath, setLastPage } from './studied'

const route = useRoute()
const { page, frontmatter } = useData()
const progress = ref(0)
const showTop = ref(false)
const help = ref<HTMLDialogElement>()
let raf = 0
function measure() {
  raf = 0
  const total = document.documentElement.scrollHeight - innerHeight
  progress.value = total > 0 ? Math.min(1, Math.max(0, scrollY / total)) : 0
  showTop.value = scrollY > innerHeight * 1.5
}
const onScroll = () => { raf ||= requestAnimationFrame(measure) }

function onKey(e: KeyboardEvent) {
  if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return
  const t = e.target as HTMLElement
  if (t.closest?.('input, textarea, select, [contenteditable]:not([contenteditable="false"])') || document.querySelector('.VPLocalSearchBox')) return
  if (e.key === '?') {
    e.preventDefault()
    help.value?.open ? help.value.close() : help.value?.showModal()
    return
  }
  if ((e.key !== '[' && e.key !== ']') || document.querySelector('dialog[open]')) return
  const link = document.querySelector<HTMLAnchorElement>(`.VPDocFooter .pager-link.${e.key === '[' ? 'prev' : 'next'}`)
  if (!link) return
  e.preventDefault()
  link.click()
}

let opened: HTMLDetailsElement[] = []
const beforePrint = () => { opened = [...document.querySelectorAll<HTMLDetailsElement>('.vp-doc details:not([open])')]; opened.forEach(d => (d.open = true)) }
const afterPrint = () => { opened.forEach(d => (d.open = false)); opened = [] }

function toTop() {
  scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  document.querySelector<HTMLElement>('.VPNavBarTitle a')?.focus({ preventScroll: true })
}

onMounted(() => {
  addEventListener('scroll', onScroll, { passive: true })
  addEventListener('resize', onScroll)
  addEventListener('keydown', onKey)
  addEventListener('beforeprint', beforePrint)
  addEventListener('afterprint', afterPrint)
  measure()
  watch(() => route.path, () => {
    if (frontmatter.value.layout !== 'page' && !page.value.isNotFound) setLastPage(pagePath(route.path), page.value.title)
    requestAnimationFrame(measure)
  }, { immediate: true })
})
onBeforeUnmount(() => {
  removeEventListener('scroll', onScroll)
  removeEventListener('resize', onScroll)
  removeEventListener('keydown', onKey)
  removeEventListener('beforeprint', beforePrint)
  removeEventListener('afterprint', afterPrint)
})
</script>

<template>
  <div class="atlas-reading" aria-hidden="true"><span :style="{ transform: `scaleX(${progress})` }" /></div>
  <button v-show="showTop" type="button" class="atlas-btn atlas-top" aria-label="Back to top" @click="toTop">↑</button>
  <dialog ref="help" class="atlas-help" aria-labelledby="atlas-help-title" @click.self="help?.close()">
    <h2 id="atlas-help-title">Keyboard shortcuts</h2>
    <dl>
      <div><dt><kbd>/</kbd> or <kbd>Ctrl</kbd> <kbd>K</kbd></dt><dd>Search</dd></div>
      <div><dt><kbd>[</kbd></dt><dd>Previous page</dd></div>
      <div><dt><kbd>]</kbd></dt><dd>Next page</dd></div>
      <div><dt><kbd>?</kbd></dt><dd>This list</dd></div>
      <div><dt><kbd>Esc</kbd></dt><dd>Close</dd></div>
    </dl>
    <form method="dialog"><button class="atlas-btn">Close</button></form>
  </dialog>
</template>

<style>
.atlas-reading { position: fixed; inset: 0 0 auto 0; height: 2px; z-index: 100; pointer-events: none; }
.atlas-reading span { display: block; height: 100%; background: var(--vp-c-brand-1); transform-origin: left; }
.atlas-top { position: fixed; right: 1.25rem; bottom: 1.25rem; z-index: 30; width: 2.5rem; height: 2.5rem; padding: 0; font-size: 1.1rem; background: var(--vp-c-bg); }
.VPDocFooter .ga-key { margin-left: 0.4em; padding: 0 0.35em; border: 1px solid var(--vp-c-divider); border-radius: 4px; font-family: var(--vp-font-family-mono); font-size: 0.85em; }
@media (hover: none) { .VPDocFooter .ga-key { display: none; } }
.atlas-help { width: min(22rem, calc(100vw - 2rem)); padding: 1.25rem 1.5rem; border: 1px solid var(--vp-c-divider); border-radius: var(--ga-radius-lg); background: var(--vp-c-bg); color: var(--vp-c-text-1); box-shadow: var(--ga-shadow-float); }
.atlas-help::backdrop { background: rgb(0 0 0 / 0.35); }
.atlas-help h2 { margin: 0 0 0.75rem; font: 600 1.25rem/1.3 var(--ga-font-text); }
.atlas-help dl { margin: 0 0 1rem; }
.atlas-help dl div { display: flex; justify-content: space-between; gap: 1rem; padding: 0.4rem 0; border-top: 1px solid var(--vp-c-divider); font-size: var(--ga-text-md); }
.atlas-help dd { margin: 0; color: var(--vp-c-text-2); }
.atlas-help kbd { padding: 0 0.4em; border: 1px solid var(--vp-c-divider); border-radius: 4px; font: 0.85em var(--vp-font-family-mono); }
</style>
