import { test } from 'node:test';
import assert from 'node:assert/strict';
import { glue } from './math-nowrap.mjs';

const math = () => ({ type: "element", tagName: "span", properties: { className: ["katex"] }, children: [{ type: "element", tagName: "span", properties: { className: ["katex-mathml"] }, children: [] }, { type: "element", tagName: "span", properties: { className: ["katex-html"] }, children: [{ type: "element", tagName: "span", properties: { className: ["base"] }, children: [] }] }] });

test('punctuation around inline math is glued to it', () => {
	const p = { type: 'element', tagName: 'p', children: [{ type: 'text', value: 'gives (' }, math(), { type: 'text', value: '). Next' }] };
	glue(p);
	const k = p.children.find((c: any) => c.properties?.className?.includes('katex'));
	const bases = k.children[1].children;
	assert.equal(bases.length, 1);
	assert.deepEqual(bases[0].properties.className, ['math-nowrap']);
	assert.deepEqual(bases[0].children.map((c: any) => c.children[0]?.value ?? 'B'), ['(', 'B', ').']);
	assert.equal(p.children[0].value, 'gives ');
	assert.equal(p.children.at(-1).value, ' Next');
	assert.equal(p.children.filter((c: any) => c.properties?.className?.includes('sr-only')).length, 2);
});

test('math with spaces around is left alone', () => {
	const p = { type: 'element', tagName: 'p', children: [{ type: 'text', value: 'a ' }, math(), { type: 'text', value: ' b' }] };
	glue(p);
	assert.equal(p.children[1].properties.className[0], 'katex');
});

const el = (c: string, kids: any[] = []) => ({ type: 'element', tagName: 'span', properties: { className: [c] }, children: kids });
const t = (v: string) => ({ type: 'text', value: v });

test("bases merge after binary operators, not after relations", async () => {
	// "a = b + c" -> bases [a =] [b +] [c]
	const html = el('katex-html', [el('base', [el('mord', [t('a')]), el('mrel', [t('=')])]), el('base', [el('mord', [t('b')]), el('mbin', [t('+')]), el('mspace')]), el('base', [el('mord', [t('c')])])]);
	const k = el('katex', [el('katex-mathml'), html]);
	const { mergeBases } = await import('./math-nowrap.mjs');
	mergeBases(k);
	assert.equal(html.children.length, 2);
});
