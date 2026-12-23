import { defineConfig, type DefaultTheme } from 'vitepress'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { setupMarkdown } from './markdown'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const CONTENT = path.join(ROOT, 'content')

/** Sidebar items for every page in a folder, in file-name order, titled from the front matter. */
function pages(dir: string, skip: string[] = []): DefaultTheme.SidebarItem[] {
  return fs.readdirSync(path.join(CONTENT, dir)).filter(f => f.endsWith('.md') && !skip.includes(f)).sort().map(f => {
    const title = /^title:\s*"?(.*?)"?\s*$/m.exec(fs.readFileSync(path.join(CONTENT, dir, f), 'utf8'))![1]
    return { text: title.replace(/^Worksheet (\d): /, '$1. '), link: `/${dir}/${f.replace(/\.md$/, '')}` }
  })
}

const sidebar: DefaultTheme.SidebarItem[] = [
  { text: 'Exam guide', link: '/exam-guide' },
  { text: 'Topics', items: pages('topics') },
  {
    text: 'Exam prep',
    items: [
      { text: 'Must-know checklist', link: '/exam/checklist' },
      { text: 'Reductions cookbook', link: '/exam/reductions' },
      { text: 'Homeworks', link: '/exam/homeworks' },
      { text: 'Worksheets', link: '/exam/worksheets/', collapsed: true, items: pages('exam/worksheets', ['index.md']) },
      { text: 'Glossary', link: '/exam/glossary' },
    ],
  },
]

export default defineConfig({
  title: 'IA174 Atlas',
  description: 'Study atlas for IA174 Fundamentals of Cryptography: every topic, what the exam expects, and what the lectures added to the slides.',
  lang: 'en-GB',
  srcDir: 'content',
  cleanUrls: true,
  lastUpdated: false,
  sitemap: { hostname: 'https://applied.gaens.dev' },
  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }],
    ['meta', { name: 'theme-color', content: '#fdfcfa' }],
    ['meta', { name: 'theme-color', media: '(prefers-color-scheme: dark)', content: '#15171b' }],
    ['link', { rel: 'preload', href: '/fonts/source-serif-4-400-600-latin.woff2', as: 'font', type: 'font/woff2', crossorigin: '' }],
  ],
  // The Astro site's URLs ended in a slash (/topics/06-macs/); GitHub Pages answers those with 404.html, which forwards here.
  transformHead: ({ pageData }) =>
    pageData.relativePath === '404.md'
      ? [['script', {}, "var p=location.pathname;if(p.length>1&&p.slice(-1)==='/')location.replace(p.slice(0,-1)+location.search+location.hash)"]]
      : [],
  markdown: {
    attrs: { disable: true },
    config: md => setupMarkdown(md),
  },
  themeConfig: {
    logo: { src: '/favicon.svg', alt: '' },
    nav: [
      { text: 'Topics', link: '/topics/01-perfect-secrecy', activeMatch: '^/topics/' },
      { text: 'Exam guide', link: '/exam-guide', activeMatch: '^/exam-guide' },
      { text: 'Worksheets', link: '/exam/worksheets/', activeMatch: '^/exam/worksheets' },
      { text: 'Glossary', link: '/exam/glossary', activeMatch: '^/exam/glossary' },
    ],
    sidebar: { '/': sidebar },
    outline: { level: [2, 3], label: 'On this page' },
    search: { provider: 'local' },
    socialLinks: [{ icon: 'github', link: 'https://github.com/DJsushi/fundaments-atlas' }],
    footer: {
      message: 'Unofficial study notes for IA174 Fundamentals of Cryptography, Faculty of Informatics, Masaryk University.',
      copyright: "Errors are ours, not the lecturer's.",
    },
    docFooter: { prev: 'Previous <kbd class="ga-key" aria-hidden="true">[</kbd>', next: 'Next <kbd class="ga-key" aria-hidden="true">]</kbd>' },
  },
  vite: {
    resolve: { alias: { '@core': path.join(ROOT, 'packages/core/src') } },
  },
})
