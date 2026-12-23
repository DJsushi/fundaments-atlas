import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAMES, getGame, validateGame, type Game } from './games.ts';

test('every game is well formed', () => {
	for (const g of GAMES) assert.deepEqual(validateGame(g), [], g.id);
});

test('game ids are unique and findable', () => {
	const ids = GAMES.map((g) => g.id);
	assert.equal(new Set(ids).size, ids.length);
	for (const id of ids) assert.equal(getGame(id)?.id, id);
});

test('validateGame catches broken games', () => {
	const bad: Game = {
		id: 'bad',
		title: 'Bad',
		parties: [
			{ id: 'ch', name: 'C' },
			{ id: 'x', name: 'X' },
			{ id: 'a', name: 'A', inside: 'b' },
			{ id: 'b', name: 'B' },
		],
		steps: [
			{ actor: 'nobody', do: 'x', note: 'n' },
			{ actor: 'ch', send: { to: 'ch', msg: 'm' }, note: 'n' },
			{ actor: 'ch', note: 'n' },
			{ span: 'repeat', actor: 'ch', note: 'n' },
			{ actor: 'ch', do: '$x', note: '' },
		],
		outcome: 'o',
	};
	const errors = validateGame(bad).join('\n');
	for (const needle of ['unknown actor nobody', 'sends to itself', 'needs do or send', 'a span step', 'missing note', 'unbalanced $']) {
		assert.ok(errors.includes(needle), `expected "${needle}" in:\n${errors}`);
	}
});

test('a nested party must be next to its box', () => {
	const g: Game = {
		id: 'nest',
		title: 'Nest',
		parties: [
			{ id: 'b', name: 'B' },
			{ id: 'ch', name: 'C' },
			{ id: 'a', name: 'A', inside: 'b' },
		],
		steps: [{ actor: 'a', do: 'x', note: 'n' }],
		outcome: 'o',
	};
	assert.ok(validateGame(g).some((e) => e.includes('sits between')));
	g.parties = [g.parties[1], g.parties[0], g.parties[2]];
	assert.deepEqual(validateGame(g), []);
});
