// Security games for the GameStepper widget, as data. Text fields may contain TeX between $…$.
// To add a game: add it to the page's file in ./games/, run `node --test src/lib/*.test.ts` (validateGame checks the structure).

import { games as g1 } from './games/01-perfect-secrecy.ts';
import { games as g2 } from './games/02-semantic-security.ts';
import { games as g3 } from './games/03-block-ciphers.ts';
import { games as g4 } from './games/04-modes.ts';
import { games as g5 } from './games/05-hash-functions.ts';
import { games as g6 } from './games/06-macs.ts';
import { games as g7 } from './games/07-authenticated-encryption.ts';
import { games as g8 } from './games/08-groups.ts';
import { games as g9 } from './games/09-rsa.ts';
import { games as g10 } from './games/10-discrete-log.ts';
import { games as g11 } from './games/11-elliptic-curves.ts';
import { games as g12 } from './games/12-digital-signatures.ts';
import { games as g13 } from './games/13-zero-knowledge.ts';
import { games as g14 } from './games/14-post-quantum.ts';
import { games as g15 } from './games/reductions.ts';

export interface Party {
	id: string;
	name: string;
	/** Id of the party whose box contains this one (a reduction B running adversary A inside it). */
	inside?: string;
}

export interface Step {
	/** Party acting in this step. Omit for a `span` step. */
	actor?: string;
	/** What the actor computes, shown in its column. */
	do?: string;
	/** A message the actor sends to another party, drawn as an arrow. */
	send?: { to: string; msg: string };
	/** A line across all columns, e.g. "repeat for $j = 1, \dots, q$". */
	span?: string;
	/** Explanation shown while this step is the current one. */
	note: string;
}

export interface Game {
	id: string;
	title: string;
	parties: Party[];
	steps: Step[];
	/** Who wins, shown after the last step. */
	outcome: string;
	/** For reductions: the probability analysis, one line per item, shown after the outcome. */
	analysis?: string[];
}

// One file per page in ./games/, so page writers never edit the same file.
export const GAMES: Game[] = [...g1, ...g2, ...g3, ...g4, ...g5, ...g6, ...g7, ...g8, ...g9, ...g10, ...g11, ...g12, ...g13, ...g14, ...g15, ];

export function getGame(id: string): Game | undefined {
	return GAMES.find((g) => g.id === id);
}

/** Returns a list of problems; empty means the game is well formed. */
export function validateGame(game: Game): string[] {
	const errors: string[] = [];
	const ids = game.parties.map((p) => p.id);
	if (new Set(ids).size !== ids.length) errors.push(`${game.id}: duplicate party ids`);
	game.parties.forEach((p, i) => {
		if (p.inside === undefined) return;
		const outer = ids.indexOf(p.inside);
		if (outer < 0) errors.push(`${game.id}: party ${p.id} is inside unknown party ${p.inside}`);
		// The box is drawn over consecutive columns, so every party between the outer one and this one must be inside it too.
		const [lo, hi] = outer < i ? [outer, i] : [i, outer];
		for (let c = lo + 1; c < hi; c++) {
			if (game.parties[c].inside !== p.inside)
				errors.push(`${game.id}: party ${game.parties[c].id} sits between ${p.inside} and ${p.id} but is not inside ${p.inside}`);
		}
	});
	if (game.steps.length === 0) errors.push(`${game.id}: no steps`);
	game.steps.forEach((s, i) => {
		const where = `${game.id} step ${i}`;
		if (!s.note) errors.push(`${where}: missing note`);
		if (s.span !== undefined) {
			if (s.actor || s.do || s.send) errors.push(`${where}: a span step has no actor, do or send`);
			return;
		}
		if (!s.actor || !ids.includes(s.actor)) errors.push(`${where}: unknown actor ${s.actor}`);
		if (!s.do && !s.send) errors.push(`${where}: needs do or send`);
		if (s.send) {
			if (!ids.includes(s.send.to)) errors.push(`${where}: unknown receiver ${s.send.to}`);
			if (s.send.to === s.actor) errors.push(`${where}: sends to itself`);
			if (!s.send.msg) errors.push(`${where}: empty message`);
		}
	});
	const all = [game.title, game.outcome, ...(game.analysis ?? []), ...game.steps.flatMap((s) => [s.do, s.span, s.note, s.send?.msg])];
	for (const t of all) {
		if (t && (t.split('$').length - 1) % 2 !== 0) errors.push(`${game.id}: unbalanced $ in "${t}"`);
	}
	return errors;
}
