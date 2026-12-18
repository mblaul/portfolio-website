<script lang="ts">
	import { gsap } from 'gsap';
	import portrait from '#lib/assets/portrait.png';
	import namePronunciationUrl from '#lib/assets/name-pronunciation.mp3';
	import { roles } from '#lib/roles.ts';
	import { GSAP_ENABLED } from '#lib/motion.ts';
	import { runDialogCommandIfUnsupported } from '#lib/commands.ts';

	let root: HTMLElement;
	let about: HTMLElement;
	let aboutContent: HTMLElement;
	let cta: HTMLElement;
	let ctaContent: HTMLElement;
	let titleCard: HTMLElement;
	let tagline: HTMLElement;

	let currentRoleIndex = $state(0);
	const role = $derived(roles[currentRoleIndex]);

	const ROLE_HOLD_SECONDS = 3;
	const NAME_FOR_GERMAN_VOICES = 'Matt Blaul';
	const NAME_RESPELLED_FOR_ENGLISH_VOICES = 'Matt blaow';

	function showNextRole() {
		currentRoleIndex = (currentRoleIndex + 1) % roles.length;
	}

	function flipTitleCardToNextRole() {
		return gsap
			.timeline()
			.to(titleCard, { scaleY: 0, duration: 0.3, ease: 'power2.in' })
			.to(tagline, { opacity: 0, y: -12, duration: 0.3, ease: 'power2.in' }, 0)
			.add(showNextRole)
			.to(titleCard, { scaleY: 1, duration: 0.5, ease: 'back.out(1.7)' })
			.fromTo(
				tagline,
				{ opacity: 0, y: 12 },
				{ opacity: 1, y: 0, duration: 0.45, ease: 'power3.out' },
				'<0.05'
			);
	}

	function crossFadeToNextRole() {
		return gsap
			.timeline()
			.to([titleCard, tagline], { opacity: 0, duration: 0.25 })
			.add(showNextRole)
			.to([titleCard, tagline], { opacity: 1, duration: 0.25 });
	}

	$effect(function playIntroThenCycleRoles() {
		if (!GSAP_ENABLED) return;
		let pendingRoleChange: gsap.core.Tween | undefined;
		const keepCyclingRolesWith = (step: () => gsap.core.Timeline) => {
			const loop = () => {
				pendingRoleChange = gsap.delayedCall(ROLE_HOLD_SECONDS, () => step().eventCallback('onComplete', loop));
			};
			loop();
		};

		const mm = gsap.matchMedia();
		mm.add(
			{
				motion: '(prefers-reduced-motion: no-preference)',
				reduce: '(prefers-reduced-motion: reduce)'
			},
			(context) => {
				if (context.conditions?.reduce) {
					keepCyclingRolesWith(crossFadeToNextRole);
					return;
				}
				gsap
					.timeline({ defaults: { ease: 'power3.out' }, onComplete: () => keepCyclingRolesWith(flipTitleCardToNextRole) })
					.from(root, { autoAlpha: 0, y: 24, scale: 0.96, duration: 0.8 })
					.addLabel('about', '+=0.35')
					.from(
						root,
						{ paddingTop: 0, paddingBottom: 0, paddingLeft: 18, paddingRight: 18, duration: 0.7 },
						'about'
					)
					.from(about, { height: 0, duration: 0.7 }, 'about')
					.from(aboutContent, { autoAlpha: 0, y: 16, duration: 0.5 }, 'about+=0.25')
					.addLabel('cta', '+=0.2')
					.from(cta, { height: 0, duration: 0.6 }, 'cta')
					.from(ctaContent, { autoAlpha: 0, y: 12, duration: 0.45 }, 'cta+=0.2');
			}
		);
		return () => {
			pendingRoleChange?.kill();
			mm.revert();
		};
	});

	let availableVoices: SpeechSynthesisVoice[] = [];
	$effect(function keepVoiceListLoaded() {
		if (!('speechSynthesis' in window)) return;
		const load = () => {
			availableVoices = speechSynthesis.getVoices();
		};
		load();
		speechSynthesis.addEventListener('voiceschanged', load);
		return () => speechSynthesis.removeEventListener('voiceschanged', load);
	});

	function speakNameWithBrowserVoice() {
		if (!('speechSynthesis' in window)) return;
		speechSynthesis.cancel();
		if (!availableVoices.length) availableVoices = speechSynthesis.getVoices();
		const germanVoice = availableVoices.find((voice) => voice.lang.startsWith('de'));
		const utterance = new SpeechSynthesisUtterance(
			germanVoice ? NAME_FOR_GERMAN_VOICES : NAME_RESPELLED_FOR_ENGLISH_VOICES
		);
		if (germanVoice) {
			utterance.voice = germanVoice;
			utterance.lang = germanVoice.lang;
		}
		speechSynthesis.speak(utterance);
	}

	let namePronunciation: HTMLAudioElement | undefined;

	async function sayNameAloud() {
		namePronunciation ??= new Audio(namePronunciationUrl);
		namePronunciation.currentTime = 0;
		try {
			await namePronunciation.play();
		} catch {
			speakNameWithBrowserVoice();
		}
	}
</script>

<div class="intro" class:hidden-until-animated={GSAP_ENABLED} bind:this={root}>
	<div class="header">
		<h1 class="name">Hey I’m Matt Blaul</h1>
		<button
			class="say"
			type="button"
			aria-label="Hear how to say Blaul, which rhymes with wow"
			title="Blaul — rhymes with “wow”"
			onclick={sayNameAloud}
		>
			<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" focusable="false">
				<path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor" />
				<path
					d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					stroke-linecap="round"
				/>
			</svg>
		</button>
	</div>

	<div class="reveal" bind:this={about}>
		<div class="description" bind:this={aboutContent}>
			<div class="text">
				<p class="visually-hidden">
					I’m {new Intl.ListFormat('en', { type: 'conjunction' }).format(
						roles.map((r) => `${r.article} ${r.title}`)
					)}.
				</p>
				<div class="rotating" aria-hidden="true">
					{#each roles as reservedRole (reservedRole.title)}
						<div class="invisible-width-reserver">
							<p class="about">
								<span>I’m {reservedRole.article}</span><span class="role">{reservedRole.title}</span>
							</p>
							<p class="tagline">{reservedRole.tagline[0]}<br />{reservedRole.tagline[1]}</p>
						</div>
					{/each}
					<div class="visible-role">
					<p class="about">
						<span>I’m {role.article}</span>
						<span class="title-card" bind:this={titleCard}>
							<span class="role" style:background-color={role.titleBackground}>{role.title}</span>
						</span>
					</p>
					<p class="tagline" bind:this={tagline}>{role.tagline[0]}<br />{role.tagline[1]}</p>
					</div>
				</div>
			</div>
			<img class="portrait" src={portrait} alt="Matt Blaul" width="194" height="191" />
		</div>
	</div>

	<div class="reveal" bind:this={cta}>
		<div class="cta" bind:this={ctaContent}>
			<p class="prompt">want to make something neat?</p>
			<button
				class="button"
				type="button"
				commandfor="contact"
				command="show-modal"
				onclick={() => runDialogCommandIfUnsupported('contact', 'show-modal')}
			>
				Let’s Connect
			</button>
		</div>
	</div>
</div>

<style>
	.intro {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		max-width: 100%;
		padding: var(--spacing-medium) var(--spacing-large) var(--spacing-large);
		background: var(--intro-surface);
		box-shadow: 0 0 0 1px var(--intro-edge);
		color: var(--ink-on-dark);
	}

	@media (prefers-reduced-motion: no-preference) {
		:global(html.js) .intro.hidden-until-animated {
			visibility: hidden;
		}
	}

	.header {
		display: flex;
		align-items: center;
		gap: var(--spacing-medium);
	}

	.name {
		font-family: var(--font-serif);
		font-size: clamp(2.25rem, 4.72vw, 4.25rem);
		font-weight: 700;
		letter-spacing: -0.09em;
		line-height: normal;
		text-transform: capitalize;
		white-space: nowrap;
	}

	.say {
		display: grid;
		place-items: center;
		flex-shrink: 0;
		padding: var(--spacing-extra-small);
		border: 0;
		background: none;
		color: var(--ink-on-dark);
		cursor: pointer;
		opacity: 0.85;
		transition: opacity 150ms ease;
	}

	.say:hover,
	.say:focus-visible {
		opacity: 1;
	}

	.say svg {
		display: block;
	}

	.reveal {
		overflow: hidden;
		width: 100%;
	}

	.description {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: var(--spacing-large);
		padding-top: 10px;
	}

	.text {
		display: flex;
		flex-direction: column;
		justify-content: center;
	}

	.about,
	.tagline {
		font-family: var(--font-serif);
		font-size: clamp(1.25rem, 1.94vw, 1.75rem);
		font-weight: 400;
		letter-spacing: -0.05em;
	}

	.about {
		display: flex;
		align-items: center;
		gap: 10px;
		line-height: normal;
		white-space: nowrap;
	}

	.title-card {
		display: inline-block;
		transform-origin: 50% 50%;
		will-change: transform;
	}

	.role {
		display: inline-block;
		padding: var(--spacing-extra-small) var(--spacing-medium);
		font-weight: 800;
		text-transform: capitalize;
	}

	.tagline {
		line-height: 1.52;
	}

	.visible-role .tagline {
		will-change: transform, opacity;
	}

	.rotating {
		display: grid;
	}

	.invisible-width-reserver,
	.visible-role {
		grid-area: 1 / 1;
	}

	.invisible-width-reserver {
		visibility: hidden;
	}

	.visually-hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: -1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}

	.portrait {
		flex-shrink: 0;
		width: 194px;
		height: 191px;
		object-fit: cover;
		object-position: bottom;
	}

	.cta {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--spacing-small);
		padding-top: calc(10px + var(--spacing-large));
	}

	.prompt {
		color: var(--ink-on-dark-muted);
		font-size: 20px;
		letter-spacing: -0.05em;
		line-height: 1.52;
	}

	.button {
		padding: 14px 24px;
		border: 0;
		background: var(--primary-dark);
		color: var(--ink-on-dark);
		font: inherit;
		font-size: 26px;
		font-weight: 700;
		letter-spacing: -0.05em;
		cursor: pointer;
		transition: background-color 150ms ease;
	}

	.button:hover,
	.button:focus-visible {
		background: var(--secondary-dark);
	}

	@media (max-width: 720px) {
		.name {
			white-space: normal;
		}

		.description {
			flex-direction: column;
		}

		.button {
			font-size: 24px;
		}
	}
</style>
