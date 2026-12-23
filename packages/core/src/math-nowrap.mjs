// Rehype plugin, after rehype-katex. Two jobs for inline math:
// 1. KaTeX lets a formula break after every relation and every binary operator. Keep the breaks
//    after relations (=, <=, ...) and drop the ones after +, -, xor, dot, so "1/2 + e" stays on one
//    line; a segment longer than MAX_SEGMENT characters still breaks, so long polynomials wrap.
// 2. Glue the punctuation that touches the formula to it, so a sentence-final "." or an opening
//    "(" never lands on another line: "(<math>)." -> <span class="math-nowrap">(<math>).</span>.
const MAX_SEGMENT = 28;
const LEAD = /[(\[“‘"]+$/;
const TRAIL = /^[.,;:!?)\]”’"]+/;

const cls = (n) => (n?.type === 'element' && n.properties?.className) || [];
const isInlineMath = (n) => cls(n).includes('katex');
const text = (n) => (n.type === 'text' ? n.value : (n.children || []).map(text).join(''));

// Class of the atom a .base ends with, skipping trailing spacing.
function endsWith(base) {
	for (let i = base.children.length - 1; i >= 0; i--) {
		const c = cls(base.children[i]);
		if (!c.includes('mspace')) return c;
	}
	return [];
}

export function mergeBases(katex) {
	const html = katex.children?.find((n) => cls(n).includes('katex-html'));
	if (!html) return;
	const out = [];
	let len = 0;
	for (const n of html.children) {
		const prev = out[out.length - 1];
		const isBase = cls(n).includes('base');
		const t = text(n).length;
		if (isBase && prev && cls(prev).includes('base') && endsWith(prev).includes('mbin') && len + t <= MAX_SEGMENT) {
			prev.children.push(...n.children);
			len += t;
		} else {
			out.push(n);
			len = t;
		}
	}
	html.children = out;
}

export function glue(parent) {
	const kids = parent.children;
	if (!kids) return;
	for (let i = 0; i < kids.length; i++) {
		const n = kids[i];
		if (!isInlineMath(n)) {
			glue(n);
			continue;
		}
		mergeBases(n);
		const prev = kids[i - 1];
		const next = kids[i + 1];
		const lead = prev?.type === 'text' && LEAD.exec(prev.value);
		const trail = next?.type === 'text' && TRAIL.exec(next.value);
		if (!lead && !trail) continue;
		// Chrome lets a line break after the formula when the formula itself may wrap, whatever its
		// wrapper says. So the punctuation goes inside the KaTeX markup, in one no-break span with the
		// first or last segment. That markup is aria-hidden: a hidden copy outside keeps it for screen readers.
		const html = n.children.find((c) => cls(c).includes('katex-html'));
		const bases = html.children;
		const punct = (v) => ({ type: 'element', tagName: 'span', properties: { className: ['math-punct'] }, children: [{ type: 'text', value: v }] });
		const sr = (v) => ({ type: 'element', tagName: 'span', properties: { className: ['sr-only'] }, children: [{ type: 'text', value: v }] });
		const nowrap = (kids) => ({ type: 'element', tagName: 'span', properties: { className: ['math-nowrap'] }, children: kids });
		if (lead) {
			prev.value = prev.value.slice(0, lead.index);
			bases[0] = nowrap([punct(lead[0]), bases[0]]);
			kids.splice(i, 0, sr(lead[0]));
			i++;
		}
		if (trail) {
			next.value = next.value.slice(trail[0].length);
			const last = bases.length - 1;
			bases[last] = cls(bases[last]).includes('math-nowrap') ? (bases[last].children.push(punct(trail[0])), bases[last]) : nowrap([bases[last], punct(trail[0])]);
			kids.splice(i + 1, 0, sr(trail[0]));
			i++;
		}
	}
}

export default function rehypeMathNowrap() {
	return (tree) => glue(tree);
}
