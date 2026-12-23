// Self-check questions of every topic page as flashcards, cut from the rendered pages.
import { createContentLoader } from 'vitepress'

export interface Card { id: string; topic: string; url: string; q: string; a: string }
declare const data: Card[]
export { data }

const SECTION = /<h2 id="self-check"[\s\S]*?<\/h2>([\s\S]*?)(?=<h2 |$)/
const CARD = /<details>\s*<summary>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/g

export default createContentLoader('topics/*.md', {
  render: true,
  transform: pages => pages
    .sort((a, b) => a.url.localeCompare(b.url))
    .flatMap(p => [...(SECTION.exec(p.html!)?.[1] ?? '').matchAll(CARD)].map(([, q, a], i) => ({
      id: `${p.url}#${i + 1}`, topic: p.frontmatter.title, url: p.url, q: q.replace(/^\s*\d+\.\s*/, ''), a,
    }))),
})
