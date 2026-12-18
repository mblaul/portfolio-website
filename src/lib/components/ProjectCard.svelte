<script lang="ts">
	import type { Project } from '#lib/projects.remote.ts';

	let { project }: { project: Project } = $props();
</script>

<article class="card">
	<header class="heading">
		<h3 class="title">
			<a class="whole-card-link" href={project.repository} target="_blank" rel="noopener noreferrer">
				{project.title}
			</a>
		</h3>
		<span class="year">{project.year}</span>
	</header>
	<p class="summary">{project.summary}</p>
	<footer class="footer">
		<ul class="stack" aria-label="Built with">
			{#each project.stack as technology (technology)}
				<li>{technology}</li>
			{/each}
		</ul>
		<span class="github" aria-hidden="true">GitHub ↗</span>
	</footer>
</article>

<style>
	.card {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 10px;
		padding: var(--spacing-large);
		overflow: clip;
		background: var(--card);
		box-shadow: 0 2px 4px var(--card-shadow);
		transition:
			transform 150ms ease,
			box-shadow 150ms ease;
	}

	.card:has(.whole-card-link:hover),
	.card:has(.whole-card-link:focus-visible) {
		transform: translateY(-2px);
		box-shadow: 0 6px 14px var(--card-shadow);
	}

	.heading {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: var(--spacing-small);
	}

	.title {
		font-size: 16px;
		font-weight: 700;
		letter-spacing: -0.05em;
	}

	.whole-card-link {
		color: inherit;
		text-decoration: none;
	}

	.whole-card-link::after {
		content: '';
		position: absolute;
		inset: 0;
	}

	.whole-card-link:focus-visible {
		outline: none;
	}

	.card:has(.whole-card-link:focus-visible) {
		outline: 2px solid var(--primary-dark);
		outline-offset: 2px;
	}

	.year {
		flex-shrink: 0;
		opacity: 0.6;
		font-size: 12px;
		font-weight: 700;
	}

	.summary {
		flex-grow: 1;
		font-size: 12px;
		line-height: 1.5;
	}

	.footer {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: var(--spacing-small);
		margin-top: var(--spacing-extra-small);
	}

	.stack {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.stack li {
		padding: 2px 8px;
		background: var(--surface-muted);
		font-size: 11px;
		font-weight: 700;
		letter-spacing: -0.02em;
	}

	.github {
		flex-shrink: 0;
		color: var(--primary-dark);
		font-size: 12px;
		font-weight: 700;
	}
</style>
