<script lang="ts">
	import { sendMessage } from '#lib/contact.remote.ts';
	import { contactSchema } from '#lib/contact.ts';
	import { runDialogCommandIfUnsupported } from '#lib/commands.ts';


	let { id = 'contact' }: { id?: string } = $props();

	let sent = $state(false);
	let failed = $state(false);

	const { name, email, message, botTrapWebsite } = sendMessage.fields;
	const wholeFormIssues = $derived(
		sendMessage.fields.allIssues()?.filter((issue) => issue.path.length === 0) ?? []
	);

	function resetToFreshForm() {
		sent = false;
		failed = false;
	}

	function closeOnBackdropClick(event: MouseEvent & { currentTarget: HTMLDialogElement }) {
		if (event.target === event.currentTarget) event.currentTarget.close();
	}
</script>

{#snippet firstIssue(issues: { message: string }[] | undefined)}
	{#if issues?.length}
		<span class="issue">{issues[0].message}</span>
	{/if}
{/snippet}

<dialog {id} aria-labelledby="{id}-heading" closedby="any" onclose={resetToFreshForm} onclick={closeOnBackdropClick}>
	<div class="panel">
		<button
			class="close"
			type="button"
			commandfor={id}
			command="close"
			onclick={() => runDialogCommandIfUnsupported(id, 'close')}
			aria-label="Close"
		>
			<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
				<path
					d="M6 6l12 12M18 6L6 18"
					stroke="currentColor"
					stroke-width="2.25"
					stroke-linecap="round"
				/>
			</svg>
		</button>

		{#if sent}
			<div class="thanks" role="status">
				<h2 id="{id}-heading">Thanks, message sent!</h2>
				<p class="lede">I’ll get back to you soon.</p>
				<button
					class="button"
					type="button"
					commandfor={id}
					command="close"
					onclick={() => runDialogCommandIfUnsupported(id, 'close')}
				>
					Close
				</button>
			</div>
		{:else}
			<h2 id="{id}-heading">Let’s make something neat</h2>
			<p class="lede">Drop me a note and I’ll write back.</p>

			<form
				{...sendMessage.preflight(contactSchema).enhance(async (form) => {
					failed = false;
					try {
						if (await form.submit()) {
							form.element.reset();
							sent = true;
						}
					} catch {
						failed = true;
					}
				})}
				oninput={() => sendMessage.validate()}
				novalidate
			>
				<label class="field">
					<span class="label">Name</span>
					<input {...name.as('text')} autocomplete="name" />
					{@render firstIssue(name.issues())}
				</label>

				<label class="field">
					<span class="label">Email</span>
					<input {...email.as('email')} autocomplete="email" />
					{@render firstIssue(email.issues())}
				</label>

				<label class="field">
					<span class="label">Message</span>
					<textarea {...message.as('text')} rows="4"></textarea>
					{@render firstIssue(message.issues())}
				</label>

				<div class="bot-trap" aria-hidden="true">
					<label>
						Website
						<input {...botTrapWebsite.as('text')} tabindex="-1" autocomplete="off" />
					</label>
				</div>

				{#each wholeFormIssues as issue (issue.message)}
					<p class="issue" role="alert">{issue.message}</p>
				{/each}

				{#if failed}
					<p class="issue" role="alert">Something went wrong sending that. Mind trying again?</p>
				{/if}

				<button class="button" disabled={!!sendMessage.pending}>
					{sendMessage.pending ? 'Sending…' : 'Send it'}
				</button>
			</form>
		{/if}
	</div>
</dialog>

<style>
	dialog {
		width: min(560px, calc(100% - 2 * var(--spacing-medium)));
		max-height: calc(100% - 2 * var(--spacing-medium));
		padding: 0;
		border: 0;
		background: var(--intro-surface);
		box-shadow:
			0 0 0 1px rgb(255 255 255 / 0.18),
			0 24px 64px rgb(0 0 0 / 0.5);
		color: var(--ink-on-dark);
		opacity: 0;
		transform: translateY(16px) scale(0.97);
		transition:
			opacity 0.25s ease,
			transform 0.3s cubic-bezier(0.2, 0.9, 0.3, 1.2),
			overlay 0.3s allow-discrete,
			display 0.3s allow-discrete;
	}

	dialog[open] {
		opacity: 1;
		transform: none;
	}

	dialog::backdrop {
		background: rgb(0 0 0 / 0);
		transition:
			background-color 0.25s ease,
			overlay 0.3s allow-discrete,
			display 0.3s allow-discrete;
	}

	dialog[open]::backdrop {
		background: rgb(0 0 0 / 0.6);
	}

	@starting-style {
		dialog[open] {
			opacity: 0;
			transform: translateY(16px) scale(0.97);
		}

		dialog[open]::backdrop {
			background: rgb(0 0 0 / 0);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		dialog,
		dialog[open] {
			transform: none;
		}
	}

	.panel {
		position: relative;
		padding: var(--spacing-large);
	}

	h2 {
		padding-right: var(--spacing-large);
		font-family: var(--font-serif);
		font-size: clamp(1.75rem, 3vw, 2.25rem);
		font-weight: 700;
		letter-spacing: -0.07em;
		line-height: 1.1;
	}

	.lede {
		margin-top: var(--spacing-small);
		color: var(--ink-on-dark-muted);
		font-size: 18px;
		letter-spacing: -0.03em;
	}

	.close {
		position: absolute;
		top: var(--spacing-medium);
		right: var(--spacing-medium);
		display: grid;
		place-items: center;
		padding: var(--spacing-extra-small);
		border: 0;
		background: none;
		color: var(--ink-on-dark);
		cursor: pointer;
		opacity: 0.85;
		transition: opacity 150ms ease;
	}

	.close:hover,
	.close:focus-visible {
		opacity: 1;
	}

	form {
		display: flex;
		flex-direction: column;
		gap: var(--spacing-medium);
		margin-top: var(--spacing-large);
	}

	.field {
		display: flex;
		flex-direction: column;
		gap: 6px;
	}

	.label {
		font-size: 15px;
		font-weight: 700;
		letter-spacing: -0.02em;
	}

	input,
	textarea {
		width: 100%;
		padding: 12px 14px;
		border: 1px solid rgb(255 255 255 / 0.3);
		border-radius: 0;
		background: rgb(255 255 255 / 0.06);
		color: var(--ink-on-dark);
		font: inherit;
		font-size: 17px;
		transition: border-color 150ms ease;
	}

	textarea {
		resize: vertical;
		min-height: 120px;
	}

	input:focus-visible,
	textarea:focus-visible {
		outline: none;
		border-color: var(--primary-dark);
	}

	input[aria-invalid='true'],
	textarea[aria-invalid='true'] {
		border-color: #ff8a65;
	}

	.issue {
		color: #ffab91;
		font-size: 14px;
	}

	.bot-trap {
		position: absolute;
		left: -10000px;
		width: 1px;
		height: 1px;
		overflow: hidden;
	}

	.button {
		align-self: flex-start;
		padding: 14px 24px;
		border: 0;
		background: var(--primary-dark);
		color: var(--ink-on-dark);
		font: inherit;
		font-size: 22px;
		font-weight: 700;
		letter-spacing: -0.05em;
		cursor: pointer;
		transition: background-color 150ms ease;
	}

	.button:hover,
	.button:focus-visible {
		background: var(--secondary-dark);
	}

	.button:disabled {
		cursor: progress;
		opacity: 0.7;
	}

	.thanks {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
	}

	.thanks .button {
		margin-top: var(--spacing-large);
	}

	@media (max-width: 720px) {
		.panel {
			padding: var(--spacing-large) var(--spacing-medium) var(--spacing-medium);
		}

		.lede {
			font-size: 16px;
		}

		form {
			gap: 12px;
			margin-top: var(--spacing-medium);
		}

		input,
		textarea {
			padding: 10px 12px;
		}

		textarea {
			min-height: 96px;
		}

		.button {
			font-size: 20px;
		}
	}
</style>
