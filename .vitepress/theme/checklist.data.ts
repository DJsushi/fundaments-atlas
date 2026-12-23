// Every topic section tagged "Must know" or "Know the idea", read from the rendered pages so anchors and math match them.
import { createContentLoader } from 'vitepress'

export interface Item { id: string; href: string; level: 'must' | 'idea'; depth: number; html: string }
export interface Topic { title: string; url: string; items: Item[] }
declare const data: Topic[]
export { data }

const TAGGED = /<h([23]) id="([^"]+)"[^>]*>([\s\S]*?)\s*<a class="header-anchor"[\s\S]*?<\/h\1>\s*<p><span class="exam-tag (must|idea)">/g

export default createContentLoader('topics/*.md', {
  render: true,
  transform: pages => pages
    .sort((a, b) => a.url.localeCompare(b.url))
    .map(p => ({
      title: p.frontmatter.title,
      url: p.url,
      items: [...p.html!.matchAll(TAGGED)].map(([, h, id, html, level]) => ({
        id: `${p.url}#${id}`, href: `${p.url}#${id}`, level: level as Item['level'], depth: Number(h), html,
      })),
    }))
    .filter(t => t.items.length),
})
