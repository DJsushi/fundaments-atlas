import type { Game } from '../games.ts';

// Games for the reductions cookbook (exam/reductions). Each is a reduction: the adversary B runs inside the reduction A.
// Columns: the challenger of the game A plays, then A, then B (drawn inside A's box).
export const games: Game[] = [
	{
		id: 'red-prg-ss',
		title: 'Reduction: a secure PRG gives a semantically secure stream cipher',
		parties: [
			{ id: 'ch', name: 'PRG challenger' },
			{ id: 'red', name: 'A (PRG adversary)' },
			{ id: 'b', name: 'B (cipher adversary)', inside: 'red' },
		],
		steps: [
			{
				actor: 'ch',
				do: '$i \\xleftarrow{R} \\{\\mathit{rand}, \\mathit{fake}\\}$; if $\\mathit{rand}$: $r \\xleftarrow{R} R$; if $\\mathit{fake}$: $s \\xleftarrow{R} S$, $r = G(s)$',
				send: { to: 'red', msg: '$r$' },
				note: 'A is a PRG adversary, so its challenger is the PRG game. A receives $r$ and does not know which world it is in.',
			},
			{
				actor: 'b',
				do: 'craft $m_0, m_1$ with $|m_0| = |m_1| = j$',
				send: { to: 'red', msg: '$m_0, m_1$' },
				note: 'A now starts the box B and plays the challenger of the stream cipher game for it. B first produces its two messages, as in the semantic security game. A only reads them.',
			},
			{
				actor: 'red',
				do: '$b \\xleftarrow{R} \\{0,1\\}$; $c = r[..j] \\oplus m_b$',
				send: { to: 'b', msg: '$c$' },
				note: 'A samples the secret bit itself and uses its own input $r$ as the keystream. It has no key and needs none: $r$ replaces $G(s)$.',
			},
			{
				actor: 'b',
				do: 'analyse $c$, output $g \\in \\{0,1\\}$',
				send: { to: 'red', msg: '$g$' },
				note: 'B answers as it would in its own game. It cannot tell that it runs inside A.',
			},
			{
				actor: 'red',
				do: 'if $g = b$ output $\\mathit{fake}$, else $\\mathit{rand}$',
				send: { to: 'ch', msg: '$\\mathit{fake}$ or $\\mathit{rand}$' },
				note: 'Translation of the output: B was right, so the world looks like the real cipher, so say fake.',
			},
		],
		outcome: 'A wins if its answer equals $i$. The analysis splits the two worlds of the PRG challenger.',
		analysis: [
			'World $\\mathit{fake}$ (probability $\\tfrac12$): $c = m_b \\oplus G(s)[..j]$ is exactly an encryption by the stream cipher, so B plays its real game and is right with probability $\\tfrac12 + \\delta$. A says fake exactly then: $\\Pr[A \\text{ wins} \\mid \\mathit{fake}] = \\tfrac12 + \\delta$.',
			'World $\\mathit{rand}$ (probability $\\tfrac12$): $r[..j]$ is a uniform pad, so $c$ is a one-time pad encryption. B is right with probability exactly $\\tfrac12$, and A wins when B is wrong: $\\Pr[A \\text{ wins} \\mid \\mathit{rand}] = \\tfrac12$.',
			'Total probability: $\\Pr[A \\text{ wins}] = \\tfrac12\\bigl(\\tfrac12 + \\delta\\bigr) + \\tfrac12 \\cdot \\tfrac12 = \\tfrac12 + \\tfrac{\\delta}{2}$, so $\\mathrm{Adv}_{\\mathrm{PRG}}(G, A) = \\delta/2$.',
			'Conclusion: if $G$ is $\\varepsilon$-secure then $\\delta/2 \\le \\varepsilon$, so the stream cipher is $2\\varepsilon$-secure. Efficiency: A adds one coin flip, one XOR and one comparison to the running time of B.',
		],
	},
	{
		id: 'red-ss-prg',
		title: 'Reduction (converse): a semantically secure stream cipher gives a secure PRG',
		parties: [
			{ id: 'ch', name: 'Cipher challenger' },
			{ id: 'red', name: 'A (cipher adversary)' },
			{ id: 'b', name: 'B (PRG adversary)', inside: 'red' },
		],
		steps: [
			{
				actor: 'red',
				do: '$m_0 = 0^L$, $m_1 \\xleftarrow{R} \\{0,1\\}^L$',
				send: { to: 'ch', msg: '$m_0, m_1$' },
				note: 'The direction is reversed: A attacks the stream cipher and B attacks the PRG. A chooses messages so that the ciphertext is either the bare keystream or a uniform string.',
			},
			{
				actor: 'ch',
				do: '$k \\xleftarrow{R} S$, $b \\xleftarrow{R} \\{0,1\\}$, $c = G(k) \\oplus m_b$',
				send: { to: 'red', msg: '$c$' },
				note: 'The challenger of the cipher game encrypts with the PRG output as keystream. A sees only $c$.',
			},
			{
				actor: 'red',
				send: { to: 'b', msg: '$c$' },
				note: 'A hands $c$ to B as if it were the challenge string of the PRG game.',
			},
			{
				actor: 'b',
				do: 'analyse $c$, output $\\mathit{fake}$ or $\\mathit{rand}$',
				send: { to: 'red', msg: '$\\mathit{fake}$ or $\\mathit{rand}$' },
				note: 'B gives its PRG guess.',
			},
			{
				actor: 'red',
				do: 'if $\\mathit{fake}$ output $g = 0$, if $\\mathit{rand}$ output $g = 1$',
				send: { to: 'ch', msg: '$g$' },
				note: 'The secret bit $b$ plays the role of the PRG challenger bit: $b = 0$ means fake, $b = 1$ means rand.',
			},
		],
		outcome: 'A wins if $g = b$.',
		analysis: [
			'$b = 0$: $c = G(k) \\oplus 0^L = G(k)$, a genuine PRG output from a uniform seed. This is the fake world of the PRG game.',
			'$b = 1$: $c = G(k) \\oplus m_1$ with $m_1$ uniform and independent of $k$. By worksheet 2, assignment 3, $c$ is uniform on $\\{0,1\\}^L$. This is the rand world.',
			'So the simulation is exact and B sees the PRG game with $i = b$ (up to the negligible chance $m_1 = 0^L$ that the two messages coincide). A wins exactly when B wins: $\\Pr[A \\text{ wins}] = \\Pr[B \\text{ wins}] \\ge \\tfrac12 + \\varepsilon$.',
			'Conclusion: no loss of advantage. If the cipher is $\\varepsilon$-semantically secure, then $G$ is $\\varepsilon$-secure. A is efficient: one random string, one comparison.',
		],
	},
	{
		id: 'red-prf-mac',
		title: 'Reduction: a secure PRF gives a secure MAC (forgery to distinguisher)',
		parties: [
			{ id: 'ch', name: 'PRF challenger' },
			{ id: 'red', name: 'A (PRF adversary)' },
			{ id: 'b', name: 'B (forger)', inside: 'red' },
		],
		steps: [
			{
				actor: 'ch',
				do: '$i \\xleftarrow{R} \\{\\mathit{rand}, \\mathit{fake}\\}$; if $\\mathit{fake}$: $k \\xleftarrow{R} \\mathcal{K}$, $f = F(k,\\cdot)$; if $\\mathit{rand}$: $f$ a uniform random function',
				note: 'A attacks the PRF $F$, so its challenger is the PRF game. The MAC is $S(k,m) = F(k,m)$.',
			},
			{
				actor: 'b',
				do: 'choose the number of rounds $N$',
				send: { to: 'red', msg: '$N$' },
				note: 'B is a forger. It announces its number of signing rounds $N$ to A, who plays the MAC challenger.',
			},
			{
				actor: 'red',
				send: { to: 'ch', msg: '$N + 1$' },
				note: 'A announces $N + 1$ rounds to its own challenger: $N$ for the signing queries of B, one more for the check of the forgery at the end.',
			},
			{ span: 'repeat for $i = 1, \\dots, N$', note: 'Signing rounds.' },
			{
				actor: 'b',
				do: 'craft $m_i$',
				send: { to: 'red', msg: '$m_i$' },
				note: 'B asks for the tag of a message.',
			},
			{
				actor: 'red',
				send: { to: 'ch', msg: '$m_i$' },
				note: 'A relays the message unchanged to its PRF challenger.',
			},
			{
				actor: 'ch',
				do: '$y_i = f(m_i)$',
				send: { to: 'red', msg: '$y_i$' },
				note: 'The challenger answers with the value of its function.',
			},
			{
				actor: 'red',
				send: { to: 'b', msg: '$t_i = y_i$' },
				note: 'A returns $y_i$ to B as the tag. In the fake world this is exactly $S(k, m_i)$.',
			},
			{ span: 'end repeat', note: 'B has seen $N$ pairs.' },
			{
				actor: 'b',
				do: 'output a forgery with new message $m$',
				send: { to: 'red', msg: '$(m, t)$' },
				note: 'The slide game only demands a new pair $(m, t)$. For this deterministic MAC a valid forgery then has a new message: $V$ accepts only the one tag $F(k,m)$, so an old message would repeat an old pair.',
			},
			{
				actor: 'red',
				send: { to: 'ch', msg: '$m$ (round $N+1$)' },
				note: 'A spends its last round on the forged message $m$.',
			},
			{
				actor: 'ch',
				do: '$y = f(m)$',
				send: { to: 'red', msg: '$y$' },
				note: 'The challenger answers as before.',
			},
			{
				actor: 'red',
				do: 'if $y = t$ output $\\mathit{fake}$, else $\\mathit{rand}$',
				send: { to: 'ch', msg: '$\\mathit{fake}$ or $\\mathit{rand}$' },
				note: 'A checks whether the forged tag is the value the function gives for $m$.',
			},
		],
		outcome: 'A wins if its answer equals $i$. Here $\\delta$ is the probability that B forges (EF advantage has no $-\\tfrac12$), and $H$ is the tag space.',
		analysis: [
			'World $\\mathit{fake}$ (probability $\\tfrac12$): A simulates the real EF game, so B forges with probability at least $\\delta$. Then $y = t$ and A is right: $\\Pr[A \\text{ wins} \\mid \\mathit{fake}] \\ge \\delta$.',
			'World $\\mathit{rand}$ (probability $\\tfrac12$): if $m$ is new, $y$ is uniform on $H$ and independent of everything B saw. A is wrong only if $y = t$, which has probability $\\tfrac{1}{|H|}$ whatever B outputs. (If B outputs an old $m = m_j$ with a different tag, then $y = y_j = t_j \\ne t$ and A is right.) So $\\Pr[A \\text{ wins} \\mid \\mathit{rand}] \\ge 1 - \\tfrac{1}{|H|}$.',
			'Total probability: $\\Pr[A \\text{ wins}] \\ge \\tfrac12 \\delta + \\tfrac12\\bigl(1 - \\tfrac{1}{|H|}\\bigr)$, so $\\mathrm{Adv}_{\\mathrm{PRF}}(F, A) \\ge \\tfrac{\\delta}{2} - \\tfrac{1}{2|H|}$.',
			'Conclusion: if $F$ is $\\varepsilon$-secure then $\\tfrac{\\delta}{2} - \\tfrac{1}{2|H|} \\le \\varepsilon$, so the MAC is $\\delta$-secure for $\\delta = 2\\varepsilon + \\tfrac{1}{|H|}$.',
		],
	},
	{
		id: 'red-prp-ctr',
		title: 'Reduction: a secure block cipher gives semantically secure CTR (with a cheating game)',
		parties: [
			{ id: 'ch', name: 'PRP challenger' },
			{ id: 'red', name: 'A (PRP adversary)' },
			{ id: 'b', name: 'B (CTR adversary)', inside: 'red' },
		],
		steps: [
			{
				actor: 'ch',
				do: '$i \\xleftarrow{R} \\{\\mathit{rand}, \\mathit{fake}\\}$; if $\\mathit{fake}$: $k \\xleftarrow{R} \\mathcal{K}$, $f = E(k,\\cdot)$; if $\\mathit{rand}$: $f$ a uniform random permutation',
				note: 'A attacks the block cipher $E$ as a PRP. Its challenger is the PRP game. For brevity the $IV$ is fixed to $[0]_{\\mathcal X}$, as in the worksheet.',
			},
			{
				actor: 'red',
				do: '$b \\xleftarrow{R} \\{0,1\\}$',
				note: 'A plays the challenger of the semantic security game for B: it samples the secret bit. It does not sample a key. The PRP challenger holds the key, if there is one.',
			},
			{
				actor: 'b',
				do: 'craft $m_0, m_1 \\in \\mathcal{X}^n$',
				send: { to: 'red', msg: '$m_0, m_1$' },
				note: 'B sends its two messages of equal length, at most $n$ blocks.',
			},
			{
				actor: 'red',
				send: { to: 'ch', msg: '$n$' },
				note: 'A announces $n$ rounds to its PRP challenger, one per keystream block (stage 1 of the PRP game).',
			},
			{ span: 'repeat for $i = 1, \\dots, n$', note: 'A fetches the keystream block by block.' },
			{
				actor: 'red',
				send: { to: 'ch', msg: '$x_i = [i-1]_{\\mathcal X}$' },
				note: 'The queries are the counter values $0, 1, 2, \\dots$. They are pairwise distinct.',
			},
			{
				actor: 'ch',
				do: '$y_i = f(x_i)$',
				send: { to: 'red', msg: '$y_i$' },
				note: 'In the fake world, $y_i = E(k, x_i)$ is the CTR keystream block. In the rand world it comes from a random permutation.',
			},
			{ span: 'end repeat', note: 'A holds the keystream $y_1 \\| \\cdots \\| y_n$.' },
			{
				actor: 'red',
				do: '$c = (z_{b,1} \\oplus y_1) \\| \\cdots \\| (z_{b,n} \\oplus y_n)$',
				send: { to: 'b', msg: '$c$' },
				note: 'A encrypts $m_b$ (blocks $z_{b,1}, \\dots, z_{b,n}$) with this keystream and gives the ciphertext to B.',
			},
			{
				actor: 'b',
				do: 'analyse $c$, output $g$',
				send: { to: 'red', msg: '$g$' },
				note: 'B guesses the bit.',
			},
			{
				actor: 'red',
				do: 'if $g = b$ output $\\mathit{fake}$, else $\\mathit{rand}$',
				send: { to: 'ch', msg: '$\\mathit{fake}$ or $\\mathit{rand}$' },
				note: 'The same answer rule as in the PRG reduction: B was right means the world looks like the real cipher.',
			},
		],
		outcome:
			'A wins if its answer equals $i$. Notation: $B_w$, $B_l$ are the events that B wins or loses its simulated game, $M_f$, $M_r$ the events that $i$ is fake or rand, $X$ is the block space, $n$ the maximal number of blocks per message.',
		analysis: [
			'World $\\mathit{fake}$: $c$ is a real CTR encryption of $m_b$, so B plays its real game: $\\Pr[B_w \\mid M_f] = \\tfrac12 + \\delta$.',
			'World $\\mathit{rand}$, the hard part. The random permutation is replaced by a cheating game: each $y_i$ is sampled independently and uniformly. Then the keystream is a one-time pad, so $\\Pr_{\\mathrm{ch}}[B_w \\mid M_r] = \\tfrac12$.',
			'The cheating game and the real game differ only if two keystream blocks collide, $y_i = y_j$ (possible for independent samples, impossible for a permutation on distinct inputs). Given no collision they behave identically, so $\\Pr[B_w \\mid M_r] \\le \\Pr_{\\mathrm{ch}}[B_w \\mid M_r] / \\Pr_{\\mathrm{ch}}[\\overline{\\mathit{col}} \\mid M_r]$, which gives $\\Pr[B_l \\mid M_r] \\ge \\tfrac12 - \\Pr_{\\mathrm{ch}}[\\mathit{col} \\mid M_r]$.',
			'Union bound over the pairs $i < j$: $\\Pr_{\\mathrm{ch}}[\\mathit{col} \\mid M_r] \\le \\binom{n}{2} \\tfrac{1}{|X|} \\le \\tfrac{n^2}{2|X|}$. Hence $\\Pr[B_l \\mid M_r] \\ge \\tfrac12 - \\tfrac{n^2}{2|X|}$.',
			'A wins in the rand world when B loses. Total probability: $\\Pr[A \\text{ wins}] = \\tfrac12\\Pr[B_w \\mid M_f] + \\tfrac12\\Pr[B_l \\mid M_r] \\ge \\tfrac12 + \\tfrac{\\delta}{2} - \\tfrac{n^2}{4|X|}$.',
			'Conclusion: A has advantage at least $\\tfrac{\\delta}{2} - \\tfrac{n^2}{4|X|}$, which is at most $\\varepsilon$ for an $\\varepsilon$-secure $E$. So $\\delta \\le 2\\varepsilon + \\tfrac{n^2}{2|X|}$, the bound of the theorem.',
		],
	},
	{
		id: 'red-sig-double',
		title: 'Reduction: a forger against a doubled signature scheme gives a forger against the original',
		parties: [
			{ id: 'ch', name: 'Ds challenger' },
			{ id: 'red', name: 'A (forger against Ds)' },
			{ id: 'b', name: "B (forger against Ds')", inside: 'red' },
		],
		steps: [
			{
				actor: 'ch',
				do: '$(k_p, k_s) \\leftarrow \\mathrm{Gen}()$',
				send: { to: 'red', msg: '$k_p$' },
				note: 'A attacks the scheme Ds, whose public key $k_p$ it receives. It does not get $k_s$. Ds$\'$ runs Gen twice, signs with the first key and the second key, and multiplies the first signature by the second in the group.',
			},
			{
				actor: 'red',
				do: '$(\\tilde k_p, \\tilde k_s) \\leftarrow \\mathrm{Gen}()$ (own key pair)',
				send: { to: 'b', msg: "$k_p' = (k_p, \\tilde k_p)$" },
				note: 'A generates the second key pair itself, so it knows $\\tilde k_s$. The public key for B has the shape that Ds$\'$ prescribes, with the challenger\'s key in the first slot.',
			},
			{
				actor: 'b',
				do: 'choose the number of rounds $N$',
				send: { to: 'red', msg: '$N$' },
				note: 'As in the slide game, the forger announces its number of signing rounds $N$.',
			},
			{
				actor: 'red',
				send: { to: 'ch', msg: '$N$' },
				note: 'A announces the same $N$ to its own challenger: every query of B is relayed, so A needs exactly $N$ rounds.',
			},
			{ span: 'repeat for each query of B', note: 'Signing queries.' },
			{
				actor: 'b',
				do: 'choose $m$',
				send: { to: 'red', msg: '$m$' },
				note: 'B asks for a signature under Ds$\'$ on a message $m$.',
			},
			{
				actor: 'red',
				send: { to: 'ch', msg: '$m$' },
				note: 'A relays the message to get the part that needs the secret key $k_s$.',
			},
			{
				actor: 'ch',
				do: '$\\sigma = S(k_s, m)$',
				send: { to: 'red', msg: '$\\sigma$' },
				note: 'This is a signature valid under $k_p$. A could not compute it alone.',
			},
			{
				actor: 'red',
				do: '$\\tilde\\sigma = S(\\tilde k_s, m)$',
				send: { to: 'b', msg: '$(\\sigma \\cdot \\tilde\\sigma,\\; \\tilde\\sigma)$' },
				note: 'A computes the second part locally and combines them. The pair is exactly what $S\'$ would output, so the simulation is perfect.',
			},
			{ span: 'end repeat', note: 'B has seen valid signatures for its queries.' },
			{
				actor: 'b',
				do: 'output a forgery',
				send: { to: 'red', msg: '$(m^*, (\\sigma_1, \\sigma_2))$' },
				note: 'B forges against Ds$\'$ on a message $m^*$ it did not query.',
			},
			{
				actor: 'red',
				do: '$\\sigma^* = \\sigma_1 \\cdot \\sigma_2^{-1}$',
				send: { to: 'ch', msg: '$(m^*, \\sigma^*)$' },
				note: 'Translation of the output: if $V\'$ accepts, then by its definition $V(k_p, m^*, \\sigma_1 \\sigma_2^{-1})$ accepts. A needs efficient inversion in the group.',
			},
		],
		outcome: 'A wins if $V(k_p, m^*, \\sigma^*) = \\mathrm{true}$ and $m^*$ is new.',
		analysis: [
			'Simulation: A answers every query of B with a correctly distributed Ds$\'$ signature under a correctly distributed public key, so B sees the real EF game against Ds$\'$ and forges with probability $\\varepsilon$.',
			'Translation: whenever B forges, $V\'$ accepts, so $\\sigma^* = \\sigma_1 \\sigma_2^{-1}$ is valid under $k_p$. B never queried $m^*$, so A never queried it either: the forgery is on a new message.',
			'Total: $\\Pr[A \\text{ wins}] \\ge \\Pr[B \\text{ wins}] = \\varepsilon$. No coin flip, no case split, no loss. Efficiency: one extra Gen, one extra signature per query and one inversion.',
		],
	},
];
