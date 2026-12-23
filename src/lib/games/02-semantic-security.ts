import type { Game } from '../games.ts';

// Games for the 02-semantic-security page. Add games here; each id must be unique across all files.
export const games: Game[] = [
	{
		id: 'ss',
		title: 'Semantic security attack game',
		parties: [
			{ id: 'ch', name: 'Challenger' },
			{ id: 'adv', name: 'Adversary' },
		],
		steps: [
			{
				actor: 'ch',
				do: '$k \\xleftarrow{R} \\mathcal{K}$, $b \\xleftarrow{R} \\{0,1\\}$',
				note: 'Stage 1. The challenger (the user of the cipher $(E, D)$) samples a key and a secret bit, both uniformly at random. Neither is revealed to the adversary.',
			},
			{
				actor: 'adv',
				do: 'craft $m_0, m_1 \\in \\mathcal{M}$ with $|m_0| = |m_1|$',
				send: { to: 'ch', msg: '$m_0, m_1$' },
				note: 'The adversary may be randomized. It must pick two messages of the same length, otherwise the length alone would give the bit away.',
			},
			{
				actor: 'ch',
				do: '$c \\leftarrow E(k, m_b)$',
				send: { to: 'adv', msg: '$c$' },
				note: 'Stage 2. The challenger encrypts the message selected by the secret bit and sends the ciphertext. This is the only ciphertext: the game models one-time use of the key.',
			},
			{
				actor: 'adv',
				do: 'analyse $c$, output $g \\in \\{0,1\\}$',
				note: 'Stage 3. The adversary does its analysis and guesses the bit.',
			},
		],
		outcome:
			'The adversary wins if $g = b$. The semantic advantage is $\\mathrm{Adv}_{\\mathrm{Sem}}(\\mathcal E, A) = \\Pr[A \\text{ wins}] - \\tfrac12$. The cipher is $\\varepsilon$-semantically secure if every efficient adversary has advantage at most $\\varepsilon$, and semantically secure if $\\varepsilon$ is negligible.',
	},
	{
		id: 'prg',
		title: 'PRG attack game',
		parties: [
			{ id: 'ch', name: 'Challenger' },
			{ id: 'adv', name: 'Adversary' },
		],
		steps: [
			{
				actor: 'ch',
				do: '$i \\xleftarrow{R} \\{\\mathit{rand}, \\mathit{fake}\\}$',
				note: 'Stage 1. The challenger flips a fair coin to decide which world the adversary is in. $G : S \\to R$ is the PRG under attack.',
			},
			{
				actor: 'ch',
				do: 'if $i = \\mathit{rand}$: $r \\xleftarrow{R} R$. If $i = \\mathit{fake}$: $s \\xleftarrow{R} S$, $r \\leftarrow G(s)$',
				send: { to: 'adv', msg: '$r$' },
				note: 'Either a truly random string of the full output length, or the PRG output of a short random seed. The string $r$ is sent to the adversary.',
			},
			{
				actor: 'adv',
				do: 'analyse $r$, output $g \\in \\{\\mathit{rand}, \\mathit{fake}\\}$',
				note: 'Stage 2. The adversary only sees $r$. It has to decide whether $r$ was sampled uniformly or produced by $G$.',
			},
		],
		outcome:
			'The adversary wins if $g = i$. The advantage is $\\mathrm{Adv}_{\\mathrm{PRG}}(G, A) = \\Pr[A \\text{ wins}] - \\tfrac12$. $G$ is $\\varepsilon$-secure if every efficient adversary has advantage at most $\\varepsilon$, and secure if $\\varepsilon$ is negligible.',
	},
	{
		id: 'prg-copy',
		title: 'Breaking the PRG $G(s) = s \\,\\|\\, s$',
		parties: [
			{ id: 'ch', name: 'Challenger' },
			{ id: 'adv', name: 'Adversary' },
		],
		steps: [
			{
				actor: 'ch',
				do: '$i \\xleftarrow{R} \\{\\mathit{rand}, \\mathit{fake}\\}$',
				note: 'The PRG doubles a 128-bit seed: $G(s) = s \\| s \\in \\{0,1\\}^{256}$. The usual PRG attack game.',
			},
			{
				actor: 'ch',
				do: '$\\mathit{rand}$: $r \\xleftarrow{R} \\{0,1\\}^{256}$. $\\mathit{fake}$: $s \\xleftarrow{R} \\{0,1\\}^{128}$, $r \\leftarrow s \\| s$',
				send: { to: 'adv', msg: '$r$' },
				note: 'A fake string always has two equal halves. A random string has them only by luck.',
			},
			{
				actor: 'adv',
				do: 'if $r[0..127] = r[128..255]$ output $\\mathit{fake}$, else output $\\mathit{rand}$',
				note: 'The adversary compares the two halves. In the fake world it always says fake. In the random world it errs only if the halves happen to be equal, which has probability $2^{-128}$.',
			},
		],
		outcome:
			'$\\Pr[A \\text{ wins}] = \\tfrac12 \\cdot 1 + \\tfrac12 (1 - 2^{-128})$, so the advantage is $\\tfrac12 - 2^{-129}$, almost the maximum $\\tfrac12$. This PRG is broken.',
	},
];
