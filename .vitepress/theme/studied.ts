// Pages the reader marked as studied, by path ("/topics/01-perfect-secrecy"). Same localStorage key as the
// Starlight version of the site, so earlier marks carry over.
import { reactive } from 'vue'

const KEY = 'atlas:studied'
export const studied = reactive(new Set<string>())
let loaded = false

export function loadStudied() {
  if (loaded || typeof localStorage === 'undefined') return
  loaded = true
  try { for (const p of JSON.parse(localStorage.getItem(KEY) || '[]')) studied.add(String(p).replace(/\/+$/, '') || '/') } catch { /* unreadable: start empty */ }
}

export function toggleStudied(path: string) {
  studied.has(path) ? studied.delete(path) : studied.add(path)
  try { localStorage.setItem(KEY, JSON.stringify([...studied])) } catch { /* private mode: marks just won't persist */ }
}

/** "/topics/01-perfect-secrecy" for a route path or link (".html" and a trailing slash dropped). */
export const pagePath = (p: string) => p.replace(/[?#].*$/, '').replace(/\.html$/, '').replace(/\/+$/, '') || '/'

/** The last page read (not the home page), for "Continue" on the home page. */
const LAST = 'atlas:last'
export function setLastPage(path: string, title: string) {
  try { localStorage.setItem(LAST, JSON.stringify({ path, title })) } catch { /* not kept */ }
}
export function lastPage(): { path: string; title: string } | undefined {
  try { const v = JSON.parse(localStorage.getItem(LAST) || 'null'); return v?.path && v?.title ? v : undefined } catch { return undefined }
}
