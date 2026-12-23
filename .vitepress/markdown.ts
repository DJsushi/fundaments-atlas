type MarkdownIt = any
import katex from 'katex'
// @ts-expect-error no types
import container from 'markdown-it-container'
import { tex } from '@mdit/plugin-tex'
import { fromHtml } from 'hast-util-from-html'
import { toHtml } from 'hast-util-to-html'
import { slashFractions } from '../packages/core/src/inline-frac.mjs'
import { glue, mergeBases } from '../packages/core/src/math-nowrap.mjs'

const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const LEAD = /[(\[“‘"]+$/
const TRAIL = /^[.,;:!?)\]”’"]+/

/** KaTeX at build time; an error fails the build. */
export function renderTex(content: string, displayMode: boolean, where = ''): string {
  try {
    return katex.renderToString(content, { displayMode, throwOnError: true, strict: 'ignore', output: 'htmlAndMathml' })
  } catch (e) {
    throw new Error(`KaTeX error${where ? ` in ${where}` : ''}: ${(e as Error).message} in "${content}"`)
  }
}

/** Inline math: simple fractions as slashes, breaks only after relations, and the touching punctuation glued on (math-nowrap.mjs). */
function renderInline(content: string, lead: string, trail: string, where: string): string {
  const html = renderTex(slashFractions(content), false, where)
  const root = fromHtml(html, { fragment: true }) as any
  const text = (value: string) => ({ type: 'text', value })
  const parent = { type: 'root', children: [text(lead), ...root.children, text(trail)] }
  if (lead || trail) glue(parent)
  else root.children.forEach(mergeBases)
  return `<span v-pre>${toHtml(parent as any)}</span>`
}

const BOXES: Record<string, { cls: string; name: string }> = {
  lecture: { cls: 'ga-box ga-lecture', name: 'From the lecture' },
  exam: { cls: 'ga-box ga-exam', name: 'What the exam expects' },
  definition: { cls: 'ga-box ga-definition', name: 'Definition' },
  pitfall: { cls: 'ga-box ga-pitfall', name: 'Pitfall' },
}

export function setupMarkdown(md: MarkdownIt) {
  md.use(tex as any, {
    delimiters: 'dollars',
    render: (content: string, displayMode: boolean, env: any) =>
      displayMode ? `<div class="ga-math-block" v-pre>${renderTex(content, true, env?.relativePath)}</div>` : '',
  })

  // Move punctuation that touches inline math out of the neighbouring text tokens, so the renderer can glue it on.
  md.core.ruler.push('atlas_math_punct', (state: any) => {
    for (const block of state.tokens) {
      const kids = block.children
      if (block.type !== 'inline' || !kids) continue
      kids.forEach((t: any, i: number) => {
        if (t.type !== 'math_inline') return
        const prev = kids[i - 1], next = kids[i + 1]
        const lead = prev?.type === 'text' ? LEAD.exec(prev.content) : null
        const trail = next?.type === 'text' ? TRAIL.exec(next.content) : null
        t.meta = { lead: lead?.[0] ?? '', trail: trail?.[0] ?? '' }
        if (lead) prev.content = prev.content.slice(0, lead.index)
        if (trail) next.content = next.content.slice(trail[0].length)
      })
    }
  })
  md.renderer.rules.math_inline = (tokens: any[], idx: number, _o: any, env: any) => {
    const t = tokens[idx]
    return renderInline(t.content, t.meta?.lead ?? '', t.meta?.trail ?? '', env?.relativePath)
  }

  // <summary> lines are raw HTML, which Markdown leaves alone: render their text (math, emphasis, code) as inline Markdown.
  const html = md.renderer.rules.html_block
  md.renderer.rules.html_block = (tokens: any[], idx: number, o: any, env: any, self: any) => {
    const t = tokens[idx]
    t.content = t.content.replace(/<summary>(.*?)<\/summary>/g, (_: string, inner: string) => `<summary>${md.renderInline(inner, env)}</summary>`)
    return html ? html(tokens, idx, o, env, self) : t.content
  }

  // ::: lecture Lecture 6, 00:43:05   ::: exam   ::: definition PRG   ::: pitfall
  for (const [type, box] of Object.entries(BOXES)) {
    md.use(container as any, type, {
      validate: (params: string) => params.trim().split(/\s/)[0] === type,
      render: (tokens: any[], idx: number) => {
        const tok = tokens[idx]
        if (tok.nesting !== 1) return '</div></aside>\n'
        const where = tok.info.trim().slice(type.length).trim()
        const label = where ? `${box.name}, ${where}` : box.name
        const src = where ? ` <span class="ga-box-src">${escapeHtml(where)}</span>` : ''
        return `<aside class="${box.cls}" aria-label="${escapeHtml(label)}"><div class="ga-box-head"><span class="ga-box-kind">${box.name}</span>${src}</div><div class="ga-box-body">\n`
      },
    })
  }
}
