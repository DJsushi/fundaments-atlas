import type { Game } from '../games.ts';

// Games for the 12-digital-signatures page. Add games here; each id must be unique across all files.
export const games: Game[] = [
	{
		id: 'sig',
		title: 'Existential forgery attack game',
		parties: [
			{ id: 'ch', name: 'Challenger' },
			{ id: 'adv', name: 'Adversary' },
		],
		steps: [
			{
				actor: 'ch',
				do: '$(k_p, k_s) \\leftarrow \\mathrm{Gen}()$',
				send: { to: 'adv', msg: '$k_p$' },
				note: 'Stage 1. The challenger generates a key pair and publishes the public key. Unlike the MAC game, the adversary sees $k_p$, because it is public. The secret key $k_s$ stays with the challenger.',
			},
			{
				actor: 'adv',
				do: 'choose $N \\in \\mathbb{N}$',
				send: { to: 'ch', msg: '$N$' },
				note: 'The adversary announces how many signatures it wants to see.',
			},
			{ span: 'repeat for $i = 1, \\dots, N$', note: 'Stage 2: the information-gathering rounds.' },
			{
				actor: 'adv',
				do: 'craft $m_i \\in \\mathcal{M}$',
				send: { to: 'ch', msg: '$m_i$' },
				note: 'Any message, chosen adaptively: it may depend on all earlier signatures. This is the "chosen message attack".',
			},
			{
				actor: 'ch',
				do: '$\\sigma_i \\leftarrow S(k_s, m_i)$',
				send: { to: 'adv', msg: '$\\sigma_i$' },
				note: 'The challenger signs with the secret key. Signing may be randomized.',
			},
			{ span: 'end repeat', note: 'All rounds use the same key pair.' },
			{
				actor: 'adv',
				do: 'craft $(m, \\sigma) \\in \\mathcal{M} \\times \\mathrm{Sg}$ with $m \\notin \\{m_1, \\dots, m_N\\}$',
				send: { to: 'ch', msg: '$m, \\sigma$' },
				note: 'Stage 3. The forgery: a new message and a signature for it. The message may be meaningless (existential forgery), but it must not be one the challenger signed.',
			},
			{
				actor: 'ch',
				do: '$r \\leftarrow V(k_p, m, \\sigma)$',
				note: 'The challenger runs the public verification algorithm on the forgery.',
			},
		],
		outcome:
			'The adversary wins if $r = \\mathrm{true}$. Its advantage $\\mathrm{Adv}_{\\mathrm{Sig}}(\\mathcal{D}s, A)$ is the probability of winning, and $\\mathcal{D}s$ is $\\varepsilon$-secure if every efficient adversary has advantage at most $\\varepsilon$.',
	},
	{
		id: 'sig-textbook-rsa',
		title: 'Forging textbook RSA signatures (no hash)',
		parties: [
			{ id: 'ch', name: 'Challenger' },
			{ id: 'adv', name: 'Adversary' },
		],
		steps: [
			{
				actor: 'ch',
				do: 'RSA keys: $k_p = (N, e)$, $k_s = d$. Signing: $\\sigma = m^d \\bmod N$. Verifying: $\\sigma^e \\equiv m \\pmod N$.',
				send: { to: 'adv', msg: '$k_p$' },
				note: 'Full domain hash with the hash left out. All arithmetic is modulo $N$.',
			},
			{
				actor: 'adv',
				do: 'choose $N_{\\mathrm{rounds}} = 1$ and an arbitrary message $M$',
				send: { to: 'ch', msg: '$M$' },
				note: 'One round of information gathering is enough.',
			},
			{
				actor: 'ch',
				do: '$\\sigma = M^d$',
				send: { to: 'adv', msg: '$\\sigma = M^d$' },
				note: 'The adversary does not learn $d$, and cannot easily compute it from $M^d$.',
			},
			{
				actor: 'adv',
				do: 'compute $M^2$ and $\\sigma^2$ by squaring',
				send: { to: 'ch', msg: '$(M^2,\; \\sigma^2)$' },
				note: 'The new message $M^2$ differs from $M$ (unless $M^2 \\equiv M$, which the adversary avoids by choosing $M$ suitably).',
			},
			{
				actor: 'ch',
				do: 'check $(\\sigma^2)^e = M^{2ed} = (M^{ed})^2 = M^2$',
				note: 'Since $ed \\equiv 1$ in the exponent, the check holds: the forgery verifies. Signatures multiply along with messages, and the adversary only did arithmetic.',
			},
		],
		outcome:
			'The adversary wins after one signing query. With the full domain hash $\\sigma = h(m)^d$ the trick fails: the squared signature would be $(h(M)^2)^d$, but a valid signature on $M^2$ must be $h(M^2)^d$, and in general $h(M^2) \\ne h(M)^2$. A short hash is still dangerous if the adversary can find messages with $h(M_1) = h(M_2)\\,h(M_3)$.',
	},
	{
		id: 'sig-schnorr-reuse',
		title: 'Schnorr signatures: reused ephemeral key',
		parties: [
			{ id: 'ch', name: 'Signer' },
			{ id: 'adv', name: 'Forger' },
		],
		steps: [
			{
				actor: 'ch',
				do: 'secret key $k$, public key $\\kappa = b^k$. A broken signer uses the same $r$ for every signature.',
				send: { to: 'adv', msg: '$\\kappa$' },
				note: 'Schnorr signing: $z = k \\cdot h(m \\,\\|\\, b^r) + r \\pmod q$, output $(b^r, z)$. The ephemeral key $r$ must be fresh and random every time.',
			},
			{
				actor: 'adv',
				send: { to: 'ch', msg: '$M_1$' },
				note: 'The forger asks for signatures on two different messages.',
			},
			{
				actor: 'ch',
				do: '$z_1 = k\\,h(M_1 \\| b^r) + r$',
				send: { to: 'adv', msg: '$(b^r, z_1)$' },
				note: 'The commitment $\\rho = b^r$ is the same in both signatures, which also shows that $r$ was reused.',
			},
			{
				actor: 'adv',
				send: { to: 'ch', msg: '$M_2$' },
				note: 'A second message.',
			},
			{
				actor: 'ch',
				do: '$z_2 = k\\,h(M_2 \\| b^r) + r$',
				send: { to: 'adv', msg: '$(b^r, z_2)$' },
				note: 'Now the forger holds two linear equations in the two unknowns $k$ and $r$.',
			},
			{
				actor: 'adv',
				do: '$k = (z_1 - z_2)\\,\\bigl(h(M_1 \\| \\rho) - h(M_2 \\| \\rho)\\bigr)^{-1} \\pmod q$',
				note: 'Subtracting cancels $r$. Everything in the denominator is computable from public data. The forger now knows the secret key and can sign anything.',
			},
		],
		outcome:
			'The secret key is recovered from two signatures. A counter as the ephemeral key (unique but predictable) does not help: the forger still gets a system of linear equations. The ephemeral key must be random, and the same weakness holds for DSA and ECDSA (the PlayStation 3 exploit).',
	},
];
