import type { Game } from '../games.ts';

// Games for the 06-macs page.
export const games: Game[] = [
	{
		id: 'mac',
		title: 'Existential forgery attack game',
		parties: [
			{ id: 'ch', name: 'Challenger' },
			{ id: 'adv', name: 'Adversary' },
		],
		steps: [
			{
				actor: 'ch',
				do: '$k \\xleftarrow{R} \\mathcal{K}$',
				note: 'The challenger samples a key uniformly at random and keeps it secret. There is no secret bit: the adversary does not guess anything, it must produce something.',
			},
			{
				actor: 'adv',
				do: 'choose $N \\in \\mathbb{N}$',
				send: { to: 'ch', msg: '$N$' },
				note: 'The adversary announces the number of rounds it wants to play.',
			},
			{ span: 'repeat for $i = 1, \\dots, N$', note: 'The signing rounds.' },
			{
				actor: 'adv',
				do: 'craft $m_i \\in \\mathcal{M}$',
				send: { to: 'ch', msg: '$m_i$' },
				note: 'Any message, chosen adaptively: it may depend on all earlier tags. This is the "chosen message" part of the attack.',
			},
			{
				actor: 'ch',
				do: '$t_i \\leftarrow S(k, m_i)$',
				send: { to: 'adv', msg: '$t_i$' },
				note: 'The challenger signs the message and returns the tag. If $S$ is randomized, a repeated message may get a different tag.',
			},
			{ span: 'end repeat', note: 'After $N$ rounds the adversary holds $N$ valid message and tag pairs.' },
			{
				actor: 'adv',
				do: 'craft a new pair $(m_{N+1}, t_{N+1})$',
				send: { to: 'ch', msg: '$m_{N+1}, t_{N+1}$' },
				note: 'The forgery. It must be a pair the adversary has not seen. The message may be new, or an old message with a new valid tag (possible when signing is randomized). Replaying a seen pair is excluded because it is trivial.',
			},
			{
				actor: 'ch',
				do: '$r \\leftarrow V(k, m_{N+1}, t_{N+1})$',
				note: 'The challenger verifies the forgery with the secret key.',
			},
		],
		outcome:
			'The adversary wins if $r = \\mathrm{true}$. Its advantage is $\\mathrm{Adv}_{\\mathrm{EF}}(\\mathrm{MAC}, A) = \\Pr[A \\text{ wins}]$, with no $-\\tfrac12$: guessing a tag at random succeeds only with a negligible probability. The MAC is $\\varepsilon$-secure if every efficient adversary has advantage at most $\\varepsilon$.',
	},
	{
		id: 'cbc-mac-forgery',
		title: 'Forging vanilla CBC-MAC with one query',
		parties: [
			{ id: 'ch', name: 'Challenger' },
			{ id: 'adv', name: 'Adversary' },
		],
		steps: [
			{
				actor: 'ch',
				do: '$k \\xleftarrow{R} \\mathcal{K}$',
				note: 'Vanilla CBC-MAC: $IV = 0$, run the CBC chain with the block cipher $E(k, \\cdot)$ and output the last block as the tag. Messages are whole blocks.',
			},
			{ actor: 'adv', send: { to: 'ch', msg: '$N = 1$' }, note: 'One round is enough.' },
			{
				actor: 'adv',
				send: { to: 'ch', msg: '$m_1 = 0^\\ell$' },
				note: 'Query the single all-zero block.',
			},
			{
				actor: 'ch',
				do: '$t_1 = E(k, 0^\\ell \\oplus 0^\\ell)$',
				send: { to: 'adv', msg: '$t_1 = E(k, 0^\\ell)$' },
				note: 'The adversary does not know $k$, but it knows $t_1$ is the encryption of the zero block.',
			},
			{
				actor: 'adv',
				do: 'forge on $m_2 = 0^\\ell \\,\\|\\, t_1$ with tag $t_1$',
				send: { to: 'ch', msg: '$m_2 = 0^\\ell \\| t_1,\\; t_2 = t_1$' },
				note: 'A two-block message. This is not a pair the adversary has seen. Note that the queried message $0^\\ell$ is a proper prefix of it.',
			},
			{
				actor: 'ch',
				do: 'chain: $y_1 = E(k, 0^\\ell) = t_1$, then $y_2 = E(k, y_1 \\oplus t_1) = E(k, 0^\\ell) = t_1$',
				note: 'The second block cancels the first chain value, so the input of the last block cipher call is the zero block again. The computed tag is $t_1$.',
			},
		],
		outcome:
			'The forgery is accepted with probability 1 after a single query. The only weakness used is that the forged message extends a queried one, so the attack is not prefix-free. Vanilla CBC-MAC is secure against prefix-free adversaries only.',
	},
];
