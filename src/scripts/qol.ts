// Quality-of-life features. State lives in localStorage under "atlas:*"; without JS everything stays absent.
const get = (k: string): string | null => {
	try { return localStorage.getItem('atlas:' + k); } catch { return null; }
};
const set = (k: string, v: string) => {
	try { localStorage.setItem('atlas:' + k, v); } catch { /* private mode: state just won't persist */ }
};
const $ = <T extends Element>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const $$ = <T extends Element>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];
const norm = (p: string) => p.replace(/\/+$/, '') || '/';
const here = norm(location.pathname);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- Studied tracking ----
const readStudied = (): Set<string> => {
	try { return new Set(JSON.parse(get('studied') || '[]')); } catch { return new Set(); }
};
const studied = readStudied();
const saveStudied = () => set('studied', JSON.stringify([...studied]));
const check = () => {
	const s = document.createElement('span');
	s.className = 'qol-check';
	s.setAttribute('role', 'img');
	s.setAttribute('aria-label', 'studied');
	s.textContent = '✓';
	return s;
};
function markLinks(root: ParentNode, selector: string) {
	for (const a of $$<HTMLAnchorElement>(selector, root)) {
		const done = studied.has(norm(new URL(a.href, location.href).pathname));
		const has = $(':scope > .qol-check', a);
		if (done && !has) a.append(check());
		if (!done && has) has.remove();
	}
}
const refreshSidebar = () => markLinks(document, 'nav.sidebar a[href]');
refreshSidebar();

const btn = $<HTMLButtonElement>('.qol-studied');
if (btn) {
	const paint = () => {
		const on = studied.has(here);
		btn.textContent = on ? '✓ Studied (click to undo)' : 'Mark as studied';
		btn.classList.toggle('on', on);
	};
	btn.hidden = false;
	paint();
	btn.addEventListener('click', () => {
		studied.has(here) ? studied.delete(here) : studied.add(here);
		saveStudied();
		paint();
		refreshSidebar();
	});
}

// Landing page: progress line and checks in the topic list.
const list = $('.home-cols ol');
if (list) {
	const links = $$<HTMLAnchorElement>('a', list);
	const n = links.filter((a) => studied.has(norm(new URL(a.href).pathname))).length;
	const p = document.createElement('div');
	p.className = 'qol-progress';
	p.innerHTML = `<p>You have studied ${n} of ${links.length} topics</p><div role="progressbar" aria-label="Topics studied" aria-valuemin="0" aria-valuemax="${links.length}" aria-valuenow="${n}"><span style="width:${(100 * n) / links.length}%"></span></div>`;
	list.before(p);
	markLinks(list, 'a');
}

// ---- Exam filter ----
const content = $('.sl-markdown-content');
const filter = $('.qol-filter');
if (content && filter) {
	const wrappers = $$<HTMLElement>('.sl-heading-wrapper', content);
	const level = (w: Element) => +(w.className.match(/level-h(\d)/)?.[1] ?? 9);
	const covered = new Set<Element>();
	const sections: { els: Element[]; btn: HTMLButtonElement }[] = [];
	for (const w of wrappers) {
		if (covered.has(w)) continue;
		const first = w.nextElementSibling;
		const tag = first?.matches('.exam-tag') ? first : first?.firstElementChild?.matches('.exam-tag') ? first.firstElementChild : null;
		if (!first || !tag?.classList.contains('skip')) continue;
		const els: Element[] = [];
		for (let e = first.nextElementSibling; e && !(e.classList.contains('sl-heading-wrapper') && level(e) <= level(w)); e = e.nextElementSibling) els.push(e);
		if (!els.length) continue;
		els.forEach((e) => covered.add(e));
		const b = document.createElement('button');
		b.type = 'button';
		b.className = 'qol-show';
		b.hidden = true;
		b.setAttribute('aria-expanded', 'false');
		b.textContent = 'Show section';
		const name = w.querySelector('h1,h2,h3,h4')?.textContent ?? '';
		b.setAttribute('aria-label', `Show section: ${name}`);
		first.after(b);
		const s = { els, btn: b };
		b.addEventListener('click', () => {
			const open = b.getAttribute('aria-expanded') !== 'true';
			els.forEach((e) => e.toggleAttribute('data-qol-collapsed', !open));
			b.setAttribute('aria-expanded', String(open));
			b.textContent = open ? 'Hide section' : 'Show section';
			b.setAttribute('aria-label', `${open ? 'Hide' : 'Show'} section: ${name}`);
		});
		sections.push(s);
	}
	if (sections.length) {
		filter.hidden = false;
		const buttons = $$<HTMLButtonElement>('button', filter);
		const apply = (mode: string) => {
			set('filter', mode);
			buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
			for (const s of sections) {
				s.btn.hidden = mode !== 'must';
				s.btn.setAttribute('aria-expanded', 'false');
				s.btn.textContent = 'Show section';
				s.els.forEach((e) => e.toggleAttribute('data-qol-collapsed', mode === 'must'));
			}
		};
		buttons.forEach((b) => b.addEventListener('click', () => apply(b.dataset.mode!)));
		apply(get('filter') === 'must' ? 'must' : 'all');
	}
}

// ---- Self-check: reveal / hide all answers ----
const sc = $('.sl-markdown-content h2[id^="self-check"]')?.closest('.sl-heading-wrapper');
if (sc) {
	const ds: HTMLDetailsElement[] = [];
	for (let e = sc.nextElementSibling; e && !e.matches('.sl-heading-wrapper.level-h2'); e = e.nextElementSibling) {
		if (e instanceof HTMLDetailsElement) ds.push(e);
		else ds.push(...$$<HTMLDetailsElement>('details', e));
	}
	if (ds.length) {
		const b = document.createElement('button');
		b.type = 'button';
		b.className = 'qol-reveal';
		const paint = () => (b.textContent = ds.every((d) => d.open) ? 'Hide all' : 'Reveal all answers');
		paint();
		b.addEventListener('click', () => {
			const open = !ds.every((d) => d.open);
			ds.forEach((d) => (d.open = open));
			paint();
		});
		ds.forEach((d) => d.addEventListener('toggle', paint));
		const first = sc.nextElementSibling;
		(first?.matches('.exam-tag') || first?.firstElementChild?.matches('.exam-tag') ? first! : sc).after(b);
	}
}

// ---- Reading progress and back-to-top ----
const bar = $<HTMLElement>('.qol-reading span');
const top = $<HTMLButtonElement>('.qol-top');
const main = $('main');
let raf = 0;
const onScroll = () => {
	raf = 0;
	if (bar && main) {
		const r = main.getBoundingClientRect();
		const total = r.height - innerHeight;
		bar.style.transform = `scaleX(${total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 0})`;
	}
	if (top) top.hidden = scrollY < innerHeight * 1.5;
};
addEventListener('scroll', () => (raf ||= requestAnimationFrame(onScroll)), { passive: true });
addEventListener('resize', onScroll);
onScroll();
top?.addEventListener('click', () => {
	scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
	$<HTMLElement>('.site-title, header a')?.focus({ preventScroll: true });
});

// ---- Keyboard ----
const keys = $('.qol-keys');
if (keys) keys.hidden = false;
addEventListener('keydown', (e) => {
	if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
	const t = e.target as HTMLElement;
	if (t.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])') || $('dialog[open]')) return;
	if (e.key === '[' || e.key === ']') {
		const a = $<HTMLAnchorElement>(`.pagination-links a[rel="${e.key === '[' ? 'prev' : 'next'}"]`);
		if (a) { e.preventDefault(); location.href = a.href; }
	} else if (e.key === '/') {
		const s = $<HTMLButtonElement>('button[data-open-modal]');
		if (s && !s.disabled) { e.preventDefault(); s.click(); }
	}
});

// ---- Print: open all <details>, switch to the light theme ----
let printState: { open: HTMLDetailsElement[]; theme?: string } | null = null;
addEventListener('beforeprint', () => {
	const closed = $$<HTMLDetailsElement>('details:not([open])').filter((d) => !d.closest('nav.sidebar'));
	closed.forEach((d) => (d.open = true));
	printState = { open: closed, theme: document.documentElement.dataset.theme };
	document.documentElement.dataset.theme = 'light';
});
addEventListener('afterprint', () => {
	if (!printState) return;
	printState.open.forEach((d) => (d.open = false));
	if (printState.theme) document.documentElement.dataset.theme = printState.theme;
	printState = null;
});
