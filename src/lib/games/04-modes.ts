import type { Game } from '../games.ts';

// Games used on the modes-of-operation page.
export const games: Game[] = [
	{
		id: 'cpa',
		title: 'CPA attack game',
		parties: [
			{ id: 'ch', name: 'Challenger' },
			{ id: 'adv', name: 'Adversary' },
		],
		steps: [
			{
				actor: 'ch',
				do: '$k \\xleftarrow{R} \\mathcal{K}$, $b \\xleftarrow{R} \\{0,1\\}$',
				note: 'Stage 1. The challenger samples a key and a secret bit, both uniformly at random. The adversary sees neither.',
			},
			{
				actor: 'adv',
				do: 'choose $q \\in \\mathbb{N}$',
				send: { to: 'ch', msg: '$q$' },
				note: 'The adversary announces how many rounds it wants to play.',
			},
			{ span: 'repeat for $j = 1, \\dots, q$', note: 'Stage 2: the rounds.' },
			{
				actor: 'adv',
				do: 'craft $m_0^j, m_1^j \\in \\mathcal{M}$ with $|m_0^j| = |m_1^j|$',
				send: { to: 'ch', msg: '$m_0^j, m_1^j$' },
				note: 'Any two messages of the same length. The adversary may use the ciphertexts from earlier rounds to choose them.',
			},
			{
				actor: 'ch',
				do: '$c^j \\leftarrow E(k, m_b^j)$',
				send: { to: 'adv', msg: '$c^j$' },
				note: 'The challenger encrypts the message picked by the same bit $b$ in every round: the adversary always gets the left messages, or always the right ones.',
			},
			{ span: 'end repeat', note: 'All $q$ rounds are played with the same key $k$ and the same bit $b$.' },
			{
				actor: 'adv',
				do: 'analyse $c^1, \\dots, c^q$, output $g \\in \\{0,1\\}$',
				note: 'Stage 3. The adversary guesses which side was encrypted.',
			},
		],
		outcome:
			'The adversary wins if $g = b$. Its CPA advantage measures how far its winning probability is from $\\tfrac12$. The cipher is CPA secure if every efficient adversary has negligible advantage.',
	},
	{
		id: 'cpa-deterministic',
		title: 'Why no deterministic cipher is CPA secure',
		parties: [
			{ id: 'ch', name: 'Challenger' },
			{ id: 'adv', name: 'Adversary' },
		],
		steps: [
			{
				actor: 'ch',
				do: '$k \\xleftarrow{R} \\mathcal{K}$, $b \\xleftarrow{R} \\{0,1\\}$',
				note: 'The usual CPA game. The cipher $E$ is deterministic: the same key and message always give the same ciphertext.',
			},
			{ actor: 'adv', send: { to: 'ch', msg: '$q = 2$' }, note: 'Two rounds are enough.' },
			{
				actor: 'adv',
				send: { to: 'ch', msg: '$m_0^1 = m_1^1 = m$' },
				note: 'Round 1: both messages are the same $m$, so whatever $b$ is, the adversary learns $E(k, m)$.',
			},
			{ actor: 'ch', send: { to: 'adv', msg: '$c^1 = E(k, m)$' }, note: 'This is the encryption of $m$, for either value of $b$.' },
			{
				actor: 'adv',
				send: { to: 'ch', msg: "$m_0^2 = m,\\; m_1^2 = m'$" },
				note: "Round 2: $m$ on the left, a different message $m'$ of the same length on the right.",
			},
			{ actor: 'ch', send: { to: 'adv', msg: '$c^2 = E(k, m_b^2)$' }, note: "Either $E(k, m)$ or $E(k, m')$." },
			{
				actor: 'adv',
				do: 'output $g = 0$ if $c^1 = c^2$, else $g = 1$',
				note: "If $b = 0$, then $c^2 = E(k, m) = c^1$. If $b = 1$, then $c^2 = E(k, m') \\neq c^1$, because two different messages cannot encrypt to the same ciphertext under one key, or decryption would fail.",
			},
		],
		outcome:
			'The adversary always wins, so its advantage is $\\tfrac12$, the largest possible. The fix is to make encryption randomized (CBC or CTR with a random IV) or nonce-based.',
	},
	{
		id: 'cpa-nonce',
		title: 'CPA attack game for nonce-based ciphers',
		parties: [
			{ id: 'ch', name: 'Challenger' },
			{ id: 'adv', name: 'Adversary' },
		],
		steps: [
			{
				actor: 'ch',
				do: '$k \\xleftarrow{R} \\mathcal{K}$, $b \\xleftarrow{R} \\{0,1\\}$',
				note: 'The cipher is nonce-based: $E : \\mathcal{K} \\times \\mathcal{N} \\times \\mathcal{M} \\to \\mathcal{C}$. As in the plain CPA game, the challenger samples a key and a secret bit and tells the adversary neither.',
			},
			{
				actor: 'adv',
				do: 'choose the number of rounds $N$',
				send: { to: 'ch', msg: '$N$' },
				note: 'The adversary announces how many rounds it wants to play.',
			},
			{ span: 'repeat for $i = 1, \\dots, N$', note: 'The rounds.' },
			{
				actor: 'adv',
				do: 'craft $m_{i,0}, m_{i,1}$ with $|m_{i,0}| = |m_{i,1}|$ and a nonce $\\nu_i \\in \\mathcal{N} \\setminus \\{\\nu_1, \\dots, \\nu_{i-1}\\}$',
				send: { to: 'ch', msg: '$m_{i,0}, m_{i,1}, \\nu_i$' },
				note: 'Adaptive, as before: the choice may depend on all earlier ciphertexts. New here: the adversary also picks the nonce, any value it has not used in an earlier round. So nonces may be predictable, even adversary-chosen, but they never repeat.',
			},
			{
				actor: 'ch',
				do: '$c_i \\leftarrow E(k, \\nu_i, m_{i,b})$',
				send: { to: 'adv', msg: '$c_i$' },
				note: 'The challenger encrypts the message picked by the same bit $b$ under the nonce the adversary supplied. The nonce is public: the adversary knows it, and in practice it is sent or agreed in the open.',
			},
			{ span: 'end repeat', note: 'All $N$ rounds use the same key $k$ and the same bit $b$.' },
			{
				actor: 'adv',
				do: 'analyse $c_1, \\dots, c_N$, output a guess $g \\in \\{0,1\\}$',
				note: 'The adversary guesses $b$. Reusing a nonce is forbidden in the game, so an adversary that reuses one is not playing it.',
			},
		],
		outcome:
			'The adversary wins if $g = b$. Its NCPA advantage is its winning probability minus $\\tfrac12$, and the cipher is nonce-based CPA secure if every efficient adversary has negligible advantage. Compared with the plain CPA game, the only changes are the nonce in each round and the rule that nonces are pairwise distinct.',
	},
];
