import { useState } from 'preact/hooks';
import katex from 'katex';
import { getGame, type Game } from '../../lib/games.ts';
import './GameStepper.css';

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Text with TeX between $…$ to HTML. */
function rich(text: string): string {
	return text
		.split('$')
		.map((part, i) => (i % 2 ? katex.renderToString(part, { throwOnError: false }) : escape(part)))
		.join('');
}

const Rich = ({ text, as: Tag = 'span', class: cls }: { text: string; as?: 'span' | 'p' | 'li'; class?: string }) => (
	<Tag class={cls} dangerouslySetInnerHTML={{ __html: rich(text) }} />
);

interface Row {
	step: number;
	kind: 'do' | 'send' | 'span';
	col: number;
	from?: number;
	to?: number;
	text: string;
}

function layout(game: Game): Row[] {
	const col = (id: string) => game.parties.findIndex((p) => p.id === id);
	const rows: Row[] = [];
	game.steps.forEach((s, step) => {
		if (s.span !== undefined) {
			rows.push({ step, kind: 'span', col: 0, text: s.span });
			return;
		}
		const c = col(s.actor!);
		if (s.do) rows.push({ step, kind: 'do', col: c, text: s.do });
		if (s.send) rows.push({ step, kind: 'send', col: c, from: c, to: col(s.send.to), text: s.send.msg });
	});
	return rows;
}

export default function GameStepper({ game: id }: { game: string }) {
	const game = getGame(id);
	const [current, setCurrent] = useState(0);
	if (!game) return <p class="gs-error">Unknown game "{id}".</p>;

	const rows = layout(game);
	const n = game.parties.length;
	const last = game.steps.length; // current === last means the outcome is shown
	const done = current >= last;

	// Boxes for nested parties: one frame per outer party, spanning it and everything inside it.
	const boxes = game.parties
		.map((p, i) => {
			const inner = game.parties.map((q, j) => (q.inside === p.id ? j : -1)).filter((j) => j >= 0);
			if (inner.length === 0) return null;
			const cols = [i, ...inner];
			return { name: p.name, lo: Math.min(...cols), hi: Math.max(...cols), outer: i };
		})
		.filter((b) => b !== null);

	const state = (step: number) => (step > current ? 'future' : step === current ? 'current' : 'past');

	return (
		<figure class="gs not-content" aria-label={game.title}>
			<figcaption class="gs-title">{game.title}</figcaption>
			<div class="gs-board" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
				{boxes.map((b) => (
					<div
						class="gs-box"
						aria-hidden="true"
						style={{ gridColumn: `${b.lo + 1} / ${b.hi + 2}`, gridRow: `1 / ${rows.length + 2}` }}
					/>
				))}
				{game.parties.map((p, i) => (
					<div class={`gs-party${p.inside ? ' gs-inner' : ''}`} style={{ gridColumn: i + 1, gridRow: 1 }}>
						{p.name}
					</div>
				))}
				{rows.map((r, k) => {
					const st = state(r.step);
					const common = { 'aria-hidden': st === 'future' ? ('true' as const) : undefined };
					const gridRow = k + 2;
					if (r.kind === 'span')
						return (
							<div class={`gs-span gs-${st}`} style={{ gridColumn: `1 / ${n + 1}`, gridRow }} {...common}>
								<Rich text={r.text} />
							</div>
						);
					if (r.kind === 'do')
						return (
							<div class={`gs-do gs-${st}`} style={{ gridColumn: r.col + 1, gridRow }} {...common}>
								<Rich text={r.text} />
							</div>
						);
					const lo = Math.min(r.from!, r.to!);
					const hi = Math.max(r.from!, r.to!);
					const dir = r.to! > r.from! ? 'right' : 'left';
					return (
						<div class={`gs-send gs-${dir} gs-${st}`} style={{ gridColumn: `${lo + 1} / ${hi + 2}`, gridRow, "--span": hi - lo + 1 }} {...common}>
							<Rich text={r.text} class="gs-msg" />
							<span class="gs-line" aria-hidden="true" />
							<span class="gs-sr">
								{game.parties[r.from!].name} sends to {game.parties[r.to!].name}
							</span>
						</div>
					);
				})}
			</div>

			<div class="gs-explain" aria-live="polite">
				{done ? (
					<>
						<Rich as="p" text={game.outcome} class="gs-outcome" />
						{game.analysis && (
							<ol class="gs-analysis">
								{game.analysis.map((line) => (
									<Rich as="li" text={line} />
								))}
							</ol>
						)}
					</>
				) : (
					<Rich as="p" text={game.steps[current].note} />
				)}
			</div>

			<div class="gs-controls">
				<button type="button" onClick={() => setCurrent(Math.max(0, current - 1))} disabled={current === 0}>
					Back
				</button>
				<button type="button" class="gs-primary" onClick={() => setCurrent(Math.min(last, current + 1))} disabled={done}>
					{current === last - 1 ? 'Show outcome' : 'Next step'}
				</button>
				<button type="button" onClick={() => setCurrent(done ? 0 : last)}>
					{done ? 'Start over' : 'Show all'}
				</button>
				<span class="gs-count">{done ? 'Outcome' : `Step ${current + 1} of ${last}`}</span>
			</div>
		</figure>
	);
}
