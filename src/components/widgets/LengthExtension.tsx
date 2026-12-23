import { useId, useState } from 'preact/hooks';
import katex from 'katex';
import './LengthExtension.css';
import { BLOCK, IV, concat, extend, mdTrace, type Trace } from '../../lib/lengthext.ts';

const Tex = ({ tex }: { tex: string }) => (
	<span dangerouslySetInnerHTML={{ __html: katex.renderToString(tex, { throwOnError: false }) }} />
);

type Kind = 'secret' | 'pub' | 'pad' | 'ext';
type Mode = 'plain' | 'mac';
const enc = new TextEncoder();
const hex2 = (b: number) => b.toString(16).padStart(2, '0');
const hex8 = (s: number) => s.toString(16).padStart(8, '0');
const KIND_NAME: Record<Kind, string> = { secret: 'secret', pub: 'public message', pad: 'padding', ext: "appended m′" };
const DEFAULTS: Record<Mode, [string, string, string]> = { plain: ['hunter2!', '', '-ok'], mac: ['s3cr3t', 'amount=100', '&amount=9999'] };

type ChainProps = {
	trace: Trace;
	kinds: Kind[];
	/** blocks before this index are "hidden" (their states are masked unless revealed) */
	hiddenBlocks: number;
	reveal: boolean;
	/** state index that holds the tag the attacker knows, if inside this chain */
	tagAt?: number;
	startLabel: string;
};

function Chain({ trace, kinds, hiddenBlocks, reveal, tagAt, startLabel }: ChainProps) {
	const maskState = (i: number) => !reveal && i > 0 && i <= hiddenBlocks && i !== tagAt;
	return (
		<ol class="le-chain">
			<li class="le-row le-start">
				<span class="le-lab">{startLabel}</span>
				<span class="le-state is-known">{hex8(trace.states[0])}</span>
			</li>
			{trace.blocks.map((b, i) => {
				const masked = maskState(i + 1);
				const isTag = tagAt === i + 1;
				return (
					<li key={i} class={`le-row${i < hiddenBlocks ? ' is-head' : ''}`}>
						<span class="le-lab">B{i + 1}</span>
						<span class="le-cells">
							{Array.from(b, (v, j) => {
								const k = kinds[i * BLOCK + j];
								const hidden = k === 'secret' && !reveal;
								return (
									<span key={j} class={`le-cell le-${k}`} title={KIND_NAME[k]}>
										{hidden ? '••' : hex2(v)}
									</span>
								);
							})}
						</span>
						<span class="le-f" aria-hidden="true">f →</span>
						<span class={`le-state${masked ? ' is-masked' : ' is-known'}${isTag ? ' is-tag' : ''}`}>
							<span class="le-hex">{masked ? '••••••••' : hex8(trace.states[i + 1])}</span>
							{isTag && <span class="le-flag">◆ tag h(m), public</span>}
						</span>
					</li>
				);
			})}
		</ol>
	);
}

const Cells = ({ bytes, kind, hideSecret }: { bytes: Uint8Array; kind: Kind; hideSecret?: boolean }) => (
	<span class="le-cells">
		{Array.from(bytes, (v, i) => (
			<span key={i} class={`le-cell le-${kind}`} title={KIND_NAME[kind]}>{hideSecret ? '••' : hex2(v)}</span>
		))}
	</span>
);

export default function LengthExtension() {
	const id = useId();
	const [mode, setMode] = useState<Mode>('plain');
	const [secret, setSecret] = useState(DEFAULTS.plain[0]);
	const [pub, setPub] = useState(DEFAULTS.plain[1]);
	const [ext, setExt] = useState(DEFAULTS.plain[2]);
	const [reveal, setReveal] = useState(false);

	const sec = enc.encode(secret);
	const pb = mode === 'mac' ? enc.encode(pub) : new Uint8Array(0);
	const e = enc.encode(ext);
	const X = concat(sec, pb);
	const server = mdTrace(X); // what the honest server hashed
	const tag = server.hash;
	const atk = extend(tag, X.length, e); // the attacker never touches `sec`
	const full = concat(X, atk.pad, e);
	const real = mdTrace(full);
	const head = (X.length + atk.pad.length) / BLOCK;
	const ok = atk.tag === real.hash;

	const kindsReal: Kind[] = [
		...Array<Kind>(sec.length).fill('secret'), ...Array<Kind>(pb.length).fill('pub'),
		...Array<Kind>(atk.pad.length).fill('pad'), ...Array<Kind>(e.length).fill('ext'),
		...Array<Kind>(real.padded.length - full.length).fill('pad'),
	];
	const kindsAtk: Kind[] = [...Array<Kind>(e.length).fill('ext'), ...Array<Kind>(atk.trace.padded.length - e.length).fill('pad')];

	const pickMode = (m: Mode) => {
		setMode(m);
		[setSecret, setPub, setExt].forEach((set, i) => set(DEFAULTS[m][i]));
	};
	const s = mode === 'mac' ? 'k' : 'm';
	const hashed = mode === 'mac' ? 'k \\| m' : 'm';

	return (
		<div class="le not-content">
			<p class="le-title">Length extension on a toy Merkle–Damgård hash</p>
			<p class="le-dim">Blocks of 4 bytes, 32-bit state, padding byte 80, zeros, then the length in bits (2 bytes). Shown in hex.</p>

			<div class="le-modes" role="group" aria-label="Framing">
				<button type="button" aria-pressed={mode === 'plain'} onClick={() => pickMode('plain')}>Hash of a secret m</button>
				<button type="button" aria-pressed={mode === 'mac'} onClick={() => pickMode('mac')}>Server uses h(k ‖ m) as a MAC</button>
			</div>

			<div class="le-inputs">
				<div class="le-field">
					<label for={`${id}-s`}>{mode === 'mac' ? 'Secret key k' : 'Secret m'}</label>
					<input id={`${id}-s`} type={reveal ? 'text' : 'password'} autocomplete="off" maxLength={12} value={secret} onInput={(ev) => setSecret(ev.currentTarget.value)} />
				</div>
				{mode === 'mac' && (
					<div class="le-field">
						<label for={`${id}-p`}>Public message m</label>
						<input id={`${id}-p`} type="text" maxLength={12} value={pub} onInput={(ev) => setPub(ev.currentTarget.value)} />
					</div>
				)}
				<div class="le-field">
					<label for={`${id}-e`}>Appended m′ (attacker)</label>
					<input id={`${id}-e`} type="text" maxLength={12} value={ext} onInput={(ev) => setExt(ev.currentTarget.value)} />
				</div>
				<label class="le-check"><input type="checkbox" checked={reveal} onChange={(ev) => setReveal(ev.currentTarget.checked)} /> Show the secret (the attacker cannot)</label>
			</div>

			<p class="le-sub">1. What the attacker holds</p>
			<p class="le-read">
				The tag <code>{hex8(tag)}</code> and the length of the hashed string: <Tex tex={`\\mathrm{len}(${hashed}) = ${X.length}`} /> bytes{mode === 'mac' ? ' (key length is usually known)' : ''}. That fixes the padding the server added:
			</p>
			<p class="le-pad"><Cells bytes={atk.pad} kind="pad" /> <span class="le-dim">{atk.pad.length} bytes, depends only on the length</span></p>

			<p class="le-sub">2. Attacker: start the chain at the tag, skip {s}</p>
			<Chain trace={atk.trace} kinds={kindsAtk} hiddenBlocks={0} reveal startLabel="start = tag" />
			<p class="le-read">
				The chain for <Tex tex="m'" /> uses the padding for length {X.length} + {atk.pad.length} + {e.length} = {X.length + atk.pad.length + e.length} bytes. Result: <code>{hex8(atk.tag)}</code>.
			</p>

			<p class="le-sub">3. Server: really hash <Tex tex={mode === 'mac' ? 'k \\| m \\| \\mathrm{pad} \\| m\'' : 'm \\| \\mathrm{pad} \\| m\''} /></p>
			<Chain trace={real} kinds={kindsReal} hiddenBlocks={head} reveal={reveal} tagAt={head} startLabel="IV" />
			<p class="le-legend" aria-label="Legend">
				<span><span class="le-cell le-secret">••</span> secret</span>
				{mode === 'mac' && <span><span class="le-cell le-pub">6d</span> public message</span>}
				<span><span class="le-cell le-pad">80</span> padding</span>
				<span><span class="le-cell le-ext">21</span> appended m′</span>
			</p>

			<p class={`le-verdict${ok ? ' is-yes' : ''}`} aria-live="polite">
				<b>{ok ? '≡ Match' : '≠ Mismatch'}</b>: attacker <code>{hex8(atk.tag)}</code> {ok ? '=' : '≠'} server <code>{hex8(real.hash)}</code>.
				{ok && (mode === 'mac'
					? ' The server recomputes h(k ‖ m ‖ pad ‖ m′), gets exactly this tag and accepts the forged message m ‖ pad ‖ m′. The attacker never used k, so h(k ‖ m) is not a MAC.'
					: ' The attacker extended a hash of a string it never saw.')}
			</p>
			<p class="le-dim">HMAC and SHA-3 are not affected: HMAC hashes twice with the key mixed in at both ends, and a sponge never outputs its full internal state.</p>
		</div>
	);
}
