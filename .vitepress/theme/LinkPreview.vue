<script setup lang="ts">
// Hovering (or focusing) a link to another part of the site shows a card with the start of the linked section,
// cut from the target page's HTML (fetched once per page). Pointer devices only; touch keeps plain links.
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'

const card = ref<HTMLElement>()
const html = ref('')
const pos = ref({ left: 0, top: 0, above: false })
const open = ref(false)
const pages = new Map<string, Promise<Document | null>>()
let showTimer = 0, hideTimer = 0, current: HTMLAnchorElement | null = null

function load(path: string) {
  if (!pages.has(path))
    pages.set(path, fetch(path).then(r => (r.ok ? r.text() : Promise.reject())).then(t => new DOMParser().parseFromString(t, 'text/html')).catch(() => null))
  return pages.get(path)!
}

const BLOCKS = 'p, ul, ol, .ga-math-block, table'
function clean(nodes: Element[]) {
  const box = document.createElement('div')
  for (const n of nodes) box.append(n.cloneNode(true))
  box.querySelectorAll('.header-anchor, details, .vp-raw, .atlas-show, .atlas-reveal, script').forEach(e => e.remove())
  box.querySelectorAll('p').forEach(p => { if (p.querySelector(':scope > .exam-tag:only-child')) p.remove() })
  box.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'))
  box.querySelectorAll('a').forEach(a => a.setAttribute('tabindex', '-1'))
  return box.innerHTML
}

/** The heading and the first blocks after it, or the page title, description and TL;DR. */
function extract(doc: Document, hash: string) {
  const root = doc.querySelector('.vp-doc')
  if (!root) return ''
  if (hash) {
    const h = root.querySelector(`[id="${CSS.escape(decodeURIComponent(hash))}"]`)
    if (!h || !/^H[1-6]$/.test(h.tagName)) return ''
    const out: Element[] = [h], level = +h.tagName[1]
    for (let n = h.nextElementSibling; n && out.length < 4; n = n.nextElementSibling) {
      if (/^H[1-6]$/.test(n.tagName) && +n.tagName[1] <= level) break
      if (n.matches(BLOCKS) && !n.querySelector(':scope > .exam-tag:only-child')) out.push(n)
    }
    return clean(out)
  }
  const title = root.querySelector('h1')
  const desc = doc.querySelector('meta[name="description"]')?.getAttribute('content')
  const out: Element[] = title ? [title] : []
  if (desc) { const p = doc.createElement('p'); p.className = 'atlas-peek-desc'; p.textContent = desc; out.push(p) }
  const tldr = [...root.querySelectorAll('p')].find(p => p.textContent?.trim() === 'TL;DR')?.nextElementSibling
  if (tldr?.tagName === 'UL') { const ul = tldr.cloneNode(true) as Element; [...ul.children].slice(2).forEach(li => li.remove()); out.push(ul) }
  return clean(out)
}

function target(e: Event) {
  const a = (e.target as Element | null)?.closest?.<HTMLAnchorElement>('.vp-doc a[href]')
  if (!a || a.closest('.atlas-peek, .header-anchor, .vp-raw, .atlas-check') || a.target === '_blank') return null
  const url = new URL(a.href, location.href)
  if (url.origin !== location.origin || /\.\w+$/.test(url.pathname)) return null
  if (url.pathname === location.pathname && !url.hash) return null
  return a
}

async function show(a: HTMLAnchorElement) {
  const url = new URL(a.href, location.href)
  const doc = url.pathname === location.pathname ? document : await load(url.pathname)
  if (current !== a || !doc) return
  const body = extract(doc, url.hash.slice(1))
  if (!body) return
  html.value = body
  open.value = true
  await nextTick()
  const r = a.getBoundingClientRect(), c = card.value!, w = c.offsetWidth, h = c.offsetHeight
  const above = r.bottom + h + 12 > innerHeight && r.top - h - 12 > 0
  pos.value = { left: Math.max(8, Math.min(r.left, innerWidth - w - 8)), top: above ? r.top - h - 8 : r.bottom + 8, above }
}

const keep = () => clearTimeout(hideTimer)
function hide() { clearTimeout(showTimer); current = null; open.value = false }
function enter(e: Event) {
  const a = target(e)
  if (!a) return
  clearTimeout(hideTimer)
  if (a === current && open.value) return
  clearTimeout(showTimer)
  current = a
  showTimer = window.setTimeout(() => show(a), e.type === 'focusin' ? 150 : 350)
}
function leave(e: Event) {
  if (!target(e)) return
  clearTimeout(showTimer)
  hideTimer = window.setTimeout(hide, 200)
}
const onScroll = () => { open.value = false }
const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && open.value) hide() }

let fine: MediaQueryList
onMounted(() => {
  fine = matchMedia('(hover: hover) and (pointer: fine)')
  if (!fine.matches) return
  document.addEventListener('mouseover', enter)
  document.addEventListener('mouseout', leave)
  document.addEventListener('focusin', enter)
  document.addEventListener('focusout', leave)
  document.addEventListener('keydown', onKey)
  addEventListener('scroll', onScroll, { passive: true })
  document.addEventListener('click', hide, true)
})
onBeforeUnmount(() => {
  document.removeEventListener('mouseover', enter)
  document.removeEventListener('mouseout', leave)
  document.removeEventListener('focusin', enter)
  document.removeEventListener('focusout', leave)
  document.removeEventListener('keydown', onKey)
  removeEventListener('scroll', onScroll)
  document.removeEventListener('click', hide, true)
})
</script>

<template>
  <div
    v-show="open" ref="card" class="atlas-peek" role="tooltip" :class="{ above: pos.above }"
    :style="{ left: pos.left + 'px', top: pos.top + 'px' }"
    @mouseenter="keep" @mouseleave="hide"
  >
    <div class="vp-doc atlas-peek-body" v-html="html" />
  </div>
</template>

<style>
.atlas-peek { position: fixed; z-index: 60; width: min(28rem, calc(100vw - 1rem)); max-height: min(22rem, 60vh); overflow: hidden; padding: 0.9rem 1.1rem; border: 1px solid var(--vp-c-divider); border-radius: var(--ga-radius-lg); background: var(--vp-c-bg); box-shadow: var(--ga-shadow-float); }
.atlas-peek::after { content: ''; position: absolute; inset: auto 0 0; height: 2.5rem; background: linear-gradient(transparent, var(--vp-c-bg)); pointer-events: none; }
.vp-doc.atlas-peek-body { font-size: 0.875rem; line-height: 1.55; }
.vp-doc.atlas-peek-body > :first-child { margin-top: 0; padding-top: 0; border-top: 0; }
.vp-doc.atlas-peek-body :is(h1, h2, h3, h4) { margin: 0 0 0.5rem; font-size: 1.05rem; line-height: 1.3; }
.vp-doc.atlas-peek-body :is(p, ul, ol, .ga-math-block, table) { margin: 0.45rem 0; }
.vp-doc.atlas-peek-body :is(p, li) { line-height: 1.55; }
.vp-doc.atlas-peek-body li + li { margin-top: 0.2rem; }
.atlas-peek-desc { color: var(--vp-c-text-2); }
@media print { .atlas-peek { display: none !important; } }
</style>
