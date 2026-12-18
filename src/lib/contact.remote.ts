import { invalid } from '@sveltejs/kit';
import { form, getRequestEvent } from '$app/server';
import { contactSchema } from '#lib/contact.ts';
import { siteContactQueue } from '#lib/server/site-contact-queue.ts';
import { takeSubmissionSlot } from '#lib/server/submission-rate-limit.ts';

const pretendSentToBots = { sent: true };

export const sendMessage = form(contactSchema, async ({ botTrapWebsite, ...message }) => {
	const filledInByBot = botTrapWebsite !== '';
	if (filledInByBot) return pretendSentToBots;

	const sender = getRequestEvent().getClientAddress();
	if (!takeSubmissionSlot(sender)) {
		invalid('That’s a lot of messages! Try again in a bit, or I’ll reply to the ones you sent.');
	}

	siteContactQueue().enqueue(message);
	return { sent: true };
});
