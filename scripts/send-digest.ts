import { createHash } from 'node:crypto';
import { DEFAULT_CONTACT_DATABASE_PATH } from '#lib/server/contact-database-path.ts';
import { openContactQueue, type QueuedMessage } from '#lib/server/contact-queue.ts';
import {
	PermanentFailure,
	RetryableFailure,
	retryWithExponentialBackoff
} from '#lib/server/exponential-backoff.ts';

const RESEND_EMAILS_ENDPOINT = 'https://api.resend.com/emails';

function requiredEnv(name: string): string {
	const value = Bun.env[name];
	if (!value) throw new Error(`Set ${name} in the environment or in .env`);
	return value;
}

const settings = {
	databasePath: Bun.env.CONTACT_DATABASE_PATH || DEFAULT_CONTACT_DATABASE_PATH,
	resendApiKey: requiredEnv('RESEND_API_KEY'),
	from: requiredEnv('DIGEST_FROM'),
	to: requiredEnv('DIGEST_TO'),
	timeZone: Bun.env.DIGEST_TIME_ZONE || undefined
};

const readableTime = (isoTime: string) =>
	new Intl.DateTimeFormat('en-US', {
		dateStyle: 'medium',
		timeStyle: 'short',
		timeZone: settings.timeZone
	}).format(new Date(isoTime));

const escapeHtml = (text: string) =>
	text
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;')
		.replaceAll("'", '&#39;');

const pluralMessages = (count: number) => (count === 1 ? '1 new message' : `${count} new messages`);

function digestSubject(messages: QueuedMessage[], previousDigestTime: string | null) {
	const since = previousDigestTime ? ` since ${readableTime(previousDigestTime)}` : '';
	return `${pluralMessages(messages.length)} from your portfolio${since}`;
}

function digestText(messages: QueuedMessage[]) {
	return messages
		.map(
			(message) =>
				`${message.name} <${message.email}>\n${readableTime(message.receivedAt)}\n\n${message.message}`
		)
		.join('\n\n----------\n\n');
}

function digestHtml(messages: QueuedMessage[]) {
	const messageBlocks = messages.map(
		(message) => `
			<section style="padding:16px 0;border-top:1px solid #ddd">
				<p style="margin:0;font-weight:700">${escapeHtml(message.name)}
					&lt;<a href="mailto:${escapeHtml(message.email)}">${escapeHtml(message.email)}</a>&gt;</p>
				<p style="margin:4px 0 12px;color:#666;font-size:13px">${readableTime(message.receivedAt)}</p>
				<p style="margin:0;white-space:pre-wrap">${escapeHtml(message.message)}</p>
			</section>`
	);
	return `<div style="font-family:system-ui,sans-serif;max-width:600px">${messageBlocks.join('')}</div>`;
}

const sameDigestKey = (messages: QueuedMessage[]) =>
	createHash('sha256')
		.update(messages.map((message) => message.id).join(','))
		.digest('hex');

const TOO_MANY_REQUESTS = 429;
const isServerError = (status: number) => status >= 500;
const isWorthRetrying = (status: number) => status === TOO_MANY_REQUESTS || isServerError(status);

function retryAfterMilliseconds(response: Response) {
	const seconds = Number(response.headers.get('Retry-After'));
	return Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : 0;
}

async function postDigestToResend(messages: QueuedMessage[], previousDigestTime: string | null) {
	const onlySender = messages.length === 1 ? messages[0].email : undefined;
	let response: Response;
	try {
		response = await fetch(RESEND_EMAILS_ENDPOINT, {
			method: 'POST',
			headers: {
				Authorization: `Bearer ${settings.resendApiKey}`,
				'Content-Type': 'application/json',
				'Idempotency-Key': sameDigestKey(messages)
			},
			body: JSON.stringify({
				from: settings.from,
				to: settings.to,
				reply_to: onlySender,
				subject: digestSubject(messages, previousDigestTime),
				text: digestText(messages),
				html: digestHtml(messages)
			})
		});
	} catch (networkError) {
		throw new RetryableFailure(`Couldn't reach Resend: ${networkError}`);
	}
	if (response.ok) return;

	const refusal = `Resend refused the digest (${response.status}): ${await response.text()}`;
	if (isWorthRetrying(response.status)) {
		throw new RetryableFailure(refusal, retryAfterMilliseconds(response));
	}
	throw new PermanentFailure(refusal);
}

const sendDigestEmail = (messages: QueuedMessage[], previousDigestTime: string | null) =>
	retryWithExponentialBackoff(() => postDigestToResend(messages, previousDigestTime), {
		onRetry: (failure, retryNumber, wait) =>
			console.warn(`${failure.message}. Retry ${retryNumber} in ${(wait / 1000).toFixed(1)}s.`)
	});

const queue = openContactQueue(settings.databasePath);
try {
	const messages = queue.awaitingNotification();
	if (messages.length === 0) {
		console.info('No new contact messages; no digest sent.');
	} else {
		await sendDigestEmail(messages, queue.lastNotificationTime());
		queue.markNotified(messages);
		console.info(`Sent a digest of ${pluralMessages(messages.length)}.`);
	}
} finally {
	queue.close();
}
