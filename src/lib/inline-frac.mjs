// Remark plugin: inside inline math ($...$), write simple fractions with a slash.
// KaTeX sets an inline \frac in script size (about 70%), which reads as tiny print in running text.
// \frac{1}{2} -> 1/2, \tfrac{\varepsilon}{2} -> \varepsilon/2. Parentheses are added when the
// fraction touches a factor ("\frac12(x)" -> "(1/2)(x)"). Fractions whose parts are not single
// terms (a+b, nested fractions) keep the \frac. \dfrac is left alone, as are display equations.

// Read one argument at s[i]: {...}, a \command, or one character. Returns [text, end] or null.
function readArg(s, i) {
	while (s[i] === ' ') i++;
	if (i >= s.length) return null;
	if (s[i] === '{') {
		let depth = 0;
		for (let j = i; j < s.length; j++) {
			if (s[j] === '{') depth++;
			else if (s[j] === '}' && --depth === 0) return [s.slice(i + 1, j), j + 1];
		}
		return null;
	}
	if (s[i] === '\\') {
		const m = /^\\([a-zA-Z]+|.)/.exec(s.slice(i));
		return [m[0], i + m[0].length];
	}
	return [s[i], i + 1];
}

// A single term: no top-level operator, relation, comma or space-separated parts, no fraction.
function isTerm(t) {
	if (!t.trim()) return false;
	if (/\\[dt]?frac|\\over|\\sum|\\prod|\\int/.test(t)) return false;
	let depth = 0;
	for (let i = 0; i < t.length; i++) {
		const c = t[i];
		if (c === '{') depth++;
		else if (c === '}') depth--;
		else if (depth === 0) {
			if ('+-=<>,'.includes(c)) return false;
			if (c === '\\') {
				const m = /^\\([a-zA-Z]+)/.exec(t.slice(i));
				if (m && /^(cdot|times|pm|mp|le|leq|ge|geq|ne|neq|oplus|cup|cap|setminus|mid|to|mapsto|quad|qquad)$/.test(m[1]))
					return false;
				if (m) i += m[0].length - 1;
			}
		}
	}
	return true;
}

const OP_AFTER = /^\s*(?:$|[+\-=<>,.;:)\]|}^_!]|\\(?:cdot|times|pm|mp|le|leq|ge|geq|ne|neq|approx|equiv|oplus|right|rbrace|rangle|rvert|rVert|\}|quad|qquad|text\{\s*[,.;]|mod|pmod|bmod|ldots|dots|cdots|to|in|notin|subset|subseteq|mid|land|lor|implies|iff|leftarrow|rightarrow|Leftarrow|Rightarrow|cup|cap)(?![a-zA-Z]))/;
const OP_BEFORE = /(?:^|[+\-=<>,(\[|{^_]|\\(?:cdot|times|pm|mp|le|leq|ge|geq|ne|neq|approx|equiv|oplus|left|lbrace|langle|lvert|lVert|\{|quad|qquad|in|to|mid|cup|cap|Pr|mathbb\{P\}|sum|prod|ldots|cdots|dots))\s*$/;

export function slashFractions(src) {
	let out = '';
	let i = 0;
	const re = /\\t?frac(?![a-zA-Z])/g;
	let m;
	while ((m = re.exec(src))) {
		const a = readArg(src, m.index + m[0].length);
		const b = a && readArg(src, a[1]);
		if (!a || !b) continue;
		// A kept \frac keeps its inner fractions too.
		if (!isTerm(a[0]) || !isTerm(b[0])) {
			re.lastIndex = b[1];
			continue;
		}
		const before = out + src.slice(i, m.index);
		const after = src.slice(b[1]);
		const wrap = !OP_BEFORE.test(before) || !OP_AFTER.test(after);
		const frac = `{${a[0]}}/{${b[0]}}`;
		out = before + (wrap ? `\\left(${frac}\\right)` : frac);
		i = b[1];
		re.lastIndex = b[1];
	}
	return out + src.slice(i);
}

export default function remarkInlineFrac() {
	return (tree) => {
		const visit = (node) => {
			if (node.type === 'inlineMath') {
				const v = slashFractions(node.value);
				if (v !== node.value) {
					node.value = v;
					const kids = node.data?.hChildren;
					if (kids?.[0]?.type === 'text') kids[0].value = v;
				}
			}
			node.children?.forEach(visit);
		};
		visit(tree);
	};
}
