import DefaultTheme from 'vitepress/theme-without-fonts'
import type { Theme } from 'vitepress'
import { h, type Component } from 'vue'
import 'katex/dist/katex.min.css'
import './fonts.css'
import './custom.css'
import './print.css'
import './atlas.css'
import StudiedButton from './StudiedButton.vue'
import SidebarMarks from './SidebarMarks.vue'
import ReadingAids from './ReadingAids.vue'
import ExamFilter from './ExamFilter.vue'
import RevealAll from './RevealAll.vue'
import HomePage from './HomePage.vue'
import Checklist from './Checklist.vue'
import LinkPreview from './LinkPreview.vue'
import Practice from './Practice.vue'

// every widgets/<Name>.vue is usable in Markdown as <Name />
const widgets = import.meta.glob<{ default: Component }>('./widgets/*.vue', { eager: true })

export default {
  extends: DefaultTheme,
  Layout: () => h(DefaultTheme.Layout, null, {
    'doc-footer-before': () => h(StudiedButton),
    'sidebar-nav-after': () => h(SidebarMarks),
    'layout-bottom': () => [h(ReadingAids), h(LinkPreview)],
  }),
  enhanceApp({ app }) {
    for (const [name, c] of Object.entries({ ExamFilter, RevealAll, HomePage, Checklist, Practice })) app.component(name, c)
    for (const [file, mod] of Object.entries(widgets)) app.component(file.replace(/^.*\/|\.vue$/g, ''), mod.default)
  },
} satisfies Theme
