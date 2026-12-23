import type { Game } from '../games.ts';

// Games for the 09-rsa page. Add games here; each id must be unique across all files.
export const games: Game[] = [
	{
		id: 'pk-semantic',
		title: 'Semantic security attack game, public-key version',
		parties: [
			{ id: 'ch', name: 'Challenger' },
			{ id: 'adv', name: 'Adversary' },
		],
		steps: [
			{
				actor: 'ch',
				do: '$b \\xleftarrow{R} \\{0,1\\}$, $(k_p, k_s) \\leftarrow \\mathrm{Gen}()$',
				send: { to: 'adv', msg: '$k_p$' },
				note: 'Stage 1. The challenger samples the secret bit and a fresh key pair. The only difference from the symmetric game: the public key is handed to the adversary, the secret key is kept.',
			},
			{
				actor: 'adv',
				do: 'craft $m_0, m_1 \\in \\mathcal{M}$ with $|m_0| = |m_1|$',
				send: { to: 'ch', msg: '$m_0, m_1$' },
				note: 'Two messages of the same length. Knowing $k_p$, the adversary can run $E(k_p, \\cdot)$ on anything it likes.',
			},
			{
				actor: 'ch',
				do: '$c \\leftarrow E(k_p, m_b)$',
				send: { to: 'adv', msg: '$c$' },
				note: 'Stage 2. The challenger encrypts one of the two messages.',
			},
			{
				actor: 'adv',
				do: 'analyse $c$, output $g \\in \\{0,1\\}$',
				note: 'Stage 3. The adversary guesses which message was encrypted.',
			},
		],
		outcome:
			'The adversary wins if $g = b$. Its advantage is $\\Pr[\\text{win}] - \\tfrac12$. The scheme is semantically secure if every efficient adversary has negligible advantage.',
	},
	{
		id: 'pk-deterministic',
		title: 'Vanilla RSA is not semantically secure',
		parties: [
			{ id: 'ch', name: 'Challenger' },
			{ id: 'adv', name: 'Adversary' },
		],
		steps: [
			{
				actor: 'ch',
				do: '$b \\xleftarrow{R} \\{0,1\\}$, $((N,e),(N,d)) \\leftarrow \\mathrm{Gen}()$',
				send: { to: 'adv', msg: '$(N, e)$' },
				note: 'The public-key game, played against vanilla RSA, whose encryption $m \\mapsto m^e \\bmod N$ is deterministic.',
			},
			{
				actor: 'adv',
				do: 'pick any $m_0 \\ne m_1$ of equal length',
				send: { to: 'ch', msg: '$m_0, m_1$' },
				note: 'Any two distinct messages will do.',
			},
			{
				actor: 'ch',
				do: '$c \\leftarrow m_b^e \\bmod N$',
				send: { to: 'adv', msg: '$c$' },
				note: 'The challenge ciphertext.',
			},
			{
				actor: 'adv',
				do: '$c_0 \\leftarrow m_0^e \\bmod N$ (by itself); output $g = 0$ if $c = c_0$, else $g = 1$',
				note: 'The adversary encrypts $m_0$ on its own with the public key. Encryption is deterministic, so $c = c_0$ exactly when $b = 0$.',
			},
		],
		outcome:
			'The adversary always wins: advantage $\\tfrac12$, the maximum. In the symmetric setting the adversary has no key and cannot encrypt by itself; here the public key is an encryption oracle for free.',
	},
];
