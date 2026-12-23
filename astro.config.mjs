// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import preact from '@astrojs/preact';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import remarkInlineFrac from './src/lib/inline-frac.mjs';
import rehypeMathNowrap from './src/lib/math-nowrap.mjs';

export default defineConfig({
	site: 'https://applied.gaens.dev',
	// Separate output and cache dirs let several agents build at once: ATLAS_OUT=.builds/<name> npm run build (must stay on this disk).
	outDir: process.env.ATLAS_OUT || './dist',
	cacheDir: process.env.ATLAS_CACHE || './node_modules/.astro',
	markdown: {
		remarkPlugins: [remarkMath, remarkInlineFrac],
		rehypePlugins: [rehypeKatex, rehypeMathNowrap],
	},
	integrations: [
		starlight({
			title: 'IA174 Atlas',
			description: 'Study atlas for IA174 Fundamentals of Cryptography: every topic, what the exam expects, and what the lectures added to the slides.',
			components: {
				Hero: './src/components/Hero.astro',
				Footer: './src/components/Footer.astro',
				PageTitle: './src/components/PageTitle.astro',
			},
			customCss: [
				'@fontsource-variable/source-serif-4/opsz.css',
				'@fontsource-variable/source-serif-4/opsz-italic.css',
				'@fontsource-variable/inter',
				'@fontsource/ibm-plex-mono/400.css',
				'@fontsource/ibm-plex-mono/500.css',
				'katex/dist/katex.min.css',
				'./src/styles/theme.css',
				'./src/styles/qol.css',
			],
			sidebar: [
				{ label: 'Exam guide', slug: 'exam-guide' },
				{ label: 'Topics', items: [{ autogenerate: { directory: 'topics' } }] },
				{
					label: 'Exam prep',
					items: [
						{ slug: 'exam/reductions' },
						{ slug: 'exam/homeworks' },
						{ label: 'Worksheets', collapsed: true, items: [{ autogenerate: { directory: 'exam/worksheets' } }] },
						{ slug: 'exam/glossary' },
					],
				},
			],
		}),
		preact(),
	],
});
