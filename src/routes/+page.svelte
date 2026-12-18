<script lang="ts">
	import { browser, dev } from '$app/env';
	import Intro from '#lib/components/Intro.svelte';
	import Projects from '#lib/components/Projects.svelte';
	import ContactDialog from '#lib/components/ContactDialog.svelte';

	const lazyLoadedRipple = browser ? import('#lib/CheckerRipple.svelte') : null;

	const RIPPLE_FADE_BELOW_HERO_SVH = 5;
	const HALF_RESOLUTION = 2;
	const THIRTY_FPS = 30;

	const devUrlOverride = (parameter: string, fallback: number) =>
		browser && dev ? Number(new URL(location.href).searchParams.get(parameter) ?? fallback) : fallback;

	const renderScale = devUrlOverride('rs', HALF_RESOLUTION);
	const frameRate = devUrlOverride('fps', THIRTY_FPS);
</script>

<main style:--fade-zone="{RIPPLE_FADE_BELOW_HERO_SVH}svh">
	<section class="hero">
		{#if lazyLoadedRipple}
			{#await lazyLoadedRipple then { default: CheckerRipple }}
				<div class="ripple">
					<CheckerRipple style="position:absolute;inset:0" {renderScale} {frameRate} />
					<div class="fade-into-page-wash"></div>
				</div>
			{/await}
		{/if}
		<Intro />
	</section>

	<Projects />

	<ContactDialog id="contact" />
</main>

<style>
	main {
		padding-bottom: var(--spacing-extra-large);
		overflow-x: clip;
	}

	main :global(.projects) {
		margin-top: var(--fade-zone);
	}

	.hero {
		position: relative;
		display: grid;
		place-items: center;
		min-height: 100svh;
		padding: var(--spacing-extra-large) var(--spacing-large);
	}

	.ripple {
		position: absolute;
		top: 0;
		left: 0;
		right: 0;
		height: calc(100svh + var(--fade-zone));
		animation: fade-in 1.2s ease-out both;
	}

	.fade-into-page-wash {
		position: absolute;
		inset: 0;
		pointer-events: none;
		background: radial-gradient(
			ellipse 80% 100% at 50% 0%,
			transparent 55%,
			color-mix(in srgb, var(--surface) 45%, transparent) 80%,
			var(--surface) 100%
		);
	}

	@keyframes fade-in {
		from {
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.ripple {
			animation: none;
		}
	}

	@media (max-width: 720px) {
		.hero {
			padding-inline: var(--spacing-medium);
		}
	}
</style>
